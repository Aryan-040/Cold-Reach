# ColdReach: Cold Emailing Tool for Indian Startup Founders

**Proofr Tech Internship - Methodology Document**

**Author**: Aryan Singh  
**Date**: December 2024  
**GitHub**: https://github.com/Aryan-040/Cold-Reach  
**Live Demo**: [Hosted Link]

---

## 1. Approach

### The Problem as I Understood It

The assignment was to build a cold-emailing tool inspired by Mapped.com, but tailored for Indian startup founders instead of investment banking professionals. The core challenge was threefold:

1. **Profile Extraction** - Parse a user's CV/resume to extract their professional background (education, experience, skills)
2. **Intelligent Matching** - Build a database of Indian startups and rank founders by relevance to the user based on shared connections
3. **Personalized Outreach** - Generate genuine, personalized cold emails and track outreach status

### What I Built

ColdReach is a full-stack web application that enables users to:

- Upload their CV (PDF/DOCX) or manually enter their professional profile
- Browse 53 curated Indian startups with 100+ founders
- See founders ranked by match score based on shared education, employers, industry, skills, and location
- Generate AI-powered personalized cold emails using Groq's free LLM tier
- Track outreach status (Draft → Sent → Replied → Meeting Scheduled)

### From Minimal Brief to Product

My development approach followed these phases:

**Week 1: Research & Planning**
- Studied Mapped.com's UX flow in detail (every screen, interaction, and copy)
- Defined requirements document with 95+ acceptance criteria
- Designed the database schema and API contracts
- Researched Indian startup ecosystem for data sourcing

**Week 2: Core Infrastructure**
- Set up Next.js 14 with App Router, TypeScript, and Tailwind CSS
- Configured Prisma ORM with Neon PostgreSQL (serverless)
- Implemented authentication with NextAuth.js v5 (JWT sessions)
- Built CV parsing service (pdf-parse + mammoth for DOCX)

**Week 3: Matching & Email Generation**
- Implemented the 5-factor matching algorithm with weighted scoring
- Integrated Groq's free tier for email generation (Llama 3 70B)
- Built the founders browse, filter, and search UI
- Created email preview, edit, and regenerate flows

**Week 4: Polish & Testing**
- Added outreach tracking dashboard
- Implemented duplicate prevention (90-day cooldown)
- Built test mode for safe email testing without sending to real founders
- Added onboarding flow with Mapped-style minimal design
- Wrote unit tests (Vitest) and E2E tests (Playwright)

---

## 2. Data Sourcing

### How I Sourced the Database

I compiled **53 Indian startups with 100+ founders** using a combination of:

**Public Directories**
- **Inc42** - India's largest tech startup media platform
- **YourStory** - Indian startup news and profiles
- **Tracxn** - Startup research platform (free tier)
- **LinkedIn** company pages (manual verification)

### Selection Criteria (startups I would genuinely want to work at)

- **Funding Stage**: Seed to Series F+ (excludes pre-seed/idea stage)
- **Industry Diversity**: Fintech, EdTech, HealthTech, SaaS, D2C, AgriTech, Logistics
- **Growth Trajectory**: Active hiring, recent funding, or profitable
- **Location**: Major Indian tech hubs (Bangalore, Mumbai, Delhi NCR, Hyderabad, Pune)
- **Personal Interest**: Products/missions I find compelling

### Data Structure per Startup

```json
{
  "name": "Zerodha",
  "domain": "Stock Broking & Trading",
  "industry": "Fintech",
  "stage": "profitable",
  "location": "Bangalore",
  "foundedYear": 2010,
  "website": "https://zerodha.com",
  "description": "India's largest retail stock broker...",
  "founders": [
    {
      "name": "Nithin Kamath",
      "role": "CEO & Co-founder",
      "linkedinUrl": "https://www.linkedin.com/in/nithin-kamath",
      "bio": "...",
      "education": "[JSON array]",
      "experience": "[JSON array]",
      "skills": "[JSON array]"
    }
  ]
}
```

### Founder Information Sources

- LinkedIn profiles (public information only)
- Company "About Us" and "Team" pages
- Podcast interviews and conference talks
- Crunchbase profiles (free tier)

### Industry Breakdown

