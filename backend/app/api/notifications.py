"""Notification endpoints for authenticated users."""

from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status

from app.schemas.notification import NotificationItem
from app.services.firestore_store import get_store
from app.utils.auth_deps import get_current_user

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.get("", response_model=list[NotificationItem])
def list_notifications(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> list[dict[str, Any]]:
    """List notifications belonging to the authenticated user."""
    return get_store().list_notifications(current_user["uid"])


@router.patch("/{notification_id}/read", response_model=NotificationItem)
def mark_read(
    notification_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Mark one of the current user's notifications as read."""
    updated = get_store().mark_notification_read(notification_id, current_user["uid"])
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )
    return updated
