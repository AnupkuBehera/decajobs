<#
.SYNOPSIS
    Syncs environment variables from .env.local to Cloudflare Workers secrets using Wrangler.
.DESCRIPTION
    Reads .env.local and executes 'npx wrangler secret put <KEY>' for each configured secret key.
    Use -OnlyMonetization to upload only Razorpay + Gemini keys without modifying existing DB/Resend/Cron secrets.
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/sync-secrets-cloudflare.ps1 -OnlyMonetization
#>

param(
    [switch]$OnlyMonetization
)

$ErrorActionPreference = "Stop"

$envFile = Join-Path $PSScriptRoot "..\.env.local"
if (-not (Test-Path $envFile)) {
    Write-Host "Error: .env.local not found at $envFile" -ForegroundColor Red
    Write-Host "Copy .env.example to .env.local or run 'node scripts/setup-payments.mjs' first." -ForegroundColor Yellow
    exit 1
}

$monetizationKeys = @(
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET",
    "RAZORPAY_PLAN_ID",
    "RAZORPAY_PLAN_ID_USD",
    "RAZORPAY_PLAN_ID_GBP",
    "RAZORPAY_PLAN_ID_AED",
    "RAZORPAY_WEBHOOK_SECRET",
    "GEMINI_API_KEY"
)

$coreKeys = @(
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "RESEND_API_KEY",
    "CRON_SECRET",
    "ADMIN_EMAILS"
)

$secretKeys = if ($OnlyMonetization) { $monetizationKeys } else { $monetizationKeys + $coreKeys }

Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "   DecaJobs - Cloudflare Worker Secrets Sync Tool     " -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan
if ($OnlyMonetization) {
    Write-Host "Mode: Monetization & AI Secrets Only (preserving Supabase/Resend/Cron)" -ForegroundColor Gray
}
Write-Host ""

$envMap = @{}
Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and (-not $line.StartsWith("#")) -and ($line.Contains("="))) {
        $idx = $line.IndexOf("=")
        $k = $line.Substring(0, $idx).Trim()
        $v = $line.Substring($idx + 1).Trim().Trim('"').Trim("'")
        $envMap[$k] = $v
    }
}

$syncedCount = 0
$failedCount = 0

foreach ($key in $secretKeys) {
    if ($envMap.ContainsKey($key) -and $envMap[$key] -and (-not $envMap[$key].Contains("your_")) -and (-not $envMap[$key].Contains("example"))) {
        $val = $envMap[$key]
        $masked = if ($val.Length -gt 8) { $val.Substring(0, 4) + "..." + $val.Substring($val.Length - 4) } else { "****" }
        Write-Host "Uploading $key ($masked)..." -ForegroundColor Yellow -NoNewline

        $val | npx.cmd wrangler secret put $key 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host " [OK]" -ForegroundColor Green
            $syncedCount++
        } else {
            Write-Host " [FAILED (exit $LASTEXITCODE)]" -ForegroundColor Red
            $failedCount++
        }
    } else {
        Write-Host "Skipping $key (not set in .env.local)" -ForegroundColor DarkGray
    }
}

$buildVarKeys = @(
    "NEXT_PUBLIC_ADSENSE_SLOT_BANNER",
    "NEXT_PUBLIC_ADSENSE_SLOT_INARTICLE",
    "NEXT_PUBLIC_AFFILIATE_RESUME_URL",
    "NEXT_PUBLIC_AFFILIATE_INTERVIEW_URL",
    "NEXT_PUBLIC_AFFILIATE_REMITTANCE_URL"
)
$hasBuildVars = $buildVarKeys | Where-Object { $envMap.ContainsKey($_) -and $envMap[$_] }

Write-Host ""
Write-Host "Synced $syncedCount runtime secret(s) to Cloudflare Workers ($failedCount failed)." -ForegroundColor $(if ($failedCount -gt 0) { "Yellow" } else { "Green" })
if ($hasBuildVars) {
    Write-Host "Detected client build-time vars in .env.local ($($hasBuildVars -join ', ')):" -ForegroundColor Cyan
    Write-Host "  Run 'npm run build:cf' and 'npx wrangler deploy' to bake them into browser JS." -ForegroundColor Cyan
}
if ($failedCount -gt 0) {
    exit 1
}
