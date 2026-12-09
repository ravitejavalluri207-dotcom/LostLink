"""Pydantic schemas for lost and found reports."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

ReportType = Literal["lost", "found"]
LocationType = Literal["campus", "public"]
ReportStatus = Literal[
    "active",
    "matched_pending",
    "claimed",
    "under_review",
    "approved",
    "returned",
    "closed",
    "flagged",
]

ITEM_CATEGORIES = [
    "Backpack / Bag",
    "Bottle / Tumbler",
    "Electronics",
    "Wallet / Purse",
    "Keys / Access Card",
    "ID / Documents",
    "Eyewear",
    "Clothing / Accessories",
    "Other",
]


class Coordinates(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)


class ReportCreatePayload(BaseModel):
    category: str = Field(min_length=2, max_length=60)
    title: str = Field(min_length=3, max_length=120)
    publicDescription: str = Field(min_length=5, max_length=1000)
    privateDetails: str | None = Field(default=None, max_length=1000)
    locationType: LocationType = "campus"
    organisationId: str | None = Field(default="campus-main", max_length=80)
    venueName: str = Field(min_length=2, max_length=140)
    coordinates: Coordinates | None = None
    occurredAt: datetime


class PublicReportResponse(BaseModel):
    reportId: str
    reporterUid: str
    type: ReportType
    category: str
    title: str
    publicDescription: str
    imageUrls: list[str] = Field(default_factory=list)
    imageAttributes: dict = Field(default_factory=dict)
    locationType: LocationType
    organisationId: str | None = None
    venueName: str
    occurredAt: datetime
    createdAt: datetime
    status: ReportStatus
    hasPrivateVerificationDetails: bool = False


class AuthorisedReportResponse(PublicReportResponse):
    privateDetails: str | None = None
    coordinates: Coordinates | None = None


class ReportStatusUpdate(BaseModel):
    status: ReportStatus
    note: str | None = Field(default=None, max_length=300)
