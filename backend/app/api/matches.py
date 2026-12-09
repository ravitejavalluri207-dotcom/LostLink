"""Matching endpoints for candidate discovery and match inspection."""

from __future__ import annotations

from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.reports import to_public_report
from app.schemas.match import MatchDetailResponse, RunMatchingRequest
from app.services.firestore_store import get_store
from app.services.matching_service import run_matching_for_report
from app.utils.auth_deps import get_current_user

router = APIRouter(prefix="/api/matches", tags=["matches"])


def _can_access_match(match: dict[str, Any], user: dict[str, Any]) -> bool:
    uid = user["uid"]
    role = user.get("role")
    if match["lostReporterUid"] == uid or match["foundReporterUid"] == uid:
        return True
    if role == "platform_admin":
        return True
    if role == "org_admin" and match.get("organisationId") in user.get("organisationIds", []):
        return True
    return False


def _enrich_match(match: dict[str, Any]) -> dict[str, Any] | None:
    store = get_store()
    lost_rep = store.get_report(match["lostReportId"])
    found_rep = store.get_report(match["foundReportId"])
    if not lost_rep or not found_rep:
        return None
    return {
        **match,
        "lostReport": to_public_report(lost_rep),
        "foundReport": to_public_report(found_rep),
    }


@router.get("", response_model=list[MatchDetailResponse])
def list_matches(
    reportId: str | None = Query(default=None),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> list[dict[str, Any]]:
    """List ranked candidate matches visible to the current user (or org/platform admin)."""
    matches = get_store().list_matches()
    visible: list[dict[str, Any]] = []

    for match in matches:
        if not _can_access_match(match, current_user):
            continue
        if reportId and match["lostReportId"] != reportId and match["foundReportId"] != reportId:
            continue
        enriched = _enrich_match(match)
        if enriched:
            visible.append(enriched)

    visible.sort(key=lambda item: item["totalScore"], reverse=True)
    return visible


@router.post("/run", response_model=list[MatchDetailResponse])
def run_matching(
    payload: RunMatchingRequest | None = None,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> list[dict[str, Any]]:
    """Run deterministic baseline matching for one report or all active reports owned by user."""
    store = get_store()
    all_reports = store.list_reports()
    target_reports: list[dict[str, Any]] = []

    if payload and payload.reportId:
        rep = store.get_report(payload.reportId)
        if not rep:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")
        role = current_user.get("role")
        is_admin = role == "platform_admin" or (
            role == "org_admin" and rep.get("organisationId") in current_user.get("organisationIds", [])
        )
        if rep["reporterUid"] != current_user["uid"] and not is_admin:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorised for this report.")
        target_reports = [rep]
    else:
        role = current_user.get("role")
        if role in {"org_admin", "platform_admin"}:
            target_reports = [r for r in all_reports if r["status"] == "active"]
        else:
            target_reports = [
                r for r in all_reports if r["reporterUid"] == current_user["uid"] and r["status"] == "active"
            ]

    seen_ids: set[str] = set()
    results: list[dict[str, Any]] = []
    for rep in target_reports:
        for match in run_matching_for_report(rep, store):
            if match["matchId"] in seen_ids:
                continue
            seen_ids.add(match["matchId"])
            enriched = _enrich_match(match)
            if enriched:
                results.append(enriched)

    results.sort(key=lambda item: item["totalScore"], reverse=True)
    return results


@router.get("/{match_id}", response_model=MatchDetailResponse)
def get_match_detail(
    match_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Return full explainable match details for an authorised participant or admin."""
    match = get_store().get_match(match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")
    if not _can_access_match(match, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorised to inspect this match.",
        )
    enriched = _enrich_match(match)
    if not enriched:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Related reports not found.")
    return enriched
