-- 0007_integer_paise_and_partitioning.sql
-- Non-destructive addition of integer-paise money columns + currency_code='INR'
-- alongside legacy numeric columns so zero live data or queries break during rollout,
-- plus monthly range-partitioned high-volume analytics events table.

alter table public.doctors
  add column if not exists consultation_fee_paise bigint,
  add column if not exists currency_code text not null default 'INR' check (currency_code = 'INR');
update public.doctors set consultation_fee_paise = round(consultation_fee * 100)::bigint where consultation_fee_paise is null;

alter table public.lab_tests
  add column if not exists price_paise bigint,
  add column if not exists currency_code text not null default 'INR' check (currency_code = 'INR');
update public.lab_tests set price_paise = round(price * 100)::bigint where price_paise is null;

alter table public.medicines
  add column if not exists mrp_paise bigint,
  add column if not exists gst_bp integer,
  add column if not exists currency_code text not null default 'INR' check (currency_code = 'INR');
update public.medicines
set mrp_paise = round(mrp * 100)::bigint,
    gst_bp = round(gst_percent * 100)::integer
where mrp_paise is null;

alter table public.bills
  add column if not exists subtotal_paise bigint,
  add column if not exists discount_paise bigint,
  add column if not exists tax_total_paise bigint,
  add column if not exists grand_total_paise bigint,
  add column if not exists refunded_paise bigint,
  add column if not exists currency_code text not null default 'INR' check (currency_code = 'INR');
update public.bills
set subtotal_paise = round(subtotal * 100)::bigint,
    discount_paise = round(discount * 100)::bigint,
    tax_total_paise = round(tax_total * 100)::bigint,
    grand_total_paise = round(grand_total * 100)::bigint,
    refunded_paise = round(refunded_amount * 100)::bigint
where subtotal_paise is null;

-- Partitioned high-volume analytics events table
create table if not exists public.events (
  id uuid not null default gen_random_uuid(),
  event_name text not null,
  user_id uuid,
  props jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (id, created_at)
) partition by range (created_at);

create table if not exists public.events_2026_12 partition of public.events
  for values from ('2026-12-01') to ('2027-01-01');
create table if not exists public.events_2027_01 partition of public.events
  for values from ('2027-01-01') to ('2027-02-01');
create table if not exists public.events_default partition of public.events default;

alter table public.events enable row level security;
revoke all on public.events from anon;
create policy "admin_read_events" on public.events for select to authenticated using ((select private.has_staff_role(array['admin'])));
create policy "staff_insert_events" on public.events for insert to authenticated with check (user_id = (select auth.uid()));
