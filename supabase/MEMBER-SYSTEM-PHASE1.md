# Membership phase 1 deployment notes
Branch: feature/lifetime-ebook-membership

## Required manual database migration
Review and run `supabase/migrations/202612050001_member_ebook_foundation.sql` in Supabase SQL Editor. It adds username/full_name, ebooks, lifetime member_ebooks grants, and admin-only audit data. It removes member SELECT of member_profiles. Service-role Edge Functions continue to access profiles.

## Member session-check function
Deploy:

```sh
supabase functions deploy member-session-check
```
It returns only role/status/force_password_change to the authenticated caller; profile fields remain admin-only.

## Username sign-in function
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
- Deploy `grant-ebook` and `change-credentials` as well:
```sh
supabase functions deploy grant-ebook
supabase functions deploy change-credentials
```
- Member credential-change page: `account-settings.html`; linked from the member library header. It requires the current password and supports changing username and/or password.
- Admin eBook management is available in `admin.html`: create catalog entries and grant lifetime ownership by member username + eBook slug. Grants have no expiry and no revoke UI.
- Assign each protected prompt row to its eBook using `prompts.ebook_id`; the migration adds this FK and replaces the old active-member-only prompt SELECT policy with a lifetime-grant check. Rows without ebook_id are hidden from members.
- Do not store paid prompt content or downloadable assets in public GitHub Pages/static files: the repository/static site is public. Serve paid content from Supabase tables or private Storage with RLS and ownership checks.
- Test Admin login, member creation, username login, credential change, grant ownership, published content and RLS in a staging/test account before production.
