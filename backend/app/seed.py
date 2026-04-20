"""
Seed data for Tymelytics.
Creates: Manager user, 2 employees (Gautham, Ganesh),
2 projects (Webilent Application, Navasoft Website) with tasks,
and realistic time entries for the last week + this week up to today.
"""
import asyncio
import uuid
from datetime import date, time, timedelta, datetime

from sqlalchemy import select, delete
from app.database import AsyncSessionLocal
from app.models.user import User
from app.models.project import Project
from app.models.task import Task
from app.models.time_entry import TimeEntry

# Dev user subs
MANAGER_SUB = "dev|manager"
GAUTHAM_SUB = "dev|gautham"
GANESH_SUB = "dev|ganesh"


def make_entry(user_id, task_id, entry_date, start_h, start_m, end_h, end_m, note="", status="draft"):
    start = time(start_h, start_m)
    end = time(end_h, end_m)
    dur = (end_h * 60 + end_m) - (start_h * 60 + start_m)
    return TimeEntry(
        id=uuid.uuid4(),
        user_id=user_id,
        task_id=task_id,
        date=entry_date,
        start_time=start,
        end_time=end,
        duration_minutes=dur,
        note=note,
        status=status,
    )


async def seed():
    async with AsyncSessionLocal() as session:
        # Clear all existing data
        print("Clearing old data...")
        await session.execute(delete(TimeEntry))
        await session.execute(delete(Task))
        await session.execute(delete(Project))

        # Remove existing users
        for sub in [MANAGER_SUB, GAUTHAM_SUB, GANESH_SUB, "dev|tymelytics-local-user"]:
            result = await session.execute(select(User).where(User.auth0_sub == sub))
            existing = result.scalar_one_or_none()
            if existing:
                await session.delete(existing)
        await session.flush()

        # ===== CREATE USERS =====
        manager = User(id=uuid.uuid4(), auth0_sub=MANAGER_SUB, display_name="Yashwanth", role="manager", timezone="UTC")
        gautham = User(id=uuid.uuid4(), auth0_sub=GAUTHAM_SUB, display_name="Gautham", role="employee", timezone="UTC")
        ganesh = User(id=uuid.uuid4(), auth0_sub=GANESH_SUB, display_name="Ganesh", role="employee", timezone="UTC")
        session.add_all([manager, gautham, ganesh])
        await session.flush()
        print(f"Users: Manager={manager.id}, Gautham={gautham.id}, Ganesh={ganesh.id}")

        # ===== CREATE PROJECTS =====
        # Gautham's projects
        g_webilent = Project(id=uuid.uuid4(), user_id=gautham.id, name="Webilent Application", description="Full-stack web application development", color="#3b82f6")
        g_navasoft = Project(id=uuid.uuid4(), user_id=gautham.id, name="Navasoft Website", description="Company website redesign and development", color="#16a34a")
        # Ganesh's projects
        n_webilent = Project(id=uuid.uuid4(), user_id=ganesh.id, name="Webilent Application", description="Full-stack web application development", color="#3b82f6")
        n_navasoft = Project(id=uuid.uuid4(), user_id=ganesh.id, name="Navasoft Website", description="Company website redesign and development", color="#16a34a")
        session.add_all([g_webilent, g_navasoft, n_webilent, n_navasoft])
        await session.flush()

        # ===== CREATE TASKS =====
        webilent_tasks = ["Frontend Development", "Backend API", "UI/UX Design", "Testing & QA", "Bug Fixing"]
        navasoft_tasks = ["Homepage Design", "Content Management", "SEO Optimization", "Responsive Layout", "Deployment"]

        # Store task references for entry creation
        g_web_tasks = {}
        g_nav_tasks = {}
        n_web_tasks = {}
        n_nav_tasks = {}

        for tname in webilent_tasks:
            t = Task(id=uuid.uuid4(), project_id=g_webilent.id, name=tname)
            session.add(t)
            g_web_tasks[tname] = t
        for tname in navasoft_tasks:
            t = Task(id=uuid.uuid4(), project_id=g_navasoft.id, name=tname)
            session.add(t)
            g_nav_tasks[tname] = t
        for tname in webilent_tasks:
            t = Task(id=uuid.uuid4(), project_id=n_webilent.id, name=tname)
            session.add(t)
            n_web_tasks[tname] = t
        for tname in navasoft_tasks:
            t = Task(id=uuid.uuid4(), project_id=n_navasoft.id, name=tname)
            session.add(t)
            n_nav_tasks[tname] = t
        await session.flush()

        # ===== CREATE TIME ENTRIES =====
        # Today is April 15, 2026 (Tuesday)
        # Last week: Mon Apr 7 – Fri Apr 11
        # This week: Mon Apr 14 – Tue Apr 15

        mon7 = date(2026, 4, 7)
        tue8 = date(2026, 4, 8)
        wed9 = date(2026, 4, 9)
        thu10 = date(2026, 4, 10)
        fri11 = date(2026, 4, 11)
        mon14 = date(2026, 4, 14)
        tue15 = date(2026, 4, 15)

        entries = []

        # ─── GAUTHAM's entries ────────────────────────────────
        # Last week — approved (manager already reviewed)
        # Mon Apr 7: 8h on Webilent Frontend
        entries.append(make_entry(gautham.id, g_web_tasks["Frontend Development"].id, mon7, 9, 0, 13, 0, "Built login page components", "approved"))
        entries.append(make_entry(gautham.id, g_web_tasks["Frontend Development"].id, mon7, 14, 0, 18, 0, "Dashboard layout and routing", "approved"))

        # Tue Apr 8: 6h Webilent Backend + 2h Navasoft
        entries.append(make_entry(gautham.id, g_web_tasks["Backend API"].id, tue8, 9, 0, 13, 0, "REST API endpoints for projects", "approved"))
        entries.append(make_entry(gautham.id, g_web_tasks["Backend API"].id, tue8, 14, 0, 16, 0, "Database models and migrations", "approved"))
        entries.append(make_entry(gautham.id, g_nav_tasks["Homepage Design"].id, tue8, 16, 0, 18, 0, "Reviewed homepage wireframes", "approved"))

        # Wed Apr 9: 8h on Webilent UI/UX
        entries.append(make_entry(gautham.id, g_web_tasks["UI/UX Design"].id, wed9, 9, 0, 13, 0, "Design system components", "approved"))
        entries.append(make_entry(gautham.id, g_web_tasks["UI/UX Design"].id, wed9, 14, 0, 18, 0, "Responsive breakpoints and testing", "approved"))

        # Thu Apr 10: 4h Webilent Testing + 4h Navasoft Content
        entries.append(make_entry(gautham.id, g_web_tasks["Testing & QA"].id, thu10, 9, 0, 13, 0, "Unit tests for auth module", "approved"))
        entries.append(make_entry(gautham.id, g_nav_tasks["Content Management"].id, thu10, 14, 0, 18, 0, "CMS integration setup", "approved"))

        # Fri Apr 11: 7h Navasoft SEO + Bug fixing
        entries.append(make_entry(gautham.id, g_nav_tasks["SEO Optimization"].id, fri11, 9, 0, 12, 30, "Meta tags and sitemap", "approved"))
        entries.append(make_entry(gautham.id, g_web_tasks["Bug Fixing"].id, fri11, 13, 30, 17, 0, "Fixed 3 critical UI bugs", "approved"))

        # This week — submitted (pending manager review)
        # Mon Apr 14: 8h Webilent Frontend
        entries.append(make_entry(gautham.id, g_web_tasks["Frontend Development"].id, mon14, 9, 0, 13, 0, "Weekly view component refactor", "submitted"))
        entries.append(make_entry(gautham.id, g_web_tasks["Frontend Development"].id, mon14, 14, 0, 18, 0, "Timer mode implementation", "submitted"))

        # Tue Apr 15 (today): 4h so far — draft
        entries.append(make_entry(gautham.id, g_web_tasks["Backend API"].id, tue15, 9, 0, 11, 0, "Manager API endpoints", "draft"))
        entries.append(make_entry(gautham.id, g_nav_tasks["Responsive Layout"].id, tue15, 11, 0, 13, 0, "Mobile layout adjustments", "draft"))

        # ─── GANESH's entries ─────────────────────────────────
        # Last week — mixed statuses
        # Mon Apr 7: 8h Navasoft Homepage
        entries.append(make_entry(ganesh.id, n_nav_tasks["Homepage Design"].id, mon7, 9, 0, 13, 0, "Hero section design", "approved"))
        entries.append(make_entry(ganesh.id, n_nav_tasks["Homepage Design"].id, mon7, 14, 0, 18, 0, "Navigation and footer", "approved"))

        # Tue Apr 8: 6h Webilent + 2h Navasoft
        entries.append(make_entry(ganesh.id, n_web_tasks["Backend API"].id, tue8, 9, 0, 12, 0, "User authentication system", "approved"))
        entries.append(make_entry(ganesh.id, n_web_tasks["Backend API"].id, tue8, 13, 0, 16, 0, "Data validation layer", "approved"))
        entries.append(make_entry(ganesh.id, n_nav_tasks["SEO Optimization"].id, tue8, 16, 0, 18, 0, "Google Analytics integration", "approved"))

        # Wed Apr 9: 7.5h Webilent Frontend + Testing
        entries.append(make_entry(ganesh.id, n_web_tasks["Frontend Development"].id, wed9, 9, 0, 13, 0, "Form components and validation", "approved"))
        entries.append(make_entry(ganesh.id, n_web_tasks["Testing & QA"].id, wed9, 14, 0, 17, 30, "Integration testing setup", "approved"))

        # Thu Apr 10: 8h Navasoft Content + Responsive
        entries.append(make_entry(ganesh.id, n_nav_tasks["Content Management"].id, thu10, 9, 0, 13, 0, "Blog module setup", "approved"))
        entries.append(make_entry(ganesh.id, n_nav_tasks["Responsive Layout"].id, thu10, 14, 0, 18, 0, "Tablet and mobile views", "approved"))

        # Fri Apr 11: 6h Webilent Bug Fixing — rejected, needs fix
        entries.append(make_entry(ganesh.id, n_web_tasks["Bug Fixing"].id, fri11, 9, 0, 12, 0, "Fixed scrolling issues", "rejected"))
        entries.append(make_entry(ganesh.id, n_web_tasks["UI/UX Design"].id, fri11, 13, 0, 16, 0, "Icon set update", "rejected"))
        # Set rejection comments
        for e in entries[-2:]:
            e.manager_comment = "Please add more detail to the task descriptions"

        # This week — submitted
        # Mon Apr 14: 8h Navasoft Deployment prep
        entries.append(make_entry(ganesh.id, n_nav_tasks["Deployment"].id, mon14, 9, 0, 13, 0, "Production server configuration", "submitted"))
        entries.append(make_entry(ganesh.id, n_nav_tasks["Deployment"].id, mon14, 14, 0, 18, 0, "CI/CD pipeline setup", "submitted"))

        # Tue Apr 15 (today): 3h so far — draft
        entries.append(make_entry(ganesh.id, n_web_tasks["Frontend Development"].id, tue15, 9, 0, 12, 0, "Dashboard charts implementation", "draft"))

        session.add_all(entries)
        await session.flush()
        await session.commit()

        print(f"Seed complete: 3 users, 4 projects, 20 tasks, {len(entries)} time entries.")
        print("Entries breakdown:")
        approved = sum(1 for e in entries if e.status == "approved")
        submitted = sum(1 for e in entries if e.status == "submitted")
        draft = sum(1 for e in entries if e.status == "draft")
        rejected = sum(1 for e in entries if e.status == "rejected")
        print(f"  Approved: {approved}, Submitted: {submitted}, Draft: {draft}, Rejected: {rejected}")


if __name__ == "__main__":
    asyncio.run(seed())
else:
    asyncio.run(seed())
