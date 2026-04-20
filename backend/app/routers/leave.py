import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import get_current_user, require_manager
from app.database import get_db
from app.models.user import User
from app.schemas.leave import (
    LeaveApprovalUpdate,
    LeaveRequestCreate,
    LeaveRequestResponse,
    LeaveRequestUpdate,
)
from app.services.leave_service import LeaveService
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/leave", tags=["leave"])


@router.get("", response_model=list[LeaveRequestResponse])
async def list_my_leave_requests(
    year: int | None = Query(None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = LeaveService(db)
    leaves = await service.list_user_leaves(user.id, year)
    return [await service.enrich_leave(leave) for leave in leaves]


@router.post("", response_model=LeaveRequestResponse, status_code=201)
async def create_leave_request(
    data: LeaveRequestCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = LeaveService(db)
    leave = await service.create_leave(
        user_id=user.id,
        leave_type=data.leave_type,
        start_date=data.start_date,
        end_date=data.end_date,
        duration_days=data.duration_days,
        comment=data.comment,
    )
    notification_service = NotificationService(db)
    await notification_service.create_notification(
        user_id=user.id,
        notif_type="leave_submitted",
        title="Leave request submitted",
        message=f"Your {data.leave_type.replace('_', ' ')} request is pending manager review.",
        link="/absence",
    )
    return await service.enrich_leave(leave)


@router.put("/{leave_id}", response_model=LeaveRequestResponse)
async def update_leave_request(
    leave_id: uuid.UUID,
    data: LeaveRequestUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = LeaveService(db)
    leave = await service.ensure_leave_owner(leave_id, user.id)
    if leave.status != "pending":
        raise HTTPException(status_code=400, detail="Only pending requests can be edited")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(leave, key, value)
    await db.flush()
    return await service.enrich_leave(leave)


@router.delete("/{leave_id}", status_code=204)
async def delete_leave_request(
    leave_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = LeaveService(db)
    leave = await service.ensure_leave_owner(leave_id, user.id)
    if leave.status != "pending":
        raise HTTPException(status_code=400, detail="Only pending requests can be deleted")
    await db.delete(leave)


@router.get("/balance")
async def get_leave_balance(
    year: int | None = Query(None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = LeaveService(db)
    balances = await service.get_balances(user.id, year)
    return {"year": year or date.today().year, "balances": balances}


@router.get("/team-calendar")
async def get_team_leave_calendar(
    year: int | None = Query(None),
    manager: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    service = LeaveService(db)
    leaves = await service.list_all_leaves(year)
    return [await service.enrich_leave(leave) for leave in leaves]


@router.get("/manager", response_model=list[LeaveRequestResponse])
async def list_all_leave_requests(
    year: int | None = Query(None),
    status: str | None = Query(None),
    manager: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    service = LeaveService(db)
    leaves = await service.list_all_leaves(year, status)
    return [await service.enrich_leave(leave) for leave in leaves]


@router.patch("/manager/{leave_id}", response_model=LeaveRequestResponse)
async def update_leave_status(
    leave_id: uuid.UUID,
    data: LeaveApprovalUpdate,
    manager: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    service = LeaveService(db)
    leave = await service.get_leave(leave_id)
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    leave.status = data.status
    leave.manager_comment = data.manager_comment
    await db.flush()

    notification_service = NotificationService(db)
    await notification_service.create_notification(
        user_id=leave.user_id,
        notif_type=f"leave_{data.status}",
        title=f"Leave request {data.status}",
        message=data.manager_comment or f"Your leave request was {data.status}.",
        link="/absence",
    )
    return await service.enrich_leave(leave)
