# Swetha Hospitals — Scalable Database & Architecture Blueprint (`DATABASE.md`)

> **Phase 0 Deliverable — PostgreSQL 17 on Supabase (`zmhocjpogpvxryldjxpt`).**
> Non-destructive evolution: existing 32 tables & live patient records (`#000101 Venky`, 3 bills) will be migrated cleanly forward via imperative migration files in `supabase/migrations/` — **never** dropping or resetting data without explicit approval.

---

## 1. Current Database vs Target Production Blueprint

- **Today (Live)**: 32 tables in `public`, 19 RPCs, 1 private Storage bucket (`lab-reports`), Realtime on 8 tables. Money stored as `numeric(10,2)`. Single-branch. No soft-delete (`deleted_at`/`version`), no custom RBAC tables, no support tickets, no feature flags, no approvals queue, no `idempotency_keys`, no `daily_stats`.
- **Target (After Approval)**: Full normalized **multi-branch-ready**, **integer-paise (`currency_code='INR'`)**, **soft-deletable (`deleted_at`, `deleted_by`)**, **optimistically versioned (`version`)**, **RLS-enforced**, **partition-ready** Postgres 17 schema.

---

## 2. Table Group Coverage (Add-on Section 2)

| Group | Tables | Status / Applicability |
| :--- | :--- | :--- |
| **Users** | `staff_profiles` *(extend)*, `user_settings`, `user_devices`, `login_history`, `consents`, `deletion_requests` | **Applicable** |
| **Access (RBAC)** | `roles`, `permissions`, `role_permissions`, `user_roles` | **Applicable** (replaces hardcoded role text enum while syncing `app_metadata`) |
| **Organisations / Branches** | `organizations`, `branches`, `branch_memberships`, `invitations` | **Applicable** (single default org/branch today, ready for multi-branch) |
| **Core Hospital** | `departments`, `doctors`, `doctor_schedules`, `patients`, `patient_vitals`, `patient_allergies`, `visits`, `appointments`, `lab_tests`, `lab_packages`, `lab_package_items`, `lab_orders`, `lab_order_items`, `lab_reports`, `medicines`, `suppliers`, `medicine_stock_movements`, `pharmacy_sales`, `pharmacy_sale_items`, `wards`, `beds`, `ip_admissions`, `discharge_summaries`, `entity_tags`, `tags`, `entity_comments`, `attachments`, `favorites`, `status_history`, `saved_filters`, `drafts`, `patient_merges` | **Applicable** *(note: `reviews` marked **Not applicable** — internal hospital HIS, no public marketplace ratings)* |
| **Communication** | `notifications`, `notification_preferences`, `push_tokens`, `announcements`, `message_templates` | **Applicable** (`notices` evolved into `announcements`) |
| **Support & Governance** | `tickets`, `ticket_messages`, `feedback`, `abuse_reports`, `moderation_actions`, `approval_requests` | **Applicable** |
| **Payments** | `bills`, `bill_items`, `bill_payments`, `refunds` *(normalized)*, `coupons` *(discount rules)* | **Applicable** (`plans`, `subscriptions`, `orders` marked **Not applicable** — hospital point-of-care billing, not SaaS subscriptions) |
| **System & Jobs** | `hospital_settings` / `app_settings`, `feature_flags`, `audit_logs` *(partitioned)*, `security_events` *(partitioned)*, `blocked_clients`, `jobs`, `import_jobs`, `export_jobs`, `idempotency_keys`, `rate_limits` (private) | **Applicable** |
| **Analytics** | `events` *(partitioned)*, `daily_stats` *(summary rollup)* | **Applicable** |

---

## 3. Target ER Diagram (Core + Governance + Access)

