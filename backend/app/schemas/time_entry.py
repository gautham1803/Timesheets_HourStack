import uuid
from datetime import datetime, date, time
from pydantic import BaseModel, Field, model_validator
from typing import Optional


class TimeEntryCreate(BaseModel):
    task_id: uuid.UUID
    date: date
    start_time: time
    end_time: time
    note: Optional[str] = Field(None, max_length=300)

    @model_validator(mode="after")
    def validate_times(self):
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be after start_time")
        return self


class TimeEntryUpdate(BaseModel):
    task_id: Optional[uuid.UUID] = None
    date: Optional[date] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    note: Optional[str] = Field(None, max_length=300)
    status: Optional[str] = Field(None, pattern=r"^(draft|submitted|approved|rejected)$")

    @model_validator(mode="after")
    def validate_times(self):
        if self.start_time and self.end_time and self.end_time <= self.start_time:
            raise ValueError("end_time must be after start_time")
        return self


class TimeEntryResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    task_id: uuid.UUID
    date: date
    start_time: time
    end_time: time
    duration_minutes: int
    note: Optional[str] = None
    status: str = "draft"
    manager_comment: Optional[str] = None
    created_at: datetime

    # Enriched fields (populated by service)
    project_id: Optional[uuid.UUID] = None
    project_name: Optional[str] = None
    project_color: Optional[str] = None
    task_name: Optional[str] = None
    user_name: Optional[str] = None

    model_config = {"from_attributes": True}


class TimeEntryStatusUpdate(BaseModel):
    status: str  # submitted | approved | rejected
    manager_comment: Optional[str] = None


class EntryDuplicateRequest(BaseModel):
    source: str = Field(..., pattern=r"^(yesterday|last_week)$")
    target_date: date
