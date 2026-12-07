# Cold Email Tool for Indian Startup Founders

A cold-emailing tool designed to help users connect with Indian startup founders using AI-generated personalized emails. Built for the Proofr Tech Internship Assignment.

## Features

- 🎯 **Smart Founder Matching** — Algorithm matches founders based on shared education, work experience, skills, and location with weighted scoring
- 🤖 **AI-Powered Email Generation** — Personalized cold emails generated using Groq LLM (Llama 3) with commonality-based content
- 📄 **CV Parsing** — Upload PDF or DOCX resumes to auto-fill your profile with education, experience, and skills
- 📊 **Outreach Dashboard** — Track sent emails, drafts, and response status in one place
- 📧 **Test Mode** — Safe email sending that redirects all emails to yourself during development
- 🔐 **Secure Authentication** — NextAuth.js with JWT sessions, bcrypt password hashing, and protected routes
- 📈 **50+ Indian Startups** — Pre-loaded database of Indian startups with founder information
- 📥 **CSV Export** — Export outreach history for external tracking and analysis

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Framework** | Next.js 14 (App Router) |
| **Frontend** | React 18, Tailwind CSS, Lucide Icons |
| **Backend** | Next.js API Routes, NextAuth.js v5 |
| **Database** | Neon PostgreSQL (Serverless) |
| **ORM** | Prisma 8 (Contract-based workflow) |
| **LLM** | Groq (Llama 3 70B) |
| **Email** | Resend |
| **State Management** | TanStack Query (React Query) |
| **Validation** | Zod |
| **Testing** | Vitest, Playwright, fast-check |

## Quick Start

### Prerequisites

