import uuid
import csv
import io
from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.auth import get_current_user
from app.models.approval_event import ApprovalEvent
from app.models.time_entry import TimeEntry as TE
from app.models.user import User
from app.schemas.time_entry import EntryDuplicateRequest, TimeEntryCreate, TimeEntryUpdate, TimeEntryResponse
from app.services.entry_service import EntryService
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/entries", tags=["entries"])


@router.get("", response_model=list[TimeEntryResponse])
async def list_entries(
    start_date: date = Query(..., description="Start of date range (YYYY-MM-DD)"),
    end_date: date = Query(..., description="End of date range (YYYY-MM-DD)"),
    project_id: uuid.UUID | None = Query(None),
    task_id: uuid.UUID | None = Query(None),
    status: str | None = Query(None),
    search: str | None = Query(None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = EntryService(db)
    entries = await service.list_entries(user.id, start_date, end_date, project_id, task_id, status, search)
    return entries


@router.post("", response_model=TimeEntryResponse, status_code=201)
async def create_entry(
    data: TimeEntryCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = EntryService(db)
    entry = await service.create_entry(
        user_id=user.id,
        task_id=data.task_id,
        entry_date=data.date,
        start_time=data.start_time,
        end_time=data.end_time,
        note=data.note,
    )
    return entry


@router.put("/{entry_id}", response_model=TimeEntryResponse)
async def update_entry(
    entry_id: uuid.UUID,
    data: TimeEntryUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = EntryService(db)
    entry = await service.update_entry(
        entry_id, user.id,
        **data.model_dump(exclude_unset=True),
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    return entry


@router.patch("/{entry_id}/submit", response_model=TimeEntryResponse)
async def submit_entry(
    entry_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit a time entry for manager approval."""
    result = await db.execute(select(TE).where(TE.id == entry_id, TE.user_id == user.id))
    entry = result.scalar_one_or_none()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    service = EntryService(db)
    entry.status = "submitted"
    await db.flush()
    await service.log_approval_event(entry.id, user.id, "submitted")
    return await service._enrich_entry(entry)


@router.delete("/{entry_id}", status_code=204)
async def delete_entry(
    entry_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = EntryService(db)
    deleted = await service.delete_entry(entry_id, user.id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Entry not found")


@router.get("/export")
async def export_entries(
    start_date: date = Query(..., description="Start of date range (YYYY-MM-DD)"),
    end_date: date = Query(..., description="End of date range (YYYY-MM-DD)"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export entries for a period as CSV."""
    service = EntryService(db)
    entries = await service.list_entries(user.id, start_date, end_date)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Project", "Task", "Start", "End", "Duration (min)", "Note"])

    for entry in entries:
        writer.writerow([
            entry["date"],
            entry.get("project_name", ""),
            entry.get("task_name", ""),
            str(entry["start_time"]),
            str(entry["end_time"]),
            entry["duration_minutes"],
            entry.get("note", ""),
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=tymelytics-{start_date}-to-{end_date}.csv"},
    )


@router.patch("/batch-submit")
async def batch_submit_entries(
    start_date: date = Query(..., description="Start of date range"),
    end_date: date = Query(..., description="End of date range"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit all draft entries in a date range for manager approval."""
    service = EntryService(db)
    # Find all draft entries for this user in the date range
    result = await db.execute(
        select(TE).where(
            TE.user_id == user.id,
            TE.date >= start_date,
            TE.date <= end_date,
            TE.status == "draft",
        )
    )
    draft_entries = result.scalars().all()

    count = 0
    for entry in draft_entries:
        entry.status = "submitted"
        await service.log_approval_event(entry.id, user.id, "submitted")
        count += 1

    await db.flush()
    await db.commit()

    manager_result = await db.execute(select(User).where(User.role == "manager"))
    managers = manager_result.scalars().all()
    notification_service = NotificationService(db)
    for manager in managers:
        await notification_service.create_notification(
            user_id=manager.id,
            notif_type="timesheet_submitted",
            title="New timesheet submitted",
            message=f"{user.display_name or 'Employee'} submitted {count} entries for approval.",
            link="/manager/approvals",
        )

    return {"submitted_count": count, "message": f"{count} entries submitted for approval"}


@router.patch("/batch-recall")
async def batch_recall_entries(
    start_date: date = Query(..., description="Start of date range"),
    end_date: date = Query(..., description="End of date range"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = EntryService(db)
    result = await db.execute(
        select(TE).where(
            TE.user_id == user.id,
            TE.date >= start_date,
            TE.date <= end_date,
            TE.status == "submitted",
        )
    )
    submitted_entries = result.scalars().all()
    for entry in submitted_entries:
        entry.status = "draft"
        await service.log_approval_event(entry.id, user.id, "recalled")
    await db.flush()
    return {"recalled_count": len(submitted_entries)}


@router.post("/duplicate", response_model=list[TimeEntryResponse])
async def duplicate_entries(
    data: EntryDuplicateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = EntryService(db)
    delta = timedelta(days=1 if data.source == "yesterday" else 7)
    source_date = data.target_date - delta
    return await service.duplicate_entries(user.id, source_date, data.target_date)


@router.get("/approval-history")
async def get_approval_history(
    start_date: date = Query(...),
    end_date: date = Query(...),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ApprovalEvent, TE)
        .join(TE, TE.id == ApprovalEvent.entry_id)
        .where(TE.user_id == user.id, TE.date >= start_date, TE.date <= end_date)
        .order_by(ApprovalEvent.created_at.desc())
    )
    rows = result.all()
    return [
        {
            "id": str(event.id),
            "entry_id": str(entry.id),
            "entry_date": entry.date,
            "action": event.action,
            "comment": event.comment,
            "created_at": event.created_at,
        }
        for event, entry in rows
    ]

