# LostLink API Documentation

## System
- `GET /api/health` — Returns service health, `mode` (`"demo"` or `"live"`), and external credential configuration status.

## Authentication (`/api/auth`)
- `GET /api/auth/me` — Returns current authenticated user profile (`Authorization: Bearer <token>`).
- `POST /api/auth/demo-login` — Demo-mode persona sign-in (disabled when Firebase Auth is configured).
- `POST /api/auth/register` — Registers a new demo user account (`user` or `finder` role).
- `POST /api/auth/login` — Signs in an existing demo account.

## Reports (`/api/reports`)
- `GET /api/reports/categories` — Lists supported item categories.
- `POST /api/reports/lost` — Multipart form submission for lost items (authenticated).
- `POST /api/reports/found` — Multipart form submission for found items with private verification details stored separately from public fields (authenticated).
- `GET /api/reports` — Public-safe listing with optional filters (`type`, `category`, `locationType`, `search`, `mine`). Never exposes `privateDetails` or exact coordinates.
- `GET /api/reports/{report_id}` — Returns full authorised details for owner/admin or public-safe projection otherwise.
- `PATCH /api/reports/{report_id}/status` — Updates report status with ownership and role checks.

## Matches (`/api/matches`)
- `GET /api/matches` — Lists ranked candidate matches accessible to the authenticated user or admin (`reportId` optional filter).
- `POST /api/matches/run` — Runs deterministic baseline matching (`0.35I + 0.25D + 0.15C + 0.15L + 0.10T`) and persists candidate leads.
- `GET /api/matches/{match_id}` — Returns explainable component scores, reasons, and public-safe lost/found summaries.

## Notifications (`/api/notifications`)
- `GET /api/notifications` — Lists notifications for the authenticated user.
- `PATCH /api/notifications/{notification_id}/read` — Marks a notification as read.

## Verification & Handover (`/api/matches/{match_id}`)
- `GET /api/matches/{match_id}/verification` — Returns claimant-safe verification questions, attempt counts, and review status without exposing finder private details.
- `POST /api/matches/{match_id}/verify` — Submits claimant answers (max 3 attempts); routes to `ready_for_approval` or `human_review_required`.
- `POST /api/matches/{match_id}/handover/confirm` — Confirms safe handover and marks match and both reports as `returned` (only after admin approval).

## Agents (`/api/agents`)
- `GET /api/agents/runs` — Lists LangGraph workflow runs visible to the current user or admin.
- `GET /api/agents/runs/{run_id}` — Inspects workflow status, node statuses, and summary for a specific run.

## Administration (`/api/admin`)
- `GET /api/admin/reports` — Moderation queue (requires `org_admin` or `platform_admin`).
- `PATCH /api/admin/reports/{report_id}/moderate` — Updates report review/moderation status.
- `GET /api/admin/verifications` — Verification review queue with private finder details for authorised human review.
- `POST /api/admin/verifications/{verification_id}/decision` — Approves or rejects a verification claim and assigns safe handover location.
