"""Smart Matching Agent node wrapper using deterministic hybrid scoring."""

from __future__ import annotations

from typing import Any

from app.services.matching_service import (
    MIN_PERSIST_SCORE,
    build_match_record,
    is_candidate_pair,
)


def retrieve_opposite_candidates(
    target_report: dict[str, Any], all_reports: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    """Filter opposite-type reports using category and time-window rules."""
    candidates: list[dict[str, Any]] = []
    for candidate in all_reports:
        if target_report["type"] == "lost":
            lost_rep, found_rep = target_report, candidate
        else:
            lost_rep, found_rep = candidate, target_report
        if is_candidate_pair(lost_rep, found_rep):
            candidates.append(candidate)
    return candidates


def rank_candidates(
    target_report: dict[str, Any], candidates: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    """Score and rank candidate pairs, returning qualifying MatchRecord payloads."""
    matches: list[dict[str, Any]] = []
    for candidate in candidates:
        if target_report["type"] == "lost":
            lost_rep, found_rep = target_report, candidate
        else:
            lost_rep, found_rep = candidate, target_report
        record = build_match_record(lost_rep, found_rep)
        if record["totalScore"] >= MIN_PERSIST_SCORE:
            matches.append(record)
    matches.sort(key=lambda m: m["totalScore"], reverse=True)
    return matches
