<# 
.SYNOPSIS
    Database Setup Script for Cold Email Tool

.DESCRIPTION
    This script automates the database setup process for the Cold Email Tool.
    It handles Prisma client generation, database initialization/update, and seeding.

.PARAMETER DatabaseUrl
    Optional. The PostgreSQL connection string. If not provided, reads from .env file.

.PARAMETER SkipSeed
    Optional switch. Skip the database seeding step.

.PARAMETER Force
    Optional switch. Force re-initialization (destructive - will drop existing data).

.EXAMPLE
    # Basic setup (reads DATABASE_URL from .env)
    .\scripts\setup-db.ps1

.EXAMPLE
    # Setup with explicit database URL
    .\scripts\setup-db.ps1 -DatabaseUrl "postgresql://user:pass@host/db?sslmode=require"

.EXAMPLE
    # Setup without seeding
    .\scripts\setup-db.ps1 -SkipSeed

.NOTES
    Prerequisites:
    - Node.js 18+ installed
    - npm dependencies installed (npm install)
    - DATABASE_URL configured in .env or passed as parameter
#>

param(
    [Parameter(Mandatory=$false)]
    [string]$DatabaseUrl,
    
    [Parameter(Mandatory=$false)]
    [switch]$SkipSeed,
    
    [Parameter(Mandatory=$false)]
    [switch]$Force
)

# Script configuration
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

# Colors for output
function Write-Step {
    param([string]$Message)
    Write-Host "`n📌 $Message" -ForegroundColor Cyan
}

function Write-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Write-Error {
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

# Change to project root
Set-Location $ProjectRoot
Write-Host "`n🚀 Cold Email Tool - Database Setup Script" -ForegroundColor Magenta
Write-Host "=" * 50

# Step 1: Check prerequisites
Write-Step "Checking prerequisites..."

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Success "Node.js installed: $nodeVersion"
} catch {
    Write-Error "Node.js is not installed. Please install Node.js 18+ and try again."
    exit 1
}

# Check if node_modules exists
if (-not (Test-Path "node_modules")) {
    Write-Warning "node_modules not found. Installing dependencies..."
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Failed to install dependencies"
        exit 1
    }
    Write-Success "Dependencies installed"
} else {
    Write-Success "Dependencies already installed"
}

# Step 2: Check DATABASE_URL
Write-Step "Checking database configuration..."

# Load from .env if not provided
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
    Write-Error "DATABASE_URL not found!"
    Write-Info "Please either:"
    Write-Info "  1. Create a .env file with DATABASE_URL=your_connection_string"
    Write-Info "  2. Run: .\setup-db.ps1 -DatabaseUrl 'your_connection_string'"
    Write-Host ""
    Write-Info "To get a database URL:"
    Write-Info "  1. Create a free account at https://neon.tech"
    Write-Info "  2. Create a new project"
    Write-Info "  3. Copy the connection string from the dashboard"
    exit 1
}

# Validate URL format (basic check)
if ($DatabaseUrl -notmatch "^postgres(ql)?://") {
    Write-Error "Invalid DATABASE_URL format. Must start with postgresql:// or postgres://"
    exit 1
}

# Check if using pooled connection
if ($DatabaseUrl -match "-pooler") {
    Write-Info "Using pooled connection (recommended for Vercel)"
} else {
    Write-Info "Using direct connection"
}

Write-Success "Database URL configured"

# Step 3: Generate Prisma client
Write-Step "Generating Prisma client..."
npm run db:emit
if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to generate Prisma client"
    exit 1
}
Write-Success "Prisma client generated"

# Step 4: Initialize or update database
Write-Step "Setting up database schema..."

if ($Force) {
    Write-Warning "Force mode enabled - this will reset the database!"
    $confirm = Read-Host "Are you sure? Type 'yes' to continue"
    if ($confirm -ne "yes") {
        Write-Info "Aborted by user"
        exit 0
    }
    
    npm run db:init -- --force
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Failed to initialize database"
        exit 1
    }
    Write-Success "Database initialized (force mode)"
} else {
    # Try to verify first, then update
    Write-Info "Verifying database state..."
    npm run db:verify 2>$null
    
    if ($LASTEXITCODE -ne 0) {
        Write-Info "Database needs initialization or update..."
        
        # Try update first (safer)
        npm run db:update 2>$null
        
        if ($LASTEXITCODE -ne 0) {
            Write-Info "Attempting fresh initialization..."
            npm run db:init
            if ($LASTEXITCODE -ne 0) {
                Write-Error "Failed to set up database schema"
                Write-Info "Try running with -Force flag to reset the database"
                exit 1
            }
        }
    }
    Write-Success "Database schema is up to date"
}

# Step 5: Seed database (optional)
if ($SkipSeed) {
    Write-Info "Skipping database seeding (-SkipSeed flag)"
} else {
    Write-Step "Seeding database with startup data..."
    npm run db:seed
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "Seed script failed or encountered issues"
        Write-Info "You can run it manually later: npm run db:seed"
    } else {
        Write-Success "Database seeded successfully"
    }
}

# Step 6: Verification
Write-Step "Verifying setup..."
npm run db:verify
if ($LASTEXITCODE -eq 0) {
    Write-Success "Database verification passed"
} else {
    Write-Warning "Database verification had warnings (may be OK)"
}

# Final summary
Write-Host "`n" + "=" * 50 -ForegroundColor Magenta
Write-Host "🎉 Database Setup Complete!" -ForegroundColor Green
Write-Host "=" * 50

Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "  1. Run the development server: npm run dev"
Write-Host "  2. Open http://localhost:3000 in your browser"
Write-Host "  3. Create an account and start using the tool"

Write-Host "`nUseful commands:" -ForegroundColor Cyan
Write-Host "  npm run dev          - Start development server"
Write-Host "  npm run db:seed      - Re-seed database"
Write-Host "  npm run db:verify    - Verify database state"
Write-Host "  npm test             - Run tests"
Write-Host ""
