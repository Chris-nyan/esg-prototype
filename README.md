# RecyGlo ESG Intel Platform

A multi-tenant SaaS for ESG reporting, built for companies in Southeast Asia, Thailand first. Companies:

- run a materiality assessment with stakeholder surveys;
- collect ESG data, using AI to extract it from documents;
- calculate their carbon footprint;
- produce GRI or SASB reports as PDF or PowerPoint.

RecyGlo staff manage customer companies in an admin portal.

- **Live app:** https://recyglo-esg-platform.web.app
- **API:** Cloud Run service `recyglo-backend` (project `recyglo-website`, region `asia-southeast1`)

> This file is the handover document. For deeper architecture notes (data model, API map, pitfalls), see
> `.claude/skills/esg-prototype/SKILL.md`.

---

## Status update (handover, 18 Dec 2026)

### Current situation

- **Production is live** on Firebase Hosting (frontend), Cloud Run (backend) and a Neon Postgres database.
- **Stripe is in TEST mode** with a Thailand account. Customers can pay by card through Stripe Checkout, or by an emailed invoice they pay with PromptPay QR or card. No real money is charged yet.
- **Pricing uses mock numbers.** The credits model follows management's "Sana Terra ESG Reporting" proposal (14 Dec 2026). Prices, credit allowances and credit costs are placeholders until management confirms them. All the numbers are in one file: `server/src/config/pricing.js`.
- **Existing companies are on Pro for free.** Each one has a Stripe Pro subscription with the coupon `RECYGLO_FREE_100` (100% off, forever, valid on every plan, applied by staff only: there is no promotion code customers can type). They also have the app's 90-day complimentary Pro (until 18 Mar 2027) as a fallback.
- **To give another company a free plan:** in Stripe, open its subscription and add the `RECYGLO_FREE_100` coupon. Remove the coupon to start normal billing.
- **New sign-ups start on the Free plan** with 1,000 one-time credits. There is no free trial any more.

### What this version can do

**Core ESG workflow**
- **Materiality assessment:** pick ESG topics by industry, then send ranking surveys to stakeholders by email. A survey dashboard shows the results and exports them to Excel.
- **ESG Data Hub:** enter metrics by hand or upload documents and let AI (Gemini) extract the values. Every metric is stored with its source. Exports to Excel.
- **Report wizard (GRI or SASB):**
  - choose disclosures and enter data, with AI drafting;
  - upload evidence for each disclosure;
  - pick a design theme and translate the report;
  - preview it, then export to PDF or PowerPoint;
  - send it to an external reviewer through a single-use link.
- **6 languages** across the app and its emails: English, Thai, Vietnamese, Korean, Burmese, Malay.

**Carbon footprint module** (self-contained, `/app/carbon`)
- **Setup wizard:** organization (year, base year, boundary), legal entities with ownership %, sites with site types, and source screening (Scope 1 and 2 per site, Scope 3 relevance with reasons).
- **Data entry:** monthly activity data (fuels, refrigerants, electricity), either typed in or imported from an Excel template. Each record has a data-quality flag and an optional evidence link.
- **Calculations:** IPCC 2006 factors with AR5 GWPs, and a Thai grid factor from TGO. Every calculation keeps an audit trail of the factors used. Equity-share consolidation is supported.
- **Quality checks:**
  - how complete the data is against the screening;
  - unusual values, duplicates, and data for sources that weren't screened in;
  - the share of emissions that is estimated;
  - one-click gap filling (the median of recorded months).
- **Lock and unlock** with a change log (unlocking needs a reason), plus a full history.
- **Outputs:** an ISO 14064-1 style PDF report (English or Thai), an auditor Excel workbook, and **Send to report**, which fills the GRI 305 disclosure in an ESG report.

**Accounts and billing**
- **Two ways to get an account:**
  - Self-serve sign-up: pricing page, sign-up, email verification, then onboarding.
  - The original flow: a RecyGlo admin creates the company.
