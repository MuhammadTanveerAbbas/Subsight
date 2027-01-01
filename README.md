<a id="top"></a>

<div align="center">

<img src="./public/images/logo.png" alt="Subsight logo" width="80" height="80">

<h1>Subsight</h1>

<p><strong>Track every subscription and personal expense together.</strong></p>

<p>
  <img src="https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16.5">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 3.4">
  <img src="https://img.shields.io/badge/Supabase-2.120-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase 2.120">
  <img src="https://img.shields.io/badge/Stripe-23.4-635BFF?style=flat-square&logo=stripe&logoColor=white" alt="Stripe 23.4">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="MIT license"></a>
</p>

<p>
  <a href="https://subsight-tracker.vercel.app"><img src="https://img.shields.io/badge/Live_app-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live app"></a>
</p>

<a href="https://subsight-tracker.vercel.app"><img src="docs/images/og.png" alt="Subsight: track every subscription and personal expense together" width="100%"></a>

<p>
  <a href="#overview"><img src="https://api.iconify.design/lucide/info.svg?color=%230284C7" width="14" height="14" alt=""> Overview</a> ·
  <a href="#features"><img src="https://api.iconify.design/lucide/sparkles.svg?color=%23D97706" width="14" height="14" alt=""> Features</a> ·
  <a href="#setup"><img src="https://api.iconify.design/lucide/rocket.svg?color=%23EF4444" width="14" height="14" alt=""> Setup</a> ·
  <a href="#architecture"><img src="https://api.iconify.design/lucide/network.svg?color=%230891B2" width="14" height="14" alt=""> Architecture</a> ·
  <a href="#structure"><img src="https://api.iconify.design/lucide/folder-tree.svg?color=%230284C7" width="14" height="14" alt=""> Structure</a> ·
  <a href="#case-study"><img src="https://api.iconify.design/lucide/book-open.svg?color=%23DB2777" width="14" height="14" alt=""> Case study</a>
</p>

</div>

<a id="overview"></a>

## <img src="https://api.iconify.design/lucide/info.svg?color=%230284C7" width="22" height="22" alt=""> Overview

**Problem:** Recurring SaaS charges accumulate invisibly across email inboxes, bank statements, and browser bookmarks with no single view of what renews when or what it costs monthly.

**Solution:** Subsight pulls every recurring charge into one dashboard, adds a renewal calendar with email reminders, a vault for one-off spending, a software catalog for discovery, and optional AI insights — all stored in a Supabase database you control.

> [!NOTE]
> Status: active development. Version 3.0.0, last verified 2026-12-31.

Subsight Pro is an optional $9/month supporter plan with a 7-day free trial and a Pro badge. It does not gate any feature — every capability is available to all users for free.

<a id="features"></a>

## <img src="https://api.iconify.design/lucide/sparkles.svg?color=%23D97706" width="22" height="22" alt=""> Features

| Feature | What you can do | What you get |
|---|---|---|
| <img src="https://api.iconify.design/lucide/layout-dashboard.svg?color=%230284C7" width="14" height="14" alt=""> **Live dashboard** | View all subscriptions at a glance | Monthly spend, active count, annual total, and upcoming renewals |
| <img src="https://api.iconify.design/lucide/calendar-days.svg?color=%230891B2" width="14" height="14" alt=""> **Renewal calendar** | Browse charges by month | Month grid, next-14-days list, and ICS export |
| <img src="https://api.iconify.design/lucide/bell.svg?color=%23EA580C" width="14" height="14" alt=""> **Email reminders** | Set a cancel-by deadline | Email alerts 1, 3, 7, or 14 days before renewal via SMTP |
| <img src="https://api.iconify.design/lucide/chart-no-axes-combined.svg?color=%230D9488" width="14" height="14" alt=""> **Plan view** | Combine subscriptions + vault spending | Monthly forecast with scenario simulation |
| <img src="https://api.iconify.design/lucide/compass.svg?color=%230369A1" width="14" height="14" alt=""> **Software catalog** | Discover and compare tools | Live catalog imported from npm, PyPI, crates.io, GitHub, Wikidata, and Hacker News |
| <img src="https://api.iconify.design/lucide/sparkles.svg?color=%23D97706" width="14" height="14" alt=""> **AI auto-fill** | Type a service name | Price, category, and billing cycle filled instantly (Groq) |
| <img src="https://api.iconify.design/lucide/wallet.svg?color=%23BE185D" width="14" height="14" alt=""> **Vault** | Track one-off expenses | Categorized spending alongside subscriptions |
| <img src="https://api.iconify.design/lucide/download.svg?color=%2316A34A" width="14" height="14" alt=""> **Export / import** | Download or migrate data | JSON, CSV, PDF, ICS export; Wallos JSON import with preview |
| <img src="https://api.iconify.design/lucide/shield-check.svg?color=%230284C7" width="14" height="14" alt=""> **Self-hostable** | Deploy on any Next.js host | Full RLS on every table; your data stays in your Supabase project |

