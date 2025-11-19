# Deployment guide

This project uses Supabase for database and Edge Functions. The repository includes a helper PowerShell script at `scripts/deploy.ps1` and a `README.md` snippet.

Prerequisites
- Install the `supabase` CLI and log in: https://supabase.com/docs/guides/cli
- Ensure you have a Supabase project and know its `project-ref`.
- Add the required environment variables in your Supabase project's Functions settings (do NOT put service role keys in your repo):
  - `SUPABASE_SERVICE_ROLE_KEY` (service role key)
  - `PAYSTACK_SECRET_KEY`
  - `RESEND_API_KEY`
  - `SIGNUP_WEBHOOK_SECRET`
  - `LOVABLE_API_KEY`
  - `ADMIN_EMAIL`

Apply database migrations

PowerShell (Windows):

```powershell
# dry run
.\scripts\deploy.ps1 -dryRun

# apply migrations and deploy functions (replace with your project ref if needed)
.\scripts\deploy.ps1 -projectRef "your-project-ref"
```

Or run the supabase CLI manually:

```bash
# push migrations
supabase db push --migrations-dir supabase/migrations

# deploy functions
supabase functions deploy --project-ref YOUR_PROJECT_REF --source supabase/functions --no-verify
```

Wire signup webhook
1. Deploy the `on-signup` function.
2. In Supabase Console -> Auth -> Settings -> Webhooks (or the provider that sends user.created events) add the function URL and set header `x-signup-secret` to the same secret you set in `SIGNUP_WEBHOOK_SECRET`.

Post-deploy checks
- Verify migrations applied and tables exist in Supabase Console.
- Verify `user_roles` has rows for any existing admin users.
- Test `paystack-webhook` signature verification by sending a signed payload in staging using `PAYSTACK_SECRET_KEY`.

Troubleshooting
- If a function fails to start, check function logs in the Supabase Console and ensure environment variables are present.
- If RLS denies access, review the policy SQL in `supabase/migrations` and ensure `public.is_admin` exists and returns expected values.

If you'd like, I can prepare a GitHub Actions deployment workflow that runs on push to `main` (requires saving `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_REF` as GitHub secrets).