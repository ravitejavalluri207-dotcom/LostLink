"""Image upload service supporting Cloudinary (live) and local uploads (demo)."""

from __future__ import annotations

import os
import uuid
from pathlib import Path
from fastapi import HTTPException, UploadFile, status

from app.config import settings

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB


def _default_uploads_dir() -> Path:
    if os.getenv("VERCEL"):
        return Path("/tmp/lostlink_uploads")
    return Path(__file__).resolve().parents[2] / "uploads"


UPLOADS_DIR = _default_uploads_dir()


async def save_report_image(file: UploadFile) -> str:
    """Validate and persist an uploaded item photo, returning a public URL or local path."""
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is missing a filename.",
        )

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image format '{ext}'. Allowed: jpg, jpeg, png, webp.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image exceeds the 5 MB limit.",
        )

    if settings.service_status["cloudinary"]:
        try:
            import cloudinary
            import cloudinary.uploader

            cloudinary.config(
                cloud_name=settings.cloudinary_cloud_name,
                api_key=settings.cloudinary_api_key,
                api_secret=settings.cloudinary_api_secret,
                secure=True,
            )
            result = cloudinary.uploader.upload(content, folder="lostlink/reports")
            return result["secure_url"]
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Cloudinary upload failed: {exc}",
            ) from exc

    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    target_path = UPLOADS_DIR / safe_name
    target_path.write_bytes(content)
    return f"/uploads/{safe_name}"
