# Swetha Hospitals — Honest Feature Status Tracker (`FEATURES.md`)

> Rule: **Never mark untested work as `Done`.**
> - **Done**: Uses real Supabase backend, persists after refresh, role-checked, tested end-to-end in live DB/browser.
> - **Partly**: Built & compiles (and/or backed by pending SQL migrations `0005–0009`), awaiting live browser/Vercel QA or migration apply.
> - **Not done**: Not yet built.

| ID / Area | Feature | Status | Notes / Evidence |
| :--- | :--- | :--- | :--- |
| M1 | Next.js 16 + Supabase only stack | **Done** | Zero extra backends; live on `zmhocjpogpvxryldjxpt` |
| M2 | Cropped transparent logo + strict logo palette | **Done** | Light + dark mode tokens wired to exact logo pixels |
| M3 | Google Sans + lucide-react + clean shadcn UI | **Done** | Local fontsource bundles, zero emoji chrome |
| M4 | 3 portals (OP, Lab, Pharmacy) + Admin strict single-role isolation | **Done** | Sidebar, bottom nav, quick search, and `requireStaff(...)` strictly isolated (`admin` -> admin only, `op_staff` -> OP only, `lab_tech` -> lab only, `pharmacist` -> pharmacy only; cross-role -> `/errors/403`) |
| M5–M10 | OP `[New]`/`[Old]`, `000101+`, personal info, 4 Doctors, auto fee, Bill #1 | **Done** | Live verified: `#000101 Venky`, `OP-2026-0001` (`₹200`) |
| M11 | Exact video-sketched OP sheet letterhead + print | **Partly** | Built with logo/address/doctor/Reg No/Token/vitals/allergies; needs fresh visual print QA |
| M12–M16 | Ref No lookup, `CUE` shortcut, locked `₹300`, Bill #2 + `[Send]` | **Done** | Live verified: `LAB-2026-0001` (`₹300`, `LBR-20261223-0001`) |
| M17–M24 | Old patient profile, Lab queue, Completed -> Photo Upload, Realtime -> OP, Single-report print | **Partly** | Storage RLS verified (`OP` 403 write / 200 signed read); needs UI upload & print QA with photo |
| M25–M28 | Pharmacy Ref No, `do` alphabetical (`Dolo 650`), Bill #3 | **Done** | Live verified: `PHM-2026-0001` (`₹34` cash); total circle = `₹534` |
| OP-Extended | `/op/queue`, `/op/appointments`, `/op/schedules`, `/op/followups` (ready lab reports + follow-up calls), `/op/patients` (**server-side pagination 25/page**), `/display/tokens` | **Partly** | Live Supabase queries & `PaginationBar`; needs browser QA across mobile/desktop |
| Lab-Extended | `/lab/samples`, `/lab/critical` (critical findings + live TAT >2h overdue), `/lab/reports`, `/lab/catalog` | **Partly** | Live Supabase queries; needs browser QA |
| Pharmacy-Extended | `/pharmacy/sales`, `/pharmacy/inventory`, `/pharmacy/alerts`, `/pharmacy/reorder` (PO worksheet + CSV/print), `/pharmacy/suppliers` | **Partly** | Live Supabase queries; needs browser QA |
| Alerts & Messages | `/notifications` (role-scoped live operational alerts hub w/ filter tabs & mark-read), `/messages` (shift bulletins, acknowledge, Admin broadcast) | **Partly** | Built on live tables (`lab_reports`, `lab_orders`, `medicines`, `bills`, `cash_shifts`, `appointments`, `notices`); persistent multi-user messaging & server acks arrive in migration `0009` |
| Admin-Suite | `/admin`, `/admin/analytics`, `/admin/finance` (GST slabs + Doctor payout calculator), `/admin/approvals` (inline Cash/UPI/Card collect & Void), `/admin/patients` + `/admin/patients/[refNo]` (read-only audit chart), `/admin/duplicates`, `/admin/ip`, `/admin/schedules` (full CRUD), `/admin/shifts`, `/admin/manage`, `/admin/imports`, `/admin/staff`, `/admin/roles`, `/admin/announcements`, `/admin/security`, `/admin/recycle-bin`, `/admin/settings` (editable live `hospital_settings`, `"thermal"` fix), `/admin/health`, `/admin/support` | **Partly** | Zero `"Awaiting Migration"` placeholders and zero cross-role `/op`/`/lab`/`/pharmacy` links; needs browser QA |
| Account / Profile | `/account` (live stats KPI strip, profile edit, password 12+, TOTP 2FA QR enrollment, theme/lang, JSON export) | **Partly** | Built & compiled; needs live browser QA |
| Vercel & Security | `vercel.json` (`dub1` co-located w/ `eu-west-1`, cron, headers), `.env.example`, `DEPLOYMENT.md`, `next.config.ts` (no prod `unsafe-eval`, HSTS 2y preload, COOP/CORP, `poweredByHeader: false`), `src/lib/rate-limit.ts` (login brute-force protection), `/api/health`, `/api/cron/alerts` (`timingSafeEqual`), `manifest.ts`, `robots.ts`, `sitemap.ts`, `global-error.tsx`, `loading.tsx` | **Partly** | Verified locally (`VERCEL_JSON_OK`, secret scan clean); needs live Vercel deployment verification |
| Shared UI | `src/components/shared/{kpi-card,pagination-bar,page-header,confirm-dialog,page-skeleton,status-card-page}.tsx` + `src/lib/queries/alerts.ts` | **Done** *(code)* | Reusable tokens & query engine |
| DB-Scale | `supabase/migrations/0005–0009` (anon revoke, multi-branch, custom RBAC, soft-delete, `version`, integer paise, partitioned `events`, `staff_messages`, `alert_acknowledgements`, `patient_followups`, `doctor_leaves`, `pg_trgm` + composite indexes, `private.check_rate_limit`) | **Partly** | SQL files written & ready; **not yet applied** in Supabase SQL Editor |
| Docs | `README.md`, `DEPLOYMENT.md`, `docs/HOW_TO_ADD_A_FEATURE.md`, `supabase/README.md`, `REQUIREMENTS.md`, `DATABASE.md` | **Done** | All docs written |
