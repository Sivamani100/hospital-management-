-- 0010_pharmacist_catalog_profile_and_outreach.sql
-- Production feature, security & advisor cleanups:
--   1. Allow pharmacists to insert/update medicines (non-overlapping policies)
--   2. Allow staff to update only their own full_name & phone (preserving role & is_active)
--   3. Create outreach_campaigns & messaging_integrations tables
--   4. Revoke public/anon/authenticated execute on internal trigger fn public.rls_auto_enable()
--   5. Replace FOR ALL overlapping policies with explicit INSERT/UPDATE/DELETE to clear performance warnings

-- 1. Pharmacist catalog management on public.medicines
drop policy if exists "admin_insert_medicines" on public.medicines;
create policy "admin_insert_medicines" on public.medicines
  for insert to authenticated
  with check ((select private.has_staff_role(array['admin', 'pharmacist'])));

drop policy if exists "admin_update_medicines" on public.medicines;
create policy "admin_update_medicines" on public.medicines
  for update to authenticated
  using ((select private.has_staff_role(array['admin', 'pharmacist'])))
  with check ((select private.has_staff_role(array['admin', 'pharmacist'])));

-- 2. Staff self-update own name & phone only (single unified UPDATE policy; preserves role & is_active)
drop policy if exists "admin_manage_staff_update" on public.staff_profiles;
drop policy if exists "staff_update_own_contact" on public.staff_profiles;
create policy "staff_or_admin_update_profile" on public.staff_profiles
  for update to authenticated
  using (
    (select private.has_staff_role(array['admin']))
    or id = (select auth.uid())
  )
  with check (
    (select private.has_staff_role(array['admin']))
    or (
      id = (select auth.uid())
      and role = (select sp.role from public.staff_profiles sp where sp.id = (select auth.uid()))
      and is_active = (select sp.is_active from public.staff_profiles sp where sp.id = (select auth.uid()))
    )
  );

-- 3. Outreach campaigns (Bulk WhatsApp, Greetings, Course Reminders, Call Queues)
create table if not exists public.outreach_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  campaign_type text not null check (campaign_type in ('greeting', 'course_reminder', 'report_ready', 'appointment', 'health_camp', 'custom')),
  channel text not null check (channel in ('whatsapp', 'phone_call', 'both')),
  audience_segment text not null default 'all_patients',
  message_template text not null,
  recipient_count integer not null default 0,
  recipients jsonb not null default '[]'::jsonb,
  status text not null default 'logged' check (status in ('draft', 'logged', 'queued_api', 'completed')),
  created_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.outreach_campaigns enable row level security;
revoke all on public.outreach_campaigns from anon;
grant select, insert, update, delete on public.outreach_campaigns to authenticated;

create policy "op_admin_manage_outreach_campaigns" on public.outreach_campaigns
  for all to authenticated
  using ((select private.has_staff_role(array['admin', 'op_staff'])))
  with check ((select private.has_staff_role(array['admin', 'op_staff'])));

create index if not exists idx_outreach_campaigns_created on public.outreach_campaigns (created_at desc);

-- 4. Future Messaging & Virtual Phone Integration Metadata (Admin-managed; secrets in Vercel env)
create table if not exists public.messaging_integrations (
  id integer primary key default 1 check (id = 1),
  whatsapp_provider text not null default 'meta_cloud_api',
  whatsapp_business_phone text not null default '',
  whatsapp_phone_number_id text not null default '',
  whatsapp_enabled boolean not null default false,
  voice_provider text not null default 'virtual_number_api',
  virtual_caller_id text not null default '',
  voice_enabled boolean not null default false,
  updated_by uuid references public.staff_profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.messaging_integrations (id) values (1) on conflict (id) do nothing;

alter table public.messaging_integrations enable row level security;
revoke all on public.messaging_integrations from anon;
grant select, insert, update, delete on public.messaging_integrations to authenticated;

create policy "op_admin_read_messaging_integrations" on public.messaging_integrations
  for select to authenticated
  using ((select private.has_staff_role(array['admin', 'op_staff'])));

create policy "admin_insert_messaging_integrations" on public.messaging_integrations
  for insert to authenticated
  with check ((select private.has_staff_role(array['admin'])));

create policy "admin_update_messaging_integrations" on public.messaging_integrations
  for update to authenticated
  using ((select private.has_staff_role(array['admin'])))
  with check ((select private.has_staff_role(array['admin'])));

create policy "admin_delete_messaging_integrations" on public.messaging_integrations
  for delete to authenticated
  using ((select private.has_staff_role(array['admin'])));

-- 5. Security Advisor cleanup: revoke direct API execute on internal event-trigger helper
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- 6. Performance Advisor cleanup: replace overlapping FOR ALL policies with INSERT/UPDATE/DELETE
do $$
declare
  tbl text;
begin
  foreach tbl in array array['departments', 'doctor_schedules', 'lab_package_items', 'lab_packages', 'notices', 'suppliers', 'wards'] loop
    execute format('drop policy if exists "admin_write_%s" on public.%I', tbl, tbl);
    execute format('create policy "admin_insert_%s" on public.%I for insert to authenticated with check ((select private.has_staff_role(array[''admin''])))', tbl, tbl);
    execute format('create policy "admin_update_%s" on public.%I for update to authenticated using ((select private.has_staff_role(array[''admin'']))) with check ((select private.has_staff_role(array[''admin''])))', tbl, tbl);
    execute format('create policy "admin_delete_%s" on public.%I for delete to authenticated using ((select private.has_staff_role(array[''admin''])))', tbl, tbl);
  end loop;
end $$;
