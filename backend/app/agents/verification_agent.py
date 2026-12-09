"""Ownership Verification Agent: private question generation and conservative answer evaluation."""

from __future__ import annotations

import re
from typing import Any

_STOPWORDS = {
    "the", "and", "with", "that", "this", "from", "have", "has", "was", "were",
    "inside", "under", "near", "around", "about", "there", "their", "your",
    "item", "details", "none", "unknown", "placed", "handed", "desk", "small",
}


def _keywords(text: str) -> set[str]:
    return {
        w
        for w in re.findall(r"[a-z0-9]+", text.lower())
        if len(w) >= 3 and w not in _STOPWORDS
    }


def generate_verification_questions(found_report: dict[str, Any]) -> list[dict[str, str]]:
    """Build private ownership questions WITHOUT revealing any secret answer in the prompt."""
    category = found_report.get("category", "item")
    return [
        {
            "questionId": "q_identifying_marks",
            "prompt": f"Describe any unique identifying mark, tag, charm, engraving, or wear on this {category.lower()}.",
            "hint": "Mention colours, initials, or placement if applicable.",
        },
        {
            "questionId": "q_contents_or_accessories",
            "prompt": "What specific contents, attachments, or accessories (if any) were inside or attached to it?",
            "hint": "If nothing was inside, write 'empty' or 'none'.",
        },
        {
            "questionId": "q_context",
            "prompt": "Confirm the approximate time and exact spot where you last saw it.",
            "hint": "Include floor, room, stage, or gate details.",
        },
    ]


def evaluate_claimant_answers(
    found_report: dict[str, Any],
    lost_report: dict[str, Any],
    answers: list[dict[str, str]],
    attempts_so_far: int,
    max_attempts: int = 3,
) -> dict[str, Any]:
    """Evaluate claimant answers against private finder details.

    Never silently transfers ownership. Returns a review recommendation:
    - 'ready_for_approval' when private keyword evidence strongly aligns
    - 'human_review_required' when uncertain, incomplete, or attempts approach limit
    """
    private_text = found_report.get("privateDetails") or ""
    combined_answer = " ".join(a.get("answer", "") for a in answers)
    answer_tokens = _keywords(combined_answer)
    private_tokens = _keywords(private_text)
    venue_tokens = _keywords(found_report.get("venueName", ""))

    flags: list[str] = []
    if not answer_tokens:
        flags.append("empty_or_minimal_answer")

    if not private_tokens:
        flags.append("no_private_finder_notes_available")
        return {
            "reviewStatus": "human_review_required",
            "resultFlags": flags,
            "evaluationSummary": "Finder did not record private notes; routed to authorised human review.",
        }

    matched_private = sorted(answer_tokens & private_tokens)
    matched_venue = sorted(answer_tokens & venue_tokens)
    recall = len(matched_private) / len(private_tokens)

    if matched_private:
        flags.append(f"matched_private_keywords:{len(matched_private)}")
    else:
        flags.append("no_private_keyword_match")

    if matched_venue:
        flags.append("venue_context_confirmed")

    if attempts_so_far >= max_attempts:
        flags.append("max_attempts_reached")

    # Conservative rule: require >= 2 private keyword hits (or >= 35% recall) AND not exceeding attempts
    if (len(matched_private) >= 2 or recall >= 0.35) and attempts_so_far <= max_attempts:
        return {
            "reviewStatus": "ready_for_approval",
            "resultFlags": flags,
            "evaluationSummary": (
                f"Evidence-assisted match: claimant answers matched {len(matched_private)}/{len(private_tokens)} "
                f"private detail tokens ({', '.join(matched_private[:5])}). Ready for admin approval."
            ),
        }

    flags.append("uncertain_evidence")
    return {
        "reviewStatus": "human_review_required",
        "resultFlags": flags,
        "evaluationSummary": (
            f"Uncertain automated check (matched {len(matched_private)}/{len(private_tokens)} private detail tokens). "
            "Routed to authorised human review."
        ),
    }
