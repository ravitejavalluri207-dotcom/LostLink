"""Pydantic schemas for private ownership verification and safe handover."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

ReviewStatus = Literal[
    "awaiting_answers",
    "ready_for_approval",
    "human_review_required",
    "approved",
    "rejected",
]


class VerificationQuestionItem(BaseModel):
    questionId: str
    prompt: str
    hint: str | None = None


class VerificationAnswerInput(BaseModel):
    questionId: str
    answer: str = Field(min_length=1, max_length=500)


class VerificationSubmitRequest(BaseModel):
    answers: list[VerificationAnswerInput] = Field(min_length=1, max_length=5)


class VerificationAdminDecision(BaseModel):
    decision: Literal["approved", "rejected"]
    safeHandoverLocation: str | None = Field(default=None, max_length=200)
    reviewNote: str | None = Field(default=None, max_length=400)


class VerificationPublicView(BaseModel):
    verificationId: str
    matchId: str
    claimantUid: str
    questions: list[VerificationQuestionItem]
    attempts: int
    maxAttempts: int
    latestAnswers: list[VerificationAnswerInput] = Field(default_factory=list)
    resultFlags: list[str] = Field(default_factory=list)
    reviewStatus: ReviewStatus
    safeHandoverLocation: str | None = None
    handoverConfirmedBy: list[str] = Field(default_factory=list)
    reviewNote: str | None = None
    createdAt: datetime
    updatedAt: datetime


class VerificationAdminView(VerificationPublicView):
    lostReportTitle: str
    foundReportTitle: str
    foundPrivateDetails: str | None = None
    evaluationSummary: str | None = None
    reviewerUid: str | None = None
