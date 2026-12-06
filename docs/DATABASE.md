# Database Design — Konkorshoo

> Phase 2 deliverable. Target: PostgreSQL. Works for both architecture options (Supabase Postgres or NestJS + Prisma). This supersedes/extends the draft `supabase/schema.sql`.

## Conventions

- Primary keys: `uuid` (`gen_random_uuid()`).
- Timestamps: `created_at`, `updated_at` on all mutable tables (`timestamptz`, default `now()`).
- Money: integer **Toman** (`amount_toman`), never floats.
- Soft delete only where required (`users.deleted_at`); otherwise hard delete with FK cascade.
- Every FK indexed. Unique constraints prevent duplicates.
- Migrations only (no manual prod edits). Backups daily + point-in-time where the plan allows.

## ERD

```mermaid
erDiagram
  USERS ||--o| STUDENT_PROFILES : has
  USERS ||--o| ADMIN_USERS : may_be
  USERS ||--o{ OTP_CODES : requests
  USERS ||--o| TELEGRAM_ACCOUNTS : links
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ AUDIT_LOGS : actor

  STUDENT_PROFILES ||--o{ ACADEMIC_RECORDS : has
  STUDENT_PROFILES ||--o{ GRADES : has
  STUDENT_PROFILES ||--o{ LEARNING_ASSESSMENTS : takes
  STUDENT_PROFILES ||--o| STUDY_PREFERENCES : has
  STUDENT_PROFILES ||--o{ STUDY_PLANS : owns
  STUDENT_PROFILES ||--o{ SUBSCRIPTIONS : holds
  STUDENT_PROFILES ||--o{ PAYMENTS : makes

  SUBJECTS ||--o{ GRADES : referenced_by
  SUBJECTS ||--o{ STUDY_PLAN_ITEMS : referenced_by

  SUBSCRIPTION_PLANS ||--o{ SUBSCRIPTIONS : sold_as
  SUBSCRIPTION_PLANS ||--o{ PAYMENTS : purchased_as

  STUDY_PLANS ||--o{ STUDY_PLAN_ITEMS : contains
```

## Entities

### users
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| phone | text UNIQUE NOT NULL | E.164, e.g. `+98903...` |
| role | enum(`student`,`support`,`admin`) | default `student` |
| status | enum(`active`,`blocked`) | default `active` |
| last_login_at | timestamptz | |
| deleted_at | timestamptz | soft delete / retention |
| created_at, updated_at | timestamptz | |

### otp_codes
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| phone | text NOT NULL | indexed |
| code_hash | text NOT NULL | hashed, never plaintext |
| purpose | enum(`login`,`register`) | |
| expires_at | timestamptz NOT NULL | short TTL (e.g. 2 min) |
| consumed_at | timestamptz | |
| attempts | int default 0 | lockout after N |
| ip | inet | for rate limiting |
| created_at | timestamptz | |

Index: `(phone, created_at desc)`. Unique-ish throttling enforced in service.

### student_profiles
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid UNIQUE FK → users | 1:1 |
| full_name | text | |
| birth_year | int | age gating / minors |
| student_type | enum(`school`,`university`) | |
| gender | enum(`male`,`female`,`unspecified`) | optional |
| theme | text default `orange` | preferred UI/plan theme |
| guardian_consent_at | timestamptz | required if minor |
| created_at, updated_at | timestamptz | |

### academic_records
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| student_id | uuid FK → student_profiles | |
| level | text | `دهم`/`یازدهم`/`دوازدهم` or year |
| field | text | ریاضی/تجربی/انسانی or university field |
| gpa | numeric(4,2) | |
| term | text | e.g. `نوبت اول ۱۴۰۵` |
| created_at | timestamptz | |

### subjects
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| name | text NOT NULL | |
| domain | enum(`school`,`university`) | |
| field | text | nullable |
| UNIQUE(name, domain, field) | | |

### grades
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| student_id | uuid FK | |
| subject_id | uuid FK → subjects | |
| score | numeric(4,2) CHECK 0–20 | |
| term | text | |
| UNIQUE(student_id, subject_id, term) | | prevents duplicates |
| created_at, updated_at | timestamptz | |

