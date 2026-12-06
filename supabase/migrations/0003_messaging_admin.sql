-- 0003_messaging_admin.sql — Telegram, notifications, admin, audit
-- Portable PostgreSQL (verified against PGlite/PostgreSQL 16).

create type tg_status as enum ('pending', 'linked', 'revoked');
create type notif_channel as enum ('telegram', 'sms', 'email');
create type notif_status as enum ('queued', 'sent', 'failed');
create type admin_role as enum ('admin', 'support');

create table telegram_accounts (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references users(id) on delete cascade,
  telegram_user_id  bigint not null unique,
  chat_id           bigint,
  username          text,
  status            tg_status not null default 'pending',
  link_token        text unique,
  linked_at         timestamptz,
  created_at        timestamptz not null default now()
);
create index idx_tg_user on telegram_accounts (user_id);

create table notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  channel     notif_channel not null default 'telegram',
  template    text not null,
  payload     jsonb not null default '{}'::jsonb,
  status      notif_status not null default 'queued',
  error       text,
  sent_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index idx_notifications_user on notifications (user_id, created_at desc);

create table admin_users (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references users(id) on delete cascade,
  role        admin_role not null default 'support',
  created_at  timestamptz not null default now()
);

create table audit_logs (
  id            uuid primary key default gen_random_uuid(),
  actor_user_id uuid references users(id),
  action        text not null,
  entity        text not null,
  entity_id     uuid,
  meta          jsonb not null default '{}'::jsonb,
  ip            text,
  created_at    timestamptz not null default now()
);
create index idx_audit_actor on audit_logs (actor_user_id, created_at desc);
create index idx_audit_entity on audit_logs (entity, entity_id);
