# TIMELESS Supabase setup

1. Create a Supabase project and run [`migrations/20261215000000_phase6_accounts.sql`](./migrations/20261215000000_phase6_accounts.sql) in the project SQL Editor.
2. In **Authentication → Providers**, enable email/password sign-in and email confirmations. Configure the SMTP provider if production verification emails are required.
3. In **Authentication → URL Configuration**, set the site URL and allow the app origin plus `/auth/callback` and `/auth/reset-password` as redirect URLs. For local Vite development, allow both `http://localhost:5173/**` and `http://127.0.0.1:5173/**`.
4. Copy [`../.env.example`](../.env.example) to `../.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the project’s API settings. The legacy public anon key can also be supplied as `VITE_SUPABASE_ANON_KEY`. Never put a `service_role` or secret key in a `VITE_` variable.
5. Restart Vite after changing environment variables.

The migration seeds the public world and discovery catalogs, creates a profile on auth-user insertion, and enables RLS on every table. Personal tables use `auth.uid()` ownership policies; the two journey RPC functions also derive the caller ID from the authenticated session instead of accepting a user ID.

## Live verification checklist

- Register with an inbox you can access, open the verification link, then sign in.
- Visit a world and interact with an artifact; confirm both appear in My Journey after a reload.
- Save and remove a world and a discovery; confirm the changes persist after a reload.
- Save settings, sign out, sign in again, and confirm the account settings restore.
- Sign out and confirm `/my-journey`, `/settings`, and `/profile` redirect to sign-in.
- Use a second account and confirm it cannot see or change the first account’s `user_journeys`, `saved_discoveries`, `user_settings`, or `profiles` rows.

