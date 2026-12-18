---
name: esg-prototype
description: Architecture, system flow, data model, API map and known pitfalls of the RecyGlo ESG Intel Platform (esg-prototype repo: React/Vite client + Express/Prisma/Postgres server + Gemini AI). Load before changing, debugging or explaining any part of this codebase — routes, report wizard, surveys/materiality, data extraction, admin portal, AI features, deployment.
---

# RecyGlo ESG Intel Platform: project knowledge

A multi-tenant SaaS for ESG reporting. Companies run a **materiality assessment**: they pick ESG topics, then send ranking **surveys** to stakeholders. They extract metrics from documents with AI into a **Data Hub**, and build **GRI or SASB reports** through a wizard. The wizard covers disclosure selection, data entry with AI drafting, evidence upload, design, translation, preview, PDF/PPTX export, and external validation. RecyGlo staff (SUPER_ADMIN) manage companies in an **Admin Portal**.

Researched on 2026-12-07 at commit `a582bc0`. Verify specifics against the code before relying on them.

## Layout

```
client/          React 19 + Vite 7 SPA (JS, not TS), Tailwind 3 + shadcn/Radix UI, path alias @ -> client/src
  src/App.jsx          All routes + global axios interceptor (adds Bearer token from localStorage)
  src/pages/           One file per screen (business logic lives in pages; no service layer)
  src/pages/admin/     Super-admin portal pages
  src/components/layout/  AppLayout (client shell, sidebar, AI quota badge), AdminLayout, ReportPDFDocument (@react-pdf)
  src/components/ui/   shadcn primitives + AIChatWidget + ReportWorkflowHeader
  src/context/         ThemeContext (light/dark, localStorage 'ui-theme'), LanguageContext (UI lang, not persisted), AiUsageContext (unused)
  src/hooks/useTranslate.js  t("a.b.c") lookup over src/locales/{en,th,vi,ko,my,ms}.json; returns the key itself when missing
  src/data/*.json      STATIC framework content (GRI universal disclosures, topic disclosures, SASB, materiality topics)
  src/services/api.js  EMPTY: every page calls axios directly with `${import.meta.env.VITE_API_URL}/api/...`
server/          Express 4 (CommonJS) + Prisma 5 + PostgreSQL
  src/server.js        Mounts routers; PORT default 8080
  src/api/*Routes.js   Routers  ->  src/controllers/*Controller.js (Prisma calls inline, new PrismaClient per controller)
  src/middleware/authMiddleware.js  verifyToken, isSuperAdmin (JWT, JWT_SECRET). requireAuth.js is empty or unused
  prisma/schema.prisma, migrations/, seed.js
data-import/     Source CSVs.  Root *.js (transform*.js, convert.js, sasb.js) = one-off CSV->JSON converters feeding client/src/data
utils/storage.js GCS bucket helper (ESM, unused by server)
```

Root `package.json` is a stray dependency list (Prisma 6). The real apps are `client/` and `server/`, each with its own `package.json`.

## Running and deploying

- Server: `cd server && npm install && npx prisma generate && npm start`. Needs `server/.env` with `DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `EMAIL_HOST/PORT/USER/PASS/FROM`, `CLIENT_URL` (used to build emailed links). Uploads use Application Default Credentials (no key file). Locally, uploads need `gcloud auth application-default login --impersonate-service-account=216170276797-compute@developer.gserviceaccount.com` (requires Token Creator on that account).
- DB: `npx prisma migrate dev` / `migrate deploy`; `node prisma/seed.js` creates `admin@recyglo.com` (SUPER_ADMIN), company "EcoCorp LLC", a client user, password `password123`.
- Client: `cd client && npm install && npm run dev` (Vite, ngrok hosts allowed). `.env.development` points at `http://localhost:8080`.
- Prod: see **Deployment** below.
- Tests: `cd server && TEST_DATABASE_URL=postgresql://localhost/esg_test npm test` (local DB only; see README **Testing**). CI: `.github/workflows/ci.yml` (client lint/build/renderers check; server e2e with a Postgres service).

## Deployment (production)

