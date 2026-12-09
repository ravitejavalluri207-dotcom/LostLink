"""FastAPI entry point for LostLink."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api import admin, agents, auth, matches, notifications, reports, verification
from app.config import settings
from app.services.storage_service import UPLOADS_DIR

app = FastAPI(
    title=settings.app_title,
    description=settings.app_description,
    version=settings.app_version,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

try:
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")
except OSError:
    pass

app.include_router(auth.router)
app.include_router(reports.router)
app.include_router(matches.router)
app.include_router(verification.router)
app.include_router(agents.router)
app.include_router(notifications.router)
app.include_router(admin.router)


@app.get("/api/health", tags=["system"])
def health() -> dict:
    """Return service health and external integration mode."""
    return {
        "status": "ok",
        "message": "LostLink API is running",
        "mode": "demo" if settings.is_demo_mode else "live",
        "services": settings.service_status,
    }
