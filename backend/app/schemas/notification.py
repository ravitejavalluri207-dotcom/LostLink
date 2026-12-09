"""Pydantic schemas for notifications."""

from datetime import datetime
from pydantic import BaseModel


class NotificationItem(BaseModel):
    notificationId: str
    recipientUid: str
    eventType: str
    title: str
    message: str
    relatedReportId: str | None = None
    relatedMatchId: str | None = None
    readAt: datetime | None = None
    deliveryStatus: str = "delivered"
    createdAt: datetime
