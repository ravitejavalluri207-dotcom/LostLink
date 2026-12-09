"""Pydantic schemas for candidate matches and explainable scoring."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

from app.schemas.report import PublicReportResponse

MatchStatus = Literal[
    "pending_verification",
    "verification_submitted",
    "under_review",
    "approved",
    "rejected",
    "returned",
    "closed",
]

TriageBand = Literal["high", "medium", "low"]


class ComponentScores(BaseModel):
    imageSimilarity: float = Field(ge=0, le=100)
    descriptionSimilarity: float = Field(ge=0, le=100)
    categoryAgreement: float = Field(ge=0, le=100)
    locationRelevance: float = Field(ge=0, le=100)
    timeRelevance: float = Field(ge=0, le=100)


class MatchRecord(BaseModel):
    matchId: str
    lostReportId: str
    foundReportId: str
    lostReporterUid: str
    foundReporterUid: str
    organisationId: str | None = None
    componentScores: ComponentScores
    totalScore: float = Field(ge=0, le=100)
    triageBand: TriageBand
    reasons: list[str] = Field(default_factory=list)
    status: MatchStatus = "pending_verification"
    createdAt: datetime
    updatedAt: datetime


class MatchDetailResponse(MatchRecord):
    lostReport: PublicReportResponse
    foundReport: PublicReportResponse


class RunMatchingRequest(BaseModel):
    reportId: str | None = None
