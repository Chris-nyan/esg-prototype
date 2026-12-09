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

- Server: `cd server && npm install && npx prisma generate && npm start`. Needs `server/.env` with `DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `EMAIL_HOST/PORT/USER/PASS/FROM`, `CLIENT_URL` (used to build emailed links). It also needs `gcp-key.json` in the cwd for signed upload URLs.
- DB: `npx prisma migrate dev` / `migrate deploy`; `node prisma/seed.js` creates `admin@recyglo.com` (SUPER_ADMIN), company "EcoCorp LLC", a client user, password `password123`.
- Client: `cd client && npm install && npm run dev` (Vite, ngrok hosts allowed). `.env.development` points at `http://localhost:8080`.
- Prod: client is on **Firebase Hosting** (`firebase.json`, SPA rewrite, `npm run build` -> `dist`). Server is on **Google Cloud Run** (asia-southeast1, URL in `client/.env.production`; `gcp-build` runs `prisma generate`). Uploads go to GCS bucket `esg-report-uploads-2026` (`cors.json` only allows localhost:5173).
- No tests and no CI. `npm run lint` in client is the only check.

## Auth and multi-tenancy (RBAC)

- Roles (enum): `SUPER_ADMIN` (RecyGlo staff, `companyId` null), `COMPANY_ADMIN`, `USER`.
- Login `POST /api/auth/login` returns a JWT `{userId,email,role,companyId}` (1 day). The client stores `token`, `userRole`, `userEmail` in localStorage. LoginPage routes SUPER_ADMIN to `/admin/dashboard`, everyone else to `/app/dashboard`.
- Client guard: `ProtectedRoute allowedRoles` in App.jsx (checks localStorage only).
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
- Plans live in `server/src/config/plans.js` (`standard`, `multi_entity` mapped to Price IDs from env and an `aiUsageLimit`). The Stripe client is in `config/stripe.js` (null if no key).
- `/api/billing`: `GET /status`, `POST /checkout {planKey}` (Stripe Checkout, COMPANY_ADMIN only, blocked if already active), `POST /portal` (Customer Portal handles plan changes and cancellation). `POST /api/billing/webhook` is registered in `server.js` **before `express.json()`** (raw body for signature verification). It syncs `checkout.session.completed` and `customer.subscription.*` into Company, and `invoice.paid` (subscription_cycle) resets `aiUsageCount`.
- Read-only enforcement: `middleware/subscriptionMiddleware.requireActiveSubscription` runs after `verifyToken` on surveys, reports, data-hub, team writes and `/api/extract`. Non-GET requests return **402 `SUBSCRIPTION_REQUIRED`** unless the status is `active` or `trialing` or the user is SUPER_ADMIN. **Only active when `BILLING_ENFORCED=true`.**
- Client: `/app/billing` (`BillingPage.jsx`). AppLayout fetches `/api/billing/status` (also the AI quota source) and shows a read-only banner. The App.jsx response interceptor turns a 402 into a `subscription-required` window event. The admin companies table shows the subscription status.
- Stripe account: **Thailand, THB**. Test-mode products are "RecyGlo ESG Platform — Standard" (฿2,900/mo, lookup `esg_standard_monthly_thb`) and "— Multi-Entity" (฿9,900/mo, `esg_multi_entity_monthly_thb`); these are placeholder prices. The default Customer Portal config allows switching between them and cancelling at period end.
- Enterprise invoicing: `POST /api/admin/companies/:id/invoice-subscription` (SUPER_ADMIN; UI is `pages/admin/CompanyBillingCard.jsx` on the company details page) creates a `collection_method: 'send_invoice'` subscription. The client pays the emailed invoice by card or PromptPay; payment methods come from the Dashboard, so never pass `payment_method_types`.
- Webhooks resolve Company by `stripeCustomerId` first (metadata is a fallback). They also handle `checkout.session.async_payment_*` and `invoice.payment_failed`. Checkout passes `integration_identifier`.
- The Stripe plugin (`stripe@anthropic-plugin-directory`) and Stripe CLI are installed. CLI calls use `--api-key`/`STRIPE_API_KEY` from `server/.env`; `stripe tools plan` needs a `stripe login` session.
- Env: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STANDARD`, `STRIPE_PRICE_MULTI_ENTITY`, `BILLING_ENFORCED`, plus `CLIENT_URL` for the redirect URLs.

## API map (server/src/server.js)

| Prefix | Auth | Notes |
|---|---|---|
| `/api/auth` | none | register, login, update-profile |
| `/api/materiality` | none | industries, topics, all-topics (DB Topic table) |
| `/api/surveys` | `public/*` open, rest verifyToken | see flow above |
| `/api/extract` | verifyToken + subscription | multer memory upload field `document` |
| `/api/data-hub` | verifyToken | `/metrics` CRUD |
| `/api/reports` | `validate/:token`, `collab/:token*` open, rest verifyToken | `/upload-url` and `/dashboard/summary` must stay **above** `/:id` |
| `/api/team` | verifyToken | |
| `/api` (chat) | **none** | `POST /api/chat` |
| `/api/admin` | isSuperAdmin | |
| `/api/billing` | verifyToken (webhook: Stripe signature) | see Billing |

## AI integration

Gemini everywhere, model `gemini-2.5-flash`. The integration styles are mixed: the raw REST `fetch`/axios to `generativelanguage.googleapis.com` (survey suggestions, report AI answers, translation, extraction) and the `@google/generative-ai` SDK (chat). AI usage is **counted** (`Company.aiUsageCount++`) only in survey suggestions and report generate-ai. `aiUsageLimit` is **never enforced server-side**; the client only displays it.

## Known issues and pitfalls (verify before fixing; don't fix unasked)

- **Secrets**: `server/gcp-key.json` (GCP service account) is **committed to git**. `server.js` does `console.log("Gemini key:", ...)`, and `launchSurvey` logs the email env.
- `authController.getMyCompanyUsage` is unrouted; the client now reads AI usage from `GET /api/billing/status`.
- `PUT /api/auth/update-profile` has **no verifyToken**, yet it reads `req.user.userId`, so it always 500s.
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
- New page: create `client/src/pages/XPage.jsx` and add a `<Route>` under `/app` (relative path) or `/admin` in `App.jsx`. Add the sidebar link in `AppLayout`/`AdminLayout`. Add UI strings to **all six** locale files and use `useTranslate()`.
- Support dark mode with Tailwind `dark:` variants (ThemeContext toggles the `dark` class on `<html>`).