| Industry | Count | Examples |
|----------|-------|----------|
| Fintech | 12 | Zerodha, Razorpay, CRED, Groww |
| SaaS/B2B | 10 | Freshworks, Zoho, Postman, Chargebee |
| EdTech | 6 | BYJU'S, Unacademy, upGrad, PhysicsWallah |
| FoodTech | 5 | Swiggy, Zomato, Licious |
| HealthTech | 5 | PharmEasy, Practo, Cure.fit |
| E-commerce/D2C | 5 | Meesho, Nykaa, boAt |
| Logistics | 4 | Delhivery, Shiprocket |
| AgriTech | 3 | DeHaat, Ninjacart |
| Others | 3 | Ola, Urban Company, Spinny |

---

## 3. Email-Finding Method

### The Challenge

Founder emails are not publicly available on most platforms. Here's my approach:

### Strategy 1: Pattern-Based Email Discovery

Most companies follow predictable email patterns:

```
firstname@company.com          (most common)
firstname.lastname@company.com
f.lastname@company.com
firstnamelastname@company.com
```

**Tool**: Use free email pattern tools to discover company format:

- **Hunter.io** - 50 free searches/month, reveals company patterns
- **RocketReach** - 5 free lookups
- **Clearbit Connect** - Chrome extension, limited free tier

### Strategy 2: Email Verification

After guessing the email pattern, verify deliverability:

**Free/Low-Cost Verification Tools**:
- **MailTester.ninja** - Free SMTP verification
- **Verify-Email.org** - Free basic verification
- **NeverBounce** - $0.003/email for bulk

### Cost Analysis per 1,000 Founders

| Method | Tool | Cost |
|--------|------|------|
| Pattern Discovery | Hunter.io (1000 searches) | $49/month |
| Email Verification | NeverBounce (1000 emails) | $3.00 |
| **Total** | | **~$52/1,000 founders** |

**Frugal Alternative (what I used)**:
- Manual LinkedIn research (free)
- Pattern guessing + free verification tools
- Estimated cost: $0-5 for 100 founders (time-intensive)

### Strategy 3: LinkedIn Outreach as Backup

For founders where email isn't discoverable:

- InMail via LinkedIn Premium ($30/month for 5 credits)
- Connection request + message (free, lower response rate)

### Implementation Note

In this assignment, I did not store or use real founder emails to respect privacy. The email field is `null` in the database. The tool is designed to work with emails once sourced through the methods above.

---

## 4. Matching and Personalization

### The Matching Algorithm

I implemented a weighted multi-factor scoring system (0-100 points):

| Factor | Points | Rationale |
|--------|--------|-----------|
| Same educational institution | 25 | Strongest alumni bond |
| Same previous employer | 20 | Shared company culture/network |
| Same industry experience | 15 | Domain expertise relevance |
| Overlapping skills (per skill) | 10 | Technical alignment |
| Max skill points | 30 | Caps at 3 matching skills |
| Same city/region | 10 | Geographic proximity |
| **Maximum Score** | **100** | |

### Matching Implementation

```typescript
// Example: Education matching with fuzzy comparison
function matchEducation(user: UserProfile, founder: FounderProfile): Commonality | null {
  for (const userEdu of user.education) {
    for (const founderEdu of founder.education) {
      // Exact match (after normalization)
      if (stringsMatch(userEdu.institution, founderEdu.institution)) {
        return {
          type: 'education',
          description: `Both attended ${userEdu.institution}`,
          points: 25,
        };
      }
      // Partial match (e.g., "IIT Bombay" vs "IIT-B")
      if (stringsContainMatch(userEdu.institution, founderEdu.institution)) {
        return { type: 'education', description: `...`, points: 25 };
      }
    }
  }
  return null;
}
```

### Location Matching with Indian City Aliases

```typescript
const cityAliases: Record<string, string[]> = {
  bangalore: ['bengaluru', 'blr'],
  mumbai: ['bombay'],
  chennai: ['madras'],
  kolkata: ['calcutta'],
  gurgaon: ['gurugram'],
  delhi: ['new delhi', 'ncr'],
};
```

### Keeping Emails True and Personal

Personalization is not "mail merge." Each email is genuinely crafted based on:

1. **Lead with the strongest connection** - If you share an alma mater, that's the hook
2. **Be specific** - "Both attended IIT Delhi" not "we have similar backgrounds"
3. **Show genuine interest** - Reference the founder's actual work/product
4. **Low-commitment ask** - "15-minute call" not "hire me"

### Email Generation Prompt (excerpt)

