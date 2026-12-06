# Delivery Roadmap — Konkorshoo

> Phase 2 deliverable. Each phase ends with tests, integration review, documentation, and a check that existing frontend functionality is intact. No phase is shipped unverified.

## Status

| Phase | State |
|---|---|
| 1. Audit | ✅ Done — `docs/AUDIT.md` |
| 2. Architecture / ERD / API | ✅ Done — `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md` |
| 3. Database + Auth | 🟡 DB done (migrations + seed + RLS verified); Auth pending |
| 4. Profiles + academic data | ⏳ |
| 5. Subscriptions + ZarinPal | ⏳ |
| 6. Telegram | ⏳ |
| 7. Student + Admin dashboards | ⏳ |
| 8. Testing / security / deploy | ⏳ |

## Blockers needing your input (to start Phase 3)

1. **Backend path**: confirm **Option A — Supabase** (recommended) or **Option B — NestJS + Prisma**.
2. **Project/credentials** (never shared in chat; place in local `.env` / hosting secrets):
   - Supabase project URL + anon key (+ service role kept server-side), or a VPS/host for NestJS + Postgres.
   - ZarinPal **sandbox** merchant ID (production later).
   - Telegram **bot token** (from @BotFather) + a chosen webhook secret.
   - A domain (for HTTPS + stable callback/webhook URLs). `.github.io` cannot serve the backend.
3. **Confirmed plan economics**: base plan price, premium price, durations, feature lists.

Until #2 exists, payment/Telegram code can be written but **cannot be integration-tested**, and I will not mark them "working".

## Phase 3 — Database + Auth

> **Database: DONE and tested.** Migrations in `supabase/migrations/` (core, billing, messaging/admin, RLS, OTP functions) + `supabase/seed.sql`. Verified with `npm run test:db` (applies all migrations to an in-process PostgreSQL via PGlite; 22/22 checks pass) covering constraints, FKs, uniqueness, RLS isolation, OTP rate-limiting, single-use, attempt lockout, and expiry. **Remaining auth work:** HTTP endpoints + token issuance + code hashing in the app runtime (blocked on backend host/credentials).

- Convert `supabase/schema.sql` into versioned migrations covering the full ERD (`DATABASE.md`).
- Seed `subscription_plans` and `subjects` (idempotent).
- Implement phone + OTP auth (issue/verify with TTL, hashed codes, rate limits, brute-force lockout).
- Enable strict RLS on all tables; add helper to resolve `student_id` from JWT.
- Add auth module on the frontend (login/verify screens matching the existing visual identity; no redesign).
- **Tests**: duplicate OTP request throttled; invalid/expired OTP rejected; unauthorized read blocked; new-user profile auto-created.
- **Exit**: a real user can register/login on staging; JWT session works; RLS verified with tests.

## Phase 4 — Profiles + academic data

> **Shared plan engine: DONE and tested** (`shared/plan-engine.mjs`) — deterministic categorization + weekly-plan generation, 9/9 unit tests via `npm run test:engine`. Remaining work: wire the frontend and the API to this single engine (replace the duplicated client logic and demo numbers).

- Wire wizard (profile, grades, assessment, preferences) to `/me/*` endpoints with save/resume.
- Persist partial progress so closing the browser does not lose data.
- Replace `localStorage` grade/log source with server state (keep optimistic UI).
- **Tests**: interrupted registration resumes; grade upsert dedupes; ownership checks.
- **Exit**: a logged-in student's data persists across devices and is read back from DB.

## Phase 5 — Subscriptions + ZarinPal

- Implement `/payments/request` + `/payments/callback` per `API.md` (server-side price, idempotency, transaction, state machine).
- ZarinPal **sandbox** end-to-end: create → redirect → verify → activate subscription → notification.
- Entitlement checks gate premium features server-side.
- **Tests**: payment success, failure, cancel, **duplicate callback**, wrong-amount rejection, concurrent requests.
- **Exit**: sandbox purchase activates a subscription exactly once; history is correct.

## Phase 6 — Telegram

- Bot webhook with secret validation; `/start <token>` account linking.
- Notifications: registration, payment success, subscription activated, expiry reminder (scheduled), new plan ready.
- Retry + notification logs; frontend shows link status and the channel `https://t.me/konkorshoo`; consultation `tel:09035272709`.
- **Tests**: webhook secret rejected when wrong; delivery failure logs + retries; unlinked user handled.
- **Exit**: a real Telegram user receives registration + payment notifications.

## Phase 7 — Student + Admin dashboards

- Student dashboard bound to real data: profile, academic, assessment, subscription, payments, current + past plans, progress. Loading/empty/success/error states; replace `alert()` with toasts.
- Admin panel: users (search/filter/paginate), profiles, academic, assessments, payments, subscription management (**audited**), plan management, Telegram status, notifications, audit log.
- Support role scoped (no full admin by default).
- **Tests**: pagination/filter correctness; RBAC denials; audit rows written.
- **Exit**: support can view but not perform admin-only mutations; all reads from DB.

## Phase 8 — Testing, security, deployment

- CI: lint + type-check + unit + integration + Playwright E2E on PRs.
- Security pass: OWASP checklist, dependency audit, secret scanning, CSP, rate limits, log hygiene.
- Environments: dev / staging / prod; `.env.example` complete; migrations + backup + **restore drill** documented.
- Production deploy of frontend (Cloudflare Pages / Netlify) + backend (Supabase/host) with HTTPS; custom domain + callback/webhook URLs.
- API documentation published.
- **Exit**: green CI, restore drill passed, sandbox→production switch checklist complete.

## Engineering guardrails (apply to every phase)

- Preserve the existing UI; only usability/technical changes (documented).
- One small, reviewed change set per step; commit on feature branches; never push secrets.
- No mock data in production; no fabricated success responses.
- Migrations only; no manual prod schema edits.
- Every endpoint: validation, auth, rate limit, error envelope, audit where relevant.
- Do not claim a feature works until it is tested in the target environment.
