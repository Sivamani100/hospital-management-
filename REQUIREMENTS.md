# Swetha Hospitals — Requirements, Pages, Audit & Roadmap (`REQUIREMENTS.md`)

> **Phase 0 Deliverable — No feature code written for Phase 0 until approved.**
> Sources:
> - **Video**: `WhatsApp Video 2026-12-23 at 17.36.02.mp4` (`08:59`, Telugu + English, transcribed with Sarvam AI `saaras:v4` + paper sketches inspected frame-by-frame).
> - **User Text**: Initial prompt + scaling prompt + Phase 0 / Pages / Security / Scalable DB add-ons.
> - **Existing Code**: 74 files under `src/` + live Supabase Postgres 17 project `zmhocjpogpvxryldjxpt` (32 tables, 19 RPCs).

---

## 1. Full Video Timeline (Every Screen, Drawing, Action & Flow)

| Timestamp | Spoken / Drawn on Paper | Exact Detail |
| :--- | :--- | :--- |
| `00:00–00:25` | Diagram header: 3 portals | **OP**, **Lab**, **Pharmacy** — 3 separate portals. |
| `00:25–00:50` | `OP` -> `Ref no - ex - 000101` | Auto-generated sequential **6-digit** patient reference number starting at `000101`. |
| `00:50–01:15` | `OP [New user]` -> `Personal details` | New (not existing) patient personal details entry: name, age, phone (plus M/F noted at `07:30`). |
| `01:15–02:05` | `Doctor consultant` bracket with 4 doctors | 4 consultant doctors with fees: **`200` (`Dr. Krishna Chaitanya`)**, **`500`**, **`500`**, **`1000`**. |
| `02:05–02:30` | Click doctor -> auto `200` -> `Fees Bill` | Clicking a doctor automatically fills the OP consultation fee (no manual entry) and generates **Bill #1 (OP Fee Bill)**. |
| `02:30–02:55` | Consult doctor -> Lab test prescribed | Patient consults doctor, doctor writes lab tests on paper, patient returns to OP. |
| `02:55–03:20` | `Lab` -> `Test -> CUE - complete urine examination` | Typing shortcut `C` or `CUE` shows the full test name (`Complete Urine Examination`) and selects it on Enter. |
| `03:20–03:45` | Boxed `300` (auto) | Test price (`₹300` example) fills **automatically** — **strictly read-only** (only test shortcut is entered manually; full name + price are automatic). |
| `03:45–04:10` | Circle around Lab test -> `Lab portal` | Paid order goes to Lab portal under patient Ref No; Lab performs test & uploads report photo; OP prints uploaded reports. |
| `04:10–04:35` | `Bill` (2nd) -> `Test reports` -> `Doctor consult` -> `Medicines` | Lab payment generates **Bill #2 (Lab Bill)**. After reports are printed, patient revisits doctor who writes medicines. |
| `04:35–05:00` | `Pharmacy` -> `Ref no - 000101` *(note: speaker briefly says "1000101" once while paper shows `000101`)* | 3rd portal: Pharmacy enters existing Ref No; patient details load automatically. |
| `05:00–05:50` | `DO -> Dolo 650`, `Syrp -> ...` -> `Bill` (3rd) | Typing 2 letters like `do` lists all matching medicines alphabetically (e.g. Dolo 650, syrups); clicking/Enter adds them -> generates **Bill #3 (Pharmacy Bill)**. |
| `05:50–06:15` | `3 Bills` circled | Speaker notes they will send a sample bill later. Complete visit "circle" finishes with **3 total bills**. |
| `06:15–07:05` | `OP` front page wireframe | Top-left: **Logo**, **Swetha Hospital** title, **3 lines of hospital info/tagline**. Opposite top-right: **Main doctor name**, **3 qualification lines** (e.g. `MD General`), **Reg No** (boxed, e.g. `22345`). |
| `07:05–07:55` | Horizontal table strip below header | `Ref no` (`000101`) \| `Name` (`Venky`) \| `ph.no` (`1234...`) \| `M/F` (`M`) \| `age` (`20`) \| `Lab` \| `Medic` \| `IP details`. |
| `07:55–08:20` | `Lab rep`, `Med rep`, `IP details` / `No details` | If IP records exist show them; otherwise show **`No details`**. Simple button/tap to open reports. |
| `08:20–08:50` | Vertical stack of report boxes `1`, `2`, `3` with print button on box `1` | Clicking Lab shows **all uploaded reports stacked vertically chronologically**. Staff must be able to **print one specific report** (e.g., report #1 of 3) alone. |
| `08:50–08:59` | Final summary | Entire OP -> Lab -> Doctor -> Pharmacy flow as one clean "circle". |

> **Video Animation Note**: The video is a live overhead **hand-drawn pencil-on-paper walkthrough** (no digital UI prototype or animations shown).

---

## 2. Mandatory Requirements (`M1`–`M32`)

| ID | Mandatory Requirement | Source |
| :--- | :--- | :--- |
| M1 | Next.js + Supabase ONLY (Auth, backend, database, storage, realtime) | Text |
| M2 | Use Swetha Hospitals uploaded logo cleanly cropped with transparent background + strict logo color palette only (`#17504f`, `#236969`, `#e24b0e`, `#e55e2d`, `#515151`, `#060606`, neutrals) | Text + Logo |
| M3 | Use Google Sans font family, `lucide-react` default clean icons, shadcn/ui style components, clean unslop aesthetic (Supabase / Vercel / Notion inspired) | Text |
| M4 | 3 separate department portals: **OP**, **Lab**, **Pharmacy** (plus role logins + Admin) | Text + Video `00:00` |
| M5 | OP main screen has two prominent buttons: **`[New Patient]`** and **`[Old Patient]`** | Text |
| M6 | Auto-generated sequential **6-digit `Ref No`** starting at `000101` for every new patient | Text + Video `00:25` |
| M7 | New patient personal info: **Name, Age, Gender (`M/F/O`), Phone Number** | Text + Video `00:50`, `07:30` |
| M8 | Consultant doctor selector with 4 starter doctors: **Dr. Krishna Chaitanya (`₹200`)**, **Dr. Doctor 2 (`₹500`)**, **Dr. Doctor 3 (`₹500`)**, **Dr. Doctor 4 (`₹1000`)** | Text + Video `01:15–02:05` |
| M9 | Selecting doctor automatically populates consultation fee (no manual override at counter) | Video `02:05` |
| M10 | **Bill #1**: OP Consultation Fee Bill generated with doctor name, fee, and **`[Print]`** button | Text + Video `02:20` |
| M11 | OP printable prescription sheet / front page exact letterhead: logo + hospital name + 3 lines left; doctor name + 3 qualification lines + Reg No right; `Ref No \| Name \| Ph.No \| M/F \| Age` strip below | Video `06:15–07:30` |
| M12 | OP enters `Ref No` for existing patient returning from doctor with written lab tests -> loads details | Text + Video `02:35` |
| M13 | Fast lab test search by shortcut (`C`, `CUE`) or 1–3 letters -> matching tests appear on top; Enter/click adds test | Text + Video `02:55` |
| M14 | Selecting test auto-fills full name (`Complete Urine Examination`) + **locked price** (`₹300` for CUE); manual price edit blocked at counter | Video `03:10–03:45` |
| M15 | Add multiple tests (1, 2, 3...) -> **Bill #2**: Lab Test Bill with total test names & amounts + **`[Print]`** button | Text + Video `04:10` |
| M16 | After Lab Bill is paid/printed, OP has **`[Send]`** button to push order to Lab portal | Text + Video `03:45` |
| M17 | OP **`[Old Patient]`** search by `Ref No` opens patient profile showing all reports and receipts with dates | Text + Video `07:30–08:15` |
| M18 | Patient profile header displays **`Lab`**, **`Medic`**, and **`IP Details`** (shows `"No details"` when empty) | Video `07:55–08:15` |
| M19 | Lab main screen lists all sent orders with patient name, Ref No, and test names | Text + Video `03:45` |
| M20 | Lab searches by `Ref No` to filter a patient's tests | Text |
| M21 | Lab marks test/order **`Completed`** -> displays **`[Upload Photos]`** control | Text |
| M22 | Uploaded Lab report photos save to patient DB (`Old Patient` section) and appear automatically in OP in real time | Text + Video `03:55` |
| M23 | OP is strictly **view & print only** for Lab reports (cannot upload/edit/delete reports) | Text |
| M24 | Clicking Lab in patient profile shows **vertical chronological stack** of reports; each report has its own **individual `[Print]`** button (print #1 only out of 3) | Video `08:20–08:50` |
| M25 | Pharmacy enters `Ref No` -> patient details auto-load | Text + Video `04:45` |
| M26 | Pharmacy medicine search understands prefixes (`do` -> `Dolo 650`, syrups) and displays matches **alphabetically** | Text + Video `05:00–05:40` |
| M27 | Add multiple tablets/syrups with quantity -> **Bill #3**: Pharmacy Bill + **`[Print]`** button | Text + Video `05:40–06:15` |
| M28 | Complete patient circle produces **3 bills total** (OP Fee Bill, Lab Bill, Pharmacy Bill) linked under the same `Ref No` | Video `05:55–06:15` |
| M29 | Production quality: no dead buttons, no hardcoded fake data, server-enforced RLS on every table | Add-on |
| M30 | Mobile-first responsive: top app bar, bottom nav (4–5 items), mobile drawer + collapsible desktop sidebar, table-to-card on mobile, 48px touch targets, tested at 360 / 390 / 768 / 1024 / 1440px | Add-on |
| M31 | Security compulsory: 2FA for admins, rate limiting, 12+ passwords, re-auth for dangerous actions, security headers, strict CORS, private expiring storage URLs, no secrets in client | Add-on |
| M32 | Scalable PostgreSQL design (`UUID`, `timestamptz`, integer paise + currency, `deleted_at`/`deleted_by`, `version`, partial unique indexes, cursor pagination, `EXPLAIN ANALYZE` on 100k+ rows, `DATABASE.md`) | Add-on |

---

## 3. Audit of Existing Codebase (Honest Status Today)

### What Already Works
- **Branding & Fonts**: Cropped transparent logo assets (`logo-mark.png`, `logo-compact.png`, `logo-horizontal.png`, `icon-512.png`), Google Sans Flex loaded, strict logo color palette tokens in `globals.css`.
- **Core Auth & Role Routing**: Supabase SSR cookie session + `proxy.ts` refresh + `staff_profiles` + `raw_app_meta_data.role` for 4 seeded roles (`admin`, `op_staff`, `lab_tech`, `pharmacist`). Verified sign-in for all 4 accounts.
- **Core 3-Bill Circle (Live Verified in DB)**: Patient **Venky (`#000101`)** successfully generated `OP-2026-0001` (`₹200`), `LAB-2026-0001` (`₹300`, `LBR-20261223-0001` completed), and `PHM-2026-0001` (`₹34` — total `₹534`).
- **OP Workflow**: `/op`, `/op/new` (auto `000101+`, duplicate phone warning, daily Token `#T-X`, locked doctor fees), `/op/patients`, `/op/patient/[refNo]` (video-matched letterhead, Lab Panels, shortcut search, individual single-report print, Vitals, Allergies, IP Records), `/op/appointments`.
- **Lab Workflow**: `/lab` (Realtime queue), `/lab/orders/[orderId]` (sample collected, mark completed, camera/file upload to private `lab-reports` bucket, Critical flag), `/lab/catalog`.
- **Pharmacy Workflow**: `/pharmacy` (Ref No lookup, allergy safety alert banner, alphabetical prefix search, GST-inclusive Bill #3, atomic stock deduction, expired block), `/pharmacy/inventory` (GRN receive, stock adjustments, stock ledger, CSV export).
- **Shift & Admin Base**: `/shift` (open/close reconciliation), `/admin`, `/admin/analytics` (P&L + expenses), `/admin/patients` (split payment, refund, void, CSV export), `/admin/ip` (bed matrix + discharge summary), `/admin/staff` (role/active toggle, notices, audit log viewer), `/admin/manage` (doctors, depts, tests, panels, meds, suppliers, settings, basic CSV import).
- **Print Views**: `/print/op-sheet/[visitId]`, `/print/bill/[billId]` (80mm/A5/A4 toggle), `/print/report/[reportId]`, `/print/discharge/[admissionId]`.
- **Build Health**: `npx tsc --noEmit` and `npm run build` pass across 24 routes.

### What Is Broken or Needs Fixing Right Now
1. **`src/components/app-shell.tsx:473`** uses `window.location.href` for Ctrl+K jump (full reload instead of Next.js `router.push`).
2. **`src/components/admin/admin-staff-client.tsx`** changes `staff_profiles.role` **without** syncing `auth.users.raw_app_meta_data.role` (so JWT claims drift from profile table!).
3. **16 new tables from Migration 05** still have `GRANT` to `anon` (RLS returns `200 []`, zero data leaked, but `REVOKE ALL FROM anon` should be applied so they return `401`).
4. **Hard delete on lab reports** (`lab-order-detail-client.tsx`) — should soft-delete to Recycle Bin with version history instead of destroying files immediately.
5. **Mobile tables & touch targets** — several tables still horizontally scroll on `360px/390px` instead of converting to cards, and `icon-sm` buttons are `32px` (`h-8 w-8`) instead of `>=44–48px` on touch screens.
6. **CSV import** writes immediately without a preview table or row-by-row error report.
7. **`doctor_schedules` table** is seeded in Supabase but has **no UI screen yet**.
8. **Missing `.limit`/cursor pagination** — `/admin/patients` loads `.limit(200)` instead of true server-side cursor pagination.
9. **Browser verification stopped early on quota** — newly built Admin/Shift/Inventory/Appointments pages and mobile viewports (`360–1440px`) have not yet been visually tested end-to-end.

### What Is Missing (Relative to Production + Add-on Specs)
- **Public marketing/info pages** (splash, landing, about, features, contact, FAQ, help center, privacy, terms, refund policy).
- **Full Auth lifecycle**: forgot/reset password, expired link, password changed, verify email, invite acceptance, **mandatory Admin 2FA (TOTP) + recovery codes**, 12+ password policy + strength meter, rate limiting, account locked/suspended, session expired.
- **Full Account center**: profile, edit profile, change password/email/phone, active devices, login history, notification/privacy/theme (dark/light)/language (EN/TE) settings, download my data.
- **System/Error pages**: dedicated `401`, `403`, `429`, `500`, `offline`, `maintenance`, `device permission denied`.
- **Advanced Admin**: create/invite/suspend/force-logout/block/delete/restore users, custom **Roles & Permissions** matrix, **Approvals Queue** (discounts > X%, refunds, stock write-offs, voids), **Complaints / Support Tickets** with replies & templates, **Scheduled Announcements & Reports**, **Feature Flags & Maintenance Mode**, **Recycle Bin**, **Security Events & System Health**, **View-as-User (read-only + logged)**, **Merge Duplicate Patients**, **Excel/PDF exports**, **old/new diff in Audit Logs**.
- **Database Scale Rules**: integer **paise** money columns + `currency_code`, `organization_id`/`branch_id` multi-branch scoping, `deleted_at`/`deleted_by` + `version` optimistic locking across core tables, partial unique indexes, `idempotency_keys`, summary/stats table, partitioning plan, separate dev/prod Supabase projects, `100,000+` row `EXPLAIN ANALYZE` proof, and `HOW_TO_ADD_A_FEATURE.md`.
- **Staff Extras**: autosave drafts (New Patient / Lab / Pharmacy carts), undo toasts, recently viewed patients, pinned/favourite doctors & tests, EN/Telugu i18n, pull-to-refresh on mobile, first-time guided tour, global keyboard shortcut cheat sheet.

---

## 4. User Roles, Permissions & Full Journeys

| Role | Code | Portal Home | Primary Actions & Journey |
| :--- | :--- | :--- | :--- |
| **Super Admin / Hospital Admin** | `admin` | `/admin` | Full oversight across all branches & departments; mandatory 2FA; manages staff/roles/permissions, doctors/schedules, lab tests/panels, medicines/suppliers, wards/beds, approvals (voids/refunds/big discounts), complaints/tickets, notices, expenses/P&L, feature flags, maintenance mode, recycle bin, audit & security logs. |
| **Branch Manager** *(proposed)* | `branch_manager` | `/admin` | Same operational power scoped to one `branch_id`; cannot alter global security/super-admin roles. |
| **OP Receptionist** | `op_staff` | `/op` | Open shift -> register new patient (`000101+`, token, duplicate check, vitals/allergies, Bill #1, print OP sheet & receipt) -> book/check-in appointments -> search returning patient -> add lab tests/panels (locked price, Bill #2, print & `[Send to Lab]`) -> receive Realtime lab report alert -> print single report -> manage IP admission handoff -> close shift. |
| **Doctor** *(optional future role)* | `doctor` | `/doctor` *(optional)* | Views live token queue, patient history/vitals/allergies/lab reports, writes digital Rx (sends straight to OP/Lab/Pharmacy), requests follow-up & discharge summary. |
| **Lab Technician** | `lab_tech` | `/lab` | Open shift -> view live sent queue -> search Ref No -> mark Sample Collected -> process & mark Completed -> upload multi-page photos/camera/PDF -> flag Critical values -> reprint own reports -> view test catalog -> close shift. |
| **Pharmacist** | `pharmacist` | `/pharmacy` | Open shift -> enter Ref No -> check allergy alert -> alphabetical prefix medicine search -> add qty (expired blocked) -> Bill #3 & print -> receive GRN stock -> adjust/write-off with reason -> monitor low-stock/expiry -> close shift. |
| **Auditor / Accountant** *(proposed)* | `accountant` | `/admin/analytics` | Read-only financial access: bills, payments, refunds, shifts, expenses, P&L, tax/GST exports, audit logs. |
| **Patient** *(optional portal — confirm Q4)* | `patient` | `/portal` | Optional OTP/link read-only view of own receipts, lab reports, and appointment booking (NOT in initial staff-only video). |

---

## 5. Complete Page Inventory (Add-on Section 1 — Every Item Accounted For)

### A. Public Pages
| Page | Route | Who Can Open | How to Reach | Status / Fit |
| :--- | :--- | :--- | :--- | :--- |
| Splash | `/splash` (redirect / PWA launch) | Public | Mobile/PWA launch | Included (minimal branded launch -> `/login` or role home) |
| Landing | `/welcome` (or `/`) | Public | Unauthenticated browser hit (toggleable vs direct `/login`) | Included (confirm Q1: landing vs direct `/login` for internal hospital) |
| About | `/about` | Public | Landing footer / header | Included (hospital overview, doctors, facilities) |
| Features | `/features` | Public | Landing nav | Included (OP / Lab / Pharmacy overview) |
| Contact | `/contact` | Public | Landing / Help | Included (address, emergency phone, hours, map link) |
| FAQ | `/faq` | Public | Landing / Help | Included |
| Help Center | `/help` | Public / Staff | Footer / topbar menu | Included (searchable staff SOP guides) |
| Privacy Policy | `/privacy` | Public | Footer / Login | Included (patient data privacy & retention) |
| Terms | `/terms` | Public | Footer / Login | Included |
| Community Guidelines | `/guidelines` | — | — | **Not applicable** — internal hospital management system, no public social community/UGC |
| Pricing | `/pricing` | — | — | **Not applicable** — private single-hospital software (OP/Lab/Pharmacy fee schedule is shown to authenticated staff only) |
| Refund Policy | `/refund-policy` | Public | Receipt footer / Footer | Included (hospital bill cancellation & refund policy) |
| Delete Account (Public Web) | `/account/delete-request` | Public | Footer (compliance requirement) | Included — submits verified request to Admin queue (never deletes medical audit records) |

### B. Auth Pages
| Page | Route | Who Can Open | How to Reach | Status / Fit |
| :--- | :--- | :--- | :--- | :--- |
| Login | `/login` | Public | Direct / Redirect | Built (needs rate limit + 12+ hint + forgot link) |
| Sign Up | `/signup` | Public (if enabled) | Login link | **Controlled / Invite-only recommended** — staff accounts should NOT self-signup into clinical data (confirm Q2) |
| Google Login | `/auth/callback` | Public | Login button | Optional behind feature flag (staff email whitelist required; **needs Google OAuth credentials** — confirm Q2) |
| Phone OTP | `/login/otp` | Public | Login tab | Optional behind feature flag (**needs SMS provider like Twilio/MSG91** — confirm Q2) |
| Verify Email | `/auth/verify-email` | Public | Email link / post-signup | Included |
| Forgot Password | `/forgot-password` | Public | Login link | Included (never reveals whether email exists!) |
| Reset Password | `/reset-password` | Token holder | Email link | Included (single-use expiring link, 12+ strength meter) |
| Expired Link | `/auth/expired` | Public | Expired email token | Included |
| Password Changed | `/auth/password-changed` | Authenticated | After reset/change | Included |
| Complete Profile | `/onboarding/profile` | New Auth user | First login redirect | Included (name, phone, dept preference, language, tour) |
| 2FA Setup (TOTP) | `/settings/security/2fa-setup` | Staff (Mandatory for Admin) | First Admin login / Settings | Included (Supabase Auth MFA TOTP QR + verify) |
| 2FA Verify | `/login/2fa` | Half-authenticated | After password login if enrolled | Included |
| Recovery Codes | `/settings/security/recovery-codes` | Enrolled Staff | Security settings | Included (one-time hashed codes) |
| Account Locked | `/auth/locked` | Public | Too many failed attempts | Included (countdown + contact admin) |
| Account Suspended | `/auth/suspended` | Authenticated (blocked) | Middleware check | Included (shows suspension expiry + appeal/support link) |
| Session Expired | `/auth/session-expired` | Public | Token expiry / idle timeout | Included (preserves return path `?next=`) |
| Invite Acceptance | `/invite/[token]` | Token holder | Admin invite email | Included (sets 12+ password + completes profile) |

### C. Error & System Pages
| Page | Route | Who Can Open | How to Reach | Status / Fit |
| :--- | :--- | :--- | :--- | :--- |
| 404 Not Found | `not-found.tsx` | All | Bad URL / missing Ref No | Built (enhance with help/search link) |
| 401 Unauthorized | `/errors/401` | All | Unauthenticated API/SSR | Planned |
| 403 Forbidden | `/errors/403` | Authenticated | Wrong role URL | Planned |
| 429 Rate Limited | `/errors/429` | All | Rate limit exceeded | Planned (retry timer) |
| 500 Server Error | `error.tsx` / `global-error.tsx` | All | Runtime exception | Built (enhance friendly copy + ref ID) |
| Offline | `/offline` | All | Network loss / Service Worker | Planned |
| Maintenance | `/maintenance` | Non-admin | `app_settings.maintenance_mode = true` | Planned |
| Update Required | `/update-required` | — | — | **Not applicable for web** (PWA banner refresh prompt instead; native app version gate only if mobile wrapper added) |
| Device Permission Denied | Modal / `/help/camera` | Lab / Staff | Camera denied during report photo upload | Planned |

### D. Account Pages
| Page | Route | Who Can Open | How to Reach |
| :--- | :--- | :--- | :--- |
| Profile & Edit Profile | `/account` | All Staff | Topbar avatar / bottom nav menu |
| Change Password | `/account/security` | All Staff | Account tabs |
| Change Email / Phone | `/account/security` | All Staff | Account tabs (re-auth + verify) |
| Active Devices / Sessions | `/account/sessions` | All Staff | Account tabs |
| Login History | `/account/sessions` | All Staff | Account tabs |
| Notifications Preferences | `/account/preferences` | All Staff | Account tabs |
| Privacy & Consents | `/account/privacy` | All Staff | Account tabs |
| Theme (Light/Dark) & Language (EN/TE) | `/account/preferences` | All Staff | Topbar quick toggle + Account |
| Download My Data | `/account/privacy` | All Staff | Account tabs (JSON/CSV export) |
| Delete Account Request | `/account/privacy` | All Staff | Account tabs (re-auth + Admin review; retains legal clinical audit logs) |

### E. User / Staff Operational Pages
| Page | Route | Who Can Open | How to Reach |
| :--- | :--- | :--- | :--- |
| Role Home | `/` -> `/op`, `/lab`, `/pharmacy`, `/admin` | Authenticated | Login / Logo |
| OP Desk (Home) | `/op` | `op_staff`, `admin`, `branch_manager` | Sidebar / Bottom nav |
| New Patient (Create) | `/op/new` | `op_staff`, `admin` | OP Desk `[New Patient]` / Bottom nav |
| Old Patients (List) | `/op/patients` | `op_staff`, `admin` | OP Desk `[Old Patient]` / Bottom nav |
| Patient Profile (Detail + Edit) | `/op/patient/[refNo]` | `op_staff`, `admin` (`pharmacist`/`lab_tech` limited read) | Search / Lists |
| Edit Patient | Drawer / `/op/patient/[refNo]/edit` | `op_staff`, `admin` | Patient Profile |
| Appointments & Schedules | `/op/appointments` | `op_staff`, `admin` | Sidebar / Bottom nav |
| Doctor Queue / Schedule View | `/op/queue` | `op_staff`, `admin`, `doctor` | OP Desk tab / Sidebar |
| Lab Queue (List) | `/lab` | `lab_tech`, `admin` | Sidebar / Bottom nav |
| Lab Order Detail / Upload | `/lab/orders/[orderId]` | `lab_tech`, `admin` | Lab Queue |
| Lab Catalog & Panels | `/lab/catalog` | `lab_tech`, `admin` | Sidebar |
| Pharmacy Counter (Create Bill) | `/pharmacy` | `pharmacist`, `admin` | Sidebar / Bottom nav |
| Pharmacy Stock & GRN | `/pharmacy/inventory` | `pharmacist`, `admin` | Sidebar / Bottom nav |
| Counter Shift Handover | `/shift` | All clinical/counter staff | Sidebar / Bottom nav |
| Global Search Results | `/search` | All Staff | Topbar `Ctrl+K` "See all results" |
| Saved / Pinned Items | `/saved` | All Staff | Sidebar / Topbar (pinned patients, favorite tests/meds) |
| My Activity / History | `/history` | All Staff | Account / Sidebar (recently viewed + actions) |
| Notifications Inbox | `/notifications` | All Staff | Topbar bell icon |
| Support Tickets & Complaints | `/support` | All Staff | Help menu / Sidebar |
| Ticket Detail & Chat | `/support/[ticketId]` | Ticket owner + `admin` | Support list |
| Feedback & Report a Problem | `/feedback` | All Staff | Help menu / Error pages |
| Print: OP Sheet / Bill / Report / Discharge | `/print/...` | Role-scoped | Print buttons everywhere |

### F. Admin Panel Pages (Powerful Full Suite)
| Page | Route | Who Can Open | How to Reach |
| :--- | :--- | :--- | :--- |
| Admin Dashboard | `/admin` | `admin`, `branch_manager` | Home / Sidebar |
| Users List & User Detail | `/admin/users`, `/admin/users/[id]` | `admin` | Sidebar |
| Roles & Custom Permissions Matrix | `/admin/roles` | `admin` | Sidebar / Users tab |
| Master Catalog & Content Management | `/admin/manage` | `admin` | Sidebar (Depts, Doctors, Schedules, Lab Tests, Panels, Medicines, Suppliers, Templates, Pages) |
| Approvals Queue | `/admin/approvals` | `admin`, `branch_manager` | Sidebar (voids, refunds, high discounts, stock write-offs, deletion requests) |
| Complaints, Support Desk & Abuse Reports | `/admin/support` | `admin` | Sidebar (assign, prioritize, status, reply templates, internal notes) |
| Announcements & Scheduled Notices | `/admin/announcements` | `admin` | Sidebar |
| Analytics, Expenses & P&L | `/admin/analytics` | `admin`, `accountant` | Sidebar |
| IP Wards, Bed Matrix & Discharges | `/admin/ip` | `admin`, `op_staff` | Sidebar |
| Patients & Bills Ledger | `/admin/patients` | `admin`, `accountant` | Sidebar (bulk actions, split pay, refund, void, merge duplicates) |
| Audit Log (Old -> New Diff) | `/admin/audit` | `admin`, `accountant` | Sidebar |
| Security Events & Blocked IPs/Devices | `/admin/security` | `admin` | Sidebar |
| Import / Export Center | `/admin/imports` | `admin` | Sidebar (CSV preview, error report, Excel/PDF export jobs, scheduled reports) |
| Recycle Bin (Soft-Deleted Restore) | `/admin/recycle-bin` | `admin` | Sidebar |
| App Settings & Feature Flags | `/admin/settings` | `admin` | Sidebar (Hospital letterhead, maintenance mode, switches, branch config) |
| System Health & Backups | `/admin/health` | `admin` | Sidebar (DB health, storage usage, job queue status, backup checklist) |

---

## 6. Extra Features Catalog (38 Extra Features — 21 Admin + 17 Hospital/Staff)

### A. Admin Extra Features (21 Features)
| # | Feature | Purpose | Priority |
| :--- | :--- | :--- | :--- |
| A1 | **Approval Queue (Discounts / Refunds / Voids / Write-offs)** | Prevents silent revenue loss; OP/Pharmacy request, Admin approves/rejects with mandatory reason | P0 |
| A2 | **Custom Roles & Granular Permissions Matrix** | Add custom roles (e.g. `junior_op`, `accountant`, `nurse`) without code deploys | P0 |
| A3 | **Full User Lifecycle (Invite, Block, Suspend Timer, Force Logout, Restore)** | Real HR/security control with instant session revocation | P0 |
| A4 | **Before/After Diff Audit Logs (`old_value` -> `new_value`)** | Immutable compliance trail for every fee change, bill void, stock edit, or patient edit | P0 |
| A5 | **Recycle Bin (Soft-Delete + Restore + Undo)** | Recover accidentally archived doctors, tests, medicines, patients, or lab reports | P0 |
| A6 | **CSV Import Wizard with Live Preview & Error Report** | Upload 1,000+ medicines/tests safely; shows invalid rows before committing | P0 |
| A7 | **Excel (`.xlsx`), CSV & PDF Export Center + Scheduled Reports** | Automated daily/weekly cash collection and GST summaries for accountants | P1 |
| A8 | **Feature Flags & Maintenance Mode Switch** | Turn off Pharmacy / OTP / self-signup / whole site gracefully during maintenance | P0 |
| A9 | **Security Events Console & IP/Device Blocking** | Tracks failed logins, 2FA resets, role edits, suspicious bursts | P0 |
| A10 | **View-As-User (Read-Only Impersonation, Audited)** | Admin debugs exactly what an OP or Lab user sees without mutating data | P1 |
| A11 | **Duplicate Patient Detection & Merge Tool** | Safely merges two `Ref No` records (moves visits, bills, lab reports, sales in 1 txn) | P1 |
| A12 | **Doctor OPD Schedules & Daily Token Cap UI** | Connects already-created `doctor_schedules` table to day/time slots & holiday leaves | P1 |
| A13 | **Bulk Actions on Tables** | Multi-select archive/update price %/export/approve/reject with confirmation | P1 |
| A14 | **Internal Support / Complaint Desk + Reply Templates** | Staff or patient complaints with assignment, priority, SLA status & internal notes | P1 |
| A15 | **Scheduled Announcements & Role-Targeted Alerts** | Publish shift notices for future date ranges & view acknowledgement history | P2 |
| A16 | **Saved Filters & Quick Views** | Save custom filters on Bills/Patients/Audit (e.g. "Pending UPI > ₹500 today") | P2 |
| A17 | **Counter Cash Shift Oversight & Variance Alerts** | Flag any shift closing short/over by `> ₹100` for immediate review | P1 |
| A18 | **Multi-Branch / Organization Management** | Ready to scale from 1 Swetha Hospital to multiple branches sharing one platform | P1 |
| A19 | **System Health & Storage Usage Monitor** | Shows live DB ping, private bucket size, failed import/export jobs | P2 |
| A20 | **Doctor Revenue Share / Payout Calculator** | Calculate visiting consultant payouts (fixed or % share) per period | P2 |
| A21 | **GST / Tax Filing Summary Report** | Monthly HSN/GST slab summary (5%, 12%, 18%) for Pharmacy & diagnostics filing | P1 |

### B. User & Hospital-Specific Extra Features (17 Features)
| # | Feature | Purpose | Priority |
| :--- | :--- | :--- | :--- |
| U1 | **Autosave Drafts (Local + Server Drafts)** | Never lose a half-filled New Patient form or 12-item Pharmacy cart on accidental refresh/power cut | P0 |
| U2 | **Undo Toast (5–10s)** | Undo removing a test/medicine from cart, toggling status, or dismissing a notice | P1 |
| U3 | **Recently Viewed Patients & Recent Searches** | Instant jump back to the last 8 patients served at busy OP/Pharmacy counters | P0 |
| U4 | **Favourites / Pinned Quick-Add Tests & Medicines** | One-tap buttons for top 10 daily tests (`CBC`, `CUE`, `RBS`) and medicines (`Dolo 650`) | P0 |
| U5 | **QR Code / Barcode on OP Sheet & Bills** | Scan OP slip from phone/scanner to open `#000101` instantly in Lab or Pharmacy | P1 |
| U6 | **WhatsApp / SMS Share Link (Expiring Signed Link)** | Share bill receipt or lab report link securely with patient (requires provider/WhatsApp Business if automated; `wa.me` share works free) | P1 |
| U7 | **Live Waiting Room Token Display Screen (`/display/tokens`)** | Full-screen TV view showing `Now Serving: T-14` per doctor — updates via Realtime | P1 |
| U8 | **English / Telugu Language Toggle (`EN / తెలుగు`)** | Bilingual labels for staff & patients in Telangana/AP | P1 |
| U9 | **Dark / Light Theme Toggle** | Comfortable night-duty counter & Lab viewing | P2 |
| U10 | **Pull-to-Refresh & Mobile Offline Queue Indicator** | Great mobile UX in weak hospital Wi-Fi corridors | P1 |
| U11 | **Keyboard Shortcut Cheat Sheet (`?`) & Full Desk Speed** | Operate OP/Lab/Pharmacy counters almost mouse-free (`N`, `/`, `Ctrl+K`, `Ctrl+P`, `Enter`) | P1 |
| U12 | **First-Time Interactive Guided Tour** | 4-step role-specific spotlight walkthrough for newly hired staff | P2 |
| U13 | **Patient Allergy & Drug-Interaction Warning Banner** | Highlights severe allergies across OP, OP Sheet, and Pharmacy checkout | P0 *(basic built)* |
| U14 | **Lab Sample Barcoding / Tube Label Print** | Small sticker print (`#000101 · CUE · Date/Time`) for sample tubes | P2 |
| U15 | **Multi-Page Lab Report Ordering & Rotate/Crop Upload** | Fix sideways phone photos before uploading to patient's record | P1 |
| U16 | **Prescription Refill / Repeat Previous Rx in 1 Click** | Returning chronic patients (BP/sugar) reorder previous medicines fast | P1 |
| U17 | **Print Queue / Reprint History & Batch End-of-Day Sheet** | Tracks how many times a bill/report was printed (`DUPLICATE COPY` watermark on reprints!) | P1 |

---

## 7. Security Requirements Summary (Add-on Section 2)

- **Supabase Auth MFA (TOTP)**: **Compulsory** enforcement for `admin` (redirect to `/settings/security/2fa-setup` if not enrolled; enforce `aal2` claim in RLS/Server Actions for admin mutations!).
- **Password Policy**: Minimum **12 characters**, breached/common password check, show/hide toggle, strength meter.
- **Rate Limiting**: Distributed/DB-backed limiter (Upstash Redis if key provided, or Postgres sliding-window table in `private.rate_limits`) on login, OTP, signup, forgot password, and public forms.
- **Non-Enumeration**: Forgot password / login / OTP responses never reveal whether an email/phone exists.
- **Single-use Expiring Links**: Handled by Supabase Auth + `invitations` hash expiry.
- **Cookies & Headers**: `HttpOnly`, `Secure` (prod), `SameSite=Lax` via `@supabase/ssr`; add CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS in `next.config.ts`.
- **Zero-Trust Server Enforcement**: Check `auth.uid()`, permission key, `branch_id`, and record ownership inside **every** Server Action, Route Handler, and Postgres RLS policy; never allow self-role edits; never expose `service_role` in browser.
- **Re-auth Before Dangerous Actions**: Prompt current password before voiding paid bills, issuing refunds > threshold, changing roles, disabling 2FA, or deleting accounts.
- **File Upload Safety**: Validate MIME + magic bytes + size (`15MB`), store in **private** Supabase Storage bucket, serve only short-lived signed URLs (`<= 1 hour` or `<= 5 min` for patient shares).
- **Logging Hygiene**: Strip passwords, OTPs, JWTs, API keys from logs/audit payloads; never commit secrets (run secret scan + `npm audit`).
- **Backups**: Documented in `DATABASE.md` (Free plan manual `pg_dump` vs Pro plan daily backups / PITR).

---

## 8. Disagreements, Open Questions & Assumptions (Confirm Before Coding!)

### Detected Disagreements (Video vs Text vs Existing Code)
1. **Ref No Digits (`04:50` audio slip)**: Speaker once said *"1000101"* (7 digits), while all paper sketches (`00:40`, `01:40`, `02:40`, `07:40`, `08:00`) and prompt text specify **6 digits `000101`**. *Assumption: keep 6 digits `000101` (auto-expands cleanly if > 999,999).*
2. **Lab Bill Payment Timing**: Text says *"after bill printed & paid -> click `[Send]`"*. Video `[03:45–04:30]` emphasizes OP marks paid and sends to Lab. *Current code supports both (`Bill & Send` AND `Save Draft & Print First` -> `Send`).*
3. **Hard-delete of uploaded Lab Reports**: Existing code lets `lab_tech` hard-delete reports. Add-on rules require soft delete + recycle bin + audit trail. *Assumption: switch to soft delete (`deleted_at`) + Admin Recycle Bin.*
4. **Existing Money Format**: Existing v1/v2 migrations store money as `numeric(10,2)`. The Scalable DB add-on requires **`integer` paise + `currency_code`**. *Assumption: migrate cleanly to `amount_paise bigint/integer` + `currency_code text default 'INR'` in a forward migration (preserving existing Venky `#000101` records!).*

### Questions Requiring Your Approval Before Building
1. **Public Root Route (`/`)**: Should opening the site while logged out show a public **Hospital Landing page (`/welcome`)** with a "Staff Login" button, OR redirect directly to **`/login`** (keeping `/welcome`, `/about`, `/privacy`, etc. accessible by link)?
2. **Auth Options**: Should **Sign Up** be **disabled (Admin Invite-Only)** for security (recommended for hospitals), and do you have credentials for **Google Login** / **Phone SMS OTP** (e.g. Twilio/MSG91) or should we keep Email + Password + mandatory Admin TOTP 2FA first?
3. **Paid External Services**: Rate-limiting with Upstash Redis, automated transactional email (Resend/SMTP for invites & scheduled reports), and SMS/WhatsApp alerts require external API keys. Should we use **built-in Supabase Auth email + Postgres rate limiting + free `wa.me` share links** until you provide API keys?
4. **Extra Optional Portals**: Should we also build a **Doctor Digital Prescription Portal (`/doctor`)** and/or **Patient Report Portal (`/portal`)**, or keep focus on **OP, Lab, Pharmacy, and Admin** first?
5. **Existing Supabase Project (`zmhocjpogpvxryldjxpt`)**: Do you want to **create a second Supabase project for Production** (using the current one as Development for `100,000+` row `EXPLAIN ANALYZE` tests) or keep this single project for now and test 100k rows inside a dedicated local/scratch schema (cleaned up after benchmark)?
6. **Multi-Branch & Currency**: Should we add `organization_id` + `branch_id` now (defaulting to 1 org: *Swetha Hospitals*, 1 branch: *Main Branch*) and migrate money columns to **integer paise** (`INR`)?
7. **2FA Enforcement & Passwords**: Confirm you want **12+ character passwords** and **compulsory TOTP 2FA for Admin accounts** (note: we will upgrade the seeded starter passwords accordingly and give you an initial setup step).
8. **Design Approval Checkpoint**: After you approve Phase 0, per your UI add-on I will build the design system + **5 preview screens** (`Login`, `Home/OP Desk`, `One List`, `One Detail`, `Admin Dashboard`) and pause for your visual approval before building the remaining screens — confirm!
9. **Real Details**: Still OK keeping editable placeholder names for Doctors 2–4, address lines, and Reg No until you edit them in Admin Settings?
