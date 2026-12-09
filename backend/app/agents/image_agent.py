"""Image Intelligence Agent: Gemini vision extraction with deterministic demo fallback."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from app.config import settings
from app.services.storage_service import UPLOADS_DIR

_KNOWN_COLOURS = {
    "black", "navy", "blue", "red", "white", "silver", "grey", "gray",
    "green", "brown", "tan", "pink", "purple", "yellow", "orange", "gold",
}


def _demo_extract_attributes(report: dict[str, Any]) -> dict[str, Any]:
    """Deterministic attribute extraction used when GEMINI_API_KEY is absent."""
    text = f"{report.get('title', '')} {report.get('publicDescription', '')}".lower()
    words = re.findall(r"[a-z0-9]+", text)
    colours = sorted({w for w in words if w in _KNOWN_COLOURS})
    has_image = bool(report.get("imageUrls"))

    visible = []
    for kw in ("backpack", "zipper", "flask", "bottle", "stainless", "leather", "wireless", "headphones", "glasses", "wallet", "keychain"):
        if kw in words:
            visible.append(kw)

    return {
        "source": "demo_deterministic",
        "category": report.get("category", "Other"),
        "colours": colours or ["unspecified"],
        "visibleAttributes": visible or [report.get("category", "item").lower()],
        "ocrText": None,
        "uncertaintyNotes": (
            "Demo mode deterministic extraction from report fields; configure GEMINI_API_KEY for live vision analysis."
            if has_image
            else "No photograph uploaded; attributes inferred from public report text."
        ),
    }


def analyze_report_image(report: dict[str, Any]) -> dict[str, Any]:
    """Extract structured visible attributes using Gemini Vision when configured, else deterministic demo fallback."""
    image_urls = report.get("imageUrls") or []
    if not settings.gemini_api_key or not image_urls:
        return _demo_extract_attributes(report)

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.gemini_api_key)
        first_url = image_urls[0]

        image_bytes: bytes | None = None
        mime_type = "image/jpeg"
        if first_url.startswith("/uploads/"):
            filename = Path(first_url).name
            local_path = UPLOADS_DIR / filename
            if local_path.exists():
                image_bytes = local_path.read_bytes()
                if filename.lower().endswith(".png"):
                    mime_type = "image/png"
                elif filename.lower().endswith(".webp"):
                    mime_type = "image/webp"
        elif first_url.startswith("https://") or first_url.startswith("http://"):
            import httpx

            dl = httpx.get(first_url, timeout=15.0, follow_redirects=True)
            dl.raise_for_status()
            image_bytes = dl.content
            content_type = (dl.headers.get("content-type") or "").split(";")[0].strip().lower()
            if content_type in {"image/png", "image/webp", "image/jpeg"}:
                mime_type = content_type

        if not image_bytes:
            return _demo_extract_attributes(report)

        prompt = (
            "Analyze this lost/found item image. Return ONLY valid JSON with keys: "
            "category (string), colours (list of strings), visibleAttributes (list of concise strings), "
            "ocrText (string or null, only visible brand/label text if clearly legible), "
            "uncertaintyNotes (string). Never guess hidden contents."
        )
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                prompt,
            ],
            config=types.GenerateContentConfig(response_mime_type="application/json"),
        )
        parsed = json.loads(response.text)
        return {
            "source": "gemini_vision",
            "category": parsed.get("category") or report.get("category", "Other"),
            "colours": parsed.get("colours") or [],
            "visibleAttributes": parsed.get("visibleAttributes") or [],
            "ocrText": parsed.get("ocrText"),
            "uncertaintyNotes": parsed.get("uncertaintyNotes") or "",
        }
    except Exception as exc:
        fallback = _demo_extract_attributes(report)
        fallback["uncertaintyNotes"] = f"Gemini fallback ({type(exc).__name__}); deterministic attributes used."
        return fallback