```mermaid
erDiagram
    organizations ||--o{ branches : contains
    branches ||--o{ branch_memberships : grants
    staff_profiles ||--o{ branch_memberships : belongs
    staff_profiles ||--o{ user_roles : holds
    roles ||--o{ user_roles : assigned
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : defines

    branches ||--o{ patients : registers
    patients ||--o{ visits : books
    patients ||--o{ patient_vitals : records
    patients ||--o{ patient_allergies : alerts
    patients ||--o{ appointments : schedules
    patients ||--o{ ip_admissions : admits
    departments ||--o{ doctors : employs
    doctors ||--o{ doctor_schedules : works
    doctors ||--o{ visits : consults

    visits ||--o{ bills : generates
    bills ||--o{ bill_items : contains
    bills ||--o{ bill_payments : settles
    bills ||--o{ refunds : refunds

    visits ||--o{ lab_orders : orders
    lab_orders ||--o{ lab_order_items : includes
    lab_tests ||--o{ lab_order_items : catalog
    lab_packages ||--o{ lab_package_items : bundles
    lab_tests ||--o{ lab_package_items : item
    lab_orders ||--o{ lab_reports : attaches

    visits ||--o{ pharmacy_sales : dispenses
    pharmacy_sales ||--o{ pharmacy_sale_items : items
    medicines ||--o{ pharmacy_sale_items : catalog
    suppliers ||--o{ medicine_stock_movements : supplies
    medicines ||--o{ medicine_stock_movements : tracks

    wards ||--o{ beds : houses
    beds ||--o{ ip_admissions : assigns
    ip_admissions ||--o| discharge_summaries : closes

    staff_profiles ||--o{ tickets : opens
    tickets ||--o{ ticket_messages : thread
    staff_profiles ||--o{ approval_requests : submits
    staff_profiles ||--o{ audit_logs : actor
    branches ||--o{ daily_stats : rolls_up
```

---

## 4. Universal Table Rules (Applied in Target Migrations)

1. **Primary Keys**: `id uuid primary key default gen_random_uuid()`.
2. **Audit Timestamps & Actors**: `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`, `created_by uuid`, `updated_by uuid`.
3. **Soft Delete & Recycle Bin**: `deleted_at timestamptz`, `deleted_by uuid` on all user/master/clinical entities (Recycle Bin queries `WHERE deleted_at IS NOT NULL`).
4. **Optimistic Concurrency**: `version integer not null default 1` incremented via trigger on `patients`, `bills`, `doctors`, `lab_tests`, `medicines`, `ip_admissions`, `tickets`, `app_settings`. Client sends `expected_version`; mismatches return friendly conflict prompt.
5. **Money Storage**: **`integer` / `bigint` paise** (`amount_paise`, `unit_price_paise`, `mrp_paise`, `fee_paise`) + `currency_code text not null default 'INR' check (currency_code = 'INR')` — **never floats**. Helper functions convert INR <-> paise cleanly in TypeScript (`src/lib/money.ts`).
6. **Partial Unique Indexes (Soft-Delete Safe)**: e.g. `CREATE UNIQUE INDEX uq_patients_ref_active ON patients (organization_id, ref_no) WHERE deleted_at IS NULL;`, same for `lab_tests.short_code`, `doctors.registration_no`, `medicines(name, strength, batch_no)`.
7. **Status Constants**: Single source of truth in Postgres `CHECK` constraints (matching `src/config/statuses.ts`).
8. **Foreign Keys**: Deliberate `ON DELETE`: `RESTRICT` on financial/clinical history (`bills`, `visits`, `patients`), `CASCADE` on pure owned children (`bill_items`, `lab_package_items`, `ticket_messages`), `SET NULL` on actor/catalog references (`created_by`, `doctor_id`, `lab_test_id`).
9. **Immutable Logs**: Nobody (not even `admin` via Data API) gets `UPDATE` or `DELETE` privileges on `audit_logs`, `security_events`, `bill_payments`, or `medicine_stock_movements`. Only server RPCs append to them.
10. **Internal Security Schema**: `private` schema (unexposed by Data API) holds `rate_limits`, `recovery_code_hashes`, `idempotency_keys`, `permission_check()` helpers.
11. **Views**: All SQL views created `WITH (security_invoker = true)`.
12. **Idempotency**: Every mutating billing/registration/stock RPC accepts optional `p_idempotency_key text` backed by `private.idempotency_keys` to guarantee double-clicks or network retries never create duplicate bills or double stock deduction.

---

## 5. Table-by-Table Specification