- **Team members:** invite by email (company admin), password reset, and seat limits per plan.
- **Plans and credits:**

  | Plan | Price / month | Credits | Users · entities · sites |
  |---|---|---|---|
  | Free | ฿0 | 1,000 once | 1 · 1 · 1 |
  | Standard | ฿690 / $20 | 10,000 every month | 5 · 1 · 3 |
  | Pro | ฿3,490 / $100 | 60,000 every month | 20 · 5 · 20 |

  Credit costs:
  - Excel/CSV export (up to 100 rows): 500
  - PDF/PowerPoint report, ESG or carbon (up to 1,000 rows): 1,000
  - AI drafting or AI suggestions: 100 per request
  - Larger outputs on paid plans: +250 per extra 1,000 rows

  How credits behave:
  - Re-downloading the same version of an output and running data checks are free.
  - Unused credits expire at the end of each month (no rollover).
  - The carbon module is included in Standard and Pro only.
- **Billing page:** shows the plan, credit balance, reset date, plans with a THB/USD switch, credit costs and credit history. Subscriptions are managed in the Stripe customer portal. The app header shows the credit balance.
- **Admin portal (RecyGlo staff):** manage companies and users, and see each company's subscription.

**Security and tenancy**
- Every record is scoped to its company, and ownership checks on reports and surveys return 404 for other companies' records.
- Emailed tokens are stored only as hashes.
- Logins and sign-ups are rate-limited.
- Secrets live in Cloud Run environment variables, not in the code.

### What is left to do

**Waiting on management**
- [ ] Final prices, credit allowances, credit costs and plan limits. Update `server/src/config/pricing.js` **and** the matching Stripe prices, then set `STRIPE_PRICE_STANDARD` / `STRIPE_PRICE_PRO` on Cloud Run.
- [ ] Decide how long existing customers keep free Pro. The Stripe coupon is "forever" until someone removes it from their subscription.
- [ ] Whether to sell credit top-up packs (not built).

**Before taking real payments**
- [ ] Switch Stripe to live mode: live keys, live products and prices, a live webhook endpoint and signing secret, and turn on PromptPay in live mode.
- [ ] Rotate secrets that were exposed in the past (the Gemini API key was printed in server logs, and an old `.env` upload is still in the Cloud Run source bucket). Delete old source uploads.
- [x] Storage key leaked on GitHub (18 Dec 2026): Google disabled it, it was then deleted, and uploads now run without key files (Cloud Run identity).
- [ ] Decide on the older key `34bb9788…` of `vision-api@esg-p1` (created Aug 2025, still active, not in this repo). Disable or delete it if nothing else uses it.
- [ ] Optional: make this GitHub repository private (the deleted key is still visible in old commits, but it no longer works).

**Hardening**
- [x] Paid outputs are built on the server (`POST /api/credits/output`): price check, build, charge, send. The in-app PDF preview is watermarked "PREVIEW".
- [x] Automated tests and CI: see **Testing** below.
- [ ] Clean up the legacy trial code (trial reminders cron job, trial banner fields) now that the Free plan replaces trials.

