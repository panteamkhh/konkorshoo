-- 0004_rls.sql — portable Row Level Security
-- Uses a per-request session variable app.user_id (set by the API layer / Edge Function).
-- For a Supabase deployment, replace app_user_id() with auth.uid() if using Supabase Auth.

create or replace function app_user_id() returns uuid language sql stable as $$
  select nullif(current_setting('app.user_id', true), '')::uuid
$$;

alter table users                enable row level security;
alter table otp_codes            enable row level security;
alter table student_profiles     enable row level security;
alter table academic_records     enable row level security;
alter table subjects             enable row level security;
alter table grades               enable row level security;
alter table learning_assessments enable row level security;
alter table study_preferences    enable row level security;
alter table study_plans          enable row level security;
alter table study_plan_items     enable row level security;
alter table subscription_plans   enable row level security;
alter table subscriptions        enable row level security;
alter table payments             enable row level security;
alter table telegram_accounts    enable row level security;
alter table notifications        enable row level security;
alter table admin_users          enable row level security;
alter table audit_logs           enable row level security;

-- Identity: a user may read/update only their own row.
create policy users_self on users for all
  using (id = app_user_id()) with check (id = app_user_id());

-- otp_codes: no client policies => deny all (server/service-role only).

create policy profiles_self on student_profiles for all
  using (user_id = app_user_id()) with check (user_id = app_user_id());

create policy academic_self on academic_records for all
  using (exists (select 1 from student_profiles sp where sp.id = academic_records.student_id and sp.user_id = app_user_id()))
  with check (exists (select 1 from student_profiles sp where sp.id = academic_records.student_id and sp.user_id = app_user_id()));

create policy grades_self on grades for all
  using (exists (select 1 from student_profiles sp where sp.id = grades.student_id and sp.user_id = app_user_id()))
  with check (exists (select 1 from student_profiles sp where sp.id = grades.student_id and sp.user_id = app_user_id()));

create policy assessments_self on learning_assessments for all
  using (exists (select 1 from student_profiles sp where sp.id = learning_assessments.student_id and sp.user_id = app_user_id()))
  with check (exists (select 1 from student_profiles sp where sp.id = learning_assessments.student_id and sp.user_id = app_user_id()));

create policy prefs_self on study_preferences for all
  using (exists (select 1 from student_profiles sp where sp.id = study_preferences.student_id and sp.user_id = app_user_id()))
  with check (exists (select 1 from student_profiles sp where sp.id = study_preferences.student_id and sp.user_id = app_user_id()));

create policy plans_self on study_plans for all
  using (exists (select 1 from student_profiles sp where sp.id = study_plans.student_id and sp.user_id = app_user_id()))
  with check (exists (select 1 from student_profiles sp where sp.id = study_plans.student_id and sp.user_id = app_user_id()));

create policy plan_items_self on study_plan_items for all
  using (exists (select 1 from study_plans p join student_profiles sp on sp.id = p.student_id where p.id = study_plan_items.plan_id and sp.user_id = app_user_id()))
  with check (exists (select 1 from study_plans p join student_profiles sp on sp.id = p.student_id where p.id = study_plan_items.plan_id and sp.user_id = app_user_id()));

-- Public catalogs: readable by everyone, writable only by admin (no client write policy).
create policy plans_catalog_read on subscription_plans for select using (true);
create policy subjects_catalog_read on subjects for select using (true);

-- Financial + messaging: read-own only; writes are server/service-role only.
create policy subs_read_own on subscriptions for select
  using (exists (select 1 from student_profiles sp where sp.id = subscriptions.student_id and sp.user_id = app_user_id()));
create policy payments_read_own on payments for select
  using (exists (select 1 from student_profiles sp where sp.id = payments.student_id and sp.user_id = app_user_id()));
create policy tg_read_own on telegram_accounts for select
  using (user_id = app_user_id());
create policy notif_read_own on notifications for select
  using (user_id = app_user_id());

-- admin_users and audit_logs: no client policies => deny all (server only).
