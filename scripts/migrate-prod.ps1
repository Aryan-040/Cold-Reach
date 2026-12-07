<# 
.SYNOPSIS
    Production Migration Script for Cold Email Tool

.DESCRIPTION
    This script safely runs database migrations in production environments.
    It includes pre-flight checks, backup reminders, and verification steps.
    
    For Prisma 8, this script runs:
    1. prisma contract emit - Generate/update Prisma client
    2. prisma db update - Apply schema changes to database
    3. prisma db verify - Verify database schema matches contract

.PARAMETER SkipVerify
    Optional switch. Skip the post-migration verification step.

.PARAMETER DryRun
    Optional switch. Show what would be done without making changes.

.PARAMETER UseDirectConnection
    Optional switch. Force use of direct (non-pooler) connection for migrations.
    Recommended for DDL operations in serverless environments.

.EXAMPLE
    # Run production migrations
    .\scripts\migrate-prod.ps1

.EXAMPLE
    # Dry run to see what would happen
    .\scripts\migrate-prod.ps1 -DryRun

.EXAMPLE
    # Use direct connection (bypasses connection pooler)
    .\scripts\migrate-prod.ps1 -UseDirectConnection

.NOTES
    Prerequisites:
    - Node.js 18+ installed
    - npm dependencies installed (npm install)
    - DATABASE_URL configured in environment or .env file
    
    Network Requirements:
    - Requires network access to Neon PostgreSQL
    - Corporate firewalls may block Neon connections on ports 5432/5433
    - If blocked, run from home network or via VPN
    
    Neon Connection Tips:
    - Use direct connection (no -pooler) for migrations
    - Pooled connections may cause DDL statement issues
#>

param(
    [Parameter(Mandatory=$false)]
    [switch]$SkipVerify,
    
    [Parameter(Mandatory=$false)]
    [switch]$DryRun,
    
    [Parameter(Mandatory=$false)]
    [switch]$UseDirectConnection
)

# Script configuration
$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir

# Colors for output
function Write-Step {
    param([string]$Message)
    Write-Host "`n📌 $Message" -ForegroundColor Cyan
}

function Write-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Write-ErrorMsg {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

function Write-Warning {
    param([string]$Message)
    Write-Host "⚠️  $Message" -ForegroundColor Yellow
}

function Write-Info {
    param([string]$Message)
    Write-Host "   $Message" -ForegroundColor Gray
}

function Write-DryRun {
    param([string]$Message)
    Write-Host "[DRY RUN] $Message" -ForegroundColor Magenta
}

# Change to project root
Set-Location $ProjectRoot

Write-Host "`n🚀 Cold Email Tool - Production Migration Script" -ForegroundColor Magenta
Write-Host "=" * 55

if ($DryRun) {
    Write-Host "`n[DRY RUN MODE - No changes will be made]" -ForegroundColor Magenta
}

# ============================================================
# PRE-FLIGHT CHECKS
# ============================================================

Write-Step "Running pre-flight checks..."

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Success "Node.js installed: $nodeVersion"
} catch {
    Write-ErrorMsg "Node.js is not installed. Please install Node.js 18+ and try again."
    exit 1
}

# Check npm dependencies
if (-not (Test-Path "node_modules")) {
    Write-ErrorMsg "node_modules not found. Please run 'npm install' first."
    exit 1
}
Write-Success "Dependencies installed"

# Check DATABASE_URL
Write-Step "Checking database configuration..."

$DatabaseUrl = $env:DATABASE_URL

# Load from .env if not in environment
if (-not $DatabaseUrl) {
    $envFile = Join-Path $ProjectRoot ".env"
    if (Test-Path $envFile) {
        $envContent = Get-Content $envFile -Raw
        if ($envContent -match 'DATABASE_URL="([^"]+)"' -or $envContent -match "DATABASE_URL='([^']+)'" -or $envContent -match 'DATABASE_URL=([^\r\n]+)') {
            $DatabaseUrl = $Matches[1].Trim()
            Write-Success "DATABASE_URL loaded from .env file"
        }
    }
}

if (-not $DatabaseUrl) {
    Write-ErrorMsg "DATABASE_URL not set!"
    Write-Info "Set DATABASE_URL in your environment or .env file."
    Write-Info ""
    Write-Info "For Neon PostgreSQL, use the connection string from:"
    Write-Info "  https://console.neon.tech → Project → Connection Details"
    exit 1
}

# Validate URL format
if ($DatabaseUrl -notmatch "^postgres(ql)?://") {
    Write-ErrorMsg "Invalid DATABASE_URL format. Must start with postgresql:// or postgres://"
    exit 1
}

# Check connection type
$isPooled = $DatabaseUrl -match "-pooler"
if ($isPooled) {
    Write-Warning "Using POOLED connection (-pooler detected)"
    Write-Info "For migrations, direct connections are recommended."
    Write-Info "Consider using -UseDirectConnection flag or DIRECT_DATABASE_URL."
    
    if ($UseDirectConnection -and $env:DIRECT_DATABASE_URL) {
        $DatabaseUrl = $env:DIRECT_DATABASE_URL
        Write-Success "Switched to direct connection (DIRECT_DATABASE_URL)"
    } elseif ($UseDirectConnection) {
        # Try to convert pooled to direct by removing -pooler
        $directUrl = $DatabaseUrl -replace "-pooler", ""
        $env:DATABASE_URL = $directUrl
        Write-Success "Converted to direct connection (removed -pooler)"
    }
} else {
    Write-Success "Using DIRECT connection (recommended for migrations)"
}

# Test network connectivity to Neon
Write-Step "Testing network connectivity..."
Write-Info "Attempting to reach Neon PostgreSQL..."

