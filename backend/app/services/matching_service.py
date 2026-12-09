"""Deterministic baseline matching engine for lost/found candidate discovery.

Implements the blueprint hybrid scoring hypothesis:
    S = 0.35*I + 0.25*D + 0.15*C + 0.15*L + 0.10*T
where each component is normalised to 0-100.
AI matching / baseline scoring is candidate discovery only — never proof of ownership.
"""

from __future__ import annotations

import re
import uuid
from datetime import datetime, timezone
from typing import Any

from app.utils.geo import haversine_km

WEIGHT_IMAGE = 0.35
WEIGHT_DESCRIPTION = 0.25
WEIGHT_CATEGORY = 0.15
WEIGHT_LOCATION = 0.15
WEIGHT_TIME = 0.10

DEFAULT_TIME_WINDOW_DAYS = 30
MIN_PERSIST_SCORE = 35.0

_STOPWORDS = {
    "the", "and", "for", "with", "near", "from", "around", "that", "this",
    "left", "found", "lost", "item", "was", "were", "have", "has", "into",
    "onto", "outside", "inside", "area", "floor", "table", "bench", "gate",
}

_SYNONYM_GROUPS = [
    {"backpack", "bag", "rucksack", "knapsack", "satchel"},
    {"bottle", "flask", "tumbler", "thermos", "hydroflask"},
    {"navy", "blue", "cobalt", "indigo", "dark-blue"},
    {"laptop", "notebook", "macbook", "computer"},
    {"earbuds", "airpods", "headphones", "earphones"},
    {"wallet", "purse", "cardholder", "billfold"},
    {"keys", "keychain", "keycard", "access", "fob"},
    {"glasses", "eyewear", "sunglasses", "spectacles"},
]

_COMPATIBLE_CATEGORIES = {
    frozenset({"Backpack / Bag", "Wallet / Purse"}),
    frozenset({"Keys / Access Card", "ID / Documents"}),
    frozenset({"Electronics", "Eyewear"}),
}


def _canonical_tokens(text: str) -> set[str]:
    raw_words = re.findall(r"[a-z0-9]+", text.lower())
    tokens: set[str] = set()
    for word in raw_words:
        if len(word) <= 2 or word in _STOPWORDS:
            continue
        mapped = word
        for group in _SYNONYM_GROUPS:
            if word in group:
                mapped = min(group)
                break
        tokens.add(mapped)
    return tokens


def _parse_dt(value: str | datetime) -> datetime:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def score_category(cat_a: str, cat_b: str) -> tuple[float, str]:
    if cat_a == cat_b:
        return 100.0, f"Exact category match ({cat_a})."
    if frozenset({cat_a, cat_b}) in _COMPATIBLE_CATEGORIES:
        return 60.0, f"Compatible categories ({cat_a} / {cat_b})."
    return 0.0, f"Different categories ({cat_a} vs {cat_b})."


def score_description(lost: dict[str, Any], found: dict[str, Any]) -> tuple[float, str]:
    """Compare public title + description only (never privateDetails)."""
    lost_text = f"{lost.get('title', '')} {lost.get('publicDescription', '')}"
    found_text = f"{found.get('title', '')} {found.get('publicDescription', '')}"
    tokens_a = _canonical_tokens(lost_text)
    tokens_b = _canonical_tokens(found_text)

    if not tokens_a or not tokens_b:
        return 0.0, "Insufficient public text to compare descriptions."

    overlap = tokens_a & tokens_b
    union = tokens_a | tokens_b
    jaccard = len(overlap) / len(union)
    containment = len(overlap) / min(len(tokens_a), len(tokens_b))
    # Weighted blend rewards shared descriptive keywords without penalizing length differences
    score = round(min(100.0, (0.45 * jaccard + 0.55 * containment) * 100.0), 2)

    if overlap:
        sample = ", ".join(sorted(overlap)[:5])
        return score, f"Shared descriptive keywords: {sample}."
    return score, "Low keyword overlap between public descriptions."


