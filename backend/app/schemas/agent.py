"""Pydantic schemas for LangGraph workflow run tracking."""

from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, Field

WorkflowStatus = Literal["running", "completed", "completed_with_warnings", "failed"]


class AgentRunResponse(BaseModel):
    runId: str
    reportId: str
    workflowStatus: WorkflowStatus
    nodeStatuses: dict[str, str] = Field(default_factory=dict)
    errors: list[str] = Field(default_factory=list)
    summary: dict[str, Any] = Field(default_factory=dict)
    startedAt: datetime
    completedAt: datetime | None = None
