# Technical Audit — Konkorshoo

> Phase 1 deliverable. Inspected on the current working tree (`branch: main`, commit `dbef4cc`), repo `panteamkhh/konkorshoo`, live at https://panteamkhh.github.io/konkorshoo/.

## 1. Current architecture

| Layer | Current state |
|---|---|
| Frontend | Static `index.html` + `assets/css/{tokens,app}.css` + `assets/js/{app,supabase-client,config.example}.js` |
| Frameworks | None. Vanilla HTML/CSS/JavaScript (IIFE), Google Fonts (Vazirmatn), supabase-js v2 via CDN |
| Build tooling | None (no `package.json`, no bundler, no TypeScript) |
| Hosting | GitHub Pages (static, `main` branch → `/`) |
| Backend | **None running.** A scaffolded Supabase `schema.sql` and a Deno `supabase/functions/zarinpal` Edge Function exist but are **not wired** to the frontend |
| Database | No live database. `supabase/schema.sql` is a design draft only |
| Payments | ZarinPal Edge Function stub (Deno); frontend calls it only if `window.db` exists, which it does not in production |
| Telegram | Not implemented |
| Admin | Not implemented |
| Tests / CI | None |

Flow today: single-page app switches between five client-side "views" (home, wizard, result, dashboard, pricing). All state lives in an in-memory object `S` and `localStorage`.

## 2. Existing working functionality

- RTL Persian SPA with the approved visual identity (white / navy / orange, custom SVG icon set, Vazirmatn).
- Five-step assessment wizard: profile, grades (sliders), personality questions, theme + detail level, classes/exams.
- Client-side categorization and weekly-plan generation (deterministic, local).
- Theme picker (6 palettes) applied to plan/dashboard scope.
- Student vs university toggle (countdown replaced by a term card for university).
- Dashboard with study-log entry persisted to `localStorage`, weekly report, sample-question list.
- Pricing UI (two plans) rendered from static markup.
- Countdown to Konkurs (school mode).
- Responsive layout, icon system, design tokens.

## 3. Missing functionality (vs. production brief)

| Area | Status |
|---|---|
| Real authentication (phone + OTP) | Missing |
| Server-side persistence of profile / grades / assessments | Missing (only `localStorage`) |
| Persisted study plans + plan history | Missing |
| Real subscription state & entitlement checks | Missing |
| Verified ZarinPal payments (create/verify/callback/idempotency) | Stub only, not deployed/wired |
| Telegram bot linking + notifications | Missing |
| Admin / support panel + RBAC | Missing |
| API layer / server | Missing |
| Input validation, rate limiting, audit logs | Missing |
| Automated tests, lint, type-check, CI | Missing |
| Loading / empty / error states wired to real data | Missing (uses `alert()` and static demo numbers) |

## 4. Technical debt

- **No build/tooling**: no `package.json`, no lint/format/type-check/test pipeline.
- **Single global script** (`app.js`, IIFE): hard to test/extend; DOM-coupled logic.
- **`localStorage` as source of truth**: not portable, not secure for PII, lost across devices.
- **Demo data hardcoded** in dashboard/plan/report → violates "no mock data in production".
- **Inline handlers + `alert()`** placeholders (e.g. sample download, purchase in demo mode).
- **`innerHTML` string concatenation** for dynamic rows → XSS risk once data is user/DB-sourced.
- **Manual config injection** (`config.example.js` referenced directly in production HTML).
- **Duplicate legacy demos** under `demos/` (dead weight; keep as reference only).
- **No environment separation** (dev / staging / prod) and no deploy pipeline beyond Pages.

## 5. Security risks

- **Client-only payment logic** (`if (!window.db)` demo path). Must never be trusted for real payments.
- **PII in `localStorage`** (study logs, soon academic data) — readable by any script; no encryption/DPA.
- **`innerHTML` with interpolated data** → stored/reflected XSS once real data flows in.
- **Secrets handling**: `service_role` key and ZarinPal merchant ID must stay server-side only. Current `.env.example` documents this correctly; `.gitignore` excludes `.env` and `assets/js/config.js`.
- **Public repo + static host**: fine for frontend, but no backend/database security boundary yet.
- **No rate limiting / OTP controls** (none exist yet), **no CSP**, **no HTTPS policy documented**, **no audit logging**.
- **Minors' data**: many Konkurs students are under 18 → parental consent, data-minimization, and retention policy required.

## 6. Frontend / backend separation requirements

1. Frontend must call a **server API** for all reads/writes of personal and academic data — never trust client state as authoritative.
2. Payments: frontend only initiates; **server** creates, verifies, and activates. Callbacks verified server-side.
3. Auth: server-issued sessions (OTP), not client flags.
4. Telegram: bot token + webhook secret server-side only.
5. Config: only public/base URLs + public anon key reach the browser.
6. Preserve the approved UI; replace `alert()`/demo paths with API-backed states (loading/empty/success/error).

## 7. Recommended implementation roadmap (summary)

Detail in `ROADMAP.md`. Phases: (1) audit ✅, (2) architecture/ERD/API ✅, (3) DB + auth, (4) profiles + academic data, (5) subscriptions + ZarinPal, (6) Telegram, (7) student + admin dashboards, (8) testing/security/deploy.

## 8. Decisions required before Phase 3

1. **Backend path** (see `ARCHITECTURE.md`): managed Supabase vs. self-hosted NestJS + Prisma.
2. **Production host** for the API/database (Supabase / Railway / VPS).
3. **Credentials**: ZarinPal merchant (sandbox first), Telegram bot token, a domain (for HTTPS + callback URL), and a Supabase project (or server).
4. **Payment amounts & plan definitions** confirmed.
