# API Contract — Konkorshoo

> Phase 2 deliverable. This REST contract is backend-agnostic: it maps to Supabase Edge Functions / PostgREST wrappers (Option A) or NestJS controllers (Option B). JSON in/out, UTF-8, RTL-agnostic. Base path `/api`.

## Conventions

- **Auth**: `Authorization: Bearer <JWT>` (Supabase session or NestJS-issued JWT).
- **Roles**: `student` (default), `support`, `admin`.
- **Validation**: all bodies validated server-side (Zod). Reject unknown fields.
- **Errors**: unified envelope:
  ```json
  { "error": { "code": "OTP_EXPIRED", "message": "کد منقضی شده است", "requestId": "..." } }
  ```
  HTTP: 400 validation, 401 unauth, 403 forbidden, 404 not found, 409 conflict, 422 rule violation, 429 rate-limited, 500 internal (no stack traces).
- **Rate limits**: OTP request 3/min & 10/hour per phone/IP; payment 10/min; default 120/min.
- **Idempotency**: `Idempotency-Key` header on `POST /payments/request`.

## Auth

| Method | Path | Auth | Body / Notes |
|---|---|---|---|
| POST | `/auth/otp/request` | public | `{ phone }` → `{ sent: true, cooldownSec }`. Creates hashed, expiring OTP. No OTP in response. |
| POST | `/auth/otp/verify` | public | `{ phone, code }` → `{ token, user, isNew }`. Consumes OTP, issues session. |
| POST | `/auth/logout` | student | invalidate session. |
| GET | `/auth/me` | student | `{ user: {id, phone, role}, profile? }` |

## Profile & academic

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/me/profile` | student | profile or `null`. |
| PUT | `/me/profile` | student | `{ fullName, birthYear, studentType, gender?, theme? }` (upsert). |
| GET | `/me/academic` | student | academic record + grades. |
| PUT | `/me/academic` | student | `{ level, field, gpa, term }` (upsert). |
| GET | `/subjects?domain=&field=` | student | catalog. |

## Grades

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/me/grades` | student | list. |
| PUT | `/me/grades` | student | `{ term, grades:[{subjectId, score}] }` — transactional upsert; unique per (subject, term). |

## Assessment & preferences

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/me/assessments` | student | `{ answers:{q1..q4} }` → `{ id, resultCode }`. Keeps history. |
| GET | `/me/assessments/latest` | student | latest + derived category. |
| GET | `/me/preferences` | student | |
| PUT | `/me/preferences` | student | `{ focusTime, sessionLength, motivation, dailyHours, detailLevel, theme }` (upsert). |

## Study plans

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/me/plans/generate` | student | server builds plan from grades+assessment+prefs; `{ weekStart? }` → `{ planId }`. |
| GET | `/me/plans` | student | paginated history. |
| GET | `/me/plans/:id` | student (owner) | plan + items. |
| PATCH | `/me/plans/:id` | student (owner) | `{ status }` (activate/archive). |

## Billing (plans / subscriptions / payments)

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/plans` | public | active subscription plans. |
| GET | `/me/subscription` | student | current active subscription or `null`. |
| GET | `/me/payments` | student | own payment history (paginated). |
| POST | `/payments/request` | student | `{ planCode }` + `Idempotency-Key`. Server looks up **price from DB**, creates payment `created`, calls ZarinPal, returns `{ paymentUrl, paymentId }`. |
| GET | `/payments/callback` | gateway | `?Authority=&Status=&paymentId=`. Verifies with ZarinPal, marks `verified`, activates subscription in a transaction, triggers notification, redirects to `/?payment=success\|failed`. Idempotent on `authority`. |

**State machine:** `payments.status = created → paid → verified` (`failed`, `refunded` branches). Subscription becomes `active` only after `verified`. Duplicate callbacks return the same result without double-activating.

## Telegram

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/telegram/link` | student | returns one-time link / deep link to bot; binds `user_id`. |
| POST | `/telegram/webhook` | secret | Telegram → server. Validates `X-Telegram-Bot-Api-Secret-Token`; handles `/start <token>` to link, then events. |
| GET | `/me/telegram` | student | link status. |
| DELETE | `/me/telegram` | student | revoke link. |

Delivered notifications: registration, payment success, subscription activated, expiry reminders (scheduled), new plan ready.

## Admin / support (role-gated)

| Method | Path | Role | Notes |
|---|---|---|---|
| GET | `/admin/users?q=&type=&page=` | admin, support | paginated search/filter. |
| GET | `/admin/users/:id` | admin, support | full profile (audited view). |
| GET | `/admin/payments?status=&page=` | admin | payment history. |
| GET | `/admin/subscriptions?page=` | admin, support | |
| PATCH | `/admin/subscriptions/:id` | **admin** | `{ status, reason }` — audited activation/deactivation. |
| GET | `/admin/plans` | support | |
| POST | `/admin/plans` | **admin** | create plan. |
| PATCH | `/admin/plans/:code` | **admin** | update price/features/active. |
| GET | `/admin/audit-logs?page=` | **admin** | append-only log. |
| POST | `/admin/notifications` | admin, support | `{ userId, template, payload }` → queue. |

Every admin mutation writes an `audit_logs` row (actor, action, entity, before/after, reason).

## Security notes per contract

- Student endpoints resolve `student_id` from the JWT — never from the request body.
- `payments/*` writes are server-only; clients cannot set amount or status.
- Admin list endpoints return minimized fields; sensitive data access is audited.
- All list endpoints support `page`, `pageSize` (max 100) and return `{ items, total, page }`.
