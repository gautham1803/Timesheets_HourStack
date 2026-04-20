"""
Manager-only API endpoints for cross-user operations:
- List all users
- List all entries (across users)
- Approve/Reject entries
- Assign projects to employees
"""
import uuid
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func

from app.database import get_db
from app.auth import require_manager
from app.models.approval_event import ApprovalEvent
from app.models.leave_request import LeaveRequest
from app.models.notification import Notification
from app.models.user import User
from app.models.project import Project
from app.models.task import Task
from app.models.time_entry import TimeEntry
from app.schemas.time_entry import TimeEntryResponse, TimeEntryStatusUpdate
from app.services.entry_service import EntryService
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/manager", tags=["manager"])


@router.get("/users")
async def list_all_users(
    user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    """List all users (employees) in the system."""
    result = await db.execute(select(User).order_by(User.display_name))
    users = result.scalars().all()
    return [
        {
            "id": str(u.id),
            "display_name": u.display_name,
            "role": getattr(u, 'role', 'employee'),
            "auth0_sub": u.auth0_sub,
            "timezone": u.timezone,
            "language": getattr(u, "language", "en"),
            "avatar_url": getattr(u, "avatar_url", None),
            "is_active": getattr(u, "is_active", True),
            "expected_weekly_hours": getattr(u, "expected_weekly_hours", 40.0),
            "contract_details": getattr(u, "contract_details", None),
        }
        for u in users
    ]


@router.get("/entries")
async def list_all_entries(
    start_date: date = Query(...),
    end_date: date = Query(...),
    user_id: str = Query(None, description="Filter by user ID"),
    status: str = Query(None, description="Filter by status"),
    project_id: str = Query(None, description="Filter by project ID"),
    search: str = Query(None, description="Search note/project/task/user"),
    user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    """List entries across all users (manager view)."""
    query = (
        select(TimeEntry)
        .join(Task, Task.id == TimeEntry.task_id)
        .join(Project, Project.id == Task.project_id)
        .where(
        and_(
            TimeEntry.date >= start_date,
            TimeEntry.date <= end_date,
        )
    )
    )
    if user_id:
        query = query.where(TimeEntry.user_id == uuid.UUID(user_id))
    if status:
        query = query.where(TimeEntry.status == status)
    if project_id:
        query = query.where(Project.id == uuid.UUID(project_id))

    query = query.order_by(TimeEntry.date.desc(), TimeEntry.start_time)
    result = await db.execute(query)
    entries = result.scalars().all()

    service = EntryService(db)
    enriched = []
    for entry in entries:
        item = await service._enrich_entry(entry)
        if search:
            haystack = " ".join(
                [
                    item.get("project_name") or "",
                    item.get("task_name") or "",
                    item.get("user_name") or "",
                    item.get("note") or "",
                ]
            ).lower()
            if search.lower() not in haystack:
                continue
        enriched.append(item)
    return enriched


@router.patch("/entries/{entry_id}/status")
async def update_entry_status(
    entry_id: uuid.UUID,
    data: TimeEntryStatusUpdate,
    user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    """Approve or Reject a time entry (manager action)."""
    result = await db.execute(select(TimeEntry).where(TimeEntry.id == entry_id))
    entry = result.scalar_one_or_none()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")

    entry.status = data.status
    if data.manager_comment:
        entry.manager_comment = data.manager_comment

    await db.flush()

    service = EntryService(db)
    await service.log_approval_event(entry.id, user.id, data.status, data.manager_comment)
    notification_service = NotificationService(db)
    await notification_service.create_notification(
        user_id=entry.user_id,
        notif_type=f"timesheet_{data.status}",
        title=f"Timesheet {data.status}",
        message=data.manager_comment or f"Your timesheet entry for {entry.date} was {data.status}.",
        link=f"/week?week={entry.date}",
    )
    return await service._enrich_entry(entry)


@router.patch("/entries/bulk-status")
async def bulk_update_status(
    data: dict,
    user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    """Bulk approve/reject entries. Body: { entry_ids: [...], status: '...', comment: '...' }"""
    entry_ids = data.get("entry_ids", [])
    new_status = data.get("status", "approved")
    comment = data.get("comment", "")

    service = EntryService(db)
    notification_service = NotificationService(db)
    for eid in entry_ids:
        result = await db.execute(select(TimeEntry).where(TimeEntry.id == uuid.UUID(eid)))
        entry = result.scalar_one_or_none()
        if entry:
            entry.status = new_status
            if comment:
                entry.manager_comment = comment
            await service.log_approval_event(entry.id, user.id, new_status, comment)
            await notification_service.create_notification(
                user_id=entry.user_id,
                notif_type=f"timesheet_{new_status}",
                title=f"Timesheet {new_status}",
                message=comment or f"Your timesheet entry for {entry.date} was {new_status}.",
                link=f"/week?week={entry.date}",
            )

    await db.flush()
    return {"updated": len(entry_ids)}


@router.get("/projects")
async def list_all_projects(
    user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    """List ALL projects across all users."""
    result = await db.execute(
        select(Project).order_by(Project.created_at.desc())
    )
    projects = result.scalars().all()

    output = []
    for p in projects:
        # Count tasks and hours
        task_result = await db.execute(select(Task).where(Task.project_id == p.id))
        tasks = task_result.scalars().all()

        total_mins = 0
        for t in tasks:
            entry_result = await db.execute(
                select(TimeEntry).where(TimeEntry.task_id == t.id)
            )
            entries = entry_result.scalars().all()
            total_mins += sum(e.duration_minutes for e in entries)

        # Get owner name
        owner_result = await db.execute(select(User).where(User.id == p.user_id))
        owner = owner_result.scalar_one_or_none()

        output.append({
            "id": str(p.id),
            "name": p.name,
            "description": p.description,
            "color": p.color,
            "client": getattr(p, "client", None),
            "budget_hours": getattr(p, "budget_hours", None),
            "deadline": getattr(p, "deadline", None),
            "status": getattr(p, "status", "active"),
            "is_archived": p.is_archived,
            "user_id": str(p.user_id),
            "user_name": owner.display_name if owner else "Unknown",
            "task_count": len(tasks),
            "total_hours": round(total_mins / 60, 2),
            "budget_progress": round((total_mins / 60) / p.budget_hours * 100, 1) if getattr(p, "budget_hours", None) else None,
            "tasks": [{"id": str(t.id), "name": t.name} for t in tasks],
        })
    return output


@router.post("/projects/assign")
async def assign_project_to_user(
    data: dict,
    user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    """
    Clone/assign a project to a specific user.
    Body: { project_name, description, color, user_id, tasks: [name1, name2, ...] }
    If a project with the same name already exists for that user, skip.
    """
    target_user_id = uuid.UUID(data["user_id"])
    project_name = data["project_name"]

    # Check if project already exists for this user
    existing = await db.execute(
        select(Project).where(
            and_(Project.user_id == target_user_id, Project.name == project_name)
        )
    )
    if existing.scalar_one_or_none():
        return {"status": "already_exists"}

    new_project = Project(
        id=uuid.uuid4(),
        user_id=target_user_id,
        name=project_name,
        description=data.get("description", ""),
        color=data.get("color", "#3b82f6"),
        client=data.get("client"),
        budget_hours=data.get("budget_hours"),
        deadline=data.get("deadline"),
        status=data.get("status", "active"),
        is_archived=False,
    )
    db.add(new_project)
    await db.flush()

    # Create tasks
    task_names = data.get("tasks", [])
    for tname in task_names:
        task = Task(id=uuid.uuid4(), project_id=new_project.id, name=tname)
        db.add(task)
    await db.flush()

    return {"status": "assigned", "project_id": str(new_project.id)}


@router.get("/summary")
async def manager_summary(
    user: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    """Get summary stats for the manager dashboard."""
    from datetime import timedelta

    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)

    # Get all employees
    users_result = await db.execute(select(User).where(User.role == "employee"))
    employees = users_result.scalars().all()

    # Weekly hours per employee
    team_hours = []
    total_hours = 0
    for emp in employees:
        result = await db.execute(
            select(TimeEntry).where(
                and_(
                    TimeEntry.user_id == emp.id,
                    TimeEntry.date >= week_start,
                    TimeEntry.date <= week_end,
                )
            )
        )
        entries = result.scalars().all()
        mins = sum(e.duration_minutes for e in entries)
        hours = round(mins / 60, 1)
        total_hours += hours
        team_hours.append({"user_id": str(emp.id), "name": emp.display_name, "hours": hours})

    # Pending approvals
    pending_result = await db.execute(
        select(TimeEntry).where(TimeEntry.status == "submitted")
    )
    pending_count = len(pending_result.scalars().all())

    # Projects count
    proj_result = await db.execute(select(Project).where(Project.is_archived == False))
    active_projects = len(proj_result.scalars().all())

    expected_hours_total = sum(getattr(emp, "expected_weekly_hours", 40.0) for emp in employees)
    utilization = round((total_hours / expected_hours_total * 100) if expected_hours_total else 0)

    project_result = await db.execute(select(Project))
    all_projects = project_result.scalars().all()
    project_hours = []
    for project in all_projects:
        task_result = await db.execute(select(Task.id).where(Task.project_id == project.id))
        task_ids = [row[0] for row in task_result.all()]
        if not task_ids:
            continue
        entry_result = await db.execute(
            select(func.coalesce(func.sum(TimeEntry.duration_minutes), 0)).where(
                TimeEntry.task_id.in_(task_ids),
                TimeEntry.date >= week_start,
                TimeEntry.date <= week_end,
            )
        )
        minutes = entry_result.scalar() or 0
        project_hours.append({"project_id": str(project.id), "name": project.name, "hours": round(minutes / 60, 1)})

    notifications_result = await db.execute(
        select(Notification).where(Notification.user_id == user.id, Notification.is_read == False)
    )
    recent_activity_result = await db.execute(
        select(ApprovalEvent, TimeEntry)
        .join(TimeEntry, TimeEntry.id == ApprovalEvent.entry_id)
        .order_by(ApprovalEvent.created_at.desc())
        .limit(10)
    )
    recent_activity = [
        {
            "id": str(event.id),
            "action": event.action,
            "comment": event.comment,
            "entry_date": entry.date,
            "user_id": str(entry.user_id),
            "created_at": event.created_at,
        }
        for event, entry in recent_activity_result.all()
    ]

    return {
        "total_hours": total_hours,
        "pending_approvals": pending_count,
        "active_projects": active_projects,
        "utilization": utilization,
        "team_hours": team_hours,
        "employee_count": len(employees),
        "expected_hours_total": expected_hours_total,
        "hours_by_project": sorted(project_hours, key=lambda item: item["hours"], reverse=True),
        "recent_activity": recent_activity,
        "unread_notifications": len(notifications_result.scalars().all()),
    }


@router.get("/approval-history")
async def approval_history(
    start_date: date = Query(...),
    end_date: date = Query(...),
    manager: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ApprovalEvent, TimeEntry, User)
        .join(TimeEntry, TimeEntry.id == ApprovalEvent.entry_id)
        .join(User, User.id == TimeEntry.user_id)
        .where(TimeEntry.date >= start_date, TimeEntry.date <= end_date)
        .order_by(ApprovalEvent.created_at.desc())
    )
    return [
        {
            "id": str(event.id),
            "entry_id": str(entry.id),
            "employee_name": employee.display_name,
            "action": event.action,
            "comment": event.comment,
            "entry_date": entry.date,
            "created_at": event.created_at,
        }
        for event, entry, employee in result.all()
    ]


@router.patch("/users/{user_id}")
async def update_team_member(
    user_id: uuid.UUID,
    data: dict,
    manager: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="User not found")
    for key in ["display_name", "timezone", "language", "expected_weekly_hours", "contract_details", "is_active"]:
        if key in data:
            setattr(member, key, data[key])
    await db.flush()
    return {
        "id": str(member.id),
        "display_name": member.display_name,
        "role": member.role,
        "is_active": getattr(member, "is_active", True),
        "expected_weekly_hours": getattr(member, "expected_weekly_hours", 40.0),
    }


@router.put("/projects/{project_id}")
async def update_managed_project(
    project_id: uuid.UUID,
    data: dict,
    manager: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    for key in ["name", "description", "color", "client", "budget_hours", "deadline", "status", "is_archived"]:
        if key in data:
            setattr(project, key, data[key])
    await db.flush()
    return {"status": "updated"}


@router.delete("/projects/{project_id}", status_code=204)
async def delete_managed_project(
    project_id: uuid.UUID,
    manager: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    await db.delete(project)


@router.get("/reports/summary")
async def report_summary(
    start_date: date = Query(...),
    end_date: date = Query(...),
    manager: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    service = EntryService(db)
    entries = await list_all_entries(start_date, end_date, None, None, None, None, manager, db)
    users_result = await db.execute(select(User).where(User.role == "employee"))
    employees = users_result.scalars().all()
    leaves_result = await db.execute(
        select(LeaveRequest).where(LeaveRequest.start_date >= start_date, LeaveRequest.end_date <= end_date)
    )
    leaves = leaves_result.scalars().all()
    return {
        "entries": entries,
        "employees": [
            {
                "id": str(employee.id),
                "display_name": employee.display_name,
                "expected_weekly_hours": getattr(employee, "expected_weekly_hours", 40.0),
            }
            for employee in employees
        ],
        "leaves": [
            {
                "id": str(leave.id),
                "user_id": str(leave.user_id),
                "leave_type": leave.leave_type,
                "status": leave.status,
                "start_date": leave.start_date,
                "end_date": leave.end_date,
                "duration_days": leave.duration_days,
            }
            for leave in leaves
        ],
    }


@router.post("/remind-timesheets")
async def send_timesheet_reminders(
    manager: User = Depends(require_manager),
    db: AsyncSession = Depends(get_db),
):
    from datetime import date, timedelta
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)

    # Get all active employees
    users_result = await db.execute(select(User).where(and_(User.role == "employee", getattr(User, "is_active", True) == True)))
    employees = users_result.scalars().all()

    notification_service = NotificationService(db)
    reminded_count = 0

    for emp in employees:
        result = await db.execute(
            select(TimeEntry).where(
                and_(
                    TimeEntry.user_id == emp.id,
                    TimeEntry.date >= week_start,
                    TimeEntry.date <= week_end,
                )
            )
        )
        entries = result.scalars().all()
        has_submitted = any(e.status in ['submitted', 'approved'] for e in entries)
        total_mins = sum(e.duration_minutes for e in entries)
        expected_mins = getattr(emp, "expected_weekly_hours", 40.0) * 60

        if not has_submitted or total_mins < (expected_mins * 0.8):
            await notification_service.create_notification(
                user_id=emp.id,
                notif_type="timesheet_reminder",
                title="Weekly Timesheet Reminder",
                message=f"Reminder: Please complete and submit your timesheet for the week of {week_start}.",
                link="/week",
            )
            reminded_count += 1

    return {"reminded_count": reminded_count}
