import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, Field, model_validator


class LeaveRequestCreate(BaseModel):
    leave_type: str = Field(..., pattern=r"^(vacation|sick|public_holiday|wfh)$")
    start_date: date
    end_date: date
    duration_days: float = Field(1.0, gt=0, le=365)
    comment: Optional[str] = None

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date < self.start_date:
            raise ValueError("end_date must be on or after start_date")
        return self


class LeaveRequestUpdate(BaseModel):
    leave_type: Optional[str] = Field(None, pattern=r"^(vacation|sick|public_holiday|wfh)$")
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    duration_days: Optional[float] = Field(None, gt=0, le=365)
    comment: Optional[str] = None


class LeaveApprovalUpdate(BaseModel):
    status: str = Field(..., pattern=r"^(approved|rejected)$")
    manager_comment: Optional[str] = None


class LeaveRequestResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    user_name: Optional[str] = None
    leave_type: str
    status: str
    start_date: date
    end_date: date
    duration_days: float
    comment: Optional[str] = None
    manager_comment: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}
