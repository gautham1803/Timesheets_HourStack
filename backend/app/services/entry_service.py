import uuid
from datetime import date, time, timedelta, datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from typing import List, Optional
from fastapi import HTTPException

from app.models.approval_event import ApprovalEvent
from app.models.time_entry import TimeEntry
from app.models.task import Task
from app.models.project import Project


class EntryService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def _check_overlap(
        self,
        user_id: uuid.UUID,
        entry_date: date,
        start_time: time,
        end_time: time,
        exclude_id: uuid.UUID = None,
    ):
        """Check for overlapping time entries. Raises HTTPException(409) if found."""
        query = select(TimeEntry).join(Task).join(Project).where(
            and_(
                TimeEntry.user_id == user_id,
                TimeEntry.date == entry_date,
            )
        )
        if exclude_id:
            query = query.where(TimeEntry.id != exclude_id)

        result = await self.db.execute(query)
        existing_entries = result.scalars().all()

        for entry in existing_entries:
            # Check time window intersection
            if start_time < entry.end_time and end_time > entry.start_time:
                # Load project name for error message
                task_result = await self.db.execute(
                    select(Task).join(Project).where(Task.id == entry.task_id)
                )
                task = task_result.scalar_one_or_none()
                project_name = task.project.name if task and task.project else "Unknown"

                raise HTTPException(
                    status_code=409,
                    detail=f"Overlapping entry: conflicts with {entry.start_time.strftime('%H:%M')}–{entry.end_time.strftime('%H:%M')} on {project_name}"
                )

    async def _enrich_entry(self, entry: TimeEntry) -> dict:
        """Add project and task names to an entry for the response."""
        task_result = await self.db.execute(
            select(Task).join(Project).where(Task.id == entry.task_id)
        )
        task = task_result.scalar_one_or_none()

        # Get user display name
        from app.models.user import User
        user_result = await self.db.execute(select(User).where(User.id == entry.user_id))
        user = user_result.scalar_one_or_none()

        return {
            "id": entry.id,
            "user_id": entry.user_id,
            "task_id": entry.task_id,
            "date": entry.date,
            "start_time": entry.start_time,
            "end_time": entry.end_time,
            "duration_minutes": entry.duration_minutes,
            "note": entry.note,
            "status": getattr(entry, 'status', 'draft'),
            "manager_comment": getattr(entry, 'manager_comment', None),
            "created_at": entry.created_at,
            "project_id": task.project.id if task and task.project else None,
            "project_name": task.project.name if task and task.project else None,
            "project_color": task.project.color if task and task.project else None,
            "task_name": task.name if task else None,
            "user_name": user.display_name if user else None,
        }

    async def list_entries(
        self,
        user_id: uuid.UUID,
        start_date: date,
        end_date: date,
        project_id: uuid.UUID | None = None,
        task_id: uuid.UUID | None = None,
        status: str | None = None,
        search: str | None = None,
    ) -> List[dict]:
        """List entries within a specific date range (inclusive)."""
        query = (
            select(TimeEntry)
            .join(Task)
            .join(Project)
            .where(
                and_(
                    TimeEntry.user_id == user_id,
                    TimeEntry.date >= start_date,
                    TimeEntry.date <= end_date,
                )
            )
            .order_by(TimeEntry.date, TimeEntry.start_time)
        )
        if project_id:
            query = query.where(Project.id == project_id)
        if task_id:
            query = query.where(Task.id == task_id)
        if status:
            query = query.where(TimeEntry.status == status)
        result = await self.db.execute(query)
        entries = result.scalars().all()

        enriched = []
        for entry in entries:
            item = await self._enrich_entry(entry)
            if search:
                haystack = " ".join(
                    [
                        item.get("project_name") or "",
                        item.get("task_name") or "",
                        item.get("note") or "",
                        item.get("status") or "",
                    ]
                ).lower()
                if search.lower() not in haystack:
                    continue
            enriched.append(item)
        return enriched

    async def create_entry(
        self,
        user_id: uuid.UUID,
        task_id: uuid.UUID,
        entry_date: date,
        start_time: time,
        end_time: time,
        note: str = None,
    ) -> dict:
        """Create a time entry with overlap check."""
        # Verify task exists and belongs to user
        task_result = await self.db.execute(
            select(Task).join(Project).where(
                Task.id == task_id,
                Project.user_id == user_id,
            )
        )
        task = task_result.scalar_one_or_none()
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        # Check for overlaps
        await self._check_overlap(user_id, entry_date, start_time, end_time)

        # Calculate duration
        start_dt = datetime.combine(datetime.min, start_time)
        end_dt = datetime.combine(datetime.min, end_time)
        duration_minutes = int((end_dt - start_dt).total_seconds() / 60)

        entry = TimeEntry(
            id=uuid.uuid4(),
            user_id=user_id,
            task_id=task_id,
            date=entry_date,
            start_time=start_time,
            end_time=end_time,
            duration_minutes=duration_minutes,
            note=note,
        )
        self.db.add(entry)
        await self.db.flush()

        return await self._enrich_entry(entry)

    async def update_entry(self, entry_id: uuid.UUID, user_id: uuid.UUID, **kwargs) -> dict | None:
        """Update a time entry with overlap check."""
        result = await self.db.execute(
            select(TimeEntry).where(TimeEntry.id == entry_id, TimeEntry.user_id == user_id)
        )
        entry = result.scalar_one_or_none()
        if not entry:
            return None

        # If the entry was rejected, reset to draft so employee can resubmit
        if getattr(entry, 'status', 'draft') == 'rejected':
            entry.status = 'draft'
            entry.manager_comment = None

        for key, value in kwargs.items():
            if value is not None and hasattr(entry, key):
                setattr(entry, key, value)

        # Recalculate duration if times changed
        start_dt = datetime.combine(datetime.min, entry.start_time)
        end_dt = datetime.combine(datetime.min, entry.end_time)
        entry.duration_minutes = int((end_dt - start_dt).total_seconds() / 60)

        # Check overlap (exclude self)
        await self._check_overlap(user_id, entry.date, entry.start_time, entry.end_time, exclude_id=entry_id)

        await self.db.flush()
        return await self._enrich_entry(entry)

    async def duplicate_entries(self, user_id: uuid.UUID, source_date: date, target_date: date) -> list[dict]:
        source_entries = await self.list_entries(user_id, source_date, source_date)
        created = []
        for entry in source_entries:
            existing = await self.db.execute(
                select(TimeEntry).where(
                    TimeEntry.user_id == user_id,
                    TimeEntry.task_id == entry["task_id"],
                    TimeEntry.date == target_date,
                    TimeEntry.start_time == entry["start_time"],
                    TimeEntry.end_time == entry["end_time"],
                )
            )
            if existing.scalar_one_or_none():
                continue
            created.append(
                await self.create_entry(
                    user_id=user_id,
                    task_id=entry["task_id"],
                    entry_date=target_date,
                    start_time=entry["start_time"],
                    end_time=entry["end_time"],
                    note=entry["note"],
                )
            )
        return created

    async def log_approval_event(self, entry_id: uuid.UUID, manager_id: uuid.UUID, action: str, comment: str | None = None):
        self.db.add(
            ApprovalEvent(
                entry_id=entry_id,
                manager_id=manager_id,
                action=action,
                comment=comment,
            )
        )
        await self.db.flush()

    async def delete_entry(self, entry_id: uuid.UUID, user_id: uuid.UUID) -> bool:
        """Delete a time entry."""
        result = await self.db.execute(
            select(TimeEntry).where(TimeEntry.id == entry_id, TimeEntry.user_id == user_id)
        )
        entry = result.scalar_one_or_none()
        if not entry:
            return False
        await self.db.delete(entry)
        await self.db.flush()
        return True