```
You are writing a brief, personalized cold email from {user.name} to {founder.name}, 
founder of {startup.name}.

SHARED CONNECTIONS (prioritized by strength):
- Both attended IIT Delhi (strength: 25 points)
- Both worked at Google (strength: 20 points)
- Shared skill: Python (strength: 10 points)

CONSTRAINTS:
- Keep email between 100-200 words
- Subject line under 60 characters
- NO generic phrases like "I hope this email finds you well"
- Write as a real person would, not as a template
```

---

## 5. Tools and AI Used

### AI Tools

| Tool | Purpose | Cost |
|------|---------|------|
| Groq API | Email generation (Llama 3 70B) | Free tier (30 req/min) |
| Kiro (Claude) | Agentic coding assistant | Subscription |
| ChatGPT | Research, documentation | Free tier |

### Why Groq?

- **Free tier** - 30 requests/minute, no credit card required
- **Fast inference** - <2 second response times (meets 5-second requirement)
- **Quality models** - Llama 3 70B rivals GPT-3.5 for structured generation
- **Simple API** - Drop-in OpenAI-compatible SDK

### Development Tools

| Tool | Purpose |
|------|---------|
| VS Code + Kiro | AI-assisted development |
| Cursor | Secondary AI code editor |
| Postman | API testing |
| TablePlus | Database inspection |

### Free Tools Used

| Tool | Purpose |
|------|---------|
| Neon PostgreSQL | Serverless database (free tier: 0.5 GB) |
| Vercel | Hosting (free for hobby projects) |
| GitHub | Version control |
| Tailwind CSS | Styling (open source) |
| Lucide Icons | Icon library (open source) |

---

## 6. Tech Stack and Architecture

