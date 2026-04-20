from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Database
    database_url: str = "postgresql+asyncpg://tymelytics:tymelytics_dev_pass@db:5432/tymelytics"

    # Auth0
    auth0_domain: Optional[str] = None
    auth0_audience: Optional[str] = None

    # App
    app_name: str = "Tymelytics"
    debug: bool = True

    @property
    def auth_enabled(self) -> bool:
        return bool(self.auth0_domain and self.auth0_audience)

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