# Extract hostname from connection string
if ($DatabaseUrl -match "@([^/:]+)") {
    $dbHost = $Matches[1]
    Write-Info "Database host: $dbHost"
    
    try {
        $testConnection = Test-NetConnection -ComputerName $dbHost -Port 5432 -WarningAction SilentlyContinue -InformationLevel Quiet
        if ($testConnection) {
            Write-Success "Network connectivity to Neon: OK"
        } else {
            Write-Warning "Could not reach Neon on port 5432"
            Write-Info "This may indicate:"
            Write-Info "  - Corporate firewall blocking database connections"
            Write-Info "  - Network restrictions on outbound PostgreSQL traffic"
            Write-Info ""
            Write-Info "Solutions:"
            Write-Info "  - Run from home network (no corporate firewall)"
            Write-Info "  - Connect via VPN"
            Write-Info "  - Use cloud-based CI/CD (GitHub Actions, Vercel)"
            
            if (-not $DryRun) {
                $continue = Read-Host "Continue anyway? (y/N)"
                if ($continue -notmatch "^[Yy]") {
                    Write-Info "Migration cancelled by user."
                    exit 0
                }
            }
        }
    } catch {
        Write-Warning "Could not test network connectivity (Test-NetConnection unavailable)"
        Write-Info "Proceeding with migration..."
    }
}

# ============================================================
# PRE-MIGRATION CHECKLIST
# ============================================================

Write-Step "Pre-migration checklist..."
Write-Host ""
Write-Host "   Before running migrations, please verify:" -ForegroundColor Yellow
Write-Host "   [ ] Application is in maintenance mode (or low traffic)" -ForegroundColor Gray
Write-Host "   [ ] Database backup completed (Neon has point-in-time recovery)" -ForegroundColor Gray
Write-Host "   [ ] Schema changes reviewed and tested locally" -ForegroundColor Gray
Write-Host "   [ ] Team notified of migration window" -ForegroundColor Gray
Write-Host ""

if (-not $DryRun) {
    $confirm = Read-Host "Have you completed the pre-migration checklist? (y/N)"
    if ($confirm -notmatch "^[Yy]") {
        Write-Info "Please complete the checklist before running migrations."
        exit 0
    }
}

# ============================================================
# STEP 1: GENERATE PRISMA CLIENT
# ============================================================

Write-Step "Step 1/3: Generating Prisma client..."
Write-Info "Command: npx prisma contract emit"

if ($DryRun) {
    Write-DryRun "Would run: npx prisma contract emit"
} else {
    npm run db:emit
    if ($LASTEXITCODE -ne 0) {
        Write-ErrorMsg "Failed to generate Prisma client"
        Write-Info "Check the contract.prisma file for syntax errors."
        exit 1
    }
    Write-Success "Prisma client generated successfully"
}

# ============================================================
# STEP 2: RUN DATABASE MIGRATIONS
# ============================================================

Write-Step "Step 2/3: Applying database migrations..."
Write-Info "Command: npx prisma db update"

if ($DryRun) {
    Write-DryRun "Would run: npx prisma db update"
} else {
    npm run db:update
    if ($LASTEXITCODE -ne 0) {
        Write-ErrorMsg "Migration failed!"
        Write-Info ""
        Write-Info "Common issues:"
        Write-Info "  - Network connectivity to database"
        Write-Info "  - Invalid credentials in DATABASE_URL"
        Write-Info "  - Schema conflicts with existing data"
        Write-Info ""
        Write-Info "Rollback options:"
        Write-Info "  - Neon: Use point-in-time recovery from dashboard"
        Write-Info "  - Manual: Restore from backup if available"
        exit 1
    }
    Write-Success "Database migrations applied successfully"
}

# ============================================================
# STEP 3: VERIFY DATABASE SCHEMA
# ============================================================

if (-not $SkipVerify) {
    Write-Step "Step 3/3: Verifying database schema..."
    Write-Info "Command: npx prisma db verify"
    
    if ($DryRun) {
        Write-DryRun "Would run: npx prisma db verify"
    } else {
        npm run db:verify
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "Schema verification had warnings"
            Write-Info "Review the output above for details."
            Write-Info "The migration may still be successful."
        } else {
            Write-Success "Database schema verified - matches contract"
        }
    }
} else {
    Write-Info "Skipping verification (-SkipVerify flag)"
}

# ============================================================
# POST-MIGRATION
# ============================================================

Write-Host ""
Write-Host "=" * 55 -ForegroundColor Magenta

if ($DryRun) {
    Write-Host "🔍 DRY RUN COMPLETE" -ForegroundColor Magenta
    Write-Host "No changes were made to the database." -ForegroundColor Gray
} else {
    Write-Host "🎉 MIGRATION COMPLETE!" -ForegroundColor Green
}

Write-Host "=" * 55 -ForegroundColor Magenta

Write-Host "`nPost-migration steps:" -ForegroundColor Cyan
Write-Host "  1. Test application functionality" -ForegroundColor Gray
Write-Host "  2. Verify data integrity" -ForegroundColor Gray
Write-Host "  3. Monitor for errors in logs" -ForegroundColor Gray
Write-Host "  4. Exit maintenance mode (if applicable)" -ForegroundColor Gray

Write-Host "`nUseful commands:" -ForegroundColor Cyan
Write-Host "  npm run db:verify    - Re-verify schema" -ForegroundColor Gray
Write-Host "  npm run db:seed      - Seed/reseed data" -ForegroundColor Gray
Write-Host "  npm run dev          - Start dev server" -ForegroundColor Gray
Write-Host ""
