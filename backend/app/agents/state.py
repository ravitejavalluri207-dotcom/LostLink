"""Typed LangGraph workflow state shared across LostLink agent nodes."""

from __future__ import annotations

from typing import Any, TypedDict


class WorkflowState(TypedDict, total=False):
    runId: str
    reportId: str
    report: dict[str, Any]
    imageAttributes: dict[str, Any]
    candidates: list[dict[str, Any]]
    rankedMatches: list[dict[str, Any]]
    locationInsights: dict[str, Any]
    persistedMatches: list[dict[str, Any]]
    notificationsSent: list[str]
    nodeStatuses: dict[str, str]
    errors: list[str]
    workflowStatus: str
    startedAt: str
    completedAt: str
