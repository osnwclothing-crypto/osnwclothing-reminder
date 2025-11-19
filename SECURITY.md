# Security checklist

This project uses Supabase and several Edge Functions. Follow these security guidelines before deploying to production:

- Secrets: Never commit service role keys or other secrets to your repository. Use the Supabase Dashboard -> Functions -> Environment to set:
  - `SUPABASE_SERVICE_ROLE_KEY` (service role key) — use only in Edge Functions
  - `PAYSTACK_SECRET_KEY`
  - `RESEND_API_KEY`
  - `SIGNUP_WEBHOOK_SECRET`
  - `LOVABLE_API_KEY`
  - `ADMIN_EMAIL`

- Least privilege: Keep the service-role key only in functions. Where possible, create DB functions or RPCs (like `reserve_discount`) and expose only necessary behavior to the client.

- Webhooks: Verify webhook signatures using HMAC or provided signatures. `paystack-webhook` verifies `x-paystack-signature` using `PAYSTACK_SECRET_KEY`. For other hooks, use a shared secret header (e.g. `x-signup-secret`) and validate it on the server.

- RLS: Row-Level Security is configured in `supabase/migrations`. Verify that `public.is_admin` exists and that `user_roles` is properly populated for admin accounts before enabling restrictive policies.

- Rotate keys: Periodically rotate secrets and update environment variables.

- Logging: Avoid logging full secrets or PII. Use logs for success/failure traces only.

- Testing: Use staging environments to validate webhook handling and RLS policies before production deployment.

If you'd like, I can add automated checks to CI that fail when sensitive keys are found in the repo history (via `git-secrets` or similar).