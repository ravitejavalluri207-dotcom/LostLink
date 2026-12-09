# LostLink Multi-Agent Workflow

Implemented in `backend/app/agents/coordinator.py` using LangGraph `StateGraph(WorkflowState)`:

1. `validate` — Loads and validates the target report from persistence.
2. `image_intelligence` — Uses Gemini Vision (`gemini-2.5-flash`) when `GEMINI_API_KEY` and an uploaded image are present; falls back to clearly labelled `demo_deterministic` extraction in local demo mode.
3. `smart_matching` — Filters opposite-type active reports by category/time window and scores candidate pairs via `0.35I + 0.25D + 0.15C + 0.15L + 0.10T`.
4. `location_intelligence` — Evaluates campus/public context, distances (`haversine_km`), and suggests an authorised safe handover location.
5. `persist_matches` — Upserts candidate leads without duplicating `(lostReportId, foundReportId)` pairs.
6. `notification` — Dispatches idempotent in-app notifications for high/medium leads.

Workflow run telemetry (`runId`, `workflowStatus`, `nodeStatuses`, `errors`, `summary`) is persisted and inspectable via `GET /api/agents/runs` and `GET /api/agents/runs/{run_id}`.

## Ownership Verification & Recovery
- Match candidates never transfer ownership automatically.
- Claimants answer private questions (`POST /api/matches/{match_id}/verify`, max 3 attempts) without exposing finder private notes.
- Cases route to `ready_for_approval` or `human_review_required` for authorised admin review (`POST /api/admin/verifications/{verification_id}/decision`).
- Only after admin approval can a party confirm safe handover (`POST /api/matches/{match_id}/handover/confirm`) to mark the match and reports `returned`.
