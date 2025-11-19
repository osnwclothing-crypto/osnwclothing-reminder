# Quick-start deployment guide

This guide walks you through deploying the OSNW Clothing app from your local machine to Supabase + GitHub Actions.

## Prerequisites

- `supabase` CLI installed and authenticated: https://supabase.com/docs/guides/cli/getting-started
- `npm` and `node` installed (v18+)
- A Supabase project created (note your `project-ref` and have access to the dashboard)
- Paystack account with a secret key (https://paystack.com)
- Resend account with an API key (https://resend.com)
- A GitHub repo set up with this codebase (fork or create)

## Step 1: Set up environment variables locally

Clone the repository locally and set up your environment file:

```bash
git clone https://github.com/<YOUR_USER>/<YOUR_REPO>.git
cd osnwclothing-main
cp .env.example .env.local
```

Edit `.env.local` with your actual keys (keep this file local; do NOT commit):

```
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
VITE_SUPABASE_FUNCTIONS_URL=https://YOUR_REGION-YOUR_PROJECT.functions.supabase.co
```

**Note**: Do NOT put service-role keys in `.env.local` or the frontend. They go only in Supabase Edge Functions.

## Step 2: Install dependencies

```bash
npm install
```

## Step 3: Apply database migrations

From the repo root, push migrations to your Supabase project:

```bash
supabase db push --project-ref YOUR_PROJECT_REF --migrations-dir supabase/migrations
```

Verify in Supabase Console → SQL Editor that tables were created (`products`, `orders`, `discounts`, `user_roles`, `ai_sessions`, `contact_messages`, `newsletter_subscribers`).

## Step 4: Set up Edge Function environment variables

In Supabase Dashboard:
1. Go to Functions → choose a function (e.g., `paystack-init`)
2. Click "Environment" 
3. Add these secrets (exact keys and values):

```
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc... (your service role key)
PAYSTACK_SECRET_KEY=sk_test_... or sk_live_...
RESEND_API_KEY=re_...
SIGNUP_WEBHOOK_SECRET=super_secret_random_string
LOVABLE_API_KEY=sk_... (if using Lovable AI gateway)
ADMIN_EMAIL=your@email.com
```

**Important**: These env vars must be set for ALL functions. They are shared across functions in Supabase.

## Step 5: Deploy Edge Functions

```bash
supabase functions deploy --project-ref YOUR_PROJECT_REF --source supabase/functions --no-verify
```

Verify deployed functions in Supabase Dashboard → Functions (should list `paystack-init`, `paystack-webhook`, `on-signup`, etc.).

## Step 6: Wire the signup webhook (optional but recommended)

The `on-signup` function assigns a default `customer` role to new users. To wire it securely:

1. In Supabase Dashboard, go to Auth → Settings → Email Templates (or Webhooks if available).
2. Add a webhook for the `user.created` event pointing to your deployed `on-signup` function URL.
3. Include header: `x-signup-secret: <YOUR_SIGNUP_WEBHOOK_SECRET>` (must match the secret you set in Step 4).

Alternatively, use a third-party webhook service (e.g., Zapier, Make) to call the function on signup.

## Step 7: Test locally

```bash
npm run dev
```

Open http://localhost:5173 and test:
- Sign up and verify email (if Resend is configured)
- Create a product as admin (you may need to manually set your role to `admin` in the `user_roles` table)
- Add to cart and try checkout (does not require Paystack test keys if you're just testing UI)

Run linter and smoke tests:

```bash
npm run lint
npm run smoke
npm run scan-secrets
```

## Step 8: Set up GitHub Actions (optional)

To enable CI/CD, set GitHub repository secrets:

1. Go to GitHub Repo → Settings → Secrets and variables → Actions
2. Add these secrets:

```
SUPABASE_ACCESS_TOKEN=<your-supabase-access-token>
SUPABASE_PROJECT_REF=<your-project-ref>
E2E_FUNCTION_BASE_URL=https://YOUR_REGION-YOUR_PROJECT.functions.supabase.co (optional)
```

To get `SUPABASE_ACCESS_TOKEN`:
- In Supabase Dashboard → Account → API
- Copy the access token

Now, pushes to `main` will trigger:
- Build, lint, secret-scan, smoke-test in CI
- Deploy migrations and functions in the deploy workflow (if `main` branch)

## Step 9: Test Paystack webhook (optional)

If you have a Paystack test key, you can simulate a webhook:

```powershell
$env:PAYSTACK_SECRET_KEY = 'sk_test_...'
.\scripts\test-paystack-webhook.ps1 -functionUrl 'https://YOUR_REGION-YOUR_PROJECT.functions.supabase.co/paystack-webhook' -reference 'TEST_REF_123'
```

This will:
- Create a signed `charge.success` payload
- POST it to the webhook
- Display the response

Verify in your Supabase console that the order's `payment_status` changed to `paid` (or check email if `RESEND_API_KEY` is set).

## Step 10: Production checklist

Before going live:
- Review `SECURITY.md` to ensure no service-role keys are exposed.
- Test the full flow: signup → verify → checkout → Paystack payment → order confirmation email.
- Set up custom domain and SSL in Supabase (if not using Vercel hosting).
- Configure DNS for your domain.
- Use **Paystack live keys** (not test keys) in production.
- Ensure `ADMIN_EMAIL` points to a real inbox.
- Review RLS policies in Supabase Console to ensure they match your intended access model.
- Monitor logs in Supabase and GitHub Actions for any errors during the first week.

## Troubleshooting

- **Build fails**: Run `npm ci` and `npm run lint` locally to catch errors before committing.
- **Functions won't deploy**: Check that all env vars are set in Supabase Dashboard. Redeploy with `supabase functions deploy --project-ref YOUR_PROJECT_REF --source supabase/functions`.
- **RLS denies access**: Verify that `public.is_admin()` function exists in your Supabase DB and that `user_roles` has the correct entries.
- **Webhook not triggering**: Check the Supabase Auth webhook settings and confirm the secret header matches `SIGNUP_WEBHOOK_SECRET`.
- **Emails not sending**: Verify `RESEND_API_KEY` is correct and active. Check Resend dashboard for bounce/spam flags.

## Next steps

- Deploy the app to Vercel, Netlify, or your hosting of choice.
- Set up monitoring (Sentry, LogRocket) for frontend errors.
- Enable GitHub branch protection rules.

Questions? See `DEPLOY.md` and `SECURITY.md` for additional details.