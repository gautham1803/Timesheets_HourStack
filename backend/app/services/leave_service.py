import uuid
from datetime import date

from fastapi import HTTPException
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.leave_request import LeaveRequest
from app.models.user import User


class LeaveService:
    YEARLY_ALLOWANCES = {
        "vacation": 20.0,
        "sick": 10.0,
        "public_holiday": 12.0,
        "wfh": 52.0,
    }

    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_leave(
        self,
        user_id: uuid.UUID,
        leave_type: str,
        start_date: date,
        end_date: date,
        duration_days: float,
        comment: str | None,
    ) -> LeaveRequest:
        leave = LeaveRequest(
            user_id=user_id,
            leave_type=leave_type,
            start_date=start_date,
            end_date=end_date,
            duration_days=duration_days,
            comment=comment,
        )
        self.db.add(leave)
        await self.db.flush()
        return leave

    async def get_leave(self, leave_id: uuid.UUID) -> LeaveRequest | None:
        result = await self.db.execute(select(LeaveRequest).where(LeaveRequest.id == leave_id))
        return result.scalar_one_or_none()

    async def list_user_leaves(self, user_id: uuid.UUID, year: int | None = None) -> list[LeaveRequest]:
        query = select(LeaveRequest).where(LeaveRequest.user_id == user_id)
        if year:
            query = query.where(
                and_(
                    LeaveRequest.start_date >= date(year, 1, 1),
                    LeaveRequest.start_date <= date(year, 12, 31),
                )
            )
        query = query.order_by(LeaveRequest.start_date.desc(), LeaveRequest.created_at.desc())
        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def list_all_leaves(self, year: int | None = None, status: str | None = None) -> list[LeaveRequest]:
        query = select(LeaveRequest)
        if year:
            query = query.where(
                and_(
                    LeaveRequest.start_date >= date(year, 1, 1),
                    LeaveRequest.start_date <= date(year, 12, 31),
                )
            )
        if status:
            query = query.where(LeaveRequest.status == status)
        query = query.order_by(LeaveRequest.start_date.desc(), LeaveRequest.created_at.desc())
        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def ensure_leave_owner(self, leave_id: uuid.UUID, user_id: uuid.UUID) -> LeaveRequest:
        leave = await self.get_leave(leave_id)
        if not leave or leave.user_id != user_id:
            raise HTTPException(status_code=404, detail="Leave request not found")
        return leave

    async def get_balances(self, user_id: uuid.UUID, year: int | None = None) -> dict[str, dict[str, float]]:
        leaves = await self.list_user_leaves(user_id, year)
        approved = [leave for leave in leaves if leave.status == "approved"]
        used: dict[str, float] = {key: 0.0 for key in self.YEARLY_ALLOWANCES}
        for leave in approved:
            used[leave.leave_type] = used.get(leave.leave_type, 0.0) + leave.duration_days
        return {
            leave_type: {
                "allowance": allowance,
                "used": round(used.get(leave_type, 0.0), 2),
                "remaining": round(allowance - used.get(leave_type, 0.0), 2),
            }
            for leave_type, allowance in self.YEARLY_ALLOWANCES.items()
        }

    async def enrich_leave(self, leave: LeaveRequest) -> dict:
        result = await self.db.execute(select(User).where(User.id == leave.user_id))
        user = result.scalar_one_or_none()
        return {
            "id": leave.id,
            "user_id": leave.user_id,
            "user_name": user.display_name if user else None,
            "leave_type": leave.leave_type,
            "status": leave.status,
            "start_date": leave.start_date,
            "end_date": leave.end_date,
            "duration_days": leave.duration_days,
            "comment": leave.comment,
            "manager_comment": leave.manager_comment,
            "created_at": leave.created_at,
        }
