-- Schema for the study-planner platform (school students + university students)
-- Run in Supabase SQL editor. Idempotent where practical.

create extension if not exists "pgcrypto";

-- ---------- Enums ----------
do $$ begin
  create type learner_kind as enum ('school', 'university');
exception when duplicate_object then null; end $$;

do $$ begin
  create type plan_tier as enum ('free', 'plus', 'pro');
exception when duplicate_object then null; end $$;

do $$ begin
  create type sub_status as enum ('pending', 'active', 'expired', 'canceled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('created', 'paid', 'failed', 'verified', 'refunded');
exception when duplicate_object then null; end $$;

-- ---------- Plans (products) ----------
create table if not exists plans (
  code        text primary key,
  name        text not null,
  tier        plan_tier not null,
  price_toman integer not null check (price_toman >= 0),
  duration_days integer not null,
  features    jsonb not null default '[]'::jsonb,
  is_active   boolean not null default true,
  sort_order  integer not null default 0
);

insert into plans (code, name, tier, price_toman, duration_days, features, sort_order) values
  ('student', 'دانشآموزی', 'plus', 99000, 30,
   '["برنامه هفتگی کامل","تحلیل ریزنمرات","نمونهسوال هفتگی","گزارش عملکرد"]'::jsonb, 1),
  ('student_plus', 'دانشآموزی ویژه', 'pro', 179000, 30,
   '["همه امکانات پلن پایه","مشاور شخصی و بازخورد هفتگی","تمهای اختصاصی","اولویت پشتیبانی"]'::jsonb, 2)
on conflict (code) do update set
  name = excluded.name, tier = excluded.tier, price_toman = excluded.price_toman,
  duration_days = excluded.duration_days, features = excluded.features, sort_order = excluded.sort_order;

-- ---------- Profile (1-1 with auth user) ----------
create table if not exists profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  birth_year  integer,
  gender      text check (gender in ('male', 'female', 'unspecified')),
  theme       text not null default 'lavender',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- Learner (academic/book profile of the user) ----------
create table if not exists learners (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null references profiles(id) on delete cascade,
  kind         learner_kind not null,
  field        text,
  grade        integer,
  university_year integer,
  target       text,
  daily_hours  numeric(4,1),
  created_at   timestamptz not null default now(),
  unique (profile_id, kind)
);

-- ---------- Subjects catalog ----------
create table if not exists subjects (
  id     uuid primary key default gen_random_uuid(),
  name   text not null,
  kind   learner_kind not null,
  field  text,
  unique (name, kind, field)
);

-- ---------- Grades ----------
create table if not exists grades (
  id          uuid primary key default gen_random_uuid(),
  learner_id  uuid not null references learners(id) on delete cascade,
  subject_name text not null,
  score       numeric(4,2) not null check (score >= 0 and score <= 20),
  term        text,
  created_at  timestamptz not null default now()
);
create index if not exists idx_grades_learner on grades(learner_id);

-- ---------- Personality / assessment answers ----------
create table if not exists assessments (
  id          uuid primary key default gen_random_uuid(),
  learner_id  uuid not null references learners(id) on delete cascade,
  answers     jsonb not null default '{}'::jsonb,
  result_code text,
  created_at  timestamptz not null default now()
);
create index if not exists idx_assessments_learner on assessments(learner_id);

-- ---------- Daily study logs ----------
create table if not exists study_logs (
  id          uuid primary key default gen_random_uuid(),
  learner_id  uuid not null references learners(id) on delete cascade,
  log_date    date not null default current_date,
  hours       numeric(4,1) not null default 0 check (hours >= 0),
  tests       integer not null default 0 check (tests >= 0),
  mood        text,
  note        text,
  created_at  timestamptz not null default now()
);
create index if not exists idx_logs_learner_date on study_logs(learner_id, log_date desc);

-- ---------- Subscriptions ----------
create table if not exists subscriptions (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references profiles(id) on delete cascade,
  plan_code   text not null references plans(code),
  status      sub_status not null default 'pending',
  starts_at   timestamptz,
  ends_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists idx_subs_profile on subscriptions(profile_id);

-- ---------- Payments ----------
create table if not exists payments (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references profiles(id) on delete cascade,
  plan_code   text not null references plans(code),
  amount_toman integer not null check (amount_toman >= 0),
  gateway     text not null default 'zarinpal',
  authority   text,
  ref_id      text,
  status      payment_status not null default 'created',
  created_at  timestamptz not null default now(),
  verified_at timestamptz
);
create index if not exists idx_payments_profile on payments(profile_id);
create index if not exists idx_payments_authority on payments(authority);

-- ---------- Auto-create profile on signup ----------
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', null))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- Row Level Security ----------
alter table profiles      enable row level security;
alter table learners      enable row level security;
alter table grades        enable row level security;
alter table assessments   enable row level security;
alter table study_logs    enable row level security;
alter table subscriptions enable row level security;
alter table payments      enable row level security;
alter table plans         enable row level security;
alter table subjects      enable row level security;

drop policy if exists plans_read on plans;
create policy plans_read on plans for select using (is_active);

drop policy if exists subjects_read on subjects;
create policy subjects_read on subjects for select using (true);

drop policy if exists profiles_own on profiles;
create policy profiles_own on profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists learners_own on learners;
create policy learners_own on learners for all
  using (exists (select 1 from profiles p where p.id = learners.profile_id and p.id = auth.uid()))
  with check (exists (select 1 from profiles p where p.id = learners.profile_id and p.id = auth.uid()));

drop policy if exists grades_own on grades;
create policy grades_own on grades for all
  using (exists (select 1 from learners l join profiles p on p.id = l.profile_id
                 where l.id = grades.learner_id and p.id = auth.uid()))
  with check (exists (select 1 from learners l join profiles p on p.id = l.profile_id
                 where l.id = grades.learner_id and p.id = auth.uid()));

drop policy if exists assessments_own on assessments;
create policy assessments_own on assessments for all
  using (exists (select 1 from learners l join profiles p on p.id = l.profile_id
                 where l.id = assessments.learner_id and p.id = auth.uid()))
  with check (exists (select 1 from learners l join profiles p on p.id = l.profile_id
                 where l.id = assessments.learner_id and p.id = auth.uid()));

drop policy if exists logs_own on study_logs;
create policy logs_own on study_logs for all
  using (exists (select 1 from learners l join profiles p on p.id = l.profile_id
                 where l.id = study_logs.learner_id and p.id = auth.uid()))
  with check (exists (select 1 from learners l join profiles p on p.id = l.profile_id
                 where l.id = study_logs.learner_id and p.id = auth.uid()));

drop policy if exists subs_read_own on subscriptions;
create policy subs_read_own on subscriptions for select using (auth.uid() = profile_id);

drop policy if exists payments_read_own on payments;
create policy payments_read_own on payments for select using (auth.uid() = profile_id);