| Piece | Where |
|---|---|
| Frontend | Firebase Hosting, project **`recyglo-esg-platform`** -> https://recyglo-esg-platform.web.app |
| Backend | Cloud Run service **`recyglo-backend`**, project **`recyglo-website`** (project number 216170276797), region **asia-southeast1** -> https://recyglo-backend-216170276797.asia-southeast1.run.app. A second, unconfigured `recyglo-backend` in us-central1 is probably unused. |
| Database | **Neon** Postgres (not GCP): db `neondb`, host `ep-raspy-wildflower-a18ahuvl-pooler.ap-southeast-1.aws.neon.tech` (pooled, used at runtime). |
| File uploads | GCS bucket `esg-report-uploads-2026` (project esg-p1). **No key files**: the backend uses its Cloud Run identity (`216170276797-compute@developer.gserviceaccount.com`: Storage Object Admin on this bucket + Token Creator on itself) via `server/src/utils/gcs.js`; signed upload URLs are signed through the IAM Credentials API. The old `server/gcp-key.json` key (vision-api@esg-p1, f8fcaa92…) leaked on GitHub and was deleted on 2026-12-18; a local copy is kept but gitignored/gcloudignored and no longer works. `cors.json` only allows localhost. |
| Payments | Stripe account in Thailand, **test mode**; webhook endpoint `we_1UkagwCF8sNPS4wDjAumUrP8` -> `/api/billing/webhook` |

- **Secrets live in the Cloud Run service's environment variables**: `JWT_SECRET, DATABASE_URL, EMAIL_*, CLIENT_URL (= Firebase URL), GEMINI_API_KEY, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_*, BILLING_ENFORCED`. `server/.gcloudignore` keeps `.env` out of uploads. Before 2026-12 the secrets were baked into the image via an uploaded `.env`; the old upload is still in `gs://run-sources-recyglo-website-asia-southeast1`.
- Local `server/.env` (gitignored) is a full copy of the prod values plus a local `stripe listen` webhook secret. Locally it points at the **production** Neon DB, so be careful.
- **Deploy backend**: `cd server && gcloud run deploy recyglo-backend --source . --project recyglo-website --region asia-southeast1`. Existing env vars persist; add or change them with `--update-env-vars`, and never use `--env-vars-file` unless it lists all of them (it replaces the whole set).
- **Deploy frontend**: `cd client && npm run build && firebase deploy --only hosting --project recyglo-esg-platform`. If the Firebase CLI login is expired and can't re-auth non-interactively, use ADC: run `gcloud auth application-default login`, then `XDG_CONFIG_HOME=<empty dir> GOOGLE_APPLICATION_CREDENTIALS=~/.config/gcloud/application_default_credentials.json firebase deploy ...`.
- **Migrations**: `npx prisma migrate deploy` against the **direct** Neon host (remove `-pooler` from the host). Prisma migrate doesn't work through the pooler.
- gcloud account `IT@recyglo.com`. Smoke test after a deploy: `GET /api/materiality/industries` should return 200, and a bad login to `/api/auth/login` should return 401.

## Accounts, signup and trials (two flows, both live)

