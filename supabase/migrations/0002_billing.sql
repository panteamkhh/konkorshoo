-- 0002_billing.sql — subscription plans, subscriptions, payments
-- Portable PostgreSQL (verified against PGlite/PostgreSQL 16).

create type sub_status as enum ('pending', 'active', 'expired', 'canceled');
create type pay_status as enum ('created', 'paid', 'verified', 'failed', 'refunded');

create table subscription_plans (
  plan_code     text primary key,
  name          text not null,
  tier          text not null,
  price_toman   integer not null check (price_toman >= 0),
  duration_days integer not null check (duration_days > 0),
  features      jsonb not null default '[]'::jsonb,
  is_active     boolean not null default true,
  sort_order    integer not null default 0
);

create table subscriptions (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references student_profiles(id) on delete cascade,
  plan_code   text not null references subscription_plans(plan_code),
  status      sub_status not null default 'pending',
  starts_at   timestamptz,
  ends_at     timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create index idx_subs_student on subscriptions (student_id);
create index idx_subs_active on subscriptions (student_id, ends_at) where status = 'active';
create trigger trg_subs_updated before update on subscriptions
  for each row execute function set_updated_at();

create table payments (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null references student_profiles(id) on delete cascade,
  plan_code       text not null references subscription_plans(plan_code),
  amount_toman    integer not null check (amount_toman >= 0),
  gateway         text not null default 'zarinpal',
  authority       text unique,
  ref_id          text,
  status          pay_status not null default 'created',
  idempotency_key text unique,
  created_at      timestamptz not null default now(),
  verified_at     timestamptz
);
create index idx_payments_student on payments (student_id, created_at desc);
create index idx_payments_authority on payments (authority);