def score_image_attributes(lost: dict[str, Any], found: dict[str, Any]) -> tuple[float, str]:
    """Score structured image attributes when available (populated in Milestone 5)."""
    attrs_a = lost.get("imageAttributes") or {}
    attrs_b = found.get("imageAttributes") or {}
    if not attrs_a or not attrs_b:
        return 0.0, "Image attributes pending AI extraction (baseline text/location mode)."

    tokens_a = _canonical_tokens(
        " ".join(
            str(v)
            for v in (
                attrs_a.get("category", ""),
                " ".join(attrs_a.get("colours", [])),
                " ".join(attrs_a.get("visibleAttributes", [])),
            )
        )
    )
    tokens_b = _canonical_tokens(
        " ".join(
            str(v)
            for v in (
                attrs_b.get("category", ""),
                " ".join(attrs_b.get("colours", [])),
                " ".join(attrs_b.get("visibleAttributes", [])),
            )
        )
    )
    if not tokens_a or not tokens_b:
        return 0.0, "No comparable visual attributes extracted yet."

    overlap = tokens_a & tokens_b
    score = round(min(100.0, (len(overlap) / min(len(tokens_a), len(tokens_b))) * 100.0), 2)
    return score, f"Visual attribute overlap ({len(overlap)} shared features)."


def score_location(lost: dict[str, Any], found: dict[str, Any]) -> tuple[float, str]:
    """Compare venue/organisation context and distance when coordinates exist."""
    coords_a = lost.get("coordinates")
    coords_b = found.get("coordinates")

    context_bonus = 0.0
    if lost.get("locationType") == found.get("locationType"):
        context_bonus += 25.0
    if (
        lost.get("organisationId")
        and found.get("organisationId")
        and lost.get("organisationId") == found.get("organisationId")
    ):
        context_bonus += 25.0

    venue_tokens_a = _canonical_tokens(lost.get("venueName", ""))
    venue_tokens_b = _canonical_tokens(found.get("venueName", ""))
    venue_overlap = bool(venue_tokens_a & venue_tokens_b)
    if venue_overlap:
        context_bonus += 20.0

    if coords_a and coords_b:
        dist_km = haversine_km(coords_a["lat"], coords_a["lng"], coords_b["lat"], coords_b["lng"])
        if dist_km <= 0.3:
            dist_score = 100.0
        elif dist_km <= 1.0:
            dist_score = 85.0
        elif dist_km <= 3.0:
            dist_score = 65.0
        elif dist_km <= 10.0:
            dist_score = 40.0
        else:
            dist_score = 10.0
        combined = round(min(100.0, 0.7 * dist_score + 0.3 * min(100.0, context_bonus * 1.4)), 2)
        return combined, f"Same {lost.get('locationType', 'area')} context (~{dist_km:.2f} km apart)."

    score = round(min(100.0, context_bonus * 1.5), 2)
    if lost.get("organisationId") == found.get("organisationId"):
        return score, f"Same organisation/venue area ({lost.get('locationType')})."
    return score, "Different location contexts."


def score_time(lost: dict[str, Any], found: dict[str, Any]) -> tuple[float, str]:
    dt_lost = _parse_dt(lost["occurredAt"])
    dt_found = _parse_dt(found["occurredAt"])
    diff_hours = abs((dt_found - dt_lost).total_seconds()) / 3600.0

    if diff_hours <= 6:
        score = 100.0
    elif diff_hours <= 24:
        score = 85.0
    elif diff_hours <= 72:
        score = 65.0
    elif diff_hours <= 168:
        score = 40.0
    elif diff_hours <= 720:
        score = 15.0
    else:
        score = 0.0

    if diff_hours < 24:
        return score, f"Reported within {diff_hours:.1f} hours of each other."
    return score, f"Reported {diff_hours / 24:.1f} days apart."