<a id="setup"></a>

## <img src="https://api.iconify.design/lucide/rocket.svg?color=%23EF4444" width="22" height="22" alt=""> Setup

**You need:** Node.js 18+, pnpm 9+, a Supabase project.

```bash
git clone https://github.com/MuhammadTanveerAbbas/Subsight-Tracker.git
cd Subsight-Tracker
pnpm install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Required | Where to get it | Browser safe |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project settings → API | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase project settings → API | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase project settings → API | No |
| `NEXT_PUBLIC_APP_URL` | Yes | `http://localhost:3000` locally; your domain in production | Yes |
| `GROQ_API_KEY` | Optional | [console.groq.com](https://console.groq.com) | No |
| `STRIPE_SECRET_KEY` | Optional | Stripe Dashboard → Developers → API keys | No |
| `STRIPE_PRICE_ID` | Optional | Stripe Dashboard → Products | No |
| `STRIPE_WEBHOOK_SECRET` | Optional | Stripe Dashboard → Webhooks | No |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` | Optional | Your SMTP provider | No |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | Optional | [console.upstash.com](https://console.upstash.com) | No |
| `CRON_SECRET` | Optional | `openssl rand -hex 32` | No |

> [!WARNING]
> Never commit `.env.local`. Prefer a Stripe restricted key (`rk_`) with only the permissions the app needs.

Apply the database schema, then start:

```bash
# In Supabase SQL editor, run in order:
# 1. supabase/schema.sql
# 2. supabase/catalog.sql
# 3. supabase/billing.sql

pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Sign up, verify your email, and add your first subscription.

<details>
<summary><strong>All commands</strong></summary>

| Command | What it does |
|---|---|
| `pnpm dev` | Starts local dev server with Turbopack |
| `pnpm build` | Typechecks then builds for production |
| `pnpm start` | Starts the production server |
| `pnpm lint` | Runs ESLint |
| `pnpm typecheck` | Runs `tsc --noEmit` |
| `pnpm test:unit` | Runs all Vitest unit tests |

</details>

<details>
<summary><strong>Troubleshooting</strong></summary>

| Problem | Cause | Fix |
|---|---|---|
| `resource_missing` on checkout | `STRIPE_PRICE_ID` is from the wrong account | Re-create the price in the same Stripe account as `STRIPE_SECRET_KEY` |
| Email reminders not sending | SMTP not configured or wrong port | Check `SMTP_HOST`, `SMTP_PORT`, and `SMTP_PASS` in `.env.local` |
| Dashboard redirects to sign-in | Email not verified | Check your inbox for the Supabase verification email |
| Rate limit errors | Upstash not configured | App falls back to in-memory rate limiting; set `UPSTASH_REDIS_REST_URL` for persistent limits |

</details>

<a id="usage"></a>

## <img src="https://api.iconify.design/lucide/mouse-pointer-click.svg?color=%2316A34A" width="22" height="22" alt=""> Usage

1. **Add subscriptions** — search the catalog or fill in manually; AI auto-fill populates price, category, and cycle from a service name.
2. **Set reminders** — open a subscription, enable the reminder toggle, and pick how many days before renewal to alert you.
3. **Plan your budget** — the Plan view shows a combined monthly forecast of subscriptions and vault spending, with simulation toggles to preview cancellations.
4. **Export or import** — download as JSON, CSV, PDF, or ICS; import a Wallos backup with a row-by-row preview.

<a id="architecture"></a>

## <img src="https://api.iconify.design/lucide/network.svg?color=%230891B2" width="22" height="22" alt=""> Architecture

```mermaid
flowchart LR
    U["User"] --> N["Next.js 16\nApp Router"]
    N --> SB[("Supabase\nPostgres + RLS")]
    N --> ST["Stripe\nCheckout / Portal"]
    N --> GR["Groq\nAI API"]
    N --> SM["SMTP\nEmail"]
    N --> UP["Upstash\nRedis"]
    N --> CR["Vercel Cron\n/api/catalog/sync"]
```

| Area | Tool | Role |
|---|---|---|
| Framework | Next.js 16.5 (App Router) | Routing, SSR, API routes, middleware auth guard |
| Language | TypeScript 5.9 (strict) | End-to-end type safety |
| Styling | Tailwind CSS 3.4 | Utility classes and design tokens |
| Database / Auth | Supabase (Postgres + RLS) | User data, subscriptions, vault, catalog; RLS on every table |
| AI | Groq SDK 1.6 | Subscription auto-fill and spending summary |
| Payments | Stripe 23.4 | Checkout, Billing Portal, signed webhooks |
| Email | Nodemailer 10 | Renewal and cancel-by reminders via SMTP |
| Rate limiting | Upstash Redis | Per-IP limits on AI and auth routes; in-memory fallback |
| Testing | Vitest 5.1 | 282 unit tests across lib, API, and billing |

**Security:** Supabase RLS enforces row ownership on every table. Stripe billing columns on the `profiles` table are locked by a trigger so only the service role can write them. Webhook signatures are verified with `STRIPE_WEBHOOK_SECRET`; event IDs are recorded in `processed_webhook_events` for idempotency. All secrets are server-only env vars.

<a id="structure"></a>

## <img src="https://api.iconify.design/lucide/folder-tree.svg?color=%230284C7" width="22" height="22" alt=""> Structure

```text
Subsight-Tracker/
  src/
    app/
      (app)/dashboard/        Main app shell, 13 views, sidebar nav
        billing/              Stripe Checkout and portal page
        views/                add, ai-summary, analytics, calendar,
                              discover, export, overview, plan,
                              profile, settings, subs, updates, vault
      (auth)/                 Sign-in, sign-up, forgot-password, verify-email
      (marketing)/            Home, pricing, about, privacy, terms
      api/
        ai/                   /autofill and /summary (Groq)
        catalog/              software, categories, compare, ratings, sync, updates
        cron/                 /cleanup — webhook event pruning
        reminders/send        Renewal and cancel-by email reminders
        stripe/               checkout, portal, webhook
        subscriptions/        CRUD endpoint
        vault/                CRUD endpoint
      layout.tsx              Root layout, metadata, structured data, theme
      not-found.tsx           Global 404 page
      robots.ts               robots.txt generation
      sitemap.ts              sitemap.xml generation
      manifest.ts             Web app manifest
    components/
      admin-panel/            Sidebar, menu, toggle
      auth/                   Auth UI (sign-in/up forms, Google OAuth)
      subscription/           Badge, KPI card, edit modal
      ui/                     Button, toast, toaster, tooltip, scroll-area, safari
    contexts/
      auth-context.tsx        Current user, profile, sign-out
      subscription-context.tsx Subscription CRUD, spending goals, display currency
      loading-context.tsx     Global loading state
    hooks/
      use-sidebar.ts          Persistent sidebar open/close state (Zustand)
      use-store.ts            Hydration-safe Zustand hook
      use-toast.ts            Toast state manager
    lib/
      billing.ts              Stripe helpers (checkout, portal, tier check)
      calendar-helpers.ts     Renewal date calculations for calendar view
      catalog/                Import pipeline, pricing, comparison, models
      chart-helpers.ts        Recharts data formatters
      design-tokens.ts        Light/dark theme token maps
      email-service.ts        Nodemailer send, reminder formatter
      export.ts               JSON, CSV, PDF, ICS export
      groq-service.ts         AI autofill and summary calls
      plan-helpers.ts         Monthly forecast, vault aggregation
      renewal-calculator.ts   Next renewal date computation
      seo.ts                  Metadata helpers, structured data graph
      stripe.ts               Stripe SDK singleton, webhook verify
      validation.ts           Zod schemas for import and API input
    proxy.ts                  Auth middleware (guards /dashboard, /settings)
    types/database.ts         Generated Supabase type definitions
  supabase/
    schema.sql                Core tables: profiles, subscriptions, vault, goals
    catalog.sql               Catalog tables and RLS
    billing.sql               Billing columns, trigger, webhook events table
  public/
    favicon.svg / .ico        Site icons
    images/logo.png           512×512 app logo
    llms.txt                  AI crawler readable summary
  .env.example                All variable names with comments
  vercel.json                 Cron: /api/catalog/sync daily at 04:30 UTC
  vitest.config.ts            Test configuration
```

<a id="tech-stack"></a>

## <img src="https://api.iconify.design/lucide/layers.svg?color=%233B82F6" width="22" height="22" alt=""> Tech stack

| Tool | Role |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://api.iconify.design/simple-icons/nextdotjs.svg?color=%23FFFFFF"><img src="https://api.iconify.design/simple-icons/nextdotjs.svg?color=%23000000" width="20" height="20" alt=""></picture> **Next.js 16** | App Router, SSR, API routes, middleware |
| <img src="https://api.iconify.design/simple-icons/typescript.svg?color=%233178C6" width="20" height="20" alt=""> **TypeScript 5** | Strict mode, end-to-end types |
| <img src="https://api.iconify.design/simple-icons/tailwindcss.svg?color=%2306B6D4" width="20" height="20" alt=""> **Tailwind CSS 3** | Utility styling, design tokens |
| <img src="https://api.iconify.design/simple-icons/supabase.svg?color=%233FCF8E" width="20" height="20" alt=""> **Supabase** | Postgres, Auth, RLS |
| <img src="https://api.iconify.design/simple-icons/stripe.svg?color=%23635BFF" width="20" height="20" alt=""> **Stripe** | Checkout, Billing Portal, webhooks |
| <img src="https://api.iconify.design/simple-icons/groq.svg?color=%23F55036" width="20" height="20" alt=""> **Groq** | AI auto-fill and spending summary |
| <img src="https://api.iconify.design/simple-icons/recharts.svg?color=%2322C55E" width="20" height="20" alt=""> **Recharts** | Spending area chart, category donut |
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://api.iconify.design/simple-icons/vitest.svg?color=%23FFFFFF"><img src="https://api.iconify.design/simple-icons/vitest.svg?color=%236E9F18" width="20" height="20" alt=""></picture> **Vitest** | 282 unit tests |

<a id="how-it-works"></a>

## <img src="https://api.iconify.design/lucide/workflow.svg?color=%230D9488" width="22" height="22" alt=""> How it works

1. **Auth:** Supabase Auth issues a JWT stored in an `HttpOnly` cookie. `src/proxy.ts` checks the session on every request to `/dashboard` and `/settings` and redirects to `/sign-in` if the user is not authenticated or email is not verified.
2. **Data layer:** All reads and writes go through typed Supabase clients. RLS policies on `subscriptions`, `vault_items`, `vault_settings`, `spending_goals`, and `catalog_ratings` enforce `auth.uid() = user_id` so users can never read or write each other's rows.
3. **Renewal engine:** `src/lib/renewal-calculator.ts` computes the next renewal date from `start_date` and `billing_cycle`. The cron at `/api/reminders/send` runs daily, finds subscriptions due within the reminder window, and sends email via Nodemailer.
4. **Billing:** Stripe Checkout creates a subscription with a 7-day trial. The webhook at `/api/stripe/webhook` verifies the signature, checks `processed_webhook_events` for duplicates, then updates `profiles.subscription_tier`, `stripe_customer_id`, and `stripe_subscription_id` using the service role key. A Postgres trigger blocks those columns from being written by `anon` or `authenticated` roles.
5. **Catalog sync:** Vercel Cron calls `/api/catalog/sync` daily. The import pipeline fetches metadata from npm, PyPI, crates.io, GitHub, Wikidata, and Hacker News, merges records by slug, and upserts into `catalog_software` and `catalog_plans`.

<a id="case-study"></a>

## <img src="https://api.iconify.design/lucide/book-open.svg?color=%23DB2777" width="22" height="22" alt=""> Case study

**Context:** Built as a personal project to replace a spreadsheet used to track 20+ SaaS subscriptions across two machines.

**Problem:** No free tool combined subscription tracking, one-off spending, and a renewal calendar in one place without requiring a paid plan or importing from a bank.

**Constraints:** Self-hosted, MIT licensed, no feature paywalls.

| Decision | Chosen | Alternative | Reason | Cost |
|---|---|---|---|---|
| Database | Supabase | PlanetScale | Built-in Auth and RLS; free tier suits self-hosters | Supabase free tier has row limits |
| AI provider | Groq | OpenAI | 100k free tokens/day; fast inference | Smaller model selection |
| Billing | Stripe Checkout | Lemon Squeezy | More flexible webhooks; wider docs | More integration work |
| Rate limiting | Upstash + in-memory fallback | Redis only | Zero config for self-hosters; persistent on Vercel | Redis state resets on cold start without Upstash |

**Outcome:** Deployed to Vercel; billing E2E verified with Stripe test mode including checkout, webhook, Pro badge, and portal as of 2026-12-31.

<a id="learnings"></a>

## <img src="https://api.iconify.design/lucide/lightbulb.svg?color=%23EA580C" width="22" height="22" alt=""> Learnings

| Challenge | What I learned | What I would change |
|---|---|---|
| Supabase RLS on billing columns | A database trigger is the safest way to prevent client-side tier elevation | Add a separate `billing` schema to make the boundary explicit |
| Stripe webhook idempotency | Recording event IDs before processing prevents double-grants on retry | Use a database transaction to record and update atomically |
| Catalog sync reliability | External APIs (npm, PyPI) rate-limit aggressively | Add per-source exponential backoff and a circuit breaker |

<a id="deployment"></a>

## <img src="https://api.iconify.design/lucide/cloud-upload.svg?color=%230284C7" width="22" height="22" alt=""> Deployment

Deploy to Vercel with the variables from Setup:

1. Push the repo to GitHub and import it in [Vercel](https://vercel.com).
2. Add all env vars from `.env.example` in the Vercel dashboard. Use live Stripe keys for production.
3. Set `NEXT_PUBLIC_APP_URL` to your production domain.
4. Create a Stripe webhook endpoint pointing at `https://your-domain/api/stripe/webhook` and copy the signing secret to `STRIPE_WEBHOOK_SECRET`.
5. Run the three SQL files in Supabase if you haven't already.

Then check:

1. [ ] Sign up, verify email, and reach `/dashboard`
2. [ ] Stripe Checkout completes and webhook sets Pro tier
3. [ ] At least one reminder email arrives when SMTP is configured

<a id="limitations"></a>

## <img src="https://api.iconify.design/lucide/triangle-alert.svg?color=%23D97706" width="22" height="22" alt=""> Limitations

1. Currency conversion uses fixed rates from the app — not live exchange rates.
2. Catalog data quality depends on upstream sources; some plans lack verified prices.
3. Email reminders require a working SMTP configuration; there is no built-in email provider.

<a id="license"></a>

## <img src="https://api.iconify.design/lucide/scale.svg?color=%233B82F6" width="22" height="22" alt=""> License

Released under the MIT license. See [LICENSE](LICENSE).

<a id="community"></a>

## <img src="https://api.iconify.design/lucide/users.svg?color=%23DB2777" width="22" height="22" alt=""> Community

<a href="https://github.com/MuhammadTanveerAbbas/Subsight-Tracker"><img src="https://api.iconify.design/lucide/star.svg?color=%23D97706" width="14" height="14" alt=""> Star the repo</a> ·
<a href="https://github.com/MuhammadTanveerAbbas/Subsight-Tracker/issues"><img src="https://api.iconify.design/lucide/message-circle.svg?color=%230284C7" width="14" height="14" alt=""> Feature requests</a> ·
<a href="https://github.com/MuhammadTanveerAbbas/Subsight-Tracker/releases"><img src="https://api.iconify.design/lucide/rocket.svg?color=%23EF4444" width="14" height="14" alt=""> Releases</a> ·
<a href="https://muhammadtanveerabbas.vercel.app"><img src="https://api.iconify.design/lucide/globe.svg?color=%2316A34A" width="14" height="14" alt=""> Website</a> ·
<a href="https://github.com/muhammadtanveerabbas"><picture><source media="(prefers-color-scheme: dark)" srcset="https://api.iconify.design/simple-icons/github.svg?color=%23FFFFFF"><img src="https://api.iconify.design/simple-icons/github.svg?color=%23181717" width="14" height="14" alt=""></picture> GitHub</a> ·
<a href="https://x.com/m_tanveerabbas"><picture><source media="(prefers-color-scheme: dark)" srcset="https://api.iconify.design/simple-icons/x.svg?color=%23FFFFFF"><img src="https://api.iconify.design/simple-icons/x.svg?color=%23000000" width="14" height="14" alt=""></picture> X</a> ·
<a href="https://linkedin.com/in/muhammadtanveerabbas"><img src="https://cdn.jsdelivr.net/npm/devicon@2.18.0/icons/linkedin/linkedin-original.svg" width="14" height="14" alt=""> LinkedIn</a> ·
<a href="https://github.com/MuhammadTanveerAbbas/Subsight-Tracker/pulls"><img src="https://api.iconify.design/lucide/code.svg?color=%230891B2" width="14" height="14" alt=""> Contribute</a>