- Node.js 18+ ([Download](https://nodejs.org/))
- npm or pnpm
- Neon PostgreSQL account ([Sign up free](https://neon.tech))
- Groq API key ([Get free key](https://console.groq.com))

### Installation

1. **Clone and install dependencies:**

```bash
cd cold-email-tool
npm install
```

2. **Set up environment variables:**

```bash
cp .env.example .env
```

3. **Configure your `.env` file:**

```env
# Required
DATABASE_URL="postgresql://user:pass@ep-xxx.neon.tech/dbname?sslmode=require"
NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"
NEXTAUTH_URL="http://localhost:3000"
GROQ_API_KEY="your-groq-api-key"

# Optional (for email sending)
RESEND_API_KEY="your-resend-api-key"
EMAIL_FROM="outreach@yourdomain.com"
TEST_MODE="true"
```

4. **Set up the database:**

```bash
# Generate Prisma client types
npm run db:emit

# Create/update database schema
npm run db:update

# Seed with startup data
npm run db:seed

# Or run all three steps at once:
npm run db:setup
```

5. **Start development server:**

```bash
npm run dev
```

6. **Open [http://localhost:3000](http://localhost:3000)**

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | Neon PostgreSQL connection string with `?sslmode=require` |
| `NEXTAUTH_SECRET` | Yes | Random 32-character string for JWT encryption |
| `NEXTAUTH_URL` | Yes | Application URL (`http://localhost:3000` for dev) |
| `GROQ_API_KEY` | Yes | API key for Groq LLM email generation |
| `RESEND_API_KEY` | No | API key for Resend email service |
| `EMAIL_FROM` | No | Sender email (must be verified in Resend) |
| `TEST_MODE` | No | `"true"` to redirect emails to yourself (default: `"true"`) |
| `LLM_MODEL` | No | Groq model ID (default: `llama3-70b-8192`) |

## Project Structure

```
cold-email-tool/
├── docs/
│   ├── DEPLOYMENT.md        # Deployment and Neon setup guide
│   └── VERIFICATION_CHECKLIST.md  # Pre/post-deployment verification
├── e2e/                     # Playwright E2E tests
├── prisma/
│   └── seed-data/
│       └── startups.json    # Indian startup/founder data
├── scripts/
│   ├── seed.ts              # Database seeding script
│   ├── seed.test.ts         # Seed data validation tests
│   ├── setup-db.ps1         # Windows database setup
│   └── setup-db.sh          # Unix/Mac database setup
├── src/
│   ├── app/
│   │   ├── api/             # API route handlers
│   │   │   ├── auth/        # Authentication endpoints
│   │   │   ├── email/       # Email generation/sending
│   │   │   ├── founders/    # Founder discovery
│   │   │   ├── health/      # Health check
│   │   │   ├── outreach/    # Outreach tracking
│   │   │   └── users/       # User profile management
│   │   ├── (auth)/          # Auth pages (login, register)
│   │   ├── dashboard/       # Main dashboard
│   │   ├── founders/        # Founder browsing
│   │   ├── outreach/        # Outreach history
│   │   └── profile/         # Profile management
│   ├── components/          # React components
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # Utilities and services
│   ├── prisma/              # Prisma schema and client
│   ├── providers/           # React context providers
│   └── types/               # TypeScript type definitions
├── .env.example             # Environment template
├── package.json
├── playwright.config.ts     # E2E test configuration
├── tailwind.config.ts
└── vitest.config.ts         # Unit test configuration
```

## API Endpoints

### Authentication

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register` | POST | Create new user account |
| `/api/auth/[...nextauth]` | * | NextAuth.js handlers (login, logout, session) |
| `/api/auth/reset-password` | POST | Request password reset email |
| `/api/auth/reset-password/confirm` | POST | Confirm password reset |

### Users

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/users/me` | GET | Get current user profile |
| `/api/users/me` | PUT | Update user profile |
| `/api/users/cv` | POST | Upload and parse CV (PDF/DOCX) |
| `/api/users/education` | POST/PUT/DELETE | Manage education entries |
| `/api/users/experience` | POST/PUT/DELETE | Manage work experience |
| `/api/users/skills` | POST/DELETE | Manage skills |

### Founders

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/founders` | GET | List founders with match scores |
| `/api/founders/:id` | GET | Get founder details with commonalities |
| `/api/founders/search` | GET | Search founders by name/company |

**Query Parameters:**
- `industry` — Filter by startup industry
- `stage` — Filter by funding stage (seed, series-a, etc.)
- `location` — Filter by city/region
- `minScore` — Minimum match score (0-100)
- `page`, `limit` — Pagination

### Email

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/email/generate` | POST | Generate personalized email for a founder |
| `/api/email/send` | POST | Send email (test mode respects `TEST_MODE` env) |

### Outreach

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/outreach` | GET | List outreach history |
| `/api/outreach/:id` | GET | Get outreach details |
| `/api/outreach/:id` | PUT | Update outreach status |
| `/api/outreach/drafts` | GET/POST/PUT/DELETE | Manage email drafts |
| `/api/outreach/stats` | GET | Dashboard statistics |
| `/api/outreach/export` | GET | Export CSV of outreach history |

### System

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check with database connectivity status |

## Testing

### Unit Tests (Vitest)

```bash
# Run all tests
npm test

# Run with watch mode
npm run test:watch

# Run with coverage
npm run test:coverage
```

### E2E Tests (Playwright)

```bash
# Run E2E tests headlessly
npm run test:e2e

# Run with UI mode
npm run test:e2e:ui

# Run with browser visible
npm run test:e2e:headed

# Debug mode
npm run test:e2e:debug
```

### Test Coverage

- **Unit tests**: Matching algorithm, CV parser, validation schemas
- **Integration tests**: All API endpoints, authentication flows
- **E2E tests**: Complete user journey (register → profile → browse → email → send)

## Database Seeding

The database includes 50+ Indian startups with founder information from the curated seed data.

### Running the Seed Script

```bash
# Run seed script
npm run db:seed

# Or directly with tsx
npx tsx scripts/seed.ts
```

### Seed Data Contents

The seed data (`prisma/seed-data/startups.json`) includes:

| Field | Description |
|-------|-------------|
| **Company name** | Official startup name (e.g., Zerodha, Razorpay) |
| **Industry** | Sector like Fintech, EdTech, HealthTech, etc. |
| **Stage** | Funding stage (seed, series-a, series-f, public, etc.) |
| **Location** | City in India (Bangalore, Mumbai, Delhi NCR, etc.) |
| **Founder names** | Full names of founders |
| **Founder emails** | Contact emails (when publicly available) |
| **LinkedIn profiles** | Founder LinkedIn URLs |
| **Education** | JSON array of education history |
| **Experience** | JSON array of work experience |
| **Skills** | JSON array of professional skills |

### Seed Data Format Example

```json
{
  "startups": [
    {
      "name": "Razorpay",
      "domain": "Payment Gateway",
      "industry": "Fintech",
      "stage": "series-f",
      "location": "Bangalore",
      "foundedYear": 2014,
      "website": "https://razorpay.com",
      "description": "Full-stack payments platform for businesses in India",
      "founders": [
        {
          "name": "Harshil Mathur",
          "role": "CEO & Co-founder",
          "email": null,
          "linkedinUrl": "https://linkedin.com/in/harshilmathur",
          "bio": "Co-founder and CEO of Razorpay",
          "education": "[{\"institution\": \"IIT Roorkee\", \"degree\": \"B.Tech\", \"year\": 2013}]",
          "experience": "[{\"company\": \"Olacabs\", \"role\": \"Software Developer\", \"duration\": \"2013-2014\"}]",
          "skills": "[\"Payments\", \"Fintech\", \"Product Management\"]"
        }
      ]
    }
  ]
}
```

### Idempotent Seeding

The seed script is designed to be run multiple times safely:
- Existing startups (by name) are skipped
- Existing founders (by name + startup) are skipped
- New records are only created if they don't already exist
- Summary statistics are shown after each run

### Validating Seed Data

Run the seed data validation tests to ensure data integrity:

```bash
npm run test -- scripts/seed.test.ts
```

This verifies:
- JSON format is valid
- All required fields are present
- Education/experience/skills JSON can be parsed
- At least 50 startups exist (Requirement 2.1)
- Data quality checks (unique names, diverse industries/locations)

### Troubleshooting Seed Script

**Error: Cannot connect to database**
```bash
# Ensure DATABASE_URL is set in .env
# Use direct connection (not pooled) for seeding
```

**Error: Module not found**
```bash
# Generate Prisma types first
npm run db:emit
```

**Error: Table does not exist**
```bash
# Initialize/update database schema first
npm run db:update
```

## Database Commands

Prisma 8 uses a contract-based workflow:

```bash
# Generate TypeScript types from schema
npm run db:emit

# Create/update database to match contract
npm run db:update

# Verify database matches contract
npm run db:verify

# Apply planned migrations
npm run db:migrate

# Seed database with startup data
npm run db:seed

# Full setup (emit + update + seed)
npm run db:setup
```

## Deployment

Detailed deployment instructions are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

### Verification Checklist

Before deploying, review the [Verification Checklist](docs/VERIFICATION_CHECKLIST.md) to ensure all requirements are met.

### Quick Deploy to Vercel

1. Push code to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy

### Environment Variables for Production

```env
DATABASE_URL="postgresql://...@..neon.tech/prod_db?sslmode=require"
NEXTAUTH_SECRET="production-secret-32-chars"
NEXTAUTH_URL="https://your-app.vercel.app"
GROQ_API_KEY="your-groq-key"
RESEND_API_KEY="your-resend-key"
EMAIL_FROM="outreach@yourverifieddomain.com"
TEST_MODE="false"
```

## Matching Algorithm

The system matches users with founders based on weighted commonalities:

| Factor | Points | Description |
|--------|--------|-------------|
| Same Institution | 25 | Same college/university |
| Same Employer | 20 | Worked at the same company |
| Same Industry | 15 | Experience in same sector |
| Overlapping Skills | 10 each | Per matching skill (max 30) |
| Same Location | 10 | Same city/region |

**Maximum possible score: 100 points**

## Known Limitations

1. **Corporate Firewalls** — Email delivery may be blocked by corporate firewalls; use test mode for development
2. **LLM Rate Limits** — Groq free tier is limited to 30 requests/minute
3. **Email Sending** — Resend free tier allows 100 emails/month
4. **CV Parsing** — Complex or image-heavy CVs may not parse completely; manual editing is available
5. **Founder Emails** — Some founder emails in the database are placeholders; verify before production use

## Development Notes

- **Test Mode**: Enabled by default (`TEST_MODE="true"`) — all emails redirect to your own email address
- **Hot Reload**: Next.js development server supports hot reload
- **Type Safety**: Full TypeScript with Prisma-generated types
- **Linting**: ESLint configured; run `npm run lint`

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License — see [LICENSE](../LICENSE.txt) for details.

---

Built with ❤️ for the Proofr Tech Internship Assignment
