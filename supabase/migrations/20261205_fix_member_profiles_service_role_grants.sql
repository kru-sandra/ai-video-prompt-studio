-- Fix Edge Function access to the member profile lookup/update columns.
-- Apply in Supabase SQL Editor for project 100-video-prompts.
GRANT SELECT, UPDATE ON TABLE public.member_profiles TO service_role;