| Table | Purpose | Key Columns & Types | Constraints / Indexes / RLS | Screens | Expected Growth |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `organizations` | Root hospital group | `id uuid`, `name text`, `slug text`, `default_currency text`, `deleted_at` | `UNIQUE(slug) WHERE deleted_at IS NULL`; Admin RW | `/admin/settings` | Tiny (<10) |
| `branches` | Physical hospital branches | `id uuid`, `organization_id fk`, `code`, `name`, `phone`, `address_line_1..3`, `gstin`, `drug_license_no`, `is_active`, `deleted_at` | `UNIQUE(organization_id, code)`; Staff read own branch | `/admin/settings`, Print headers | Tiny (<50) |
| `staff_profiles` | Staff profile & status | `id uuid (=auth.users.id)`, `organization_id`, `email`, `full_name`, `phone`, `avatar_path`, `status (active\|suspended\|blocked)`, `suspended_until timestamptz`, `is_active`, `version`, `deleted_at` | RLS: own row or `users.view`; never self-edit `status`/`role` | `/account`, `/admin/users` | Small (<1k) |
| `user_settings` | Personal preferences | `user_id pk/fk`, `theme (light\|dark\|system)`, `language (en\|te)`, `sidebar_collapsed bool`, `tour_completed bool`, `default_bill_format`, `updated_at` | Own row only | `/account/preferences` | Small (<1k) |
| `user_devices` | Active devices / sessions | `id uuid`, `user_id fk`, `device_label`, `user_agent`, `ip_hash`, `last_seen_at`, `revoked_at`, `is_blocked` | Own read / revoke; Admin view/block | `/account/sessions`, `/admin/security` | Medium (~10k) |
| `login_history` | Sign-in audit trail | `id uuid`, `user_id fk`, `event (login\|failed\|logout\|mfa_pass\|mfa_fail)`, `ip_hash`, `user_agent`, `created_at` | Append-only; own read + Admin | `/account/sessions`, `/admin/security` | Large (~500k/yr, partition) |
| `consents` | Legal policy acceptances | `id uuid`, `user_id fk`, `policy_type`, `policy_version`, `accepted_at` | Append-only; own + Admin | `/onboarding/profile`, `/account/privacy` | Small (<5k) |
| `deletion_requests` | Account deletion workflow | `id uuid`, `user_id fk`, `email`, `reason`, `status (pending\|approved\|rejected\|completed)`, `reviewed_by`, `reviewed_at` | Public insert (rate limited) via server action / Admin process | `/account/delete-request`, `/admin/approvals` | Small (<1k) |
| `roles` | Custom RBAC roles | `id uuid`, `organization_id`, `code`, `name`, `description`, `is_system bool`, `deleted_at` | `UNIQUE(organization_id, code) WHERE deleted_at IS NULL`; Admin manage | `/admin/roles` | Tiny (<30) |
| `permissions` | Atomic permission keys | `id uuid`, `key text unique` (e.g. `patients.create`, `bills.void`, `approvals.decide`, `reports.upload`), `module`, `label` | Seeded catalog; read-only | `/admin/roles` | Tiny (~80) |
| `role_permissions` | Role -> permission map | `(role_id, permission_id) pk` | Admin manage; indexed both directions | `/admin/roles` | Small (<500) |
| `user_roles` | Multi-role user assignment | `id uuid`, `user_id fk`, `role_id fk`, `branch_id fk nullable`, `assigned_by`, `created_at` | `UNIQUE(user_id, role_id, branch_id)`; Admin only | `/admin/users` | Small (<2k) |
| `branch_memberships` | Branch scoping | `(user_id, branch_id) pk`, `is_default` | Admin only | `/admin/users` | Small (<2k) |
| `invitations` | Single-use staff invites | `id uuid`, `organization_id`, `branch_id`, `email`, `role_id`, `token_hash unique`, `expires_at`, `accepted_at`, `invited_by` | Admin only; single-use | `/admin/users`, `/invite/[token]` | Small (<2k) |
| `departments` | Clinical departments | `id`, `branch_id`, `code`, `name`, `description`, `sort_order`, `is_active`, `deleted_at` | Partial unique on `code`; staff read | `/admin/manage` | Tiny (<50) |
| `doctors` | Consultant master | `id`, `branch_id`, `department_id`, `name`, `qualifications`, `specialization`, `registration_no`, `consultation_fee_paise bigint`, `currency_code`, `payout_percent numeric`, `max_daily_tokens int`, `is_active`, `version`, `deleted_at` | Staff read; `doctors.manage` write | `/op/new`, `/admin/manage` | Small (<200) |
| `doctor_schedules` | OPD timings & leaves | `id`, `doctor_id`, `day_of_week (0..6)`, `start_time`, `end_time`, `max_patients`, `is_active` | `UNIQUE(doctor_id, day_of_week, start_time)` | `/op/queue`, `/admin/manage` | Small (<1k) |
| `patients` | Permanent patient master | `id`, `organization_id`, `branch_id`, `ref_no text`, `name`, `gender (M\|F\|O)`, `age`, `phone`, `address`, `blood_group`, `emergency_contact`, `merged_into_id fk nullable`, `version`, `deleted_at`, `deleted_by` | `pg_trgm` GIN on `name`/`ref_no`/`phone`; partial unique `ref_no`; cursor idx `(created_at desc, id desc)` | `/op`, `/op/patients`, `/op/patient/[refNo]`, `/pharmacy` | High (100k–1M+) |
| `patient_vitals` | Clinical observations | `id`, `patient_id`, `visit_id`, `bp_systolic`, `bp_diastolic`, `pulse`, `temperature`, `spo2`, `weight_kg`, `height_cm`, `blood_sugar`, `recorded_at`, `recorded_by`, `deleted_at` | `CHECK` clinical bounds; idx `(patient_id, recorded_at desc)` | `/op/patient/[refNo]`, `/print/op-sheet` | High (300k–2M+) |
| `patient_allergies` | Safety alerts | `id`, `patient_id`, `allergen`, `allergy_type`, `severity`, `reaction`, `is_active`, `recorded_by`, `deleted_at` | All clinical roles read! | `/op/patient/[refNo]`, `/pharmacy`, `/print/op-sheet` | Medium (~100k) |
| `visits` | Daily consultation circle | `id`, `branch_id`, `visit_number`, `patient_id`, `doctor_id`, `op_bill_id`, `visit_date`, `token_no`, `chief_complaint`, `status`, `version`, `deleted_at` | Advisory lock for sequential `token_no` per doctor/day | `/op`, `/op/patient/[refNo]`, `/op/queue` | High (300k–2M+) |
| `appointments` | Advance / follow-up booking | `id`, `branch_id`, `patient_id`, `walk_in_name`, `walk_in_phone`, `doctor_id`, `scheduled_date`, `scheduled_time`, `reason`, `status`, `visit_id`, `version`, `deleted_at` | Idx `(branch_id, scheduled_date, status)` | `/op/appointments` | High (~200k/yr) |
| `lab_tests` | Diagnostic catalog | `id`, `branch_id`, `short_code`, `full_name`, `aliases text[]`, `category`, `sample_type`, `price_paise bigint`, `currency_code`, `tat_minutes`, `is_active`, `version`, `deleted_at` | `pg_trgm` GIN on `short_code` & `full_name`; partial unique `short_code` | `/op/patient/[refNo]`, `/lab/catalog`, `/admin/manage` | Small (<2k) |
| `lab_packages` / `lab_package_items` | Test bundles / panels | `code`, `name`, `description`, `bundle_price_paise bigint`, `is_active`, `deleted_at`; items `(package_id, lab_test_id)` | Partial unique `code` | `/op/patient/[refNo]`, `/lab/catalog`, `/admin/manage` | Small (<200) |
| `lab_orders` / `lab_order_items` | Sent lab requisitions | `order_number`, `visit_id`, `patient_id`, `bill_id`, `status`, `payment_status`, `sample_collected_at`, `sent_at`, `completed_at`, `version`, `deleted_at`; items snapshot price in paise | Realtime; idx `(branch_id, status, sent_at desc)` | `/op/patient/[refNo]`, `/lab`, `/lab/orders/[orderId]` | High (200k–1M+) |
| `lab_reports` | Private report file metadata | `id`, `lab_order_id`, `lab_order_item_id`, `patient_id`, `title`, `file_path` (Storage), `mime_type`, `file_size`, `is_critical bool`, `report_date`, `uploaded_by`, `deleted_at`, `deleted_by` | Storage private bucket; OP strictly `SELECT` only | `/op`, `/op/patient/[refNo]`, `/lab/orders/[orderId]`, `/print/report` | High (300k–2M+) |
| `medicines` | Pharmacy SKU catalog | `id`, `branch_id`, `name`, `generic_name`, `form`, `strength`, `hsn_code`, `manufacturer`, `mrp_paise bigint`, `gst_bp integer` (basis points e.g. `1200 = 12%`), `stock_qty`, `reorder_level`, `batch_no`, `expiry_date`, `is_active`, `version`, `deleted_at` | `text_pattern_ops` + `pg_trgm` GIN on `name`/`generic_name`; `CHECK (stock_qty >= 0)` | `/pharmacy`, `/pharmacy/inventory`, `/admin/manage` | Medium (5k–20k) |
| `suppliers` | Wholesalers | `id`, `branch_id`, `name`, `contact_person`, `phone`, `email`, `gstin`, `address`, `is_active`, `deleted_at` | Pharmacist/Admin read; Admin write | `/pharmacy/inventory`, `/admin/manage` | Small (<500) |
| `medicine_stock_movements` | Immutable inventory ledger | `id`, `medicine_id`, `movement_type`, `qty_change`, `balance_after`, `unit_cost_paise bigint`, `supplier_id`, `reference_bill_id`, `reason`, `created_by`, `created_at` | Append-only; idx `(medicine_id, created_at desc)` | `/pharmacy/inventory`, `/admin/analytics` | Very High (1M+/yr) |
| `pharmacy_sales` / `pharmacy_sale_items` | Dispensing records | `sale_number`, `visit_id`, `patient_id`, `bill_id`, `prescribing_doctor`, `dispensed_by`; items snapshot MRP/GST/batch | Idx `(patient_id, created_at desc)` | `/pharmacy`, `/op/patient/[refNo]` | High (300k–2M+) |
| `wards` / `beds` | IP structure | `wards(name, ward_type, floor, daily_rate_paise bigint)`; `beds(ward_id, bed_code, status)` | Atomic RPCs manage occupancy | `/admin/ip` | Small (<500) |
| `ip_admissions` / `discharge_summaries` | Inpatient stays & summaries | `patient_id`, `doctor_id`, `bed_id`, `admitted_at`, `discharged_at`, `status`, `version`, `deleted_at` | Partial unique active stay per bed | `/admin/ip`, `/op/patient/[refNo]`, `/print/discharge` | Medium (~50k) |
| `bills` / `bill_items` / `bill_payments` / `refunds` | Financial ledger (3 bills/circle) | All amounts as `bigint` paise + `currency_code='INR'`; `bill_number`, `bill_type`, `print_count`, `discount_paise`, `tax_paise`, `grand_total_paise`, `payment_status`, `void_reason`, `version`, `deleted_at` | Cursor idx `(branch_id, created_at desc, id desc)`; immutable `bill_payments` & `refunds` | `/op`, `/pharmacy`, `/admin/patients`, `/print/bill` | Very High (500k–5M+/yr) |
| `coupons` | Authorized discount schemes | `id`, `code`, `label`, `discount_type (flat\|percent)`, `value`, `max_discount_paise`, `requires_approval bool`, `valid_until`, `is_active` | Admin manage | `/admin/manage`, billing | Tiny (<50) |
| `tags` / `entity_tags` | Flexible tagging | `tags(name, color_token)`; `entity_tags(tag_id, entity_type, entity_id)` | Staff tag patients/tickets/orders | Patients, Tickets, Admin | Medium |
| `entity_comments` | Internal notes thread | `id`, `entity_type`, `entity_id`, `body`, `is_internal`, `created_by`, `deleted_at` | Scoped per entity permission | Patient, Order, Ticket, User | Medium |
| `attachments` | Generic file metadata | `id`, `entity_type`, `entity_id`, `bucket`, `file_path`, `mime_type`, `size_bytes`, `uploaded_by`, `deleted_at` | Private storage | Tickets, Expenses, Patients | Medium |
| `favorites` | Pinned patients / tests / meds | `(user_id, entity_type, entity_id) pk`, `created_at` | Own rows only | `/saved`, quick-add strips | Small (<50k) |
| `status_history` | Entity state timeline | `id`, `entity_type`, `entity_id`, `old_status`, `new_status`, `reason`, `changed_by`, `created_at` | Append-only | Patient, Lab Order, Ticket, Approval | High |
| `saved_filters` | User saved table views | `id`, `user_id`, `screen_key`, `name`, `filter_json jsonb`, `is_shared` | Own or shared | Bills, Patients, Audit | Small (<5k) |
| `drafts` | Autosaved in-progress forms | `id`, `user_id`, `draft_key`, `payload jsonb`, `updated_at` | `UNIQUE(user_id, draft_key)`; own only | `/op/new`, `/pharmacy`, Lab | Small |
| `patient_merges` | Duplicate merge log | `id`, `source_patient_id`, `target_patient_id`, `moved_counts jsonb`, `merged_by`, `created_at` | Append-only; Admin | `/admin/patients` | Tiny |
| `notifications` / `notification_preferences` / `push_tokens` | In-app & web push inbox | `user_id`, `type`, `title`, `body`, `href`, `read_at`; prefs per channel | Realtime on `notifications`; own rows only | `/notifications`, Topbar bell | High (~500k/yr) |
| `announcements` | Scheduled notices + reads | `id`, `title`, `body`, `priority`, `target_role`, `publish_at`, `expires_at`, `is_active`, `deleted_at` | Replaces/extends `notices` | Banner + `/admin/announcements` | Small (<2k) |
| `message_templates` | Ticket/SMS/Email templates | `id`, `channel`, `code`, `subject`, `body`, `variables text[]`, `is_active` | Admin manage | `/admin/support`, `/admin/manage` | Tiny (<100) |
| `tickets` / `ticket_messages` | Complaints & support desk | `ticket_number`, `created_by`, `assigned_to`, `category`, `priority`, `status`, `subject`, `sla_due_at`, `deleted_at`; messages `is_internal` | Owner sees non-internal; Admin sees all | `/support`, `/admin/support` | Medium (~50k) |
| `feedback` / `abuse_reports` / `moderation_actions` | User feedback & issue reports | `type`, `rating`, `message`, `page_url`, `status`, `resolution_notes` | Create any staff; Admin triage | `/feedback`, `/admin/support` | Small (<10k) |
| `approval_requests` | Maker-checker approvals | `id`, `branch_id`, `request_type (void\|refund\|discount\|stock_writeoff\|delete_account)`, `entity_type`, `entity_id`, `payload jsonb`, `reason`, `status`, `requested_by`, `reviewed_by`, `review_reason`, `reviewed_at` | Creator + Admin read; Admin decide | `/admin/approvals` | Medium (~20k) |
| `app_settings` / `feature_flags` | Global config & switches | `app_settings(key pk, value jsonb)`; `feature_flags(key pk, enabled bool, description, updated_by)` | Public read for non-secret flags (maintenance); Admin write | `/admin/settings` | Tiny (<100) |
| `audit_logs` | Immutable old/new diffs | `id`, `actor_id`, `action`, `entity_type`, `entity_id`, `old_value jsonb`, `new_value jsonb`, `ip_hash`, `created_at` | **Partition monthly by `created_at`**; NO update/delete | `/admin/audit` | Very High (5M+/yr) |
| `security_events` / `blocked_clients` | Auth anomalies & IP blocks | `event_type`, `severity`, `user_id`, `ip_hash`, `details jsonb`; `blocked_clients(ip_or_device, reason, expires_at)` | Partition monthly; Admin only | `/admin/security` | High |
| `jobs` / `import_jobs` / `export_jobs` | Async CSV/Excel/PDF jobs | `id`, `job_type`, `status`, `total_rows`, `processed_rows`, `error_report jsonb`, `file_path`, `created_by` | Own + Admin read | `/admin/imports`, `/admin/health` | Medium |
| `events` / `daily_stats` | Usage events & KPI rollups | `events(name, user_id, props jsonb, created_at)`; `daily_stats(stat_date, branch_id, bill_type, revenue_paise, bill_count, visit_count, expense_paise)` | Partition `events` monthly; trigger/cron updates `daily_stats` for instant O(1) dashboards | `/admin`, `/admin/analytics` | Very High (`events`), Tiny (`daily_stats`) |

