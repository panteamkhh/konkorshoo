-- 0001_core.sql — identity, student profile, academic data, study plans
-- Portable PostgreSQL (verified against PGlite/PostgreSQL 16).

create type user_role as enum ('student', 'support', 'admin');
create type user_status as enum ('active', 'blocked');
create type student_kind as enum ('school', 'university');
create type gender_kind as enum ('male', 'female', 'unspecified');
create type detail_level as enum ('خلاصه', 'متوسط', 'دقیق');
create type plan_state as enum ('draft', 'active', 'archived');
create type activity_kind as enum ('study', 'test', 'review', 'rest', 'mock', 'exam');

create function set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table users (
  id            uuid primary key default gen_random_uuid(),
  phone         text not null unique,
  role          user_role not null default 'student',
  status        user_status not null default 'active',
  last_login_at timestamptz,
  deleted_at    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger trg_users_updated before update on users
  for each row execute function set_updated_at();

create table otp_codes (
  id          uuid primary key default gen_random_uuid(),
  phone       text not null,
  code_hash   text not null,
  purpose     text not null default 'login',
  expires_at  timestamptz not null,
  consumed_at timestamptz,
  attempts    integer not null default 0,
  ip          text,
  created_at  timestamptz not null default now()
);
create index idx_otp_phone on otp_codes (phone, created_at desc);

create table student_profiles (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null unique references users(id) on delete cascade,
  full_name            text,
  birth_year           integer check (birth_year between 1300 and 1500),
  kind                 student_kind not null,
  gender               gender_kind not null default 'unspecified',
  theme                text not null default 'orange',
  guardian_consent_at  timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index idx_profiles_user on student_profiles (user_id);
create trigger trg_profiles_updated before update on student_profiles
  for each row execute function set_updated_at();

create table academic_records (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references student_profiles(id) on delete cascade,
  level       text,
  field       text,
  gpa         numeric(4,2) check (gpa >= 0 and gpa <= 20),
  term        text,
  created_at  timestamptz not null default now()
);
create index idx_academic_student on academic_records (student_id);

create table subjects (
  id      uuid primary key default gen_random_uuid(),
  name    text not null,
  domain  student_kind not null,
  field   text,
  unique (name, domain, field)
);

create table grades (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references student_profiles(id) on delete cascade,
  subject_id  uuid not null references subjects(id),
  score       numeric(4,2) not null check (score >= 0 and score <= 20),
  term        text not null default 'current',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (student_id, subject_id, term)
);
create index idx_grades_student on grades (student_id);
create trigger trg_grades_updated before update on grades
  for each row execute function set_updated_at();

create table learning_assessments (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references student_profiles(id) on delete cascade,
  answers      jsonb not null default '{}'::jsonb,
  result_code  text,
  created_at   timestamptz not null default now()
);
create index idx_assessments_student on learning_assessments (student_id, created_at desc);

create table study_preferences (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null unique references student_profiles(id) on delete cascade,
  focus_time     text,
  session_length text,
  motivation     text,
  daily_hours    numeric(4,1) check (daily_hours >= 0),
  detail         detail_level not null default 'متوسط',
  theme          text not null default 'orange',
  updated_at     timestamptz not null default now()
);
create trigger trg_prefs_updated before update on study_preferences
  for each row execute function set_updated_at();

create table study_plans (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references student_profiles(id) on delete cascade,
  week_start     date not null,
  state          plan_state not null default 'draft',
  generated_from jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now(),
  unique (student_id, week_start)
);
create index idx_plans_student on study_plans (student_id, week_start desc);

create table study_plan_items (
  id            uuid primary key default gen_random_uuid(),
  plan_id       uuid not null references study_plans(id) on delete cascade,
  day_of_week   smallint not null check (day_of_week between 0 and 6),
  start_time    time,
  end_time      time,
  subject_id    uuid references subjects(id),
  activity      activity_kind not null default 'study',
  note          text
);
create index idx_plan_items_plan on study_plan_items (plan_id);
