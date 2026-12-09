"""Agent workflow inspection endpoints."""

from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.schemas.agent import AgentRunResponse
from app.services.firestore_store import get_store
from app.utils.auth_deps import get_current_user

router = APIRouter(prefix="/api/agents", tags=["agents"])


def _can_view_run(run: dict[str, Any], user: dict[str, Any]) -> bool:
    report = get_store().get_report(run["reportId"])
    if not report:
        return user.get("role") == "platform_admin"
    if report["reporterUid"] == user["uid"]:
        return True
    role = user.get("role")
    if role == "platform_admin":
        return True
    if role == "org_admin" and report.get("organisationId") in user.get("organisationIds", []):
        return True
    return False


@router.get("/runs", response_model=list[AgentRunResponse])
def list_agent_runs(
    reportId: str | None = Query(default=None),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> list[dict[str, Any]]:
    """List LangGraph workflow runs visible to the current user or administrator."""
    runs = get_store().list_agent_runs(report_id=reportId)
    return [run for run in runs if _can_view_run(run, current_user)]


@router.get("/runs/{run_id}", response_model=AgentRunResponse)
def get_agent_run(
    run_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Inspect a specific LangGraph workflow run."""
    run = get_store().get_agent_run(run_id)
    if not run:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow run not found.")
    if not _can_view_run(run, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorised to inspect this workflow run.",
        )
    return run
