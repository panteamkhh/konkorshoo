-- 0005_otp_functions.sql — OTP lifecycle (rate limit, single-use, attempt lockout, expiry)
-- The application hashes/compares the code; these functions own the secure bookkeeping.
-- Verified with npm run test:db.

create or replace function otp_request(
  p_phone text,
  p_code_hash text,
  p_purpose text default 'login',
  p_ip text default null,
  p_ttl_seconds integer default 120
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recent int;
  v_hourly int;
  v_ip_hourly int;
  v_id uuid;
begin
  select count(*) into v_recent from otp_codes
    where phone = p_phone and created_at > now() - interval '60 seconds';
  if v_recent >= 3 then raise exception 'OTP_RATE_LIMITED'; end if;

  select count(*) into v_hourly from otp_codes
    where phone = p_phone and created_at > now() - interval '1 hour';
  if v_hourly >= 10 then raise exception 'OTP_RATE_LIMITED'; end if;

  if p_ip is not null then
    select count(*) into v_ip_hourly from otp_codes
      where ip = p_ip and created_at > now() - interval '1 hour';
    if v_ip_hourly >= 20 then raise exception 'OTP_RATE_LIMITED'; end if;
  end if;

  update otp_codes set consumed_at = now()
    where phone = p_phone and purpose = p_purpose and consumed_at is null;

  insert into otp_codes (phone, code_hash, purpose, expires_at, ip)
  values (p_phone, p_code_hash, p_purpose, now() + make_interval(secs => p_ttl_seconds), p_ip)
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function otp_lookup(p_phone text, p_purpose text default 'login')
returns table (id uuid, code_hash text, attempts int, expired boolean)
language sql
security definer
set search_path = public
as $$
  select id, code_hash, attempts, (expires_at < now())
  from otp_codes
  where phone = p_phone and purpose = p_purpose and consumed_at is null
  order by created_at desc
  limit 1;
$$;

create or replace function otp_mark_attempt(p_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempts int;
begin
  update otp_codes set attempts = attempts + 1 where id = p_id
    returning attempts into v_attempts;
  if coalesce(v_attempts, 0) >= 5 then
    update otp_codes set consumed_at = now() where id = p_id;
  end if;
  return coalesce(v_attempts, 0);
end;
$$;

create or replace function otp_consume(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update otp_codes set consumed_at = now() where id = p_id and consumed_at is null;
end;
$$;

revoke execute on function otp_lookup(text, text) from public;
revoke execute on function otp_mark_attempt(uuid) from public;
revoke execute on function otp_consume(uuid) from public;
