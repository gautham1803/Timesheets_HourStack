import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.auth import get_current_user
from app.models.user import User
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse, ProjectWithTasks
from app.schemas.task import TaskResponse
from app.services.project_service import ProjectService
from app.services.task_service import TaskService

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=list[ProjectWithTasks])
async def list_projects(
    include_archived: bool = False,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ProjectService(db)
    projects = await service.list_projects(user.id, include_archived)
    return projects


@router.post("", response_model=ProjectResponse, status_code=201)
async def create_project(
    data: ProjectCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ProjectService(db)
    project = await service.create_project(
        user_id=user.id,
        name=data.name,
        description=data.description,
        color=data.color,
        client=data.client,
        budget_hours=data.budget_hours,
        deadline=data.deadline,
        status=data.status,
    )
    return {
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
        "task_count": 0,
        "total_hours": 0.0,
    }


@router.get("/{project_id}", response_model=ProjectWithTasks)
async def get_project(
    project_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ProjectService(db)
    project = await service.get_project(project_id, user.id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    task_service = TaskService(db)
    tasks = await task_service.list_tasks(project_id, user.id)

    return {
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
        "task_count": len(tasks),
        "total_hours": sum(t["total_hours"] for t in tasks),
        "tasks": tasks,
    }


@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: uuid.UUID,
    data: ProjectUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ProjectService(db)
    project = await service.update_project(
        project_id, user.id,
        **data.model_dump(exclude_unset=True),
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Re-fetch with computed fields
    projects = await service.list_projects(user.id, include_archived=True)
    for p in projects:
        if p["id"] == project.id:
            return p
    raise HTTPException(status_code=404, detail="Project not found")


@router.patch("/{project_id}/archive", response_model=ProjectResponse)
async def archive_project(
    project_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ProjectService(db)
    project = await service.archive_project(project_id, user.id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    projects = await service.list_projects(user.id, include_archived=True)
    for p in projects:
        if p["id"] == project.id:
            return p
    raise HTTPException(status_code=404, detail="Project not found")
