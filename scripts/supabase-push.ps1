param(
    [string]$ProjectRef
)

if (-not (Get-Command supabase -ErrorAction SilentlyContinue)) {
    Write-Error "Supabase CLI not found. Please install it first: https://github.com/supabase/cli#install-the-cli"
    exit 1
}

if (-not $ProjectRef) {
    Write-Host "Usage: .\scripts\supabase-push.ps1 -ProjectRef <PROJECT_REF>"
    exit 1
}

Write-Host "Pushing migrations from supabase/migrations to project: $ProjectRef"
supabase db push --project-ref $ProjectRef --migrations-dir supabase/migrations
