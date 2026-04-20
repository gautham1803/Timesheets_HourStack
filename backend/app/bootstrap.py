from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine


async def bootstrap_schema(engine: AsyncEngine) -> None:
    """Bring older dev databases forward so new features work immediately."""
    statements = [
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'employee'",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS language VARCHAR(20) DEFAULT 'en'",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS notification_email_enabled BOOLEAN DEFAULT TRUE",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS notification_in_app_enabled BOOLEAN DEFAULT TRUE",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS expected_weekly_hours DOUBLE PRECISION DEFAULT 40",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS contract_details TEXT",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS employment_start_date DATE",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255)",
        "ALTER TABLE projects ADD COLUMN IF NOT EXISTS client VARCHAR(255)",
        "ALTER TABLE projects ADD COLUMN IF NOT EXISTS budget_hours DOUBLE PRECISION",
        "ALTER TABLE projects ADD COLUMN IF NOT EXISTS deadline DATE",
        "ALTER TABLE projects ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active'",
        "ALTER TABLE time_entries ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'draft'",
        "ALTER TABLE time_entries ADD COLUMN IF NOT EXISTS manager_comment TEXT",
        """
        CREATE TABLE IF NOT EXISTS leave_requests (
            id UUID PRIMARY KEY,
            user_id UUID NOT NULL REFERENCES users(id),
            leave_type VARCHAR(30) NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'pending',
            start_date DATE NOT NULL,
            end_date DATE NOT NULL,
            duration_days DOUBLE PRECISION NOT NULL DEFAULT 1,
            comment TEXT,
            manager_comment TEXT,
            created_at TIMESTAMP NOT NULL DEFAULT now()
        )
        """,
        "CREATE INDEX IF NOT EXISTS ix_leave_requests_user_id ON leave_requests(user_id)",
        """
        CREATE TABLE IF NOT EXISTS notifications (
            id UUID PRIMARY KEY,
            user_id UUID NOT NULL REFERENCES users(id),
            type VARCHAR(50) NOT NULL,
            title VARCHAR(255) NOT NULL,
            message TEXT NOT NULL,
            link VARCHAR(255),
            is_read BOOLEAN NOT NULL DEFAULT FALSE,
            created_at TIMESTAMP NOT NULL DEFAULT now()
        )
        """,
        "CREATE INDEX IF NOT EXISTS ix_notifications_user_id ON notifications(user_id)",
        """
        CREATE TABLE IF NOT EXISTS approval_events (
            id UUID PRIMARY KEY,
            entry_id UUID NOT NULL REFERENCES time_entries(id),
            manager_id UUID NOT NULL REFERENCES users(id),
            action VARCHAR(20) NOT NULL,
            comment TEXT,
            created_at TIMESTAMP NOT NULL DEFAULT now()
        )
        """,
        "CREATE INDEX IF NOT EXISTS ix_approval_events_entry_id ON approval_events(entry_id)",
        "CREATE INDEX IF NOT EXISTS ix_approval_events_manager_id ON approval_events(manager_id)",
    ]

    async with engine.begin() as conn:
        for statement in statements:
            await conn.execute(text(statement))
