import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List

from app.models.project import Project
from app.models.task import Task
from app.models.time_entry import TimeEntry


class ProjectService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_projects(self, user_id: uuid.UUID, include_archived: bool = False) -> List[dict]:
        """List all projects for a user with task counts and total hours."""
        query = select(Project).where(Project.user_id == user_id)
        if not include_archived:
            query = query.where(Project.is_archived == False)
        query = query.order_by(Project.created_at.desc())

        result = await self.db.execute(query)
        projects = result.scalars().all()

        project_list = []
        for project in projects:
            # Count tasks
            task_count = len(project.tasks) if project.tasks else 0

            # Sum hours from time entries across all tasks
            task_ids = [t.id for t in project.tasks] if project.tasks else []
            total_hours = 0.0
            if task_ids:
                hours_result = await self.db.execute(
                    select(func.coalesce(func.sum(TimeEntry.duration_minutes), 0))
                    .where(TimeEntry.task_id.in_(task_ids))
                )
                total_minutes = hours_result.scalar() or 0
                total_hours = round(total_minutes / 60, 1)

            project_list.append({
                "id": project.id,
                "user_id": project.user_id,
                "name": project.name,
                "description": project.description,
                "color": project.color,
                "client": project.client,
                "budget_hours": project.budget_hours,
                "deadline": project.deadline,
                "status": project.status,
                "is_archived": project.is_archived,
                "created_at": project.created_at,
                "task_count": task_count,
                "total_hours": total_hours,
                "tasks": [
                    {
                        "id": t.id,
                        "project_id": t.project_id,
                        "name": t.name,
                        "created_at": t.created_at,
                        "total_hours": 0.0,
                    }
                    for t in project.tasks
                ] if project.tasks else [],
            })

        return project_list

    async def get_project(self, project_id: uuid.UUID, user_id: uuid.UUID) -> Project | None:
        """Get a single project with ownership check."""
        result = await self.db.execute(
            select(Project).where(Project.id == project_id, Project.user_id == user_id)
        )
        return result.scalar_one_or_none()

    async def create_project(self, user_id: uuid.UUID, name: str, description: str = None, color: str = None, client: str = None, budget_hours: float = None, deadline=None, status: str = None) -> Project:
        """Create a new project."""
        project = Project(
            id=uuid.uuid4(),
            user_id=user_id,
            name=name,
            description=description,
            color=color,
            client=client,
            budget_hours=budget_hours,
            deadline=deadline,
            status=status or "active",
        )
        self.db.add(project)
        await self.db.flush()
        return project

    async def update_project(self, project_id: uuid.UUID, user_id: uuid.UUID, **kwargs) -> Project | None:
        """Update a project."""
        project = await self.get_project(project_id, user_id)
        if not project:
            return None
        for key, value in kwargs.items():
            if value is not None and hasattr(project, key):
                setattr(project, key, value)
        await self.db.flush()
        return project

    async def archive_project(self, project_id: uuid.UUID, user_id: uuid.UUID) -> Project | None:
        """Archive a project."""
        return await self.update_project(project_id, user_id, is_archived=True)