**Carbon module**
- [ ] An expert should review the Thai grid factor (TGO 0.4999, flagged "needs review") and compare outputs with the TGO CFO template.
- [ ] Phase B: Scope 3 calculation (starting with category 5 waste, which links to RecyGlo's own data), market-based Scope 2 (RECs/I-RECs), targets and reduction tracking, and a verifier workflow.
- [ ] Carbon module strings are only in English and Thai; the other 4 languages fall back to English.

**Product backlog**
- [ ] "Advanced packs": group or consolidated reports for Pro (shown in pricing as coming soon).
- [ ] MCP connector so customers can use their ESG data from Claude, ChatGPT and similar tools. Requires the remaining company-isolation review first.
- [ ] Allow production domains in the GCS bucket CORS (`cors.json` only allows localhost).

---

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19, Vite 7, Tailwind 3, shadcn/Radix UI, @react-pdf/renderer, pptxgenjs, xlsx |
| Backend | Node.js, Express 4, Prisma 5, PostgreSQL (Neon) |
| AI | Google Gemini |
| Payments | Stripe (Checkout, Invoices with PromptPay, Customer Portal, webhooks) |
| Hosting | Firebase Hosting (frontend), Google Cloud Run (backend), Google Cloud Storage (uploads), Cloud Scheduler (cron) |

## Repository layout

```
client/                React app
  src/pages/           one file per screen (admin/ and auth/ subfolders)
  src/modules/carbon/  carbon footprint module (self-contained)
  src/lib/credits.js   credit check before every paid download
  src/locales/         en, th, vi, ko, my, ms
server/                Express API
  src/api/             routers          src/controllers/  handlers
  src/config/pricing.js  plans, credits, costs (single source of truth)
  src/services/credits.js  credit balance, ledger, charging
  src/modules/carbon/  carbon module API and calculation engine
  prisma/              schema, migrations, seed
data-import/, *.js     one-off scripts that turned framework CSVs into client/src/data JSON
```

## Running locally

```bash
# Backend: needs server/.env (DATABASE_URL, JWT_SECRET, GEMINI_API_KEY, EMAIL_*, CLIENT_URL, STRIPE_*)
cd server && npm install && npx prisma generate && npm start          # http://localhost:8080

# Frontend
cd client && npm install && npm run dev                               # http://localhost:5173
```

> **Warning:** the local `server/.env` is a copy of production and points at the **production database**.
> For testing, run a throwaway Postgres and override `DATABASE_URL` on the command line, then run
> `npx prisma migrate deploy && node prisma/seed.js`.
> The seed creates `admin@recyglo.com` (super admin) and demo users, all with the password `password123`.

## Testing

End-to-end suites live in `server/test/` (credits, carbon, carbon Phase A, server-built outputs). The
runner resets a **local** Postgres database per suite, starts the API and an email catcher, and blanks
every value from `server/.env` so tests can't reach production, Stripe or Gemini. It refuses to run
against a non-local database.

```bash
createdb esg_test   # any throwaway local Postgres database
cd server && TEST_DATABASE_URL=postgresql://localhost:5432/esg_test npm test    # or: npm test -- outputs
```

GitHub Actions (`.github/workflows/ci.yml`) runs on every push and pull request:
- client: lint, build, and a check that `server/src/renderers` matches the client sources;
- server: the end-to-end suites against a Postgres service container.

**Server-side file builders.** The PDF, PowerPoint and Excel builders are written once in
`client/src/outputs/` (plus the report and carbon PDF components) and bundled for the server into
`server/src/renderers/` by `npm run build:renderers` in `client/`. Run it and commit the result after
changing any of those files; CI fails otherwise.

## Deploying

```bash
# Database migrations: use the DIRECT Neon host (remove "-pooler" from DATABASE_URL)
cd server && DATABASE_URL="<direct url>" npx prisma migrate deploy

# Backend (existing env vars are kept; change them with --update-env-vars)
cd server && gcloud run deploy recyglo-backend --source . --project recyglo-website --region asia-southeast1

# Frontend
cd client && npm run build && firebase deploy --only hosting --project recyglo-esg-platform
```

- The gcloud account is `IT@recyglo.com`.
- **Smoke test after a deploy:** `GET /api/materiality/industries` should return 200, and a bad login to `/api/auth/login` should return 401.
- **Stripe webhook:** `/api/billing/webhook` (events: checkout, subscription and invoice events).
- **Cloud Scheduler job:** `esg-trial-reminders`, daily at 09:00 Bangkok time, calls `/api/internal/trial-reminders` with the `x-cron-secret` header.

## Environment variables (backend, set on Cloud Run)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres (pooled host at runtime) |
| `JWT_SECRET` | Signs login tokens |
| `GEMINI_API_KEY` | AI extraction, drafting and suggestions |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` | SMTP for emails |
| `CLIENT_URL` | Frontend URL used in emailed links |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe API and webhook verification |
| `STRIPE_PRICE_STANDARD`, `STRIPE_PRICE_PRO` | Stripe price IDs for the paid plans |
| `STRIPE_LEGACY_PRICE_MAP` | Old price IDs mapped to plans (`price_x:standard,price_y:pro`) |
| `CARBON_PLANS` | Plans that include the carbon module (default `standard,pro`, or `all`) |
| `BILLING_ENFORCED` | Legacy read-only enforcement switch |
| `CRON_SECRET` | Protects the internal cron endpoint |
