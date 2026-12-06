# Architecture — Konkorshoo

> Phase 2 deliverable. This document records the architecture decision, the system design, and how the existing UI is preserved.

## 1. Constraint: preserve the existing UI

The current frontend is **vanilla HTML/CSS/JS** and its visual identity is approved. Per the brief ("do not migrate the frontend unnecessarily"), the UI markup, tokens, icons, and layout are **kept as-is**. Engineering work replaces the demo data paths with real API calls and adds states, without a visual redesign.

A future optional migration to Next.js is possible but **not required** for production and is explicitly out of scope for the initial build.

## 2. Backend decision (two viable options)

I evaluated the two realistic paths. Both satisfy the brief's functional requirements; they differ in operational cost and migration effort.

### Option A — Managed backend on Supabase  ✅ recommended

- **PostgreSQL** (managed) + **Auth (phone OTP)** + **Storage** + **Edge Functions** (Deno/TypeScript) for payments, Telegram, plan generation.
- **Data access**: Supabase client + strict **Row Level Security**; sensitive operations only in Edge Functions using the service role.
- **Why recommended**: zero server ops; free/cheap tier; the fastest, lowest-risk path for a solo builder with limited backend experience; matches the already-scaffolded `supabase/` work; HTTPS and backups included; scales to thousands of users.
- **Trade-off**: business logic lives partly in SQL/RLS + Edge Functions rather than one central service layer. Mitigated with a domain-based folder structure (a "modular monolith" inside `supabase/functions`).

### Option B — Self-hosted modular monolith (NestJS + Prisma + PostgreSQL)

- **Backend**: NestJS (TypeScript), modular by domain (auth, students, plans, payments, telegram, admin, audit), Prisma ORM over PostgreSQL, Jest + Playwright, deployed on Railway/VPS with HTTPS.
- **Frontend**: unchanged static SPA, calling the REST API.
- **Why consider**: exactly the stack in the brief; single typed service layer; easy to hire for.
- **Trade-off**: you must run and secure a server, database, backups, HTTPS, and CI/CD — significantly more operational work and risk than Option A.

**Recommendation:** ship production on **Option A**, structured so Option B is a clean later extraction if scale demands it. Both use the **same PostgreSQL schema and REST contract** defined in `DATABASE.md` and `API.md`, so the frontend is identical in either case.

## 3. Recommended system diagram (Option A)

```
Browser (existing SPA, unchanged UI)
   │  HTTPS, JWT session
   ▼
Supabase API (PostgREST + Auth)         ← RLS enforces per-user access
   │
   ├─ Postgres (single source of truth)  ← migrations in supabase/migrations/
   │
   ├─ Edge Function: payments/zarinpal   ← create + verify + idempotency (service role)
   │        └── ZarinPal REST API
   │
   ├─ Edge Function: telegram/webhook     ← verify webhook secret, send messages
   │        └── Telegram Bot API
   │
   └─ Edge Function: plans/generate       ← builds study plan (server-side, deterministic)
```

## 4. Modular structure (backend)

Even as a managed backend, code is organized by domain (modular monolith):

- `auth` — OTP issue/verify, sessions, roles
- `profiles` — student profile + academic info
- `assessments` — personality/learning assessment
- `grades` — subjects & grades
- `plans` — study plan generation + history
- `billing` — plans, subscriptions, payments (ZarinPal)
- `telegram` — account linking, notifications, webhook
- `admin` — RBAC-guarded management + audit
- `shared` — validation, error envelope, logging, rate-limit helpers

## 5. Environments

| Env | Purpose | Notes |
|---|---|---|
| Development | Local | Supabase local / `.env.local`, ZarinPal sandbox |
| Staging | Pre-prod | Supabase staging project, ZarinPal sandbox, test Telegram bot |
| Production | Live | Supabase prod, ZarinPal live merchant, real bot, HTTPS, backups |

Secrets live only in hosting/CI secret stores. `.env.example` documents every variable; `.env*` and `assets/js/config.js` are git-ignored.

## 6. Security architecture

- **AuthN/Z**: Supabase Auth (phone OTP) with JWT; roles `student | support | admin`; RLS + server-side role checks. Support role is scoped (no full admin by default).
- **Payments**: server creates request from **server-side price lookup** (never trusts client amount); verifies with ZarinPal on callback; idempotent via `payments.idempotency_key` + unique `authority`; state machine `created → paid → verified → (refunded)`; subscription activated only after `verified`.
- **Input validation**: server-side schema validation (e.g. Zod) on every Edge Function / endpoint; reject unknown fields.
- **OWASP**: parameterized queries (Postgres/Prisma), output-encoding for the SPA (replace `innerHTML` string concat with safe DOM/text nodes), CSRF not applicable to token-based API but keep SameSite + short-lived tokens for cookie use, rate limiting on OTP and payment endpoints.
- **Logging**: structured logs + correlation IDs; **never** log OTPs, tokens, secrets, or card data.
- **Data protection**: minimize PII; no card data stored (gateway handles it); retention + deletion policy; parental consent flow for minors.

## 7. Frontend integration strategy (no visual redesign)

- Keep all markup/tokens/icons. Replace `localStorage` reads and hardcoded demo values with API calls.
- Introduce an `api` module and an `auth` module; keep the view-router and component CSS intact.
- Add: loading skeletons, empty states, inline validation, toast-based success/error (replacing `alert()`), disabled/`aria-busy` states.
- Escape all dynamic content (use `textContent` or a small `el()` helper) to remove the XSS vector.
- Wire `tel:09035272709` consultation and the Telegram channel `https://t.me/konkorshoo` into the existing header/footer without altering layout.

## 8. Non-goals (now)

- No full framework migration, no visual redesign, no microservices, no Kubernetes.
- No real payment activation until ZarinPal merchant + domain exist and sandbox tests pass.
