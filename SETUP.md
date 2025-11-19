# Local Setup Guide

This file lists the exact commands to get the project running locally and to prepare Supabase (migrations, secrets, and admin user).

## Prerequisites
- Node.js 18+ and npm installed
- Supabase account and a project created
- (Optional) VS Code or other editor

## 1) Create local env file
Copy the example and open it to paste your secrets:

```powershell
cp .env.local.example .env.local
notepad .env.local
```

Fill the following keys inside `.env.local`:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_SUPABASE_FUNCTIONS_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (DO NOT expose in frontend)
- `PAYSTACK_SECRET_KEY`
- `RESEND_API_KEY`
- `LOVABLE_API_KEY`
- `ADMIN_EMAIL`
- `SIGNUP_WEBHOOK_SECRET` (optional)

After editing, save the file and restart the dev server if running.

## 2) Install Supabase CLI (if not installed)
You can install the CLI with npm or download the official installer. Example (PowerShell):

```powershell
npm install -g supabase
```

Log in:

```powershell
supabase login
```

## 3) Push migrations (create tables + seed sample data)
Run this in the repo root. Replace `<PROJECT_REF>` with your Supabase project ref.

```powershell
supabase db push --project-ref <PROJECT_REF> --migrations-dir supabase/migrations
```

If your project uses a different migrations directory, update the path.

## 4) Set Edge Function secrets
Set required secrets in Supabase (Dashboard -> Project -> Settings -> Environment Variables) or with the CLI:

```powershell
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="your-service-role" --project-ref <PROJECT_REF>
supabase secrets set PAYSTACK_SECRET_KEY="your-paystack-secret" --project-ref <PROJECT_REF>
supabase secrets set RESEND_API_KEY="your-resend-api-key" --project-ref <PROJECT_REF>
supabase secrets set LOVABLE_API_KEY="your-lovable-api-key" --project-ref <PROJECT_REF>
# repeat for other secrets
```

## 5) Create an admin user (so you can open `/admin` locally)
Get your Supabase user id (Auth -> Users) and run this SQL in the SQL editor or via psql:

```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('<YOUR_USER_ID>', 'admin')
ON CONFLICT DO NOTHING;
```

Alternatively you can run the helper script in `scripts/create-admin.sql`.

## 6) Start dev server

```powershell
npm run dev
# open http://localhost:5173
```

## Helpful scripts
- `scripts/setup-env.ps1` — copies `.env.local.example` to `.env.local` (if not exists) and opens it in Notepad.
- `scripts/create-admin.sql` — SQL helper to create an admin role (edit the user id first).

---
If you want, I can also create a PowerShell wrapper that runs `supabase login`, pushes migrations, sets the minimal secrets (non-secret placeholders), and starts the dev server — but it will still require interactive secrets and a valid `<PROJECT_REF>`.