### Stack Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                             │
│  Next.js 14 (App Router) + React 18 + TypeScript            │
│  Tailwind CSS + Lucide Icons                                │
│  React Query (TanStack) for data fetching                   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      API LAYER                              │
│  Next.js API Routes (Route Handlers)                        │
│  NextAuth.js v5 (JWT Sessions)                              │
│  Zod for request validation                                 │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    SERVICE LAYER                            │
│  CV Parser (pdf-parse, mammoth)                             │
│  Matching Engine (5-factor algorithm)                       │
│  Email Generator (Groq LLM client)                          │
│  Email Sender (Resend SDK)                                  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    DATA LAYER                               │
│  Prisma ORM (8.x with serverless driver)                    │
│  Neon PostgreSQL (serverless)                               │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   EXTERNAL SERVICES                         │
│  Groq API (Llama 3 70B for email generation)                │
│  Resend (transactional email sending)                       │
└─────────────────────────────────────────────────────────────┘
```

### Why These Choices?

| Technology | Why |
|------------|-----|
| Next.js 14 | Full-stack React framework with API routes, server components, edge-ready |
| Prisma 8 | Type-safe ORM with serverless Neon driver, great DX |
| Neon PostgreSQL | Serverless Postgres, free tier, scales to zero |
| NextAuth.js v5 | Industry-standard auth, JWT sessions, middleware integration |
| React Query | Caching, background refetching, optimistic updates |
| Tailwind CSS | Rapid UI development, design system consistency |
| Groq | Free LLM API with fast inference |
| Resend | Developer-friendly email API, 100 free emails/month |

### Key Design Decisions

- **Server Components by default** - Reduces client bundle, improves SEO
- **JWT sessions (not database)** - Stateless, edge-compatible
- **Soft deletes** - User and Outreach records use `deletedAt` timestamp
- **Test mode** - Emails redirect to sender during development
- **90-day duplicate prevention** - Prevents spamming same founder

---

## 7. Costs

### Current Development Costs

| Service | Monthly Cost | Notes |
|---------|--------------|-------|
| Neon PostgreSQL | $0 | Free tier (0.5 GB storage) |
| Groq API | $0 | Free tier (30 req/min) |
| Vercel Hosting | $0 | Hobby tier |
| Resend | $0 | 100 free emails/month |
| **Total** | **$0/month** | |

### Cost at Scale (1,000 users, 10,000 emails/month)

| Service | Monthly Cost | Calculation |
|---------|--------------|-------------|
| Neon PostgreSQL | $19 | Pro tier (10 GB) |
| Groq API | $0-50 | Usage-based, mostly free |
| Vercel Hosting | $20 | Pro tier |
| Resend | $20 | 10,000 emails |
| **Total** | **~$60-90/month** | |

### Cost per Email

- At current scale: **$0** (within free tiers)
- At scale (10K emails): **~$0.006-0.009 per email**

---

## 8. Limitations and Trade-offs

### What Does Not Work Yet

- **No real founder emails** - Privacy-conscious decision; tool is designed but not populated
- **No email tracking pixels** - Open/click tracking not implemented
- **No A/B testing** - Single email variant generation
- **No CRM integration** - No Salesforce/HubSpot sync

### What I Cut (and Why)

| Feature | Reason for Cutting |
|---------|-------------------|
| Email scheduling | Time constraint; can be added with cron jobs |
| Bulk email sending | Intentional - encourages personal review |
| Email templates library | Focus on AI generation over templates |
| Team/workspace features | Single-user MVP scope |
| Analytics dashboard | Basic tracking sufficient for MVP |

### Technical Trade-offs

| Decision | Trade-off |
|----------|-----------|
| JWT sessions | Cannot revoke individual sessions (acceptable for 7-day expiry) |
| Neon serverless | Cold start latency (~200ms) vs always-on database |
| Client-side matching | Faster UX vs server-side pagination for large datasets |
| JSON for founder education/skills | Flexible but no relational integrity |

### Known Issues

- **CV parsing accuracy** - Regex-based extraction isn't perfect for unusual CV formats
- **LLM hallucination** - Occasional nonsensical email content (regenerate usually fixes)
- **No real-time collaboration** - Single-user design

---

## 9. Beyond the Product (Brownie Points)

### If I Were the Founder/Product Owner

**Vision**: ColdReach becomes the definitive platform for warm introductions in the Indian startup ecosystem.

### Feature Roadmap

**Phase 1: Enhanced Personalization**
- **Mutual connections discovery** - "John (your LinkedIn connection) also knows this founder"
- **News/funding alerts** - "Razorpay just raised Series F - good time to reach out"
- **Tone customization** - Formal/casual/enthusiastic sliders

**Phase 2: Response Intelligence**
- **Email tracking** - Open rates, click-through, response time analytics
- **Response templates** - AI-suggested follow-ups based on reply sentiment
- **A/B testing** - Test subject lines and openings

**Phase 3: Network Effects**
- **Community referrals** - "5 ColdReach users have connected with this founder"
- **Success stories** - Anonymized case studies ("User X got a meeting in 2 days")
- **Warm intro requests** - Ask for introductions through mutual connections

### Engineering for Scale

**Current Architecture (MVP)**

```
Next.js monolith → Neon PostgreSQL → Groq API
```

**Scaled Architecture (10K+ users)**

```
                    ┌─────────────┐
                    │   Vercel    │
                    │   Edge      │
                    │  Functions  │
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
        ┌─────────┐  ┌─────────┐  ┌─────────┐
        │ Read    │  │ Email   │  │ Matching│
        │ Replica │  │ Queue   │  │ Service │
        │ (Neon)  │  │ (Redis) │  │ (Worker)│
        └─────────┘  └─────────┘  └─────────┘
              │            │            │
              └────────────┼────────────┘
                           ▼
                    ┌─────────────┐
                    │   Primary   │
                    │    Neon     │
                    │  PostgreSQL │
                    └─────────────┘
```

**Key Scaling Changes**:
- **Read replicas** - Separate read/write for founder browsing vs outreach writes
- **Background queues** - Redis/BullMQ for email generation and sending
- **Edge caching** - Cache founder list at edge (updates rarely)
- **Microservices** - Extract matching and email generation into separate services

### Competitive Differentiation from Mapped

| Mapped | ColdReach (Vision) |
|--------|-------------------|
| Investment banking focus | Indian startup ecosystem |
| Paid subscription | Freemium with upgrade path |
| Email-only | Multi-channel (email, LinkedIn, Twitter) |
| Individual users | Teams with shared pipelines |
| US/global | India-first with regional insights |

### Monetization Ideas

- **Freemium tier** - 10 emails/month free, $9/month for unlimited
- **Email credits** - Pay-per-send model ($0.10/email)
- **Premium founder data** - Verified emails, response rate stats
- **Enterprise** - Team seats, CRM integration, analytics

---

## Conclusion

Building ColdReach was an exercise in product thinking under constraints. With a minimal brief and a tight deadline, I focused on:

- **Core functionality over features** - The email flow works end-to-end
- **Data quality over quantity** - 53 real startups with accurate founder info
- **Genuine personalization** - AI-generated emails that feel human
- **Frugal architecture** - $0/month to run

The tool isn't perfect, but it demonstrates the ability to go from brief to shipped product, make pragmatic trade-offs, and think about scale.

---

**Questions?** Reach out at aryans.040@gmail.com
