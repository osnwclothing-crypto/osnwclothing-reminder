param(
  [string] $functionUrl = '',
  [string] $reference = 'TEST_REF_123',
  [string] $eventName = 'charge.success'
)

if (-not $functionUrl) {
  Write-Error "Provide the webhook function URL as -functionUrl"
  exit 1
}

$PAYSTACK_SECRET_KEY = $env:PAYSTACK_SECRET_KEY
if (-not $PAYSTACK_SECRET_KEY) {
  Write-Error "Set PAYSTACK_SECRET_KEY as an environment variable before running this script."
  exit 1
}

$bodyObj = @{
  event = $eventName
  data = @{ reference = $reference }
}
$body = ($bodyObj | ConvertTo-Json -Depth 5)

# compute HMAC sha512
$hmac = New-Object System.Security.Cryptography.HMACSHA512
$hmac.Key = [System.Text.Encoding]::UTF8.GetBytes($PAYSTACK_SECRET_KEY)
$hashBytes = $hmac.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($body))
$signature = [System.BitConverter]::ToString($hashBytes) -replace '-','' | ForEach-Object { $_.ToLower() }

Write-Host "Posting to $functionUrl with signature $signature"

$resp = Invoke-RestMethod -Method Post -Uri $functionUrl -Body $body -ContentType 'application/json' -Headers @{ 'x-paystack-signature' = $signature }

Write-Host "Response:`n"; $resp | ConvertTo-Json -Depth 5
