"""Shared Firebase Admin SDK initialization helper."""

from __future__ import annotations

import json
from typing import Any

from app.config import settings


def get_firebase_admin_app():
    """Initialize and return the Firebase Admin app from env JSON or file path."""
    import firebase_admin
    from firebase_admin import credentials

    if firebase_admin._apps:
        return firebase_admin.get_app()

    if settings.firebase_service_account_json:
        info: dict[str, Any] = json.loads(settings.firebase_service_account_json)
        cred = credentials.Certificate(info)
    elif settings.firebase_service_account_path:
        cred = credentials.Certificate(settings.firebase_service_account_path)
    else:
        raise RuntimeError("No Firebase service-account JSON or path configured.")

    return firebase_admin.initialize_app(cred, {"projectId": settings.firebase_project_id})