- **Admin-created (original)**: a SUPER_ADMIN creates the company and its COMPANY_ADMIN with a password (`POST /api/admin/companies`). A company admin can add users with a password (`POST /api/team`). These users are `emailVerifiedAt`-stamped at creation, and their companies only go read-only when `BILLING_ENFORCED=true`.
- **Self-serve**: `/pricing`, then `/signup` (`POST /api/auth/signup` creates Company with `signupSource:'self_serve'`, no trial any more: new companies start on the **Free plan** (1,000 one-time credits), plus a COMPANY_ADMIN). It sends a verification email; login returns 403 `EMAIL_NOT_VERIFIED` until `/verify-email/:token` (`POST /api/auth/verify-email` returns a session). Then `/onboarding` (profile and logo, invites, first action; `POST /api/company/onboarding/complete`). Session field `needsOnboarding` routes them (`client/src/lib/session.js`).
- **Access rule** (`server/src/utils/access.js`): since credits, `hasAccess(company)` is simply `Boolean(company)` (Free is the floor, so read-only mode is effectively off; limits come from plans and credits instead). Legacy trial fields are still read for old companies. `isEnforced` = `BILLING_ENFORCED` OR self-serve. Used by `subscriptionMiddleware` and `/api/billing/status` (`onTrial`, `trialDaysLeft`, `trialExpired`, `hasAccess`, `enforced`). The client shows a trial banner and a read-only banner.
- **Password reset**: `/forgot-password`, then the email link `/reset-password/:token` (1h). **Invites**: `POST /api/team/invitations` (COMPANY_ADMIN, role USER|COMPANY_ADMIN, 7 days), accepted at `/accept-invite/:token`. Seat limit `seatLimitFor()`: plan seats (5/20) or 5 on trial, counting pending invites.
- Tokens: `AuthToken` / `Invitation` store only the sha256 of the emailed token (`utils/tokens.js`). Emails go through `utils/mailer.js` (EMAIL_* SMTP, English templates).
- **Trial reminders**: Cloud Scheduler job `esg-trial-reminders` (project recyglo-website, asia-southeast1, daily 09:00 Asia/Bangkok) calls `POST /api/internal/trial-reminders` with header `x-cron-secret: $CRON_SECRET`. Stages are stored in `Company.trialReminderStage` (1 = 7 days, 2 = 2 days, 3 = ended).
- Rate limits: `middleware/rateLimits.js`. They're factories, so each route gets its own counter; Express has `trust proxy` set.
- The pricing page (`pages/auth/PricingPage.jsx`) translates plan features client-side via `pricing.f_<plan>_<n>` keys, but only while `en.json` still matches the server's English text (so edits to `pricing.js` show immediately). Auth/onboarding/pricing pages use `components/auth/AuthLayout` (plain brand panel, Plus Jakarta Sans via the `.auth-shell` class), with strings under `auth.*`, `onboarding.*`, `pricing.*`, `team.*` in all 6 locales.
- **Test locally without touching prod**: start a throwaway Postgres (`initdb` + `pg_ctl` on a free port; 55432 is taken on this machine) and run a local SMTP sink, then start the server with `DATABASE_URL`, `EMAIL_HOST=127.0.0.1`, `EMAIL_PORT=<sink>` and `JWT_SECRET` overridden on the command line (dotenv doesn't override existing env vars).

## Carbon footprint module (self-contained)

- Lives in `server/src/modules/carbon/` (index.js router mounted at `/api/carbon` in server.js; controller, calc engine, factors, access, gri305) and `client/src/modules/carbon/` (CarbonModule routes under `/app/carbon/*`, inventory page, activity form, send-to-report, own i18n via `useCarbonT`). The only touch points outside the module are the server.js mount, one App.jsx route, the sidebar item, and `Company.carbonSites`/`carbonInventories` back-relations.
- Tables: CarbonSite (country, optional site grid factor + source), CarbonInventory (year period, base year, boundary, AR5, intensity denominator, draft|locked + lockedTotals), CarbonActivity (site, month, sourceType stationary_fuel|mobile_fuel|refrigerant|electricity, quantity/unit, calculated co2/ch4/n2o/hfc/co2e + `calc` audit JSON), CarbonFactor (versioned library, seeded lazily by `ensureFactors()`, version 2026.1).
- Math: fuels use IPCC 2006 NCV/EF (stationary Table 2.3, mobile Table 3.2.2) with typical densities; refrigerants use kg refilled × AR5 GWP (blends computed from components); electricity is kWh × grid factor (TH = TGO 0.4999, **needsReview=true**; other countries need a site grid factor). Scope 2 is location-based only. Reference: diesel ≈ 2.685 kg CO2e/L.
- Send to report: GRI 305 is one wizard disclosure `"305 Emissions 2016"` whose answer is the questions' answers joined by `\n\n` in `new_topic.json` order (32 slots). The module builds the answers server-side (`/inventories/:id/gri305`, locked inventories only) and the client merges them into the report via the existing `POST /api/reports/:id/responses`, filling empty slots only unless "replace" is ticked. Generated text must never contain blank lines.
- **Phase A (professional workflow)**: inventory steps Setup → Screening → Collect → Check & lock → Results → Disclose → History (`?tab=` deep links; old tab names mapped).
  - Setup wizard at `/app/carbon/setup`: organization (year, base year, boundary) → entities (`CarbonEntity`, ownership %) → sites (`siteType`, entity) → screening.
  - Screening is stored on `CarbonInventory.screening` = `{ sites: {siteId: [sourceType]}, scope3: {"1".."15": {relevant, reason}} }`; site types pre-tick sources (`meta.js`).
  - Quality checks (`quality.js`): completeness vs screening (site × source × 12 months), outliers (>3× or <⅓ of median), duplicates, unscreened data, estimate share >20%, factors needing review. Gap fill = **median** of ≥3 recorded months (origin `gap_fill`, estimated). The UI groups missing months per site and source.
  - Excel import (`POST …/activities/import`, all-or-nothing, ≤2,000 rows; months accept 1-12 / Jan / ม.ค. / 2026-03); template built client-side with xlsx.
  - `CarbonChangeLog`: every create, update, delete, import, gap fill, settings, screening, lock and unlock (unlock requires a reason).
  - Equity share: `summarize()` weights sites by the entity's ownership % when boundary = equity_share (records stay at 100%).
  - Outputs: `InventoryReportPDF.jsx` (ISO 14064-1 style, EN/TH, Sarabun bundled in `client/public/fonts`; relies on the global Thai/KR/MM hyphenation callback from ReportPDFDocument, so don't register another) and an auditor Excel workbook (`ExportsPanel.jsx`). Module strings: `i18n.js` + `i18n-phase-a.js` (EN+TH; other languages fall back to EN).
- Gating: `CARBON_PLANS` env (plan keys, default `standard,pro`, or `all`), checked against the effective plan (`planKeyFor`). Free companies get 403 `CARBON_NOT_IN_PLAN`. Site/entity counts are capped by plan limits (`assertLimit` in carbon controller). Company admins manage sites and lock/unlock; members add data. Writes respect `requireActiveSubscription`.

## Auth and multi-tenancy (RBAC)

- Roles (enum): `SUPER_ADMIN` (RecyGlo staff, `companyId` null), `COMPANY_ADMIN`, `USER`.
- Login `POST /api/auth/login` returns a JWT `{userId,email,role,companyId}` (1 day). The client stores `token`, `userRole`, `userEmail` in localStorage. LoginPage routes SUPER_ADMIN to `/admin/dashboard`, everyone else to `/app/dashboard`.
- Client guard: `ProtectedRoute allowedRoles` in App.jsx (checks localStorage only).
- Ownership: `server/src/middleware/ownership.js`. `router.param('id')` on reportRoutes and `surveyId`/`recipientId` on surveyRoutes return 404 for other companies' records (SUPER_ADMIN bypasses). `userOwnsReport`/`userOwnsSurvey` cover ids in query or body. External reviewers submit via `POST /api/reports/validate/:token/submit` (no login, single use; resend clears the verdict).
- Emails are localized (`server/src/utils/emailStrings.js`, 6 languages). `User.language` is set at signup and on each login from the client's `lang`; invites use the inviter's language; trial reminders use each admin's.
- Server: `verifyToken` sets `req.user`. Tenant isolation means filtering by `req.user.companyId`. Survey, Report and EsgMetric have a nullable `companyId`. Login runs a "data recovery" backfill that stamps the `companyId` on a user's legacy null-company rows.
- `POST /api/admin/companies` creates a company plus its COMPANY_ADMIN user. Deleting a company cascades manually inside a `$transaction`.

## Data model (prisma/schema.prisma)

```
Company 1─* User, Survey, Report, EsgMetric      (aiUsageCount, aiUsageLimit=20, logoUrl, plan)
Industry 1─* Topic (title+industryId unique, framework gri|sasb, category E/S/G, dataRequirements)
Survey (industry, framework, email subject/headline/content, status) 1─* SurveyTopic(adminPriority), SurveyRecipient
SurveyRecipient (accessToken = public survey link, stakeholder details, isSubmitted) 1─* RecipientResponse(topic, recipientPriority)
Report (belongs to a Survey; framework gri|sasb, type standard|entity, period, complianceLevel, design fields,
        introduction, language, status, validation* + validationToken) 1─* DisclosureResponse, CollaborationRequest
DisclosureResponse (reportId+disclosureId unique; answer, isCompleted, evidenceUrls[], isOmitted, omissionReason)
CollaborationRequest (token, disclosureId, recipientEmail, expiresAt): external data request
EsgMetric (metricKey, value as string, unit, year, source): the Data Hub
```

`disclosureId` values are **codes from the client's static JSON** (for example `2-1-a`, `CG-BF-130a.1`), not DB foreign keys. GRI and SASB disclosure definitions live only in `client/src/data/*.json`. The server stores answers keyed by those codes.

## End-to-end system flow

1. **Materiality assessment** (`/app/materiality-assessment`). Topics come from `data/materialityTopics.json` (industry, framework, category, title). "AI suggestions" calls `POST /api/surveys/get-ai-suggestions` (Gemini, increments `aiUsageCount`). Confirming calls `POST /api/surveys`, which creates the Survey and SurveyTopics with admin priority.
2. **Survey**: `/app/create-survey/:id` -> `POST /:id/stakeholders` (recipients), then `/app/schedule-survey/:id` -> `POST /:id/launch`, which emails each recipient `${CLIENT_URL}/survey/<accessToken>` via nodemailer.
3. **Public survey** (`/survey/:accessToken`, no login): `GET /api/surveys/public/:token` (+ `/industry-topics`). The recipient drag-ranks topics (dnd-kit), then `POST /submit` creates RecipientResponses and marks the recipient submitted.
4. **Survey dashboard** (`/app/surveys`): `results/latest` aggregates priorities (groupBy). Also resend, delete recipient, rename, and Excel export (xlsx).
5. **Report wizard** (all under `/app/report/:id/...`):
   framework choice (`ReportFrameworkPage`) -> `gri` | `sasb` intro -> `:framework/setup` (creates the Report via `POST /api/reports`, linked to a survey) -> `setup/info` -> `setup/select-disclosures` (groups from static JSON, filtered by the survey's confirmed topics through fuzzy `isSmartMatch`; shows all if none) -> `setup/data-entry` -> `design` -> `content` -> `preview`.
   - **DataEntryPage** is the core screen. It saves `POST /:id/responses` (upsert per disclosure). Other actions: AI draft `POST /:id/generate-ai` (Gemini returns a JSON array of answers; increments usage), extract from an uploaded PDF via `POST /api/extract`, evidence through `GET /upload-url` (GCS v4 signed PUT) followed by `POST /:id/evidence`, omissions via `POST /:id/omissions`, and external data requests via `POST /:id/request-data`. The external data request emails `${CLIENT_URL}/public/respond/<token>`, which is answered on `ExternalResponsePage` via `/api/reports/collab/:token[/respond]` (public). That writes the DisclosureResponse and deletes the request.
   - **Design** `PATCH /:id/design` (logo, cover image from `public/covers`, layout).
   - **Content** `PATCH /:id/content` (intro, language, toggles). If language ≠ en, the **server translates the intro and every answer in place with Gemini** and overwrites the stored English text.
   - **Preview** renders `ReportPDFDocument` (@react-pdf) with `GET /:id/full` plus the static JSON. It exports PDF/PPTX (pptxgenjs, html-to-image, jspdf). Send for validation `POST /:id/send-validation` emails `${CLIENT_URL}/validate-report/<token>`.
6. **Validation** (`/validate-report/:token`, public): `GET /api/reports/validate/:token`, approve/reject via `POST /:id/submit-validation`.
7. **Data extraction and hub**: `/app/data-extraction` uploads a PDF or text with a prompt. `POST /api/extract` runs pdf-parse, then Gemini (optional `utility-bill` JSON schema, 503 retry with backoff). Results save to `/api/data-hub/metrics`. `/app/data-hub` provides CRUD and an Excel export.
8. **Dashboard** `/app/dashboard` uses `GET /api/reports/dashboard/summary`. **Team** `/app/team` uses `/api/team` CRUD (company-scoped user management). **Settings** uses `PUT /api/auth/update-profile`.
9. **AI chat widget**: `POST /api/chat` (Gemini 2.5 Flash, platform-guide system prompt, history sent from the client).
10. **Admin portal** `/admin/*`: dashboard stats, companies CRUD and details, users list, settings. It can open `/admin/report/:id/preview`.

## Billing (Stripe subscriptions)

- One Stripe customer and subscription per **Company**. `Company` has `stripeCustomerId`, `stripeSubscriptionId`, `subscriptionStatus` (Stripe status or `none`), `currentPeriodEnd`, `cancelAtPeriodEnd`. `plan` holds the plan *name*.
- **Pricing source of truth: `server/src/config/pricing.js`** (MOCK numbers pending management): plans Free (1,000 credits once; 1 user/1 entity/1 site), Standard (USD 20 / THB 690, 10,000 credits/month; 5/1/3), Pro (USD 100 / THB 3,490, 60,000/month; 20/5/20); `COSTS` (snapshot 500 ≤100 rows, report 1,000 ≤1,000 rows, advanced pack 3,000 Pro-only, +250 per extra 1,000 rows on paid plans, AI revision 100); `LAUNCH_COMPLIMENTARY` (every company existing on 18 Dec 2026 got **Pro** free for 90 days: migrations `20261218090000_credits` then `20261218120000_launch_pro`). Change numbers there only.
- `config/plans.js` is a compatibility layer: `planKeyFor(company)` = the **better** of the paid subscription plan (name map incl. legacy "Multi-Entity" → pro) and an unexpired `compPlanKey` (else `free`); `onComplimentary(company)` is true when the effective plan comes from the offer; `limitsFor`, `seatLimitFor`, `getPlanByPriceId` (also reads `STRIPE_LEGACY_PRICE_MAP="price_x:standard,price_y:pro"` for old subscriptions).
- **Credits** (`services/credits.js`, models `CreditTransaction` ledger and `CreditOutput`): one shared balance per company on `Company.creditBalance`; paid invoices (`invoice.paid`) reset it to the allowance (no rollover, leftovers logged as `expire`); `ensureCredits` lazily grants for complimentary/missed webhooks and grants Free once (`freeCreditsGrantedAt`); upgrades top up the allowance difference. Debits are atomic. `chargeOnSuccess(costKey)` middleware charges AI routes (`/api/reports/:id/generate-ai`, `/api/surveys/get-ai-suggestions`) only on 2xx. Outputs are **built on the server**: client `downloadOutput` (`client/src/lib/credits.js`) does `POST /api/credits/quote` → confirm → `POST /api/credits/output` (quote → `services/outputs.js` builds the file by calling the existing route handlers internally → charge → send; `X-Credits-Charged`/`X-Credits-Balance` headers). Builders live in `client/src/outputs/` (+ `ReportPDFDocument`, `InventoryReportPDF`) and are bundled by `client/npm run build:renderers` into `server/src/renderers/` (renderers.cjs, disclosures.json, Sarabun fonts); CI checks it's in sync. Server needs Node ≥22.12 (`engines: 22.x`) because @react-pdf/renderer is ESM-only. The in-app PDF preview is watermarked "PREVIEW". Server computes rows + version signature, so re-downloading an unchanged version is free. Errors: 402 `INSUFFICIENT_CREDITS` (global prompt in AppLayout), 403 `OUTPUT_NOT_IN_PLAN`. SUPER_ADMIN bypasses. 
- Stripe test products: Standard `price_1UnvhnCF8sNPS4wDrf2ZpdxR`, Pro `price_1UnvhoCF8sNPS4wDZRgZZHI1` (env `STRIPE_PRICE_STANDARD` / `STRIPE_PRICE_PRO`, currency_options THB+USD; checkout sends `currency`). Old prices `price_1UkaDB…K7I1sdWd` / `…UUi7Z1oSZ` are legacy-mapped. Coupon `RECYGLO_FREE_100` (100% off, forever, all products, no promotion code) is on the Pro subscriptions of all companies that existed on 18 Dec 2026 (subscription metadata `grant: existing_account_free_pro`, `selfServe: 'false'`). The Stripe client is in `config/stripe.js` (null if no key).
- `/api/billing`: `GET /status`, `POST /checkout {planKey}` (Stripe Checkout, COMPANY_ADMIN only, blocked if already active), `POST /portal` (Customer Portal handles plan changes and cancellation). `POST /api/billing/webhook` is registered in `server.js` **before `express.json()`** (raw body for signature verification). It syncs `checkout.session.completed` and `customer.subscription.*` into Company, and `invoice.paid` (subscription_cycle) resets `aiUsageCount`.
- Read-only enforcement: `middleware/subscriptionMiddleware.requireActiveSubscription` runs after `verifyToken` on surveys, reports, data-hub, team writes and `/api/extract`. Non-GET requests return **402 `SUBSCRIPTION_REQUIRED`** unless the status is `active` or `trialing` or the user is SUPER_ADMIN. **Only active when `BILLING_ENFORCED=true`.**
- Client: `/app/billing` (`BillingPage.jsx`). AppLayout fetches `/api/billing/status` (also the AI quota source) and shows a read-only banner. The App.jsx response interceptor turns a 402 into a `subscription-required` window event. The admin companies table shows the subscription status.
- Stripe account: **Thailand, THB**. Test-mode products are "RecyGlo ESG Platform — Standard" (฿2,900/mo, lookup `esg_standard_monthly_thb`) and "— Multi-Entity" (฿9,900/mo, `esg_multi_entity_monthly_thb`); these are placeholder prices. The default Customer Portal config allows switching between them and cancelling at period end.
- **PromptPay**: it's enabled in the account, but Stripe's **subscription Checkout only offers cards**. PromptPay appears on **invoices** (hosted invoice page: card + promptpay; verified in test mode). So:
  - Self-serve "Pay by invoice (PromptPay)" on `/app/billing`: `POST /api/billing/invoice-checkout {planKey}` creates a `send_invoice` subscription (7 days, metadata `selfServe: 'true'`), finalizes and emails the first invoice immediately, and returns `hosted_invoice_url`. `POST /api/billing/cancel-pending` voids it and cancels. `GET /status` returns `pendingInvoiceUrl`.
  - Stripe marks send_invoice subscriptions `active` before payment. `syncSubscription` stores **`incomplete`** for self-serve ones until the first (`subscription_create`) invoice is paid, and `invoice.paid` re-syncs. Renewal invoices get normal grace (active until past_due).
- Enterprise invoicing: `POST /api/admin/companies/:id/invoice-subscription` (SUPER_ADMIN; UI is `pages/admin/CompanyBillingCard.jsx` on the company details page) creates a `collection_method: 'send_invoice'` subscription (active immediately, since staff vouch for the client; the invoice is finalized and emailed at once via the shared `createSendInvoiceSubscription` helper). The client pays the emailed invoice by card or PromptPay; payment methods come from the Dashboard, so never pass `payment_method_types`.
- Webhooks resolve Company by `stripeCustomerId` first (metadata is a fallback). They also handle `checkout.session.async_payment_*` and `invoice.payment_failed`. Checkout passes `integration_identifier`.
- The Stripe plugin (`stripe@anthropic-plugin-directory`) and Stripe CLI are installed. CLI calls use `--api-key`/`STRIPE_API_KEY` from `server/.env`; `stripe tools plan` needs a `stripe login` session.
- Env: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STANDARD`, `STRIPE_PRICE_MULTI_ENTITY`, `BILLING_ENFORCED`, plus `CLIENT_URL` for the redirect URLs.

## API map (server/src/server.js)

| Prefix | Auth | Notes |
|---|---|---|
| `/api/auth` | none (rate-limited); update-profile needs verifyToken | signup, verify-email, resend-verification, forgot/reset-password, login. The old public `register` was removed (it accepted any role) |
| `/api/materiality` | none | industries, topics, all-topics (DB Topic table) |
| `/api/surveys` | `public/*` open, rest verifyToken | see flow above |
| `/api/extract` | verifyToken + subscription | multer memory upload field `document` |
| `/api/data-hub` | verifyToken | `/metrics` CRUD |
| `/api/reports` | `validate/:token`, `collab/:token*` open, rest verifyToken | `/upload-url` and `/dashboard/summary` must stay **above** `/:id` |
| `/api/team` | verifyToken | |
| `/api` (chat) | **none** | `POST /api/chat` |
| `/api/admin` | isSuperAdmin | |
| `/api/billing` | verifyToken; `GET /plans` public; webhook uses Stripe signature | see Billing |
| `/api/company` | verifyToken | usage, profile, onboarding/complete, logo-upload-url, logo |
| `/api/invitations/:token` | public (token) | GET details, POST accept |
| `/api/internal` | `x-cron-secret` | trial-reminders |

## AI integration

Gemini everywhere, model `gemini-2.5-flash`. The integration styles are mixed: the raw REST `fetch`/axios to `generativelanguage.googleapis.com` (survey suggestions, report AI answers, translation, extraction) and the `@google/generative-ai` SDK (chat). AI usage is **counted** (`Company.aiUsageCount++`) only in survey suggestions and report generate-ai. `aiUsageLimit` is **never enforced server-side**; the client only displays it.

## Known issues and pitfalls (verify before fixing; don't fix unasked)

- **Secrets**: `server/gcp-key.json` (GCP service account) is **committed to git**. `server.js` does `console.log("Gemini key:", ...)`, and `launchSurvey` logs the email env.
- AI usage: `GET /api/billing/status` (also `GET /api/company/usage`).
- Dead code: `api/aiRoutes.js` (requires a nonexistent `aiController`), `api/dashboardRoutes.js` (unmounted), `aitopicController.js`, `services/aiService.js` (`gemini-pro`), `translateController.js`, `models/userModel.js`, `utils/storage.js`, `AiUsageContext` (provider never mounted), empty `services/api.js`.
- **Tenant leaks**: most `/api/reports/:id*` handlers (and several survey ones) look up by id without checking `companyId`. `/api/chat` is unauthenticated and can burn the Gemini quota.
- **Static-JSON inconsistency**: most pages use `new_topic.json` + `newsasbTopics.json`. `ValidateReportPage` uses the older `topic.json`, and `ExternalResponsePage` uses `sasbTopics.json`. Keep pages in sync when editing disclosure data.
- Translation is destructive (overwrites the English answers in the DB). Re-running with another language translates the already-translated text.
- `transformTopicCSV.js` and similar contain `row['X'] ? .trim()` (formatter-broken optional chaining). Fix to `?.` before running.
- Prisma version mismatch: root `^6`, server `^5`. Use the server's.
- Client-side role guard only reads localStorage `userRole`. Real enforcement is the server middleware.
- Code style: heavy inline comments and emoji markers (`🔥 FIX`), double-quote/single-quote mix, `async(req, res)` formatting. Match the surrounding file.

## Conventions when changing things

- New API: add the handler in `controllers/xController.js`, the route in `api/xRoutes.js` (put specific paths before `/:id`), and mount it in `server.js` if new. Scope queries by `req.user.companyId`.
- Schema change: edit `schema.prisma`, then run `npx prisma migrate dev --name <desc>` in `server/`.
- New page: create `client/src/pages/XPage.jsx` and add a `<Route>` under `/app` (relative path) or `/admin` in `App.jsx`. Client sidebar items live in `components/layout/SidebarNav.jsx` (sections Assess/Collect/Report/Workspace; `match` prefixes keep wizard routes highlighted; `roles` hides admin items from USER). The same component renders the phone drawer opened from the AppLayout header. Admin sidebar: `AdminLayout`. Add UI strings to **all six** locale files and use `useTranslate()`.
- Support dark mode with Tailwind `dark:` variants (ThemeContext toggles the `dark` class on `<html>`).
