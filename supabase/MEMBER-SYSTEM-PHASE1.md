# Membership phase 1 deployment notes
Branch: feature/lifetime-ebook-membership

## Required manual database migration
Review and run `supabase/migrations/202612050001_member_ebook_foundation.sql` in Supabase SQL Editor. It adds username/full_name, ebooks, lifetime member_ebooks grants, and admin-only audit data. It removes member SELECT of member_profiles. Service-role Edge Functions continue to access profiles.

## Member session-check function\nDeploy:\n\n\`\`\`sh\nsupabase functions deploy member-session-check\n\`\`\`\nIt returns only role/status/force_password_change to the authenticated caller; profile fields remain admin-only.\n\n## Username sign-in function
Deploy `username-login`:
```sh
supabase functions deploy username-login
```
It uses existing SUPABASE_URL, SUPABASE_ANON_KEY and APP_SERVICE_ROLE_KEY secrets. Do not expose service role key to browser.

## Invite function
Updated invite-member expects email, username, full_name and temporary password. Deploy:
```sh
supabase functions deploy invite-member
```

## Important
- This branch is not merged into main.
- Database migration is not automatically applied by GitHub commits.
- Test Admin login, member creation, username login, member-only content and RLS in a staging/test account before production.
- This phase does not yet implement the member self-service username/password change screen or complete ebook assignment UI; do not claim those are live.
