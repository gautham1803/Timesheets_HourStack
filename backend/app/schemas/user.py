import uuid
from datetime import datetime, date
from pydantic import BaseModel, Field
from typing import Optional


class UserResponse(BaseModel):
    id: uuid.UUID
    display_name: Optional[str] = None
    role: str = "employee"
    timezone: str = "UTC"
    language: str = "en"
    avatar_url: Optional[str] = None
    is_active: bool = True
    notification_email_enabled: bool = True
    notification_in_app_enabled: bool = True
    expected_weekly_hours: float = 40.0
    contract_details: Optional[str] = None
    employment_start_date: Optional[date] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    display_name: Optional[str] = Field(None, max_length=255)
    timezone: Optional[str] = Field(None, max_length=50)
    language: Optional[str] = Field(None, max_length=20)
    avatar_url: Optional[str] = Field(None, max_length=1000)
    notification_email_enabled: Optional[bool] = None
    notification_in_app_enabled: Optional[bool] = None
    expected_weekly_hours: Optional[float] = Field(None, ge=0, le=168)
    contract_details: Optional[str] = None
    employment_start_date: Optional[date] = None
    is_active: Optional[bool] = None


class PasswordUpdate(BaseModel):
    current_password: str = Field(..., min_length=3, max_length=255)
    new_password: str = Field(..., min_length=6, max_length=255)
