-- 0006_scalable_his_rbac_governance.sql
-- Production-scale multi-branch, custom RBAC, soft-delete, optimistic locking,
-- approvals, support tickets, feature flags, notifications, and system tables.
-- Non-destructive: keeps all existing data (e.g. patient #000101 Venky) intact.

-- ============================================================
-- 1. ORGANIZATIONS & BRANCHES
-- ============================================================
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  default_currency text not null default 'INR' check (default_currency = 'INR'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references public.staff_profiles(id) on delete set null
);
create unique index if not exists uq_organizations_slug_active on public.organizations (slug) where deleted_at is null;

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  code text not null,
  name text not null,
  phone text not null default '',
  email text not null default '',
  address_line_1 text not null default '',
  address_line_2 text not null default '',
  address_line_3 text not null default '',
  gstin text not null default '',
  drug_license_no text not null default '',
  is_active boolean not null default true,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references public.staff_profiles(id) on delete set null
);
create unique index if not exists uq_branches_code_active on public.branches (organization_id, code) where deleted_at is null;

-- Seed default Swetha Hospitals org & Main Branch
insert into public.organizations (name, slug)
values ('Swetha Hospitals', 'swetha-hospitals')
on conflict do nothing;

insert into public.branches (organization_id, code, name, phone, address_line_1, address_line_2, address_line_3)
select o.id, 'MAIN', 'Main Branch', s.phone, s.address_line_1, s.address_line_2, s.address_line_3
from public.organizations o
cross join public.hospital_settings s
where o.slug = 'swetha-hospitals' and s.id = 1
  and not exists (select 1 from public.branches where organization_id = o.id and code = 'MAIN');

-- Soft-delete, version, and branch columns on core existing tables
do $$
declare
  t text;
begin
  foreach t in array array['patients', 'doctors', 'departments', 'lab_tests', 'lab_packages', 'medicines', 'suppliers', 'lab_reports', 'bills', 'visits', 'appointments', 'ip_admissions', 'wards', 'beds', 'notices'] loop
    execute format('alter table public.%I add column if not exists deleted_at timestamptz', t);
    execute format('alter table public.%I add column if not exists deleted_by uuid references public.staff_profiles(id) on delete set null', t);
    execute format('alter table public.%I add column if not exists version integer not null default 1', t);
  end loop;
end $$;

alter table public.staff_profiles
  add column if not exists status text not null default 'active' check (status in ('active', 'suspended', 'blocked')),
  add column if not exists suspended_until timestamptz,
  add column if not exists avatar_path text,
  add column if not exists version integer not null default 1,
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid references public.staff_profiles(id) on delete set null;

-- ============================================================
-- 2. CUSTOM RBAC (roles, permissions, role_permissions, user_roles, memberships, invitations)
-- ============================================================
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  code text not null,
  name text not null,
  description text not null default '',
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index if not exists uq_roles_code_active on public.roles (coalesce(organization_id, '00000000-0000-0000-0000-000000000000'::uuid), code) where deleted_at is null;

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  module text not null,
  label text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.staff_profiles(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete cascade,
  assigned_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, role_id, branch_id)
);