---

## 6. Performance, Pagination, Partitioning & Backup Plan

- **Cursor Pagination**: Every high-volume list (`patients`, `bills`, `lab_orders`, `audit_logs`, `medicine_stock_movements`) uses keyset cursor pagination `(created_at, id) < ($cursor_ts, $cursor_id)` ordered `DESC` — **O(log N)** even at 1,000,000+ rows (no slow `OFFSET`).
- **Partitioning**: Monthly range partitions on `audit_logs`, `security_events`, `login_history`, and `events` (archive partitions > 18 months to cold storage).
- **Dashboard Speed**: Read KPIs from `daily_stats` summary table instead of scanning millions of `bills`.
- **100,000+ Row Proof (Post-Approval)**: In the **development** database/schema only, seed 100,000 patients + 100,000 visits + 300,000 bills, run `EXPLAIN (ANALYZE, BUFFERS)` on:
  1. Ref No & prefix/trigram patient search
  2. Cursor-paginated Bills Ledger filter (`branch_id + bill_type + created_at desc`)
  3. Prefix Lab test (`CUE`) and Medicine (`do`) autocomplete
  4. `daily_stats` vs raw aggregate dashboard query
  5. Cross-user/role RLS isolation test (User A cannot read/edit/delete User B's data or call Admin RPCs)
- **Supabase Backups & Restore (Honest Plan Check)**:
  - **Free Plan**: *No* automated daily backups or Point-in-Time Recovery (PITR). Use scheduled `pg_dump` (GitHub Action / local encrypted backup) to back up schema + data nightly + Storage sync.
  - **Pro Plan ($25/mo)**: Daily automated backups retained **7 days** (upgradeable to PITR add-on for minute-level recovery up to 28 days).
  - **Restore drill**: Test restoring a `pg_dump` archive into a separate dev project/Postgres instance before go-live and document exact commands in `DATABASE.md`.

---

## 7. Target Scalable Folder Structure (Feature-Based)

```text
src/
├── app/                         # Thin Next.js App Router pages & layouts only
│   ├── (public)/                # /welcome, /about, /features, /contact, /faq, /help, /privacy, /terms, /refund-policy
│   ├── (auth)/                  # /login, /signup, /forgot-password, /reset-password, /login/2fa, /auth/*
│   ├── (errors)/                # /errors/401, /errors/403, /errors/429, /offline, /maintenance
│   ├── (portal)/                # Protected app shell routes
│   │   ├── op/                  # /op, /op/new, /op/patients, /op/patient/[refNo], /op/appointments, /op/queue
│   │   ├── lab/                 # /lab, /lab/orders/[orderId], /lab/catalog
│   │   ├── pharmacy/            # /pharmacy, /pharmacy/inventory
│   │   ├── shift/               # /shift
│   │   ├── account/             # /account, /account/security, /account/sessions, /account/preferences, /account/privacy
│   │   ├── support/             # /support, /support/[ticketId], /feedback
│   │   ├── notifications/ saved/ history/ search/
│   │   └── admin/               # /admin, /users, /roles, /manage, /approvals, /support, /announcements,
│   │                            # /analytics, /ip, /patients, /audit, /security, /imports, /recycle-bin, /settings, /health
│   └── print/                   # Print-only chrome-free routes (op-sheet, bill, report, discharge, barcode)
├── config/                      # Central single source of truth!
│   ├── navigation.ts            # Sidebar, bottom nav, role visibility
│   ├── permissions.ts           # Permission keys & helper checks
│   ├── statuses.ts              # All status enums & badge styles
│   └── feature-flags.ts         # Flag keys & safe defaults
├── features/                    # Self-contained vertical feature modules
│   ├── patients/                # components/, actions.ts, queries.ts, schemas.ts
│   ├── op/
│   ├── lab/
│   ├── pharmacy/
│   ├── billing/
│   ├── ip/
│   ├── appointments/
│   ├── shifts/
│   ├── account/
│   ├── support/
│   ├── approvals/
│   ├── admin/
│   └── notifications/
├── components/
│   ├── ui/                      # shadcn/ui design system primitives (48px mobile touch targets)
│   └── shared/                  # ResponsiveTableCard, CursorPagination, ConfirmDialog, UndoToast, Skeletons, AppShell
├── lib/
│   ├── supabase/                # client.ts, server.ts, proxy.ts, admin.ts (server-only!)
│   ├── auth.ts                  # Session, MFA aal2, permission guard helpers
│   ├── money.ts                 # Integer paise <-> formatted INR helpers
│   ├── rate-limit.ts            # Sliding-window server limiter
│   ├── audit.ts                 # Structured redacting audit helper
│   ├── i18n/                    # en.json, te.json dictionary loader
│   └── csv.ts / export.ts       # Safe CSV/Excel/PDF helpers
├── types/                       # database.ts (generated) + hospital.ts
supabase/
├── migrations/                  # Ordered SQL migration files (never manual dashboard edits)
└── seed-dev.sql                 # Dev-only seed + 100k benchmark script
docs/
├── HOW_TO_ADD_A_FEATURE.md      # Step-by-step developer extension guide
```
