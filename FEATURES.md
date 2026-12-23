# Swetha Hospitals — Honest Feature Status Tracker (`FEATURES.md`)

> Rule: **Never mark untested work as `Done`.**
> - **Done**: Uses real Supabase backend, persists after refresh, role-checked, tested end-to-end in live DB/browser.
> - **Partly**: Built & compiles (and/or backed by pending SQL migrations `0005–0008`), awaiting live browser QA or migration apply.
> - **Not done**: Not yet built.

| ID / Area | Feature | Status | Notes / Evidence |
| :--- | :--- | :--- | :--- |
| M1 | Next.js 16 + Supabase only stack | **Done** | Zero extra backends; live on `zmhocjpogpvxryldjxpt` |
| M2 | Cropped transparent logo + strict logo palette | **Done** | Light + dark mode tokens wired to exact logo pixels |
| M3 | Google Sans + lucide-react + clean shadcn UI | **Done** | Local fontsource bundles, zero emoji chrome |
| M4 | 3 portals (OP, Lab, Pharmacy) + Admin role logins | **Done** | All 4 accounts signed in & RBAC verified |
| M5–M10 | OP `[New]`/`[Old]`, `000101+`, personal info, 4 Doctors, auto fee, Bill #1 | **Done** | Live verified: `#000101 Venky`, `OP-2026-0001` (`₹200`) |
| M11 | Exact video-sketched OP sheet letterhead + print | **Partly** | Built with logo/address/doctor/Reg No/Token/vitals/allergies; needs fresh visual print QA |
| M12–M16 | Ref No lookup, `CUE` shortcut, locked `₹300`, Bill #2 + `[Send]` | **Done** | Live verified: `LAB-2026-0001` (`₹300`, `LBR-20261223-0001`) |
| M17–M24 | Old patient profile, Lab queue, Completed -> Photo Upload, Realtime -> OP, Single-report print | **Partly** | Storage RLS verified (`OP` 403 write / 200 signed read); needs UI upload & print QA with photo |
| M25–M28 | Pharmacy Ref No, `do` alphabetical (`Dolo 650`), Bill #3 | **Done** | Live verified: `PHM-2026-0001` (`₹34` cash); total circle = `₹534` |
| Shell | Top app bar (title, back, search, lang, theme, bell, profile), mobile bottom nav, drawer, collapsible sidebar | **Partly** | Fixed `window.location.href` -> `router.push`; compiled clean; needs 360–1440px browser QA |
| Mobile-Cards | Table-to-card responsive views on Old Patients & Lab Queue + 44–48px touch button sizes | **Partly** | Added to `patients-directory-client.tsx` & `lab-queue-client.tsx`; other admin tables still use horizontal scroll |
| Public | `/welcome`, `/about`, `/features`, `/contact`, `/faq`, `/help`, `/privacy`, `/terms`, `/refund-policy`, `/account/delete-request` | **Partly** | Built & compiled; `/account/delete-request` awaits migration `0006` persistence |
| Auth & 2FA | `/forgot-password`, `/reset-password` (12+ strength meter), `/signup` (invite-only notice), `/login/2fa`, `/auth/*` status pages | **Partly** | Built & compiled; live TOTP enrollment & email reset flow need manual account test |
| Errors | `/errors/401`, `/errors/403`, `/errors/429`, `/offline`, `/maintenance`, `not-found.tsx`, `error.tsx` | **Done** *(static UI)* | Clean friendly messages with Back / Help / Retry actions |
| Account | `/account` (Profile, Password 12+, TOTP 2FA QR enrollment, Light/Dark/System theme, EN/TE language, JSON export) | **Partly** | Built & compiled; needs live browser QA |
| Workspace | `/display/tokens` (TV Realtime board), `/notifications`, `/saved`, `/history`, `/search`, `/support`, `/shift` | **Partly** | Built & compiled; `/support` tickets await migration `0006` |
| Admin-Suite | `/admin`, `/admin/analytics`, `/admin/patients`, `/admin/ip`, `/admin/staff`, `/admin/roles`, `/admin/approvals`, `/admin/support`, `/admin/announcements`, `/admin/manage`, `/admin/imports` (CSV Preview + Error Report + UTF-8 Excel CSV exports), `/admin/security`, `/admin/recycle-bin`, `/admin/settings`, `/admin/health` | **Partly** | Built & compiled; `/admin/support`, custom roles, feature flag toggles & approval requests await migration `0006` |
| Security | CSP/HSTS/X-Frame-Options/Permissions-Policy headers, password strength checker, redaction helper, `ConfirmDialog` re-auth component | **Partly** | Headers live in `next.config.ts`; pending `0005_revoke_anon_hardening.sql` apply in Supabase |
| DB-Scale | `supabase/migrations/0005–0008` (anon revoke, multi-branch, custom RBAC, soft-delete, `version`, integer paise, partitioned `events`, 100k benchmark) | **Partly** | Migration files written & ready; **not yet applied** to Supabase (needs user SQL run or CLI link) |
| Docs | `README.md`, `docs/HOW_TO_ADD_A_FEATURE.md`, `supabase/README.md`, `REQUIREMENTS.md`, `DATABASE.md` | **Done** | All docs written |