### learning_assessments
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| student_id | uuid FK | |
| answers | jsonb NOT NULL | `{q1,q2,q3,q4,...}` |
| result_code | text | derived category |
| created_at | timestamptz | keep history |

### study_preferences
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| student_id | uuid UNIQUE FK | 1:1 |
| focus_time | text | morning/afternoon/night |
| session_length | text | |
| motivation | text | |
| daily_hours | numeric(4,1) | |
| detail_level | enum(`خلاصه`,`متوسط`,`دقیق`) | |
| theme | text | |
| updated_at | timestamptz | |

### study_plans
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| student_id | uuid FK | |
| week_start | date | |
| status | enum(`draft`,`active`,`archived`) | |
| generated_from | jsonb | snapshot of inputs (grades/assessment/prefs) |
| created_at | timestamptz | |

Index: `(student_id, week_start desc)`. Unique `(student_id, week_start)` to avoid duplicate weeks.

### study_plan_items
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| plan_id | uuid FK → study_plans ON DELETE CASCADE | |
| day_of_week | smallint 0–6 | |
| start_time | time | nullable |
| end_time | time | nullable |
| subject_id | uuid FK → subjects | nullable |
| activity_type | enum(`study`,`test`,`review`,`rest`,`mock`,`exam`) | |
| note | text | |

### subscription_plans
| Column | Type | Notes |
|---|---|---|
| plan_code | text PK | `student`, `student_plus` |
| name | text | |
| tier | enum(`plus`,`pro`) | |
| price_toman | int CHECK ≥0 | server is source of truth |
| duration_days | int | |
| features | jsonb | |
| is_active | bool default true | |
| sort_order | int | |

### subscriptions
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| student_id | uuid FK | |
| plan_code | text FK → subscription_plans | |
| status | enum(`pending`,`active`,`expired`,`canceled`) | |
| starts_at, ends_at | timestamptz | |
| created_at, updated_at | timestamptz | |

Partial index on active subscriptions. Entitlement = active where `now() between starts_at and ends_at`.

### payments
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| student_id | uuid FK | |
| plan_code | text FK | |
| amount_toman | int NOT NULL | set from DB price |
| gateway | text default `zarinpal` | |
| authority | text UNIQUE | gateway ref |
| ref_id | text | verify ref |
| status | enum(`created`,`paid`,`verified`,`failed`,`refunded`) | |
| idempotency_key | text UNIQUE | prevents double processing |
| created_at, verified_at | timestamptz | |

Payment history is independent of subscriptions (audit requirement).

### telegram_accounts
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| telegram_user_id | bigint UNIQUE | |
| chat_id | bigint | |
| username | text | |
| status | enum(`pending`,`linked`,`revoked`) | |
| linked_at | timestamptz | |

### notifications
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| channel | enum(`telegram`,`sms`,`email`) | |
| template | text | |
| payload | jsonb | |
| status | enum(`queued`,`sent`,`failed`) | |
| error | text | |
| sent_at, created_at | timestamptz | |

### admin_users
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid UNIQUE FK → users | |
| role | enum(`admin`,`support`) | |
| created_at | timestamptz | |

### audit_logs
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| actor_user_id | uuid FK → users | |
| action | text | e.g. `subscription.activate` |
| entity | text | table name |
| entity_id | uuid | |
| meta | jsonb | before/after, reason |
| ip | inet | |
| created_at | timestamptz | append-only |

## Integrity & security rules

- RLS (Supabase) or service-layer checks (NestJS) enforce: a student reads/writes only their own `student_profiles`, `grades`, `learning_assessments`, `study_preferences`, `study_plans`, `study_plan_items`, `subscriptions`, `payments`, `telegram_accounts`, `notifications`.
- `admin`/`support` access is role-gated; `support` cannot manage plans or full-financial actions by default.
- `subscription_plans` and `subjects` are read-only to students.
- Financial tables (`payments`, `subscriptions`) are written **only** by server functions, never by clients (RLS: select-own; no client insert/update).
- Deleting a user cascades to student data; financial history is retained per policy (anonymize PII, keep aggregate).

## Migration & backup plan

- All schema changes via versioned migrations (`supabase/migrations/*.sql` or Prisma Migrate).
- Seeded plans/subjects via idempotent seed scripts.
- Daily automated backups; documented restore drill in `ROADMAP.md` Phase 8.