def compute_pair_match(lost: dict[str, Any], found: dict[str, Any]) -> dict[str, Any]:
    """Compute explainable hybrid score for a lost/found report pair."""
    i_score, i_reason = score_image_attributes(lost, found)
    d_score, d_reason = score_description(lost, found)
    c_score, c_reason = score_category(lost["category"], found["category"])
    l_score, l_reason = score_location(lost, found)
    t_score, t_reason = score_time(lost, found)

    total = round(
        WEIGHT_IMAGE * i_score
        + WEIGHT_DESCRIPTION * d_score
        + WEIGHT_CATEGORY * c_score
        + WEIGHT_LOCATION * l_score
        + WEIGHT_TIME * t_score,
        2,
    )

    if total >= 65.0:
        band = "high"
    elif total >= 40.0:
        band = "medium"
    else:
        band = "low"

    return {
        "componentScores": {
            "imageSimilarity": i_score,
            "descriptionSimilarity": d_score,
            "categoryAgreement": c_score,
            "locationRelevance": l_score,
            "timeRelevance": t_score,
        },
        "totalScore": total,
        "triageBand": band,
        "reasons": [c_reason, d_reason, l_reason, t_reason, i_reason],
    }


def is_candidate_pair(
    lost: dict[str, Any],
    found: dict[str, Any],
    time_window_days: int = DEFAULT_TIME_WINDOW_DAYS,
) -> bool:
    """Deterministic pre-filter before scoring candidates."""
    if lost["type"] != "lost" or found["type"] != "found":
        return False
    if lost["status"] in {"returned", "closed", "flagged"}:
        return False
    if found["status"] in {"returned", "closed", "flagged"}:
        return False

    cat_score, _ = score_category(lost["category"], found["category"])
    if cat_score == 0.0:
        return False

    dt_lost = _parse_dt(lost["occurredAt"])
    dt_found = _parse_dt(found["occurredAt"])
    if abs((dt_found - dt_lost).total_seconds()) > time_window_days * 86400:
        return False

    return True


def build_match_record(lost: dict[str, Any], found: dict[str, Any]) -> dict[str, Any]:
    """Create a persistable MatchRecord dict (contains zero privateDetails)."""
    now_iso = datetime.now(timezone.utc).isoformat()
    scored = compute_pair_match(lost, found)
    return {
        "matchId": f"match-{uuid.uuid4().hex[:10]}",
        "lostReportId": lost["reportId"],
        "foundReportId": found["reportId"],
        "lostReporterUid": lost["reporterUid"],
        "foundReporterUid": found["reporterUid"],
        "organisationId": lost.get("organisationId") or found.get("organisationId"),
        "componentScores": scored["componentScores"],
        "totalScore": scored["totalScore"],
        "triageBand": scored["triageBand"],
        "reasons": scored["reasons"],
        "status": "pending_verification",
        "createdAt": now_iso,
        "updatedAt": now_iso,
    }


def run_matching_for_report(target_report: dict[str, Any], store: Any) -> list[dict[str, Any]]:
    """Evaluate opposite-type candidate reports and persist qualifying matches."""
    all_reports = store.list_reports()
    persisted: list[dict[str, Any]] = []

    for candidate in all_reports:
        if target_report["type"] == "lost":
            lost_rep, found_rep = target_report, candidate
        else:
            lost_rep, found_rep = candidate, target_report

        if not is_candidate_pair(lost_rep, found_rep):
            continue

        match = build_match_record(lost_rep, found_rep)
        if match["totalScore"] < MIN_PERSIST_SCORE:
            continue

        saved = store.upsert_match(match)
        persisted.append(saved)

        if saved["triageBand"] in {"high", "medium"}:
            store.add_notification(
                recipient_uid=lost_rep["reporterUid"],
                event_type="match_candidate_found",
                title="Potential Match Lead Found",
                message=(
                    f"A {saved['triageBand']}-confidence candidate ({saved['totalScore']:.0f}/100) "
                    f"was found for '{lost_rep['title']}'. Complete ownership verification to proceed."
                ),
                related_report_id=lost_rep["reportId"],
                related_match_id=saved["matchId"],
                idempotency_key=f"match-lead:{saved['matchId']}:{lost_rep['reporterUid']}",
            )

    persisted.sort(key=lambda item: item["totalScore"], reverse=True)
    return persisted
