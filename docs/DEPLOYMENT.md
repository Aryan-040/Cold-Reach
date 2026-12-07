# Deployment Guide

This guide covers deploying the Cold Email Tool to production, including database setup, environment configuration, and deployment steps.

---

## Neon PostgreSQL Setup

[Neon](https://neon.tech) provides serverless PostgreSQL with generous free tier (0.5 GB storage, autoscaling compute). It's optimized for serverless deployments like Vercel.

### Steps

1. **Create Account**: Sign up at https://neon.tech (GitHub/Google sign-in available)

2. **Create New Project**:
   - Click "Create Project" in the Neon Console
   - Choose a project name (e.g., `cold-email-prod`)
   - Select region closest to your Vercel deployment (e.g., `aws-us-east-1`)
   - Click "Create Project"

3. **Create Production Database**:
   - Neon creates a default `neondb` database
   - You can use this or create a custom database via SQL: `CREATE DATABASE cold_email_prod;`

4. **Copy Connection String**:
   - Go to your project dashboard
   - Click "Connection Details"
   - **Important**: Copy the **pooled connection string** (includes `-pooler` in hostname)
   - This is optimized for serverless environments like Vercel

### Connection String Format

```
postgresql://[user]:[password]@[endpoint]-pooler.[region].aws.neon.tech/[database]?sslmode=require
```

**Example:**
```
postgresql://neondb_owner:abc123xyz@ep-cool-name-123456-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require
```

### Connection Pooling for Serverless

Serverless environments (Vercel, AWS Lambda) create new database connections on each request. Without pooling, this can exhaust connection limits quickly.

**Neon's Solution**: Built-in connection pooling via PgBouncer

- **Pooled endpoint**: `ep-xxx-pooler.region.aws.neon.tech` (use this for Vercel)
- **Direct endpoint**: `ep-xxx.region.aws.neon.tech` (use for migrations/seeds)

**When to use each:**

| Use Case | Connection Type |
|----------|----------------|
| Application (Vercel runtime) | Pooled (`-pooler`) |
| Prisma migrations | Direct (no `-pooler`) |
| Database seeding | Direct (no `-pooler`) |
| Local development | Either works |

### Environment Variables

Add to your `.env` file and Vercel environment variables:

```env
# Use pooled connection for the application
DATABASE_URL="postgresql://[user]:[password]@[endpoint]-pooler.[region].aws.neon.tech/[database]?sslmode=require"

# Use direct connection for migrations (optional, same as DATABASE_URL without -pooler)
DIRECT_DATABASE_URL="postgresql://[user]:[password]@[endpoint].[region].aws.neon.tech/[database]?sslmode=require"
```

---

## Database Migrations

This project uses Prisma 8 with a contract-based workflow.

### Initial Setup (New Database)

For a fresh database, run:

```bash
# Generate Prisma client types from contract
npx prisma contract emit

# Initialize database with schema
npx prisma db init
```

### Schema Updates

When you need to update the database schema:

```bash
# Verify current state
npx prisma db verify

# Update schema to match contract
npx prisma db update
```

---

## Production Migrations

This section covers running database migrations safely in production environments.

### Pre-Migration Checklist

Before running production migrations, complete this checklist:

- [ ] **Backup verified**: Neon provides point-in-time recovery, but verify it's enabled
- [ ] **Schema tested locally**: Run migrations against a local/staging database first
- [ ] **Team notified**: Inform team members of the migration window
- [ ] **Low traffic window**: Schedule during off-peak hours if possible
- [ ] **Rollback plan ready**: Know how to restore if something goes wrong
- [ ] **Network access confirmed**: Verify you can reach Neon PostgreSQL (see Known Issues)

### Migration Commands for Prisma 8

Run these commands in order for production migrations:

```bash
# Step 1: Generate/update Prisma client from contract
npx prisma contract emit

# Step 2: Apply schema changes to database
npx prisma db update

# Step 3: Verify database schema matches contract
npx prisma db verify
```

Or use the combined npm script:

```bash
npm run db:migrate:prod
```

### Using the Migration Script

For Windows environments, use the production migration script:

```powershell
# Basic production migration
.\scripts\migrate-prod.ps1

# Dry run (see what would happen without making changes)
.\scripts\migrate-prod.ps1 -DryRun

# Use direct connection (bypasses connection pooler - recommended)
.\scripts\migrate-prod.ps1 -UseDirectConnection

# Skip post-migration verification
.\scripts\migrate-prod.ps1 -SkipVerify
```

The script includes:
- Pre-flight checks (Node.js, dependencies, DATABASE_URL)
- Network connectivity testing to Neon
- Interactive pre-migration checklist
- Step-by-step migration execution
- Post-migration verification
- Detailed error handling with troubleshooting tips

### Post-Migration Verification

After running migrations, verify everything is working:

```bash
# Verify schema matches contract
npx prisma db verify

# Test the application
npm run dev
# Then visit http://localhost:3000/api/health
```

**Manual verification via SQL** (in Neon SQL Editor):

```sql
-- Check table structure
\dt

-- Count records in key tables
SELECT 'Users' as table_name, COUNT(*) as count FROM "User"
UNION ALL
SELECT 'Startups', COUNT(*) FROM "Startup"
UNION ALL
SELECT 'Founders', COUNT(*) FROM "Founder"
UNION ALL
SELECT 'Outreach', COUNT(*) FROM "Outreach";
```

### Rollback Instructions

If a migration fails or causes issues:

**Option 1: Neon Point-in-Time Recovery (Recommended)**

1. Go to [Neon Console](https://console.neon.tech)
2. Select your project
3. Go to "Branches" → Select branch → "Restore"
4. Choose a timestamp before the migration
5. Restore to a new branch or overwrite existing

**Option 2: Manual Schema Rollback**

If you know the specific changes made:

```bash
# Revert to previous contract version (from git)
git checkout HEAD~1 -- src/prisma/contract.prisma

# Generate client and update database
npx prisma contract emit
npx prisma db update
```

**Option 3: Fresh Database**

For non-production or if data can be lost:

```bash
# Reset database completely (WARNING: DESTRUCTIVE)
npx prisma db init --force

# Re-seed data
npm run db:seed
```

### Connection Considerations for Migrations

**Important**: Use **direct connections** (not pooled) for running migrations.

| Connection Type | Use For | Hostname Pattern |
|----------------|---------|------------------|
| Pooled (`-pooler`) | Application runtime (Vercel) | `ep-xxx-pooler.region.aws.neon.tech` |
| Direct | Migrations, seeding, DDL | `ep-xxx.region.aws.neon.tech` |

**Why direct connections for migrations?**
- DDL statements (CREATE TABLE, ALTER TABLE) work better with direct connections
- Connection poolers (PgBouncer) may have issues with long-running DDL
- Neon's pooler is optimized for application queries, not schema changes

**Setting up dual connections:**

```env
# .env file
# Pooled connection for the application
DATABASE_URL="postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/db?sslmode=require"

# Direct connection for migrations (optional but recommended)
DIRECT_DATABASE_URL="postgresql://user:pass@ep-xxx.region.aws.neon.tech/db?sslmode=require"
```

---

## Known Issues and Troubleshooting

### Corporate Firewall Blocking Neon Connections

**Symptom**: Connection timeout or "could not connect to server" errors

**Cause**: Corporate firewalls may block outbound connections to Neon PostgreSQL on ports 5432/5433

**Solutions**:

1. **Run from home network**: No corporate firewall restrictions
2. **Use VPN**: Connect to a VPN that allows database connections
3. **Use cloud CI/CD**: Run migrations from GitHub Actions or Vercel build
4. **Request firewall exception**: Ask IT to allow `*.neon.tech` on ports 5432, 5433

**Testing connectivity** (PowerShell):

```powershell
Test-NetConnection -ComputerName ep-xxx.region.aws.neon.tech -Port 5432
```

### Connection Pooler Issues During Migrations

**Symptom**: Migrations hang or fail with timeout errors

**Cause**: Using pooled connection (`-pooler`) for DDL operations

**Solution**: Use direct connection string (remove `-pooler` from hostname)

### "Too Many Connections" Error

**Symptom**: `FATAL: too many connections for role`

**Cause**: Neon free tier has 100 connection limit; serverless functions may exhaust this

**Solutions**:

1. Use pooled connection for application (`-pooler`)
2. Close unused database clients
3. Implement connection retry logic in application

### Migration Fails with Schema Mismatch

**Symptom**: `Database schema differs from Prisma contract`

**Solutions**:

```bash
# Check current schema state
npx prisma db verify

# If minor drift, force update
npx prisma db update --force

# If major issues, consider fresh init (WARNING: data loss)
npx prisma db init --force
```

### SSL Certificate Errors

**Symptom**: SSL connection errors to Neon

**Solution**: Ensure `?sslmode=require` is in your connection string

```env
DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"
```

---

## Seeding Data

After setting up the database, seed it with the curated Indian startup data:

```bash
# Seed the database
npm run db:seed
# or
npx tsx prisma/seed.ts
```

The seed script will:
- Load startup data from `prisma/seed-data/startups.json`
- Insert 50+ Indian startups with founder information
- Skip duplicates if re-run (safe to run multiple times)
- Display a summary of inserted records

### Seed Data Contents

| Data | Description |
|------|-------------|
| **Startups** | 50+ Indian companies (Zerodha, Razorpay, CRED, Swiggy, etc.) |
| **Industries** | Fintech, EdTech, HealthTech, E-commerce, SaaS, Mobility, etc. |
| **Founders** | Name, role, LinkedIn, bio, education, experience, skills |
| **Locations** | Major Indian cities (Bangalore, Mumbai, Delhi NCR, Chennai, etc.) |
| **Stages** | seed, series-a through series-k, public, acquired, profitable |

### Validating Seed Data

Run the seed data validation tests before seeding:

```bash
npm run test -- prisma/seed.test.ts
```

This verifies:
- JSON format is valid and parseable
- All required fields are present
- Education/experience/skills JSON arrays are valid
- At least 50 startups exist (Requirement 2.1)
- Data quality (unique names, diverse industries/locations)

### Verifying Seed Data

After seeding, verify the data was inserted:

```sql
-- Connect to your Neon database via their SQL Editor
SELECT COUNT(*) as startup_count FROM "Startup";
SELECT COUNT(*) as founder_count FROM "Founder";
```

Expected: 50+ startups and their corresponding founders.

---

## Vercel Deployment

### Environment Variables

Add these environment variables in Vercel Dashboard → Project Settings → Environment Variables:

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | Neon PostgreSQL pooled connection | `postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/db?sslmode=require` |
| `NEXTAUTH_SECRET` | Random 32+ char secret for sessions | `openssl rand -base64 32` |
| `NEXTAUTH_URL` | Your production URL | `https://your-app.vercel.app` |
| `GROQ_API_KEY` | Groq API key for LLM | Get from https://console.groq.com |
| `RESEND_API_KEY` | Resend API key for emails | Get from https://resend.com |
| `TEST_MODE` | Enable email test mode | `true` (recommended initially) |

### Deployment Steps

1. **Push to GitHub**:
   ```bash
   git push origin main
   ```

2. **Import to Vercel**:
   - Go to https://vercel.com/new
   - Import your GitHub repository
   - Framework preset: Next.js (auto-detected)

3. **Configure Environment Variables**:
   - Add all variables listed above
   - Ensure `DATABASE_URL` uses the pooled Neon connection

4. **Deploy**:
   - Click "Deploy"
   - Vercel runs `npm run build` automatically
   - `postinstall` script generates Prisma client

5. **Post-Deployment**:
   - Run database migrations (if not already done)
   - Seed the database with startup data

### Build Configuration

The `package.json` includes a `postinstall` script that runs `prisma contract emit` automatically during Vercel builds:

```json
{
  "scripts": {
    "postinstall": "prisma contract emit"
  }
}
```

---

## Troubleshooting

### Connection Timeout Errors

**Symptom**: `Connection timeout` or `Too many connections`

**Solution**: 
1. Ensure you're using the pooled connection string (`-pooler`)
2. Check Neon's connection limit (free tier: 100 connections)
3. Verify SSL mode is `require`

### Migration Failures

**Symptom**: `Prisma migration failed` or `Database is out of sync`

**Solution**:
1. Use direct (non-pooled) connection for migrations
2. Run `npx prisma db verify` to check state
3. Reset if needed: `npx prisma db init --force` (WARNING: destructive)

### Seed Script Errors

**Symptom**: `Seed failed with error` or `Cannot find module`

**Solution**:
1. Ensure `tsx` is installed: `npm install tsx`
2. Check `DATABASE_URL` is set in `.env`
3. Run `npm run db:emit` first to generate types

### Vercel Build Failures

**Symptom**: Build fails with Prisma errors

**Solution**:
1. Ensure `DATABASE_URL` is set in Vercel environment variables
2. Add `PRISMA_GENERATE_DATAPROXY=true` for edge runtime (if used)
3. Check build logs for specific error messages

---

## Quick Reference

### Database Commands

```bash
# Generate types from contract
npm run db:emit

# Initialize new database
npm run db:init

# Update schema
npm run db:update

# Verify schema matches
npm run db:verify

# Apply migrations
npm run db:migrate

# Production migration (emit + update + verify)
npm run db:migrate:prod

# Seed database
npm run db:seed
```

### Production Checklist

- [ ] Neon project created
- [ ] Pooled connection string copied
- [ ] Direct connection string copied (for migrations)
- [ ] `DATABASE_URL` set in Vercel
- [ ] `NEXTAUTH_SECRET` generated and set
- [ ] `NEXTAUTH_URL` set to production URL
- [ ] `GROQ_API_KEY` configured (for email generation)
- [ ] `RESEND_API_KEY` configured (for email sending)
- [ ] Database migrations applied (`npm run db:migrate:prod`)
- [ ] Database schema verified (`npm run db:verify`)
- [ ] Database seeded with startup data (`npm run db:seed`)
- [ ] Health check endpoint verified (`/api/health`)
