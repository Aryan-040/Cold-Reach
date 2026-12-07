# Deployment Verification Checklist

This checklist ensures all requirements are met before and after deployment of the Cold Email Tool.

## Pre-Deployment Checks

### Build & Code Quality
- [ ] All tests pass (`npm run test`)
- [ ] Build succeeds (`npm run build`)
- [ ] No TypeScript errors (`npx tsc --noEmit`)
- [ ] Linting passes (`npm run lint`)
- [ ] No console errors in browser dev tools

### Environment Configuration
- [ ] `DATABASE_URL` configured with Neon PostgreSQL connection string
- [ ] `NEXTAUTH_SECRET` set (32+ character random string)
- [ ] `NEXTAUTH_URL` matches deployment URL
- [ ] `GROQ_API_KEY` configured for LLM integration
- [ ] `RESEND_API_KEY` configured for email delivery (optional)
- [ ] `EMAIL_FROM` set to verified sender address (optional)
- [ ] `TEST_MODE` set appropriately (`"true"` for staging, `"false"` for production)
- [ ] No secrets committed to repository

### Database Setup
- [ ] Prisma client generated (`npm run db:emit`)
- [ ] Database schema applied (`npm run db:update`)
- [ ] Database migrations verified (`npm run db:verify`)
- [ ] Database seeded with 50+ Indian startups (`npm run db:seed`)

## API Health Checks

### Core Endpoints
- [ ] `GET /api/health` returns 200 OK with status object
- [ ] Database connectivity confirmed in health response
- [ ] Response includes `status`, `database`, and `timestamp` fields

### Authentication Endpoints
- [ ] `POST /api/auth/register` creates new user accounts
- [ ] `POST /api/auth/[...nextauth]` handles login/logout
- [ ] `POST /api/auth/reset-password` sends password reset emails
- [ ] Protected endpoints return 401 without valid session

## Authentication Flow

### User Registration
- [ ] Registration form validates email format
- [ ] Registration form enforces password requirements
- [ ] Duplicate email addresses are rejected
- [ ] User created successfully in database
- [ ] User can log in immediately after registration

### User Login
- [ ] Valid credentials return session token
- [ ] Invalid credentials show error message
- [ ] JWT token expires after 7 days
- [ ] Refresh token rotation works

