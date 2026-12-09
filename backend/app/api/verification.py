"""Private ownership verification and safe handover confirmation endpoints."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status

from app.agents.location_agent import suggest_safe_handover_location
from app.agents.verification_agent import (
    evaluate_claimant_answers,
    generate_verification_questions,
)
from app.schemas.verification import VerificationPublicView, VerificationSubmitRequest
from app.services.firestore_store import get_store
from app.utils.auth_deps import get_current_user

router = APIRouter(prefix="/api/matches", tags=["verification"])

MAX_VERIFICATION_ATTEMPTS = 3


def _to_public_view(record: dict[str, Any]) -> dict[str, Any]:
    return {
        "verificationId": record["verificationId"],
        "matchId": record["matchId"],
        "claimantUid": record["claimantUid"],
        "questions": record["questions"],
        "attempts": record["attempts"],
        "maxAttempts": record["maxAttempts"],
        "latestAnswers": record.get("latestAnswers", []),
        "resultFlags": record.get("resultFlags", []),
        "reviewStatus": record["reviewStatus"],
        "safeHandoverLocation": record.get("safeHandoverLocation"),
        "handoverConfirmedBy": record.get("handoverConfirmedBy", []),
        "reviewNote": record.get("reviewNote"),
        "createdAt": record["createdAt"],
        "updatedAt": record["updatedAt"],
    }


def _get_or_create_verification(match: dict[str, Any]) -> dict[str, Any]:
    store = get_store()
    existing = store.get_verification_by_match(match["matchId"])
    if existing:
        return existing

    found_rep = store.get_report(match["foundReportId"])
    if not found_rep:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Found report missing.")

    now_iso = datetime.now(timezone.utc).isoformat()
    record = {
        "verificationId": f"ver-{uuid.uuid4().hex[:10]}",
        "matchId": match["matchId"],
        "claimantUid": match["lostReporterUid"],
        "organisationId": match.get("organisationId"),
        "questions": generate_verification_questions(found_rep),
        "attempts": 0,
        "maxAttempts": MAX_VERIFICATION_ATTEMPTS,
        "latestAnswers": [],
        "resultFlags": [],
        "reviewStatus": "awaiting_answers",
        "evaluationSummary": None,
        "reviewerUid": None,
        "reviewNote": None,
        "safeHandoverLocation": suggest_safe_handover_location(
            found_rep.get("organisationId"), found_rep.get("locationType", "campus")
        ),
        "handoverConfirmedBy": [],
        "createdAt": now_iso,
        "updatedAt": now_iso,
    }
    return store.upsert_verification(record)


def _assert_match_participant_or_admin(match: dict[str, Any], user: dict[str, Any]) -> None:
    uid = user["uid"]
    role = user.get("role")
    is_participant = uid in {match["lostReporterUid"], match["foundReporterUid"]}
    is_admin = role == "platform_admin" or (
        role == "org_admin" and match.get("organisationId") in user.get("organisationIds", [])
    )
    if not (is_participant or is_admin):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorised to access this verification case.",
        )


@router.get("/{match_id}/verification", response_model=VerificationPublicView)
def get_match_verification(
    match_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Fetch private verification questions and status (without exposing finder answers)."""
    match = get_store().get_match(match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")
    _assert_match_participant_or_admin(match, current_user)
    record = _get_or_create_verification(match)
    return _to_public_view(record)


@router.post("/{match_id}/verify", response_model=VerificationPublicView)
def submit_verification_answers(
    match_id: str,
    payload: VerificationSubmitRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Submit claimant answers for private ownership verification."""
    store = get_store()
    match = store.get_match(match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    if match["lostReporterUid"] != current_user["uid"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the lost-item claimant may submit ownership verification answers.",
        )

    record = _get_or_create_verification(match)
    if record["reviewStatus"] in {"approved", "rejected"}:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Verification is already finalised ({record['reviewStatus']}).",
        )
    if record["attempts"] >= record["maxAttempts"]:
        record["reviewStatus"] = "human_review_required"
        if "max_attempts_reached" not in record["resultFlags"]:
            record["resultFlags"].append("max_attempts_reached")
        record["updatedAt"] = datetime.now(timezone.utc).isoformat()
        store.upsert_verification(record)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Maximum verification attempts reached. This case has been routed to authorised human review.",
        )

    lost_rep = store.get_report(match["lostReportId"])
    found_rep = store.get_report(match["foundReportId"])
    if not lost_rep or not found_rep:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Related reports not found.")

    next_attempts = record["attempts"] + 1
    answers_dicts = [a.model_dump() for a in payload.answers]
    eval_result = evaluate_claimant_answers(
        found_report=found_rep,
        lost_report=lost_rep,
        answers=answers_dicts,
        attempts_so_far=next_attempts,
        max_attempts=record["maxAttempts"],
    )

    record["attempts"] = next_attempts
    record["latestAnswers"] = answers_dicts
    record["resultFlags"] = eval_result["resultFlags"]
    record["reviewStatus"] = eval_result["reviewStatus"]
    record["evaluationSummary"] = eval_result["evaluationSummary"]
    record["updatedAt"] = datetime.now(timezone.utc).isoformat()
    store.upsert_verification(record)

    # Move match to under_review / verification_submitted — NEVER silently approve or transfer ownership
    next_match_status = (
        "under_review"
        if eval_result["reviewStatus"] == "human_review_required"
        else "verification_submitted"
    )
    store.update_match_status(match_id, next_match_status)

    store.add_notification(
        recipient_uid=current_user["uid"],
        event_type="verification_submitted",
        title="Verification Submitted for Review",
        message=(
            f"Your ownership answers for '{lost_rep['title']}' were recorded "
            f"({eval_result['reviewStatus'].replace('_', ' ')}). An authorised reviewer will confirm before handover."
        ),
        related_report_id=lost_rep["reportId"],
        related_match_id=match_id,
    )
    return _to_public_view(record)


@router.post("/{match_id}/handover/confirm", response_model=VerificationPublicView)
def confirm_handover(
    match_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Confirm safe handover and mark the match and reports as returned (only after approval)."""
    store = get_store()
    match = store.get_match(match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")
    _assert_match_participant_or_admin(match, current_user)

    record = store.get_verification_by_match(match_id)
    if not record or record["reviewStatus"] != "approved":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Handover can only be confirmed after authorised administrator approval.",
        )

    confirmed = list(record.get("handoverConfirmedBy", []))
    if current_user["uid"] not in confirmed:
        confirmed.append(current_user["uid"])
    record["handoverConfirmedBy"] = confirmed
    record["updatedAt"] = datetime.now(timezone.utc).isoformat()
    store.upsert_verification(record)

    store.update_match_status(match_id, "returned")
    store.update_report_status(match["lostReportId"], "returned")
    store.update_report_status(match["foundReportId"], "returned")

    for uid in {match["lostReporterUid"], match["foundReporterUid"]}:
        store.add_notification(
            recipient_uid=uid,
            event_type="item_returned",
            title="Item Recovery Completed",
            message=f"Handover for match {match_id} has been confirmed and marked as returned.",
            related_match_id=match_id,
            idempotency_key=f"returned:{match_id}:{uid}",
        )

    return _to_public_view(record)
