-- Repair the existing Admin profile so username-based login has a usable identifier.
-- Safe to run repeatedly. Does not reset passwords or change roles/status.
begin;

with admin_to_repair as (
  select user_id
  from public.member_profiles
  where role = 'admin'
    and status = 'active'
    and (username is null or btrim(username) = '')
),
candidate as (
  select p.user_id,
         case
           when length(regexp_replace(lower(split_part(coalesce(p.email,''),'@',1)), '[^a-z0-9._-]', '', 'g')) >= 3
             then left(regexp_replace(lower(split_part(coalesce(p.email,''),'@',1)), '[^a-z0-9._-]', '', 'g'), 24)
           else 'admin_' || left(replace(p.user_id::text,'-',''), 8)
         end as base_username
  from public.member_profiles p
  join admin_to_repair a using (user_id)
)
update public.member_profiles p
set username = case
      when not exists (
        select 1 from public.member_profiles other
        where other.user_id <> p.user_id
          and lower(btrim(other.username)) = lower(c.base_username)
      ) then c.base_username
      else 'admin_' || left(replace(p.user_id::text,'-',''), 8)
    end,
    full_name = coalesce(nullif(btrim(p.full_name), ''), 'ผู้ดูแลระบบ')
from candidate c
where p.user_id = c.user_id;

-- Keep the case-insensitive uniqueness invariant even if it was not installed earlier.
create unique index if not exists member_profiles_username_lower_unique
  on public.member_profiles (lower(username))
  where username is not null and btrim(username) <> '';

commit;
