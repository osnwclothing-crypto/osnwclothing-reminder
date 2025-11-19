# Copies .env.local.example to .env.local if missing and opens it in Notepad
param()

$example = Join-Path -Path (Get-Location) -ChildPath ".env.local.example"
$target = Join-Path -Path (Get-Location) -ChildPath ".env.local"

if (-not (Test-Path $example)) {
    Write-Error ".env.local.example not found in the repository root."
    exit 1
}

if (-not (Test-Path $target)) {
    Copy-Item -Path $example -Destination $target -Force
    Write-Host "Created .env.local from .env.local.example"
} else {
    $bak = "$target.bak.$((Get-Date).ToString('yyyyMMddHHmmss'))"
    Copy-Item -Path $target -Destination $bak -Force
    Write-Host ".env.local already exists. Backed up to $bak"
}

# Open the local env file in Notepad for editing
Start-Process -FilePath notepad -ArgumentList $target
