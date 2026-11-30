-- Restrict Telegram verification-session records to trusted Edge Functions.
-- The browser talks to telegram-verify; it must not read or mutate this table directly.

begin;

alter table public.telegram_sessions enable row level security;

drop policy if exists "anon_select_sessions" on public.telegram_sessions;
drop policy if exists "anon_insert_sessions" on public.telegram_sessions;
drop policy if exists "anon_update_sessions" on public.telegram_sessions;
drop policy if exists "anon_delete_sessions" on public.telegram_sessions;

revoke all privileges on table public.telegram_sessions from public, anon, authenticated;
grant select, insert, update, delete on table public.telegram_sessions to service_role;

-- Sessions with no expiry or an unsupported status are treated as expired.
update public.telegram_sessions
set expires_at = coalesce(expires_at, now() - interval '1 second')
where expires_at is null;

update public.telegram_sessions
set status = 'expired'
where status not in ('pending', 'verified', 'not_member', 'expired');

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'telegram_sessions_status_allowed_check'
      and conrelid = 'public.telegram_sessions'::regclass
  ) then
    alter table public.telegram_sessions
      add constraint telegram_sessions_status_allowed_check
      check (status in ('pending', 'verified', 'not_member', 'expired'));
  end if;
end
$$;

alter table public.telegram_sessions
  alter column expires_at set not null;

create index if not exists idx_telegram_sessions_expires_at
  on public.telegram_sessions (expires_at);

commit;
