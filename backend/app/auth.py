import uuid
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional

from app.config import settings
from app.database import get_db
from app.models.user import User

security = HTTPBearer(auto_error=False)

# Dev bypass users
DEV_USER_SUB = "dev|gautham"  # default employee
DEV_USER_NAME = "Gautham"

# Map frontend role header to auth0_sub
ROLE_USER_MAP = {
    "employee-gautham": ("dev|gautham", "Gautham"),
    "employee-ganesh": ("dev|ganesh", "Ganesh"),
    "manager": ("dev|manager", "Yashwanth"),
}


async def _get_or_create_user(db: AsyncSession, auth0_sub: str, display_name: str = None, role: str = "employee") -> User:
    """Get existing user by auth0_sub or create a new one."""
    result = await db.execute(select(User).where(User.auth0_sub == auth0_sub))
    user = result.scalar_one_or_none()
    if user is None:
        user = User(
            id=uuid.uuid4(),
            auth0_sub=auth0_sub,
            display_name=display_name or "User",
            role=role,
            timezone="UTC",
        )
        db.add(user)
        await db.flush()
    return user


async def _verify_token(token: str) -> dict:
    """Verify Auth0 JWT token and return claims."""
    try:
        jwks_url = f"https://{settings.auth0_domain}/.well-known/jwks.json"
        import httpx
        async with httpx.AsyncClient() as client:
            resp = await client.get(jwks_url)
            jwks = resp.json()

        unverified_header = jwt.get_unverified_header(token)
        rsa_key = {}
        for key in jwks["keys"]:
            if key["kid"] == unverified_header.get("kid"):
                rsa_key = {
                    "kty": key["kty"],
                    "kid": key["kid"],
                    "use": key["use"],
                    "n": key["n"],
                    "e": key["e"],
                }
                break

        if not rsa_key:
            raise HTTPException(status_code=401, detail="Invalid token signing key")

        payload = jwt.decode(
            token,
            rsa_key,
            algorithms=["RS256"],
            audience=settings.auth0_audience,
            issuer=f"https://{settings.auth0_domain}/",
        )
        return payload
    except JWTError as e:
        raise HTTPException(status_code=401, detail=f"Token validation failed: {str(e)}")


async def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    Get or create the current user.
    In dev mode, reads X-User-Role header to determine which user to return.
    """
    if not settings.auth_enabled:
        # Dev bypass mode — check for role header
        role_header = request.headers.get("X-User-Role", "employee-gautham")

        if role_header in ROLE_USER_MAP:
            sub, name = ROLE_USER_MAP[role_header]
            role = "manager" if role_header == "manager" else "employee"
            user = await _get_or_create_user(db, sub, name, role)
        else:
            user = await _get_or_create_user(db, DEV_USER_SUB, DEV_USER_NAME)
        return user

    if credentials is None:
        raise HTTPException(status_code=401, detail="Not authenticated")

    payload = await _verify_token(credentials.credentials)
    auth0_sub = payload.get("sub")
    if not auth0_sub:
        raise HTTPException(status_code=401, detail="Invalid token: missing sub claim")

    user = await _get_or_create_user(db, auth0_sub)
    return user


async def require_manager(user: User = Depends(get_current_user)) -> User:
    """Require an authenticated manager for manager-only routes."""
    if getattr(user, "role", "employee") != "manager":
        raise HTTPException(status_code=403, detail="Manager access required")
    return user