### Password Reset
- [ ] Reset request sends email (test mode: to user's own email)
- [ ] Reset link with token is valid for 24 hours
- [ ] New password can be set successfully
- [ ] Old password no longer works after reset

### Protected Routes
- [ ] Unauthenticated users redirected to login
- [ ] Dashboard requires authentication
- [ ] Profile pages require authentication
- [ ] API endpoints return 401 without session

## Core Features

### Profile Management (Requirement 1)
- [ ] **1.1** CV upload parses PDF and DOCX files within 10 seconds
- [ ] **1.2** Manual profile entry form available with all required fields
- [ ] **1.3** Missing fields from CV parsing highlighted for manual entry
- [ ] **1.4** Profile validation requires education + (experience OR skills)
- [ ] **1.5** Profile editing works for all fields while logged in
- [ ] **1.6** Profile data persists in PostgreSQL database

### Founder Discovery (Requirement 2)
- [ ] **2.1** Database contains 50+ Indian startups with founder info
- [ ] **2.2** Founders displayed ranked by match score (highest first)
- [ ] **2.3** Match scoring follows weighted algorithm:
  - Same institution: 25 points
  - Same employer: 20 points
  - Same industry: 15 points
  - Overlapping skills: 10 points each (max 30)
  - Same location: 10 points
- [ ] **2.4** Founder detail view shows full profile and commonalities
- [ ] **2.5** Filtering by industry, stage, location, min score works
- [ ] **2.6** Search by founder name or company name works

### Email Generation (Requirement 3)
- [ ] **3.1** AI generates personalized email within 5 seconds
- [ ] **3.2** Email includes: subject (<60 chars), greeting, commonality, value prop, CTA
- [ ] **3.3** Generated emails are 100-200 words
- [ ] **3.4** Email displayed in editable textarea
- [ ] **3.5** Regenerate button creates alternative version
- [ ] **3.6** Auto-save drafts every 30 seconds

### Email Sending (Requirement 4)
- [ ] **4.1** Test mode redirects emails to user's own address
- [ ] **4.2** Test mode prepends "[TEST] Original recipient:" to subject
- [ ] **4.3** Send button delivers email via Resend
- [ ] **4.4** Failed sends retain email as draft with error message
- [ ] **4.5** Successful sends recorded in outreach history
- [ ] **4.6** Duplicate warning shown for same founder within 7 days

### Outreach Tracking (Requirement 5)
- [ ] **5.1** Dashboard shows: total sent, drafts, founders contacted
- [ ] **5.2** Outreach list shows: founder, company, subject, date, status
- [ ] **5.3** Sorting by date, name, company, status works
- [ ] **5.4** Filtering by status and date range works
- [ ] **5.5** Outreach detail allows manual status updates
- [ ] **5.6** CSV export downloads complete outreach history

### Authentication (Requirement 6)
- [ ] **6.1** Email/password registration with validation
- [ ] **6.2** Secure login with bcrypt hashing and JWT tokens
- [ ] **6.3** Sessions valid for 7 days with refresh support
- [ ] **6.4** API endpoints protected with auth middleware
- [ ] **6.5** Unauthorized requests return 401 and redirect to login
- [ ] **6.6** Logout invalidates current session
- [ ] **6.7** Password reset via email link

### Database (Requirement 7)
- [ ] **7.1** Prisma ORM with Neon PostgreSQL connected
- [ ] **7.2** All data models defined: User, Founder, Startup, Education, etc.
- [ ] **7.3** Foreign key relationships properly implemented
- [ ] **7.4** Indexes on User.email, Founder.email, Startup.industry, Outreach.userId
- [ ] **7.5** Prisma migrations with version control
- [ ] **7.6** Soft delete implemented for User and Outreach records

### Frontend UI (Requirement 8)
- [ ] **8.1** Responsive design works on desktop (1024px+) and tablet (768px+)
- [ ] **8.2** Navigation flow: Dashboard → Profile → Founders → Email → History
- [ ] **8.3** Pagination/infinite scroll for founder list (20 items/page)
- [ ] **8.4** Loading states and skeleton screens for async operations
- [ ] **8.5** Toast notifications for success/error states
- [ ] **8.6** Consistent design system (colors, typography, spacing)
- [ ] **8.7** Focus states for keyboard navigation

### API Architecture (Requirement 9)
- [ ] **9.1** RESTful endpoints: auth, users, founders, startups, outreach, email
- [ ] **9.2** Consistent JSON format: `{ success, data?, error? }`
- [ ] **9.3** Zod validation on all POST/PUT endpoints
- [ ] **9.4** Rate limiting: 100/min auth, 20/min unauth
- [ ] **9.5** Rate exceeded returns 429 with Retry-After header
- [ ] **9.6** Request logging: timestamp, endpoint, method, user ID, status, duration

### Deployment (Requirement 10)
- [ ] **10.1** Deployable to Vercel free tier
- [ ] **10.2** All config via environment variables
- [ ] **10.3** README with setup instructions, env vars, migration steps
- [ ] **10.4** Health check endpoint at `/api/health`
- [ ] **10.5** Graceful error handling with user-friendly messages
- [ ] **10.6** No secrets committed to repository

## Performance Checks

### Page Load Performance
- [ ] Initial page load under 3 seconds
- [ ] Dashboard renders within 2 seconds
- [ ] Founder list loads with pagination in under 2 seconds

### API Response Times
- [ ] Email generation completes within 5 seconds
- [ ] Match score calculation is near-instant
- [ ] Database queries execute under 500ms

### Client-Side
- [ ] No console errors in browser
- [ ] No memory leaks during navigation
- [ ] React Query caching works correctly

## Security Checks

### Transport Security
- [ ] HTTPS enforced in production
- [ ] No mixed content warnings
- [ ] Secure cookies in production

### Authentication Security
- [ ] Passwords hashed with bcrypt (12 rounds)
- [ ] JWT tokens have appropriate expiry
- [ ] Session invalidation works on logout
- [ ] Protected routes enforce authentication

### Data Security
- [ ] No PII in server logs
- [ ] Soft delete preserves data for GDPR
- [ ] SQL injection prevented via Prisma
- [ ] No secrets exposed in client-side code

### API Security
- [ ] Rate limiting active on all endpoints
- [ ] Input validation on all user inputs
- [ ] File upload restricted to PDF/DOCX, max 5MB
- [ ] CORS configured appropriately

## Test Results Summary

### Unit Tests (Vitest)
- Total Tests: ___
- Passed: ___
- Failed: ___
- Coverage: ___%

### E2E Tests (Playwright)
- Total Tests: ___
- Passed: ___
- Failed: ___

### Property-Based Tests (fast-check)
- Matching algorithm bounds: Pass/Fail
- Matching algorithm determinism: Pass/Fail
- Commonality-score consistency: Pass/Fail
- Empty profile zero score: Pass/Fail

## Known Issues and Warnings

Document any known issues, warnings, or limitations discovered during verification:

| Issue | Severity | Description | Workaround |
|-------|----------|-------------|------------|
| | | | |

## Sign-off

| Role | Name | Date | Status |
|------|------|------|--------|
| Developer | | | ☐ Verified |
| Tester | | | ☐ Verified |
| Reviewer | | | ☐ Approved |

---

## Verification Commands

Quick reference for verification commands:

```bash
# Build verification
npm run build

# Run all tests
npm test

# Run E2E tests
npm run test:e2e

# Check TypeScript
npx tsc --noEmit

# Lint check
npm run lint

# Database verification
npm run db:verify

# Health check (after starting server)
curl http://localhost:3000/api/health
```

## Post-Deployment Checklist

After deployment, verify these in the production environment:

- [ ] Application accessible at production URL
- [ ] Health endpoint returns success
- [ ] Can register new account
- [ ] Can log in and access dashboard
- [ ] Can browse founders with match scores
- [ ] Can generate email for a founder
- [ ] Can send test email (in test mode)
- [ ] Dashboard stats display correctly
- [ ] CSV export downloads

---

*Last Updated: Verification Checklist v1.0*
