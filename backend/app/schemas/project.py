import uuid
from datetime import datetime, date
from pydantic import BaseModel, Field
from typing import Optional, List
from app.schemas.task import TaskResponse


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")
    client: Optional[str] = Field(None, max_length=255)
    budget_hours: Optional[float] = Field(None, ge=0)
    deadline: Optional[date] = None
    status: Optional[str] = Field(None, pattern=r"^(active|on_hold|completed|archived)$")


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")
    client: Optional[str] = Field(None, max_length=255)
    budget_hours: Optional[float] = Field(None, ge=0)
    deadline: Optional[date] = None
    status: Optional[str] = Field(None, pattern=r"^(active|on_hold|completed|archived)$")
    is_archived: Optional[bool] = None


class ProjectResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    description: Optional[str] = None
    color: Optional[str] = None
    client: Optional[str] = None
    budget_hours: Optional[float] = None
    deadline: Optional[date] = None
    status: str = "active"
    is_archived: bool = False
    created_at: datetime
    task_count: int = 0
    total_hours: float = 0.0

    model_config = {"from_attributes": True}


class ProjectWithTasks(ProjectResponse):
    tasks: List[TaskResponse] = []
