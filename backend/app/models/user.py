import uuid
from datetime import datetime, date
from sqlalchemy import String, DateTime, Boolean, Float, Date, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    auth0_sub: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    display_name: Mapped[str | None] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(50), default="employee")  # employee | manager
    timezone: Mapped[str] = mapped_column(String(50), default="UTC")
    language: Mapped[str] = mapped_column(String(20), default="en")
    avatar_url: Mapped[str | None] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    notification_email_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    notification_in_app_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    expected_weekly_hours: Mapped[float] = mapped_column(Float, default=40.0)
    contract_details: Mapped[str | None] = mapped_column(Text)
    employment_start_date: Mapped[date | None] = mapped_column(Date)
    password_hash: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    projects = relationship("Project", back_populates="user", lazy="selectin")
    time_entries = relationship("TimeEntry", back_populates="user", lazy="selectin")
    leave_requests = relationship("LeaveRequest", back_populates="user", lazy="selectin")
    notifications = relationship("Notification", back_populates="user", lazy="selectin")
    approval_events = relationship("ApprovalEvent", back_populates="manager", lazy="selectin")
