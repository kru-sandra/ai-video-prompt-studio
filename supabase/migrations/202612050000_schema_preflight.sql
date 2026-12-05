-- Read-only schema preflight for lifetime eBook membership.
-- Run this in Supabase SQL Editor BEFORE applying 202612050001_member_ebook_foundation.sql.
-- It intentionally makes no changes. Save/export the results and inspect the prompts
-- and member_profiles columns/policies against the migration assumptions.

-- 1) Relevant columns currently present
select table_schema, table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in ('prompts','member_profiles','usage_events','member_ebooks','ebooks')
order by table_name, ordinal_position;

-- 2) Existing policies (especially SELECT on prompts and profiles)
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('prompts','member_profiles','usage_events','member_ebooks','ebooks','member_audit_events')
order by tablename, policyname;

-- 3) Helper function definitions/security mode. Confirm is_admin() and
-- is_active_member() are SECURITY DEFINER if they query RLS-protected profiles,
-- and verify their search_path is safely pinned.
select n.nspname as schema_name, p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as security_definer,
       p.proconfig as function_settings,
       pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('is_admin','is_active_member','member_login_rate_limit')
order by p.proname;

-- 4) Prompt constraints and indexes that may affect ebook_id migration
select c.table_name, c.constraint_name, c.constraint_type, c.check_clause
from information_schema.table_constraints c
where c.table_schema = 'public'
  and c.table_name in ('prompts','member_profiles')
order by c.table_name, c.constraint_name;

select schemaname, tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('prompts','member_profiles')
order by tablename, indexname;

-- 5) RLS enabled/forced state
select n.nspname as schema_name, c.relname as table_name,
       c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public'
  and c.relname in ('prompts','member_profiles','usage_events','member_ebooks','ebooks','member_audit_events')
order by c.relname;
