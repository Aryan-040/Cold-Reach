#!/bin/bash
#
# Database Setup Script for Cold Email Tool
#
# Usage:
#   ./scripts/setup-db.sh                    # Basic setup (reads DATABASE_URL from .env)
#   ./scripts/setup-db.sh --skip-seed        # Setup without seeding
#   ./scripts/setup-db.sh --force            # Force re-initialization (destructive)
#   DATABASE_URL="..." ./scripts/setup-db.sh # With explicit database URL
#
# Prerequisites:
#   - Node.js 18+ installed
#   - npm dependencies installed (npm install)
#   - DATABASE_URL configured in .env or environment

set -e

# Script configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
SKIP_SEED=false
FORCE=false

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --skip-seed)
            SKIP_SEED=true
            shift
            ;;
        --force)
            FORCE=true
            shift
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
GRAY='\033[0;90m'
NC='\033[0m' # No Color

step() {
    echo -e "\n${CYAN}📌 $1${NC}"
}

success() {
    echo -e "${GREEN}✅ $1${NC}"
}

error() {
    echo -e "${RED}❌ $1${NC}"
}

warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

info() {
    echo -e "${GRAY}   $1${NC}"
}

# Change to project root
cd "$PROJECT_ROOT"
echo -e "\n${MAGENTA}🚀 Cold Email Tool - Database Setup Script${NC}"
echo "=================================================="

# Step 1: Check prerequisites
step "Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    error "Node.js is not installed. Please install Node.js 18+ and try again."
    exit 1
fi
NODE_VERSION=$(node --version)
success "Node.js installed: $NODE_VERSION"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    warning "node_modules not found. Installing dependencies..."
    npm install
    success "Dependencies installed"
else
    success "Dependencies already installed"
fi

# Step 2: Check DATABASE_URL
step "Checking database configuration..."

# Load from .env if not set
if [ -z "$DATABASE_URL" ] && [ -f ".env" ]; then
    # Source the .env file to get DATABASE_URL
    export $(grep -E '^DATABASE_URL=' .env | xargs)
    if [ -n "$DATABASE_URL" ]; then
        success "DATABASE_URL loaded from .env file"
    fi
fi

if [ -z "$DATABASE_URL" ]; then
    error "DATABASE_URL not found!"
    info "Please either:"
    info "  1. Create a .env file with DATABASE_URL=your_connection_string"
    info "  2. Run: DATABASE_URL='your_connection_string' ./setup-db.sh"
    echo ""
    info "To get a database URL:"
    info "  1. Create a free account at https://neon.tech"
    info "  2. Create a new project"
    info "  3. Copy the connection string from the dashboard"
    exit 1
fi

# Validate URL format (basic check)
if [[ ! "$DATABASE_URL" =~ ^postgres(ql)?:// ]]; then
    error "Invalid DATABASE_URL format. Must start with postgresql:// or postgres://"
    exit 1
fi

# Check if using pooled connection
if [[ "$DATABASE_URL" == *"-pooler"* ]]; then
    info "Using pooled connection (recommended for Vercel)"
else
    info "Using direct connection"
fi

success "Database URL configured"

# Step 3: Generate Prisma client
step "Generating Prisma client..."
npm run db:emit
success "Prisma client generated"

# Step 4: Initialize or update database
step "Setting up database schema..."

if [ "$FORCE" = true ]; then
    warning "Force mode enabled - this will reset the database!"
    read -p "Are you sure? Type 'yes' to continue: " confirm
    if [ "$confirm" != "yes" ]; then
        info "Aborted by user"
        exit 0
    fi
    
    npm run db:init -- --force
    success "Database initialized (force mode)"
else
    # Try to verify first, then update
    info "Verifying database state..."
    if ! npm run db:verify 2>/dev/null; then
        info "Database needs initialization or update..."
        
        # Try update first (safer)
        if ! npm run db:update 2>/dev/null; then
            info "Attempting fresh initialization..."
            npm run db:init
        fi
    fi
    success "Database schema is up to date"
fi

# Step 5: Seed database (optional)
if [ "$SKIP_SEED" = true ]; then
    info "Skipping database seeding (--skip-seed flag)"
else
    step "Seeding database with startup data..."
    if npm run db:seed; then
        success "Database seeded successfully"
    else
        warning "Seed script failed or encountered issues"
        info "You can run it manually later: npm run db:seed"
    fi
fi

# Step 6: Verification
step "Verifying setup..."
if npm run db:verify; then
    success "Database verification passed"
else
    warning "Database verification had warnings (may be OK)"
fi

# Final summary
echo ""
echo -e "${MAGENTA}==================================================${NC}"
echo -e "${GREEN}🎉 Database Setup Complete!${NC}"
echo -e "${MAGENTA}==================================================${NC}"

echo -e "\n${CYAN}Next steps:${NC}"
echo "  1. Run the development server: npm run dev"
echo "  2. Open http://localhost:3000 in your browser"
echo "  3. Create an account and start using the tool"

echo -e "\n${CYAN}Useful commands:${NC}"
echo "  npm run dev          - Start development server"
echo "  npm run db:seed      - Re-seed database"
echo "  npm run db:verify    - Verify database state"
echo "  npm test             - Run tests"
echo ""
