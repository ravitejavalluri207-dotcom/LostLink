"""LangGraph coordinator orchestrating LostLink's multi-agent report workflow."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from langgraph.graph import END, START, StateGraph

from app.agents.image_agent import analyze_report_image
from app.agents.location_agent import evaluate_location_context
from app.agents.matching_agent import rank_candidates, retrieve_opposite_candidates
from app.agents.notification_agent import dispatch_match_notifications
from app.agents.state import WorkflowState
from app.services.firestore_store import get_store


def _node_validate(state: WorkflowState) -> WorkflowState:
    statuses = dict(state.get("nodeStatuses", {}))
    errors = list(state.get("errors", []))
    report = get_store().get_report(state["reportId"])
    if not report:
        statuses["validate"] = "failed"
        errors.append(f"Report {state['reportId']} not found.")
        return {"nodeStatuses": statuses, "errors": errors, "workflowStatus": "failed"}

    statuses["validate"] = "completed"
    return {"report": report, "nodeStatuses": statuses, "errors": errors}


def _node_image_intelligence(state: WorkflowState) -> WorkflowState:
    if state.get("workflowStatus") == "failed":
        return {}
    statuses = dict(state.get("nodeStatuses", {}))
    errors = list(state.get("errors", []))
    report = state["report"]
    try:
        attrs = analyze_report_image(report)
        updated = get_store().update_report_image_attributes(report["reportId"], attrs)
        statuses["image_intelligence"] = "completed"
        return {
            "report": updated or {**report, "imageAttributes": attrs},
            "imageAttributes": attrs,
            "nodeStatuses": statuses,
        }
    except Exception as exc:
        statuses["image_intelligence"] = "warning"
        errors.append(f"image_intelligence: {exc}")
        return {"nodeStatuses": statuses, "errors": errors}


def _node_smart_matching(state: WorkflowState) -> WorkflowState:
    if state.get("workflowStatus") == "failed":
        return {}
    statuses = dict(state.get("nodeStatuses", {}))
    all_reports = get_store().list_reports()
    candidates = retrieve_opposite_candidates(state["report"], all_reports)
    ranked = rank_candidates(state["report"], candidates)
    statuses["smart_matching"] = "completed"
    return {
        "candidates": candidates,
        "rankedMatches": ranked,
        "nodeStatuses": statuses,
    }


def _node_location_intelligence(state: WorkflowState) -> WorkflowState:
    if state.get("workflowStatus") == "failed":
        return {}
    statuses = dict(state.get("nodeStatuses", {}))
    insights = evaluate_location_context(state["report"], state.get("candidates", []))
    statuses["location_intelligence"] = "completed"
    return {"locationInsights": insights, "nodeStatuses": statuses}


def _node_persist_matches(state: WorkflowState) -> WorkflowState:
    if state.get("workflowStatus") == "failed":
        return {}
    statuses = dict(state.get("nodeStatuses", {}))
    persisted = [get_store().upsert_match(m) for m in state.get("rankedMatches", [])]
    statuses["persist_matches"] = "completed"
    return {"persistedMatches": persisted, "nodeStatuses": statuses}


def _node_notify(state: WorkflowState) -> WorkflowState:
    if state.get("workflowStatus") == "failed":
        return {}
    statuses = dict(state.get("nodeStatuses", {}))
    reports_by_id = {r["reportId"]: r for r in get_store().list_reports()}
    sent_ids = dispatch_match_notifications(
        state.get("persistedMatches", []),
        reports_by_id,
        get_store(),
    )
    statuses["notification"] = "completed"
    return {
        "notificationsSent": sent_ids,
        "nodeStatuses": statuses,
        "workflowStatus": "completed_with_warnings" if state.get("errors") else "completed",
        "completedAt": datetime.now(timezone.utc).isoformat(),
    }


def _build_workflow():
    graph = StateGraph(WorkflowState)
    graph.add_node("validate", _node_validate)
    graph.add_node("image_intelligence", _node_image_intelligence)
    graph.add_node("smart_matching", _node_smart_matching)
    graph.add_node("location_intelligence", _node_location_intelligence)
    graph.add_node("persist_matches", _node_persist_matches)
    graph.add_node("notification", _node_notify)

    graph.add_edge(START, "validate")
    graph.add_edge("validate", "image_intelligence")
    graph.add_edge("image_intelligence", "smart_matching")
    graph.add_edge("smart_matching", "location_intelligence")
    graph.add_edge("location_intelligence", "persist_matches")
    graph.add_edge("persist_matches", "notification")
    graph.add_edge("notification", END)
    return graph.compile()


_compiled_workflow = _build_workflow()


def run_report_workflow(report_id: str) -> dict[str, Any]:
    """Execute the controlled LangGraph workflow for a report and persist run telemetry."""
    run_id = f"run-{uuid.uuid4().hex[:10]}"
    started_at = datetime.now(timezone.utc).isoformat()
    initial_state: WorkflowState = {
        "runId": run_id,
        "reportId": report_id,
        "nodeStatuses": {},
        "errors": [],
        "workflowStatus": "running",
        "startedAt": started_at,
    }
    get_store().save_agent_run(
        {
            "runId": run_id,
            "reportId": report_id,
            "workflowStatus": "running",
            "nodeStatuses": {},
            "errors": [],
            "summary": {},
            "startedAt": started_at,
            "completedAt": None,
        }
    )

    final_state = _compiled_workflow.invoke(initial_state)
    completed_at = final_state.get("completedAt") or datetime.now(timezone.utc).isoformat()
    run_record = {
        "runId": run_id,
        "reportId": report_id,
        "workflowStatus": final_state.get("workflowStatus", "completed"),
        "nodeStatuses": final_state.get("nodeStatuses", {}),
        "errors": final_state.get("errors", []),
        "summary": {
            "imageSource": (final_state.get("imageAttributes") or {}).get("source"),
            "candidatesEvaluated": len(final_state.get("candidates", [])),
            "matchesPersisted": len(final_state.get("persistedMatches", [])),
            "notificationsSent": len(final_state.get("notificationsSent", [])),
            "suggestedSafeHandover": (final_state.get("locationInsights") or {}).get(
                "suggestedSafeHandover"
            ),
        },
        "startedAt": started_at,
        "completedAt": completed_at,
    }
    get_store().save_agent_run(run_record)
    return run_record