create table if not exists public.branch_memberships (
  user_id uuid not null references public.staff_profiles(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, branch_id)
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  email text not null,
  role_code text not null default 'op_staff',
  token_hash text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  invited_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 3. USER ACCOUNT, DEVICES, LOGIN HISTORY, CONSENTS, DELETION REQUESTS
-- ============================================================
create table if not exists public.user_settings (
  user_id uuid primary key references public.staff_profiles(id) on delete cascade,
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  language text not null default 'en' check (language in ('en', 'te')),
  sidebar_collapsed boolean not null default false,
  tour_completed boolean not null default false,
  default_bill_format text not null default 'thermal' check (default_bill_format in ('thermal', 'a5', 'a4')),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.staff_profiles(id) on delete cascade,
  device_label text not null default '',
  user_agent text not null default '',
  ip_hash text not null default '',
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz,
  is_blocked boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.login_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.staff_profiles(id) on delete set null,
  email_hash text not null default '',
  event text not null check (event in ('login', 'failed', 'logout', 'mfa_pass', 'mfa_fail', 'password_reset')),
  ip_hash text not null default '',
  user_agent text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.staff_profiles(id) on delete cascade,
  policy_type text not null,
  policy_version text not null,
  accepted_at timestamptz not null default now()
);

create table if not exists public.deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.staff_profiles(id) on delete set null,
  email text not null,
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'completed')),
  reviewed_by uuid references public.staff_profiles(id) on delete set null,
  review_notes text not null default '',
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 4. GOVERNANCE: APPROVALS, SUPPORT TICKETS, FEEDBACK, ABUSE REPORTS
-- ============================================================
create table if not exists public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid references public.branches(id) on delete set null,
  request_type text not null check (request_type in ('void_bill', 'refund_bill', 'discount', 'stock_writeoff', 'delete_account', 'role_change')),
  entity_type text not null,
  entity_id uuid,
  payload jsonb not null default '{}'::jsonb,
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  requested_by uuid references public.staff_profiles(id) on delete set null,
  reviewed_by uuid references public.staff_profiles(id) on delete set null,
  review_reason text not null default '',
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique,
  branch_id uuid references public.branches(id) on delete set null,
  created_by uuid references public.staff_profiles(id) on delete set null,
  assigned_to uuid references public.staff_profiles(id) on delete set null,
  category text not null default 'general' check (category in ('general', 'billing', 'lab', 'pharmacy', 'technical', 'complaint', 'security')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'waiting', 'resolved', 'closed')),
  subject text not null,
  description text not null default '',
  sla_due_at timestamptz,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  sender_id uuid references public.staff_profiles(id) on delete set null,
  body text not null,
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.staff_profiles(id) on delete set null,
  feedback_type text not null default 'suggestion' check (feedback_type in ('bug', 'suggestion', 'praise', 'other')),
  rating integer check (rating is null or rating between 1 and 5),
  page_url text not null default '',
  message text not null,
  status text not null default 'new' check (status in ('new', 'reviewed', 'planned', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.abuse_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.staff_profiles(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'investigating', 'resolved', 'dismissed')),
  resolution_notes text not null default '',
  resolved_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid references public.staff_profiles(id) on delete set null,
  action text not null check (action in ('warn', 'suspend', 'block', 'unblock', 'force_logout', 'archive', 'restore')),
  reason text not null,
  expires_at timestamptz,
  actor_id uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 5. COMMUNICATION, COLLABORATION & WORKSPACE TABLES
-- ============================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.staff_profiles(id) on delete cascade,
  type text not null default 'info',
  title text not null,
  body text not null default '',
  href text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.notification_preferences (
  user_id uuid primary key references public.staff_profiles(id) on delete cascade,
  in_app_enabled boolean not null default true,
  email_enabled boolean not null default true,
  critical_lab_alerts boolean not null default true,
  low_stock_alerts boolean not null default true,
  ticket_updates boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.staff_profiles(id) on delete cascade,
  token text not null unique,
  platform text not null default 'web',
  created_at timestamptz not null default now()
);

create table if not exists public.message_templates (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('ticket', 'email', 'sms', 'whatsapp')),
  code text not null unique,
  subject text not null default '',
  body text not null,
  variables text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  color_token text not null default 'teal',
  created_at timestamptz not null default now()
);

