# Manually grant or revoke AstroCalendar access (for free access,
# exceptions, refunds). Uses the same webhook as Graphy.
#
# Examples:
#   .\scripts\student-access.ps1 -Email "someone@gmail.com" -Plan yearly
#   .\scripts\student-access.ps1 -Email "someone@gmail.com" -Plan lifetime
#   .\scripts\student-access.ps1 -Email "someone@gmail.com" -Revoke
#
# Set these two once per PowerShell window (values from the setup steps):
#   $env:ENROLL_URL = "<AstroCalendar function URL>"
#   $env:ENROLL_KEY = "<AstroCalendar secret>"

param(
  [Parameter(Mandatory = $true)][string]$Email,
  [string]$Plan = "yearly",
  [string]$ExpiresAt = "",
  [switch]$Revoke
)

if (-not $env:ENROLL_URL -or -not $env:ENROLL_KEY) {
  Write-Error "Set `$env:ENROLL_URL and `$env:ENROLL_KEY first (see top of this file)."
  exit 1
}

$body = @{ email = $Email; plan = $Plan }
if ($ExpiresAt) { $body.expiresAt = $ExpiresAt }
if ($Revoke) { $body.event = "revoke" }

$response = Invoke-RestMethod -Method Post `
  -Uri "$($env:ENROLL_URL)?key=$($env:ENROLL_KEY)" `
  -ContentType "application/json" `
  -Body ($body | ConvertTo-Json)

$response | ConvertTo-Json
