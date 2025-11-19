param(
  [string] $projectRef = '',
  [string] $functionsPath = './supabase/functions',
  [string] $migrationsPath = './supabase/migrations',
  [switch] $dryRun
)

if ($dryRun) {
  Write-Host "Dry run: would apply migrations from $migrationsPath and deploy functions from $functionsPath"
  exit 0
}

# Ensure supabase CLI is installed
$sup = Get-Command supabase -ErrorAction SilentlyContinue
if (-not $sup) {
  Write-Error "supabase CLI not found. Install from https://supabase.com/docs/guides/cli"
  exit 1
}

if (-not $projectRef) {
  Write-Host "Using local supabase project settings (ensure env vars are set)"
} else {
  Write-Host "Using project ref: $projectRef"
}

Write-Host "Applying SQL migrations..."
supabase db push --migrations-dir $migrationsPath

Write-Host "Deploying Edge Functions..."
supabase functions deploy --project-ref $projectRef --no-verify --source $functionsPath

Write-Host "Done. Please ensure environment variables (SUPABASE_SERVICE_ROLE_KEY, PAYSTACK_SECRET_KEY, RESEND_API_KEY, SIGNUP_WEBHOOK_SECRET, LOVABLE_API_KEY, ADMIN_EMAIL) are set in the Supabase console for functions."