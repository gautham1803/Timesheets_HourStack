from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.bootstrap import bootstrap_schema
from app.config import settings
from app.database import engine
from app.routers import health, projects, tasks, entries, dashboard, manager, leave, notifications, profile

app = FastAPI(
    title="Tymelytics API",
    description="Weekly Time Tracking API",
    version="1.0.0",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://frontend:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers under /api/v1
app.include_router(health.router, prefix="/api/v1")
app.include_router(projects.router, prefix="/api/v1")
app.include_router(tasks.router, prefix="/api/v1")
app.include_router(entries.router, prefix="/api/v1")
app.include_router(dashboard.router, prefix="/api/v1")
app.include_router(manager.router, prefix="/api/v1")
app.include_router(leave.router, prefix="/api/v1")
app.include_router(notifications.router, prefix="/api/v1")
app.include_router(profile.router, prefix="/api/v1")


@app.on_event("startup")
async def startup_event():
    await bootstrap_schema(engine)


@app.get("/")
async def root():
    return {"app": "Tymelytics", "version": "1.0.0", "docs": "/docs"}
