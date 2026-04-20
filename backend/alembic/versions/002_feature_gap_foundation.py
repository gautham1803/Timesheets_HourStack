"""Feature gap foundation schema

Revision ID: 002_feature_gap_foundation
Revises: 001_initial
Create Date: 2026-04-16
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID


revision: str = "002_feature_gap_foundation"
down_revision: Union[str, None] = "001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("role", sa.String(length=50), nullable=True, server_default="employee"))
    op.add_column("users", sa.Column("language", sa.String(length=20), nullable=True, server_default="en"))
    op.add_column("users", sa.Column("avatar_url", sa.Text(), nullable=True))
    op.add_column("users", sa.Column("is_active", sa.Boolean(), nullable=True, server_default=sa.text("true")))
    op.add_column("users", sa.Column("notification_email_enabled", sa.Boolean(), nullable=True, server_default=sa.text("true")))
    op.add_column("users", sa.Column("notification_in_app_enabled", sa.Boolean(), nullable=True, server_default=sa.text("true")))
    op.add_column("users", sa.Column("expected_weekly_hours", sa.Float(), nullable=True, server_default="40"))
    op.add_column("users", sa.Column("contract_details", sa.Text(), nullable=True))
    op.add_column("users", sa.Column("employment_start_date", sa.Date(), nullable=True))
    op.add_column("users", sa.Column("password_hash", sa.String(length=255), nullable=True))

    op.add_column("projects", sa.Column("client", sa.String(length=255), nullable=True))
    op.add_column("projects", sa.Column("budget_hours", sa.Float(), nullable=True))
    op.add_column("projects", sa.Column("deadline", sa.Date(), nullable=True))
    op.add_column("projects", sa.Column("status", sa.String(length=20), nullable=True, server_default="active"))

    op.add_column("time_entries", sa.Column("status", sa.String(length=20), nullable=True, server_default="draft"))
    op.add_column("time_entries", sa.Column("manager_comment", sa.Text(), nullable=True))

    op.create_table(
        "leave_requests",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("leave_type", sa.String(length=30), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="pending"),
        sa.Column("start_date", sa.Date(), nullable=False),
        sa.Column("end_date", sa.Date(), nullable=False),
        sa.Column("duration_days", sa.Float(), nullable=False, server_default="1"),
        sa.Column("comment", sa.Text(), nullable=True),
        sa.Column("manager_comment", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("now()")),
    )
    op.create_index("ix_leave_requests_user_id", "leave_requests", ["user_id"])

    op.create_table(
        "notifications",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("type", sa.String(length=50), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("link", sa.String(length=255), nullable=True),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("now()")),
    )
    op.create_index("ix_notifications_user_id", "notifications", ["user_id"])

    op.create_table(
        "approval_events",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("entry_id", UUID(as_uuid=True), sa.ForeignKey("time_entries.id"), nullable=False),
        sa.Column("manager_id", UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("action", sa.String(length=20), nullable=False),
        sa.Column("comment", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("now()")),
    )
    op.create_index("ix_approval_events_entry_id", "approval_events", ["entry_id"])
    op.create_index("ix_approval_events_manager_id", "approval_events", ["manager_id"])


def downgrade() -> None:
    op.drop_index("ix_approval_events_manager_id", table_name="approval_events")
    op.drop_index("ix_approval_events_entry_id", table_name="approval_events")
    op.drop_table("approval_events")
    op.drop_index("ix_notifications_user_id", table_name="notifications")
    op.drop_table("notifications")
    op.drop_index("ix_leave_requests_user_id", table_name="leave_requests")
    op.drop_table("leave_requests")
    op.drop_column("time_entries", "manager_comment")
    op.drop_column("time_entries", "status")
    op.drop_column("projects", "status")
    op.drop_column("projects", "deadline")
    op.drop_column("projects", "budget_hours")
    op.drop_column("projects", "client")
    op.drop_column("users", "password_hash")
    op.drop_column("users", "employment_start_date")
    op.drop_column("users", "contract_details")
    op.drop_column("users", "expected_weekly_hours")
    op.drop_column("users", "notification_in_app_enabled")
    op.drop_column("users", "notification_email_enabled")
    op.drop_column("users", "is_active")
    op.drop_column("users", "avatar_url")
    op.drop_column("users", "language")
    op.drop_column("users", "role")
