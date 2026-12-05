# Membership phase 1 deployment notes
Implemented in main (PR #1); follow-up dashboard repair branch: fix/auth-admin-ui-completion

## Required manual database migration
1. Run the read-only `supabase/migrations/202612050000_schema_preflight.sql` in Supabase SQL Editor and inspect/export the result sets (existing columns, policies, helper functions, constraints/indexes and RLS flags). Confirm actual `public.prompts` fields include the migration's assumed `is_published` column and that `member_profiles` / helper-function definitions match assumptions. The preflight is diagnostic only and makes no changes.
2. Resolve any schema mismatch before applying the migration; do not blindly run it against production.
3. Review and run `supabase/migrations/202612050001_member_ebook_foundation.sql` in Supabase SQL Editor. It adds username/full_name, ebooks, lifetime member_ebooks grants, and admin-only audit data. It removes member SELECT of member_profiles. Service-role Edge Functions continue to access profiles.

## Static pages included
- `login.html` + `assets/js/auth.js`: username/password sign-in through the `username-login` Edge Function.
- `reset-password.html` + `assets/js/reset-password.js`: email OTP verification and password reset.
- `account-settings.html`: authenticated username/password change (requires old password).
- `admin.html`: Admin-only dashboard, member provisioning, eBook catalog and lifetime grants. The dashboard's eBook and grant forms were added in the follow-up UI repair.

## Member session-check function
Deploy:

```sh
supabase functions deploy member-session-check
```
It returns only role/status/force_password_change to the authenticated caller; profile fields remain admin-only.

## Username sign-in function
Apply migration `202612050002_login_rate_limit.sql` first; it installs a service-role-only atomic limiter (8 attempts per 60 seconds per hashed normalized-username key (global per username; does not rely on spoofable forwarded-IP headers)). The Edge Function fails closed if the limiter RPC is unavailable.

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
- The membership implementation was merged into `main` via PR #1. This does not deploy Supabase migrations or Edge Functions.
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
- Gallery (`assets/js/gallery.js`) and detail (`assets/js/detail.js`) now query the Supabase `prompts` table under RLS, filter published rows assigned to the lifetime eBook, and render/copy Thai and English prompt fields when present. The frontend supports common column aliases; validate against actual live schema/content before release.
- Test Admin login, member creation, username login, credential change, grant ownership, published content and RLS in a staging/test account before production.

## Manual QA / release checklist (not yet run against hosted Supabase)
- [ ] Run migrations in order in a staging project; verify they complete without errors.
- [ ] Admin can create member; duplicate username/email is rejected and no orphan Auth user remains.
- [ ] Member login succeeds with correct username/password; incorrect credentials return generic error. Successful sign-ins create `member_login` audit events for Admin activity reporting.
- [ ] Repeated bad logins for same normalized username: attempts 1-8 respond generic auth failure; next request within 60s responds HTTP 429; after window reset attempts are allowed. Verify this shared per-username throttle and assess brief targeted lockout/DoS trade-off.
- [ ] Verify separate usernames have independent counters; assess the trade-off that an attacker can deliberately trigger a short lockout for a targeted username.
- [ ] Member A with lifetime grant reads assigned ebook prompts; Member B without grant cannot select them via REST; unauthenticated/anon cannot read them; Admin can read/manage.
- [ ] Existing prompt SELECT policies are removed and replaced by one ownership policy; verify other pages/query paths still behave correctly.
- [ ] Profile/audit data is inaccessible to member; own grant row may be read only as permitted by RLS.
- [ ] Change credentials requires current password; duplicate username rejected; old password no longer works after password change.
- [ ] Verify paid prompt text/images are not bundled in public GitHub Pages assets.
- [ ] Validate gallery/detail column mapping against live prompt rows and test reads with granted and ungranted test accounts.