create table if not exists public.entity_tags (
  tag_id uuid not null references public.tags(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  created_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (tag_id, entity_type, entity_id)
);

create table if not exists public.entity_comments (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  body text not null,
  is_internal boolean not null default true,
  created_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  bucket text not null,
  file_path text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes integer,
  uploaded_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.favorites (
  user_id uuid not null references public.staff_profiles(id) on delete cascade,
  entity_type text not null check (entity_type in ('patient', 'lab_test', 'medicine', 'doctor')),
  entity_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, entity_type, entity_id)
);

create table if not exists public.status_history (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  old_status text,
  new_status text not null,
  reason text not null default '',
  changed_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_filters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.staff_profiles(id) on delete cascade,
  screen_key text not null,
  name text not null,
  filter_json jsonb not null default '{}'::jsonb,
  is_shared boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.staff_profiles(id) on delete cascade,
  draft_key text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (user_id, draft_key)
);

create table if not exists public.patient_merges (
  id uuid primary key default gen_random_uuid(),
  source_patient_id uuid not null references public.patients(id) on delete restrict,
  target_patient_id uuid not null references public.patients(id) on delete restrict,
  moved_counts jsonb not null default '{}'::jsonb,
  merged_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label text not null,
  discount_type text not null check (discount_type in ('flat', 'percent')),
  value_num integer not null check (value_num >= 0),
  max_discount_paise bigint not null default 0,
  requires_approval boolean not null default false,
  valid_until date,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 6. SYSTEM, FEATURE FLAGS, SECURITY, JOBS, STATS & PRIVATE SAFETY TABLES
-- ============================================================
create table if not exists public.feature_flags (
  key text primary key,
  label text not null,
  description text not null default '',
  enabled boolean not null default false,
  updated_by uuid references public.staff_profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.staff_profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  user_id uuid references public.staff_profiles(id) on delete set null,
  ip_hash text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.blocked_clients (
  id uuid primary key default gen_random_uuid(),
  client_key text not null unique,
  reason text not null,
  expires_at timestamptz,
  blocked_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.import_jobs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  file_name text not null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')),
  total_rows integer not null default 0,
  success_rows integer not null default 0,
  failed_rows integer not null default 0,
  error_report jsonb not null default '[]'::jsonb,
  created_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.export_jobs (
  id uuid primary key default gen_random_uuid(),
  export_type text not null,
  format text not null check (format in ('csv', 'xlsx', 'pdf')),
  status text not null default 'completed',
  row_count integer not null default 0,
  file_path text,
  created_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_stats (
  stat_date date not null,
  branch_id uuid references public.branches(id) on delete cascade,
  bill_type text not null check (bill_type in ('op', 'lab', 'pharmacy', 'expense')),
  total_paise bigint not null default 0,
  record_count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (stat_date, branch_id, bill_type)
);

-- Private internal tables (NOT exposed via Data API)
create table if not exists private.idempotency_keys (
  key text primary key,
  actor_id uuid,
  response jsonb not null,
  created_at timestamptz not null default now()
);

-- Enable RLS & revoke anon on EVERY new public table
do $$
declare
  t text;
  all_new text[] := array[
    'organizations', 'branches', 'roles', 'permissions', 'role_permissions', 'user_roles',
    'branch_memberships', 'invitations', 'user_settings', 'user_devices', 'login_history',
    'consents', 'deletion_requests', 'approval_requests', 'tickets', 'ticket_messages',
    'feedback', 'abuse_reports', 'moderation_actions', 'notifications',
    'notification_preferences', 'push_tokens', 'message_templates', 'tags', 'entity_tags',
    'entity_comments', 'attachments', 'favorites', 'status_history', 'saved_filters',
    'drafts', 'patient_merges', 'coupons', 'feature_flags', 'app_settings',
    'security_events', 'blocked_clients', 'import_jobs', 'export_jobs', 'daily_stats'
  ];
begin
  foreach t in array all_new loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Minimal baseline RLS policies (Admin full + User own-row scoping; separate write cmds so zero multiple_permissive_policies warnings)
create policy "admin_all_orgs" on public.organizations for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "staff_read_branches" on public.branches for select to authenticated using ((select private.current_staff_role()) is not null);
create policy "admin_insert_branches" on public.branches for insert to authenticated with check ((select private.has_staff_role(array['admin'])));
create policy "admin_update_branches" on public.branches for update to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "admin_delete_branches" on public.branches for delete to authenticated using ((select private.has_staff_role(array['admin'])));
create policy "admin_all_roles" on public.roles for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "staff_read_permissions" on public.permissions for select to authenticated using ((select private.current_staff_role()) is not null);
create policy "admin_all_role_perms" on public.role_permissions for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "admin_all_user_roles" on public.user_roles for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "admin_all_memberships" on public.branch_memberships for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "admin_all_invitations" on public.invitations for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "own_user_settings" on public.user_settings for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own_or_admin_devices" on public.user_devices for select to authenticated using (user_id = (select auth.uid()) or (select private.has_staff_role(array['admin'])));
create policy "own_or_admin_logins" on public.login_history for select to authenticated using (user_id = (select auth.uid()) or (select private.has_staff_role(array['admin'])));
create policy "own_consents" on public.consents for select to authenticated using (user_id = (select auth.uid()) or (select private.has_staff_role(array['admin'])));
create policy "own_consents_insert" on public.consents for insert to authenticated with check (user_id = (select auth.uid()));
create policy "admin_all_deletions" on public.deletion_requests for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "approvals_read" on public.approval_requests for select to authenticated using (requested_by = (select auth.uid()) or (select private.has_staff_role(array['admin'])));
create policy "approvals_insert" on public.approval_requests for insert to authenticated with check (requested_by = (select auth.uid()));
create policy "approvals_admin_update" on public.approval_requests for update to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "tickets_read" on public.tickets for select to authenticated using (created_by = (select auth.uid()) or (select private.has_staff_role(array['admin'])));
create policy "tickets_insert" on public.tickets for insert to authenticated with check (created_by = (select auth.uid()));
create policy "tickets_update" on public.tickets for update to authenticated using (created_by = (select auth.uid()) or (select private.has_staff_role(array['admin']))) with check (created_by = (select auth.uid()) or (select private.has_staff_role(array['admin'])));
create policy "ticket_msgs_read" on public.ticket_messages for select to authenticated using (
  exists (select 1 from public.tickets t where t.id = ticket_id and (t.created_by = (select auth.uid()) and is_internal = false))
  or (select private.has_staff_role(array['admin']))
);
create policy "ticket_msgs_insert" on public.ticket_messages for insert to authenticated with check (sender_id = (select auth.uid()));
create policy "feedback_insert" on public.feedback for insert to authenticated with check (user_id = (select auth.uid()));
create policy "feedback_admin_read" on public.feedback for select to authenticated using (user_id = (select auth.uid()) or (select private.has_staff_role(array['admin'])));
create policy "abuse_admin_all" on public.abuse_reports for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "mod_admin_read" on public.moderation_actions for select to authenticated using ((select private.has_staff_role(array['admin'])));
create policy "own_notifications" on public.notifications for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own_notif_prefs" on public.notification_preferences for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own_push_tokens" on public.push_tokens for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "admin_templates" on public.message_templates for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "staff_read_tags" on public.tags for select to authenticated using ((select private.current_staff_role()) is not null);
create policy "admin_insert_tags" on public.tags for insert to authenticated with check ((select private.has_staff_role(array['admin'])));
create policy "admin_update_tags" on public.tags for update to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "admin_delete_tags" on public.tags for delete to authenticated using ((select private.has_staff_role(array['admin'])));
create policy "staff_entity_tags" on public.entity_tags for all to authenticated using ((select private.current_staff_role()) is not null) with check ((select private.current_staff_role()) is not null);
create policy "staff_entity_comments_read" on public.entity_comments for select to authenticated using ((select private.current_staff_role()) is not null);
create policy "staff_entity_comments_insert" on public.entity_comments for insert to authenticated with check (created_by = (select auth.uid()));
create policy "staff_attachments_read" on public.attachments for select to authenticated using ((select private.current_staff_role()) is not null);
create policy "staff_attachments_insert" on public.attachments for insert to authenticated with check (uploaded_by = (select auth.uid()));
create policy "staff_status_history_read" on public.status_history for select to authenticated using ((select private.current_staff_role()) is not null);
create policy "staff_status_history_insert" on public.status_history for insert to authenticated with check (changed_by = (select auth.uid()));
create policy "own_favorites" on public.favorites for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own_saved_filters" on public.saved_filters for all to authenticated using (user_id = (select auth.uid()) or is_shared = true) with check (user_id = (select auth.uid()));
create policy "own_drafts" on public.drafts for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "admin_security_events" on public.security_events for select to authenticated using ((select private.has_staff_role(array['admin'])));
create policy "admin_blocked_clients" on public.blocked_clients for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "staff_read_flags" on public.feature_flags for select to authenticated using ((select private.current_staff_role()) is not null);
create policy "admin_insert_flags" on public.feature_flags for insert to authenticated with check ((select private.has_staff_role(array['admin'])));
create policy "admin_update_flags" on public.feature_flags for update to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "admin_delete_flags" on public.feature_flags for delete to authenticated using ((select private.has_staff_role(array['admin'])));
create policy "admin_app_settings" on public.app_settings for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "admin_import_export" on public.import_jobs for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "admin_export_jobs" on public.export_jobs for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "admin_daily_stats" on public.daily_stats for select to authenticated using ((select private.has_staff_role(array['admin'])));
create policy "admin_coupons" on public.coupons for all to authenticated using ((select private.has_staff_role(array['admin']))) with check ((select private.has_staff_role(array['admin'])));
create policy "admin_merges" on public.patient_merges for select to authenticated using ((select private.has_staff_role(array['admin'])));

-- Keyset cursor indexes for large tables
create index if not exists idx_patients_cursor on public.patients (created_at desc, id desc) where deleted_at is null;
create index if not exists idx_bills_cursor on public.bills (created_at desc, id desc) where deleted_at is null;
create index if not exists idx_tickets_status_created on public.tickets (status, created_at desc) where deleted_at is null;
create index if not exists idx_approvals_status_created on public.approval_requests (status, created_at desc);
create index if not exists idx_notifications_user_unread on public.notifications (user_id, created_at desc) where read_at is null;
create index if not exists idx_status_history_entity on public.status_history (entity_type, entity_id, created_at desc);
create index if not exists idx_security_events_created on public.security_events (created_at desc);
create index if not exists idx_login_history_user on public.login_history (user_id, created_at desc);
