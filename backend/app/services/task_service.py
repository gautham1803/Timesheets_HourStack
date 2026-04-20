import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List

from app.models.task import Task
from app.models.project import Project
from app.models.time_entry import TimeEntry


class TaskService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_tasks(self, project_id: uuid.UUID, user_id: uuid.UUID) -> List[dict]:
        """List tasks for a project, with total hours."""
        # Verify project ownership
        proj_result = await self.db.execute(
            select(Project).where(Project.id == project_id, Project.user_id == user_id)
        )
        project = proj_result.scalar_one_or_none()
        if not project:
            return []

        result = await self.db.execute(
            select(Task).where(Task.project_id == project_id).order_by(Task.created_at)
        )
        tasks = result.scalars().all()

        task_list = []
        for task in tasks:
            hours_result = await self.db.execute(
                select(func.coalesce(func.sum(TimeEntry.duration_minutes), 0))
                .where(TimeEntry.task_id == task.id)
            )
            total_minutes = hours_result.scalar() or 0
            task_list.append({
                "id": task.id,
                "project_id": task.project_id,
                "name": task.name,
                "created_at": task.created_at,
                "total_hours": round(total_minutes / 60, 1),
            })

        return task_list

    async def create_task(self, project_id: uuid.UUID, user_id: uuid.UUID, name: str) -> Task | None:
        """Create a task under a project."""
        proj_result = await self.db.execute(
            select(Project).where(Project.id == project_id, Project.user_id == user_id)
        )
        project = proj_result.scalar_one_or_none()
        if not project:
            return None

        task = Task(
            id=uuid.uuid4(),
            project_id=project_id,
            name=name,
        )
        self.db.add(task)
        await self.db.flush()
        return task

    async def update_task(self, task_id: uuid.UUID, user_id: uuid.UUID, name: str) -> Task | None:
        """Update a task name (with ownership check through project)."""
        result = await self.db.execute(
            select(Task).join(Project).where(Task.id == task_id, Project.user_id == user_id)
        )
        task = result.scalar_one_or_none()
        if not task:
            return None
        task.name = name
        await self.db.flush()
        return task

    async def delete_task(self, task_id: uuid.UUID, user_id: uuid.UUID) -> bool:
        """Delete a task (with ownership check through project)."""
        result = await self.db.execute(
            select(Task).join(Project).where(Task.id == task_id, Project.user_id == user_id)
        )
        task = result.scalar_one_or_none()
        if not task:
            return False
        await self.db.delete(task)
        await self.db.flush()
        return True
