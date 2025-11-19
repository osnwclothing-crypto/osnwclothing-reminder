# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/7b3a2695-c564-4d18-b25f-21af2b59f7b4

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/7b3a2695-c564-4d18-b25f-21af2b59f7b4) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/7b3a2695-c564-4d18-b25f-21af2b59f7b4) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)

## Deploying migrations and Edge Functions

Quick helper (PowerShell) provided at `scripts/deploy.ps1` which uses the `supabase` CLI to push migrations and deploy functions. Before running, ensure:

- `supabase` CLI is installed and authenticated.
- Environment variables are set for functions in the Supabase dashboard:
	- `SUPABASE_SERVICE_ROLE_KEY`
	- `PAYSTACK_SECRET_KEY`
	- `RESEND_API_KEY`
	- `SIGNUP_WEBHOOK_SECRET`
	- `LOVABLE_API_KEY`
	- `ADMIN_EMAIL`

Run locally from project root (PowerShell):

```powershell
.\scripts\deploy.ps1 -projectRef "your-project-ref"
```

Or to do a dry-run:

```powershell
.\scripts\deploy.ps1 -dryRun
```

## Testing webhooks locally

There's a small helper `scripts/test-paystack-webhook.ps1` that constructs a test `charge.success` payload and signs it with `PAYSTACK_SECRET_KEY` from your environment, then POSTs to your deployed `paystack-webhook` function URL. Example:

```powershell
$env:PAYSTACK_SECRET_KEY = 'your_test_key_here'
.\scripts\test-paystack-webhook.ps1 -functionUrl 'https://<region>-<project>.functions.supabase.co/paystack-webhook' -reference 'TEST123'
```

This helps validate webhook signature verification and order update logic in staging.
- **[PRODUCTION.md](./PRODUCTION.md)**  Pre-launch verification checklist
