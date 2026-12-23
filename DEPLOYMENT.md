# Swetha Hospitals — Vercel & Supabase Production Deployment Guide

## 1. Pre-Deploy Database Migrations (Supabase SQL Editor)
Run the pending SQL migrations in exact order inside **Supabase Dashboard -> SQL Editor** (`zmhocjpogpvxryldjxpt`):
1. `supabase/migrations/0005_revoke_anon_hardening.sql` — revokes `anon` access on the 16 extended tables so unauthenticated requests return HTTP `401`.
2. `supabase/migrations/0006_scalable_his_rbac_governance.sql` — adds organizations/branches, soft-delete columns, custom RBAC, approvals, tickets, feature flags, devices, login history, and audit governance.
3. `supabase/migrations/0007_integer_paise_and_partitioning.sql` — adds exact integer-paise money columns and monthly partitioned `events`.
4. `supabase/migrations/0008_dev_100k_benchmark.sql` — **DEV ONLY** (do NOT run in production).
5. `supabase/migrations/0009_production_alerts_messages_indexes.sql` — adds distributed rate limiting (`private.check_rate_limit`), `staff_messages`, `alert_acknowledgements`, `patient_followups`, `doctor_leaves`, and high-scale `pg_trgm` + composite cursor indexes.

> After running migrations, open **Database -> Advisors** and confirm zero critical RLS warnings.

## 2. Vercel Project Setup
1. Push this repository to GitHub / GitLab / Bitbucket.
2. Import into **Vercel** -> Framework Preset: **Next.js**.
3. `vercel.json` is pre-configured with:
   - **`regions: ["dub1"]`** — co-located with your Supabase `eu-west-1` (Dublin) database so SSR page loads stay fast (~5 ms DB RTT). If you later create a Mumbai (`ap-south-1`) Supabase project, switch `regions` in `vercel.json` to `["bom1"]`.
   - **`crons`** — daily `/api/cron/alerts` check at `0 3 * * *` UTC (08:30 AM IST), compatible with both Hobby & Pro plans.
   - Strict `no-store` cache headers on `/api/*`, immutable caching on `/brand/*`, and `X-Robots-Tag: noindex, nofollow` on all internal hospital routes.
4. Set these **Environment Variables** in **Vercel -> Settings -> Environment Variables** (see `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` (your production domain, e.g. `https://swetha-hospitals.vercel.app`)
   - `CRON_SECRET` (generate a 32+ character random string; Vercel automatically sends it as `Authorization: Bearer <CRON_SECRET>`)
   - **Never** add `SUPABASE_SERVICE_ROLE_KEY` to any `NEXT_PUBLIC_*` variable.

## 3. Supabase Auth Security Settings
In **Supabase Dashboard -> Authentication**:
- **URL Configuration**:
  - Site URL: `https://<your-vercel-domain>`
  - Redirect URLs: `https://<your-vercel-domain>/**`
- **Password Policy**: Minimum 12 characters, enable leaked-password protection (if on Pro plan).
- **MFA (TOTP)**: Enable TOTP in **Auth -> Multi-Factor Authentication** and require every Administrator to enroll via `/account` -> Security & 2FA.
- **Role Sync**: When changing a staff user's role in `/admin/staff`, also update `raw_app_meta_data.role` in **Auth -> Users** and ask the staff member to sign out and back in to refresh their JWT claim.

## 4. Security Architecture Included
- Strong CSP (no `'unsafe-eval'` in production), HSTS (2 years + preload), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `X-Permitted-Cross-Domain-Policies: none`, `poweredByHeader: false`.
- Strict same-origin API behavior (zero wildcard `Access-Control-Allow-Origin: *`).
- Login brute-force protection via SHA-256 keyed sliding-window rate limiter (`src/lib/rate-limit.ts` + optional distributed `private.check_rate_limit()` in Migration `0009`).
- Timing-safe `CRON_SECRET` check on `/api/cron/alerts`.
- `src/app/robots.ts` disallows crawling all patient, print, and staff routes.
- Private `lab-reports` Storage bucket with short-lived signed URLs only.
- Strict single-role route enforcement (`admin`, `op_staff`, `lab_tech`, `pharmacist`) redirecting cross-role access to `/errors/403`.

## 5. Backups & Monitoring
- **Uptime check**: Point UptimeRobot / Better Stack / Vercel Monitoring to `GET https://<domain>/api/health` (returns `200 { status: "ok" }` or `503`).
- **Backups**: Supabase Free has no automated daily backups — run nightly `pg_dump` encrypted off-site backups, or upgrade to **Supabase Pro** for 7-day automated backups + optional PITR.

## 6. Post-Deploy Smoke Test Checklist
1. Open `/api/health` -> expects HTTP `200` and `"supabase":"ok"`.
2. Open `/api/cron/alerts` without header -> expects HTTP `401`.
3. Open `/manifest.webmanifest` and `/robots.txt` -> expects valid JSON / disallow rules.
4. Sign in as each role (`admin`, `op_staff`, `lab_tech`, `pharmacist`) and verify:
   - Each role lands on its own home screen and sees ONLY its department sidebar.
   - Visiting another role's URL (e.g. `op_staff` -> `/admin` or `admin` -> `/op`) redirects to `/errors/403`.
5. Register/lookup a patient, check `/op/patients` server pagination, `/notifications` alerts hub, `/messages` shift bulletins, `/lab/critical`, `/pharmacy/reorder`, and print receipts in thermal / A5 / A4.
