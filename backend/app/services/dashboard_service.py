import uuid
from datetime import date, timedelta, datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, case
from typing import List

from app.models.time_entry import TimeEntry
from app.models.task import Task
from app.models.project import Project


class DashboardService:
    def __init__(self, db: AsyncSession):
        self.db = db

    def _get_week_range(self, ref_date: date = None) -> tuple[date, date]:
        """Get Monday–Sunday range for the week containing ref_date."""
        if ref_date is None:
            ref_date = date.today()
        monday = ref_date - timedelta(days=ref_date.weekday())
        sunday = monday + timedelta(days=6)
        return monday, sunday

    def _get_month_range(self, ref_date: date = None) -> tuple[date, date]:
        """Get first and last day of the month containing ref_date."""
        if ref_date is None:
            ref_date = date.today()
        first = ref_date.replace(day=1)
        if ref_date.month == 12:
            last = ref_date.replace(year=ref_date.year + 1, month=1, day=1) - timedelta(days=1)
        else:
            last = ref_date.replace(month=ref_date.month + 1, day=1) - timedelta(days=1)
        return first, last

    async def get_summary(self, user_id: uuid.UUID) -> dict:
        """Get dashboard KPIs: this week, this month, top project, avg daily hours."""
        today = date.today()
        week_start, week_end = self._get_week_range(today)
        month_start, month_end = self._get_month_range(today)

        # This week total
        week_result = await self.db.execute(
            select(func.coalesce(func.sum(TimeEntry.duration_minutes), 0))
            .where(
                and_(
                    TimeEntry.user_id == user_id,
                    TimeEntry.date >= week_start,
                    TimeEntry.date <= week_end,
                )
            )
        )
        week_minutes = week_result.scalar() or 0

        # This month total
        month_result = await self.db.execute(
            select(func.coalesce(func.sum(TimeEntry.duration_minutes), 0))
            .where(
                and_(
                    TimeEntry.user_id == user_id,
                    TimeEntry.date >= month_start,
                    TimeEntry.date <= month_end,
                )
            )
        )
        month_minutes = month_result.scalar() or 0

        # Top project (by hours this month)
        top_project_result = await self.db.execute(
            select(
                Project.name,
                func.sum(TimeEntry.duration_minutes).label("total")
            )
            .join(Task, TimeEntry.task_id == Task.id)
            .join(Project, Task.project_id == Project.id)
            .where(
                and_(
                    TimeEntry.user_id == user_id,
                    TimeEntry.date >= month_start,
                    TimeEntry.date <= month_end,
                )
            )
            .group_by(Project.name)
            .order_by(func.sum(TimeEntry.duration_minutes).desc())
            .limit(1)
        )
        top_project_row = top_project_result.first()
        top_project = top_project_row[0] if top_project_row else "—"

        # Avg daily hours (this month, only days with entries)
        days_result = await self.db.execute(
            select(func.count(func.distinct(TimeEntry.date)))
            .where(
                and_(
                    TimeEntry.user_id == user_id,
                    TimeEntry.date >= month_start,
                    TimeEntry.date <= month_end,
                )
            )
        )
        days_with_entries = days_result.scalar() or 1
        avg_daily = round((month_minutes / 60) / max(days_with_entries, 1), 1)

        # Daily hours for current week (for bar chart)
        daily_hours = []
        for i in range(7):
            day = week_start + timedelta(days=i)
            day_result = await self.db.execute(
                select(func.coalesce(func.sum(TimeEntry.duration_minutes), 0))
                .where(
                    and_(
                        TimeEntry.user_id == user_id,
                        TimeEntry.date == day,
                    )
                )
            )
            minutes = day_result.scalar() or 0
            daily_hours.append({
                "day": day.strftime("%a"),
                "date": day.isoformat(),
                "hours": round(minutes / 60, 1),
            })

        # Recent entries (last 10)
        recent_result = await self.db.execute(
            select(TimeEntry)
            .where(TimeEntry.user_id == user_id)
            .order_by(TimeEntry.date.desc(), TimeEntry.start_time.desc())
            .limit(10)
        )
        recent_entries = recent_result.scalars().all()

        recent_list = []
        for entry in recent_entries:
            task_result = await self.db.execute(
                select(Task).join(Project).where(Task.id == entry.task_id)
            )
            task = task_result.scalar_one_or_none()
            recent_list.append({
                "id": str(entry.id),
                "date": entry.date.isoformat(),
                "project_name": task.project.name if task and task.project else "—",
                "project_color": task.project.color if task and task.project else None,
                "task_name": task.name if task else "—",
                "duration_minutes": entry.duration_minutes,
                "note": entry.note,
            })

        return {
            "this_week": round(week_minutes / 60, 1),
            "this_month": round(month_minutes / 60, 1),
            "top_project": top_project,
            "avg_daily": avg_daily,
            "daily_hours": daily_hours,
            "recent_entries": recent_list,
        }

    async def get_by_project(self, user_id: uuid.UUID, start: date = None, end: date = None) -> List[dict]:
        """Get aggregated hours per project for a date range."""
        if not start or not end:
            start, end = self._get_month_range()

        result = await self.db.execute(
            select(
                Project.id,
                Project.name,
                Project.color,
                func.coalesce(func.sum(TimeEntry.duration_minutes), 0).label("total_minutes"),
            )
            .join(Task, Task.project_id == Project.id)
            .join(TimeEntry, TimeEntry.task_id == Task.id)
            .where(
                and_(
                    TimeEntry.user_id == user_id,
                    TimeEntry.date >= start,
                    TimeEntry.date <= end,
                )
            )
            .group_by(Project.id, Project.name, Project.color)
            .order_by(func.sum(TimeEntry.duration_minutes).desc())
        )
        rows = result.all()

        return [
            {
                "project_id": str(row[0]),
                "project_name": row[1],
                "project_color": row[2],
                "total_hours": round(row[3] / 60, 1),
            }
            for row in rows
        ]
