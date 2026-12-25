-- 0009_production_alerts_messages_indexes.sql
-- Non-destructive scalability & production operations migration:
--   1. Distributed rate-limit table & RPC in private schema (for Vercel serverless scale)
--   2. Internal staff messages / shift handover threads (staff_messages)
--   3. Persistent alert read/acknowledgement receipts (alert_acknowledgements)
--   4. Patient follow-up call queue (patient_followups)
--   5. Doctor leave / unavailability calendar (doctor_leaves)
--   6. High-scale composite B-tree + pg_trgm GIN indexes for 100k+ rows

create extension if not exists pg_trgm with schema extensions;

-- ============================================================
-- 1. DISTRIBUTED SERVERLESS RATE LIMITER (private schema)
-- ============================================================
create table if not exists private.rate_limits (
  bucket_key text primary key,
  hits integer not null default 1,
  window_start timestamptz not null default now()
);

create or replace function private.check_rate_limit(
  p_bucket_key text,
  p_max_hits integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_hits integer;
begin
  insert into private.rate_limits (bucket_key, hits, window_start)
  values (p_bucket_key, 1, v_now)
  on conflict (bucket_key) do update
    set hits = case
      when private.rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
      then 1
      else private.rate_limits.hits + 1
    end,
    window_start = case
      when private.rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
      then v_now
      else private.rate_limits.window_start
    end
  returning hits into v_hits;

  return v_hits <= p_max_hits;
end;
$$;

revoke all on table private.rate_limits from public, anon, authenticated;
revoke all on function private.check_rate_limit(text, integer, integer) from public, anon;

-- ============================================================
-- 2. STAFF MESSAGES & SHIFT HANDOVERS
-- ============================================================
create table if not exists public.staff_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.staff_profiles(id) on delete cascade,
  recipient_role text check (recipient_role in ('all', 'admin', 'op_staff', 'lab_tech', 'pharmacist')),
  recipient_user_id uuid references public.staff_profiles(id) on delete set null,
  priority text not null default 'normal' check (priority in ('normal', 'urgent')),
  subject text not null default '',
  body text not null,
  parent_id uuid references public.staff_messages(id) on delete cascade,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

alter table public.staff_messages enable row level security;
revoke all on public.staff_messages from anon;
grant select, insert, update, delete on public.staff_messages to authenticated;

create policy "staff_read_messages" on public.staff_messages
  for select to authenticated
  using (
    deleted_at is null and (
      sender_id = (select auth.uid())
      or recipient_user_id = (select auth.uid())
      or recipient_role = 'all'
      or (select private.has_staff_role(array['admin']))
      or recipient_role = (select role from public.staff_profiles where id = (select auth.uid()))
    )
  );

create policy "staff_send_messages" on public.staff_messages
  for insert to authenticated
  with check (sender_id = (select auth.uid()));

create policy "sender_or_admin_soft_delete_messages" on public.staff_messages
  for update to authenticated
  using (sender_id = (select auth.uid()) or (select private.has_staff_role(array['admin'])))
  with check (sender_id = (select auth.uid()) or (select private.has_staff_role(array['admin'])));

create index if not exists idx_staff_messages_created on public.staff_messages (created_at desc) where deleted_at is null;
create index if not exists idx_staff_messages_role on public.staff_messages (recipient_role, created_at desc) where deleted_at is null;

-- ============================================================
-- 3. PERSISTENT ALERT ACKNOWLEDGEMENTS
-- ============================================================
create table if not exists public.alert_acknowledgements (
  staff_id uuid not null references public.staff_profiles(id) on delete cascade,
  alert_key text not null,
  acknowledged_at timestamptz not null default now(),
  primary key (staff_id, alert_key)
);

alter table public.alert_acknowledgements enable row level security;
revoke all on public.alert_acknowledgements from anon;
grant select, insert, update, delete on public.alert_acknowledgements to authenticated;

create policy "own_alert_acks" on public.alert_acknowledgements
  for all to authenticated
  using (staff_id = (select auth.uid()))
  with check (staff_id = (select auth.uid()));

-- ============================================================
-- 4. PATIENT FOLLOW-UP CALL QUEUE
-- ============================================================
create table if not exists public.patient_followups (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid references public.doctors(id) on delete set null,
  due_date date not null,
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending', 'called', 'booked', 'closed')),
  notes text not null default '',
  assigned_to uuid references public.staff_profiles(id) on delete set null,
  created_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.patient_followups enable row level security;
revoke all on public.patient_followups from anon;
grant select, insert, update, delete on public.patient_followups to authenticated;

create policy "op_admin_manage_followups" on public.patient_followups
  for all to authenticated
  using ((select private.has_staff_role(array['op_staff', 'admin'])))
  with check ((select private.has_staff_role(array['op_staff', 'admin'])));

create index if not exists idx_followups_due_status on public.patient_followups (status, due_date asc);

-- ============================================================
-- 5. DOCTOR LEAVES / UNAVAILABILITY
-- ============================================================
create table if not exists public.doctor_leaves (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  leave_date date not null,
  reason text not null default '',
  created_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (doctor_id, leave_date)
);

alter table public.doctor_leaves enable row level security;
revoke all on public.doctor_leaves from anon;
grant select, insert, update, delete on public.doctor_leaves to authenticated;

create policy "staff_read_doctor_leaves" on public.doctor_leaves
  for select to authenticated
  using ((select private.has_staff_role(array['admin', 'op_staff'])));

create policy "admin_insert_doctor_leaves" on public.doctor_leaves
  for insert to authenticated
  with check ((select private.has_staff_role(array['admin'])));

create policy "admin_update_doctor_leaves" on public.doctor_leaves
  for update to authenticated
  using ((select private.has_staff_role(array['admin'])))
  with check ((select private.has_staff_role(array['admin'])));

create policy "admin_delete_doctor_leaves" on public.doctor_leaves
  for delete to authenticated
  using ((select private.has_staff_role(array['admin'])));

-- ============================================================
-- 6. SCALABLE COMPOSITE & TRIGRAM SEARCH INDEXES (100k+ rows)
-- ============================================================
create index if not exists idx_patients_created_id on public.patients (created_at desc, id desc);
create index if not exists idx_patients_name_trgm on public.patients using gin (name extensions.gin_trgm_ops);
create index if not exists idx_patients_phone_trgm on public.patients using gin (phone extensions.gin_trgm_ops);
create index if not exists idx_patients_ref_trgm on public.patients using gin (ref_no extensions.gin_trgm_ops);

create index if not exists idx_bills_created_id on public.bills (created_at desc, id desc);
create index if not exists idx_bills_status_type_created on public.bills (payment_status, bill_type, created_at desc);

create index if not exists idx_lab_orders_status_created on public.lab_orders (status, created_at asc);
create index if not exists idx_lab_reports_critical_date on public.lab_reports (report_date desc) where is_critical = true;

create index if not exists idx_medicines_active_stock_exp on public.medicines (is_active, stock_qty, expiry_date);
create index if not exists idx_medicines_name_trgm on public.medicines using gin (name extensions.gin_trgm_ops);

create index if not exists idx_pharmacy_sales_created_id on public.pharmacy_sales (created_at desc, id desc);
create index if not exists idx_audit_logs_created_id on public.audit_logs (created_at desc, id desc);
