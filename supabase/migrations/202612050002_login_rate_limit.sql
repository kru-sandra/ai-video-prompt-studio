begin;
create table if not exists public.member_login_attempts(
 key_hash text primary key,
 window_started_at timestamptz not null default now(),
 attempts integer not null default 0
);
alter table public.member_login_attempts enable row level security;
revoke all on public.member_login_attempts from anon,authenticated,public;
create or replace function public.member_login_rate_limit(p_key text,p_max_attempts integer default 8,p_window_seconds integer default 60)
returns boolean language plpgsql security definer set search_path=public
as $$
declare n integer;
begin
 insert into public.member_login_attempts(key_hash,window_started_at,attempts)
 values(p_key,now(),1)
 on conflict(key_hash) do update set
 attempts=case when member_login_attempts.window_started_at < now()-make_interval(secs=>p_window_seconds) then 1 else member_login_attempts.attempts+1 end,
 window_started_at=case when member_login_attempts.window_started_at < now()-make_interval(secs=>p_window_seconds) then now() else member_login_attempts.window_started_at end;
 select attempts into n from public.member_login_attempts where key_hash=p_key;
 return n<=p_max_attempts;
end $$;
revoke all on function public.member_login_rate_limit(text,integer,integer) from public,anon,authenticated;
grant execute on function public.member_login_rate_limit(text,integer,integer) to service_role;
commit;
