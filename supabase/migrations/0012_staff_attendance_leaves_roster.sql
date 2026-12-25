-- ============================================================================
-- Swetha Hospitals: Migration 0012
-- Purpose: Complete Staff Workforce Roster, Daily Attendance Register,
--          Day Leave Management, Holidays, and Admin HR Analytics RPCs.
-- ============================================================================

create sequence if not exists public.employee_code_seq start with 1001 increment by 1;

-- 1. Hospital Workforce Directory (Covers Portal Staff, Doctors, Nurses, Support)
create table if not exists public.hospital_staff_roster (
  id uuid primary key default gen_random_uuid(),
  employee_code text not null unique,
  staff_profile_id uuid unique references public.staff_profiles(id) on delete set null,
  doctor_id uuid unique references public.doctors(id) on delete set null,
  department_id uuid references public.departments(id) on delete set null,
  full_name text not null,
  role_category text not null check (
    role_category in (
      'admin', 'doctor', 'nurse', 'op_staff', 'lab_tech',
      'pharmacist', 'ward_staff', 'housekeeping', 'security', 'billing', 'support'
    )
  ),
  designation text not null default '',
  phone text not null default '',
  email text not null default '',
  emergency_contact text not null default '',
  shift_template text not null default 'general' check (
    shift_template in ('morning', 'evening', 'night', 'general', 'split')
  ),
  expected_hours numeric(4,2) not null default 8.0 check (expected_hours > 0 and expected_hours <= 24),
  base_salary_paise bigint not null default 0 check (base_salary_paise >= 0),
  currency_code text not null default 'INR' check (currency_code = 'INR'),
  join_date date not null default current_date,
  leave_quota_annual integer not null default 18 check (leave_quota_annual >= 0),
  leave_quota_sick integer not null default 10 check (leave_quota_sick >= 0),
  leave_quota_casual integer not null default 6 check (leave_quota_casual >= 0),
  employment_type text not null default 'full_time' check (
    employment_type in ('full_time', 'part_time', 'contract', 'consultant', 'intern')
  ),
  status text not null default 'active' check (
    status in ('active', 'on_leave', 'suspended', 'inactive')
  ),
  is_active boolean not null default true,
  notes text not null default '',
  version integer not null default 1,
  created_by uuid references public.staff_profiles(id) on delete set null,
  updated_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references public.staff_profiles(id) on delete set null
);

create index if not exists idx_roster_active_role
  on public.hospital_staff_roster(is_active, role_category)
  where deleted_at is null;
create index if not exists idx_roster_dept
  on public.hospital_staff_roster(department_id)
  where deleted_at is null;

create or replace function public.assign_employee_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.employee_code is null or trim(new.employee_code) = '' then
    new.employee_code := 'EMP-' || nextval('public.employee_code_seq')::text;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_assign_employee_code on public.hospital_staff_roster;
create trigger trg_assign_employee_code
  before insert or update on public.hospital_staff_roster
  for each row execute function public.assign_employee_code();

-- 2. Daily Staff Attendance Register
create table if not exists public.staff_attendance (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.hospital_staff_roster(id) on delete cascade,
  attendance_date date not null,
  status text not null default 'present' check (
    status in ('present', 'late', 'half_day', 'absent', 'on_leave', 'week_off', 'holiday')
  ),
  shift_template text not null default 'general' check (
    shift_template in ('morning', 'evening', 'night', 'general', 'split')
  ),
  check_in_time text,
  check_out_time text,
  worked_hours numeric(5,2) not null default 0 check (worked_hours >= 0 and worked_hours <= 24),
  overtime_hours numeric(5,2) not null default 0 check (overtime_hours >= 0 and overtime_hours <= 16),
  late_minutes integer not null default 0 check (late_minutes >= 0),
  remarks text not null default '',
  marked_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (staff_id, attendance_date)
);

create index if not exists idx_attendance_date
  on public.staff_attendance(attendance_date desc, status);
create index if not exists idx_attendance_staff_date
  on public.staff_attendance(staff_id, attendance_date desc);

-- 3. Staff Leave Requests & Day Leave Ledger
create table if not exists public.staff_leaves (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.hospital_staff_roster(id) on delete cascade,
  leave_type text not null default 'casual' check (
    leave_type in ('casual', 'sick', 'earned', 'emergency', 'maternity', 'paternity', 'comp_off', 'unpaid')
  ),
  day_part text not null default 'full_day' check (
    day_part in ('full_day', 'first_half', 'second_half')
  ),
  start_date date not null,
  end_date date not null,
  total_days numeric(5,1) not null check (total_days > 0),
  reason text not null default '',
  status text not null default 'pending' check (
    status in ('pending', 'approved', 'rejected', 'cancelled')
  ),
  admin_remarks text not null default '',
  reviewed_by uuid references public.staff_profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index if not exists idx_leaves_status_dates
  on public.staff_leaves(status, start_date desc);
create index if not exists idx_leaves_staff
  on public.staff_leaves(staff_id, start_date desc);

-- 4. Hospital Holidays Calendar
create table if not exists public.hospital_holidays (
  id uuid primary key default gen_random_uuid(),
  holiday_date date not null unique,
  title text not null,
  holiday_type text not null default 'public' check (
    holiday_type in ('public', 'restricted', 'hospital_event')
  ),
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Strict RLS & Grants (Admin-Only Access to HR, Attendance & Leaves)
-- ============================================================================
alter table public.hospital_staff_roster enable row level security;
alter table public.staff_attendance enable row level security;
alter table public.staff_leaves enable row level security;
alter table public.hospital_holidays enable row level security;

revoke all on public.hospital_staff_roster from anon;
revoke all on public.staff_attendance from anon;
revoke all on public.staff_leaves from anon;
revoke all on public.hospital_holidays from anon;

grant select, insert, update, delete on public.hospital_staff_roster to authenticated;
grant usage, select on sequence public.employee_code_seq to authenticated;
grant select, insert, update, delete on public.staff_attendance to authenticated;
grant select, insert, update, delete on public.staff_leaves to authenticated;
grant select, insert, update, delete on public.hospital_holidays to authenticated;

-- hospital_staff_roster policies
create policy "admin_select_roster" on public.hospital_staff_roster
  for select to authenticated
  using ((select private.current_staff_role()) = 'admin');
create policy "admin_insert_roster" on public.hospital_staff_roster
  for insert to authenticated
  with check ((select private.current_staff_role()) = 'admin');
create policy "admin_update_roster" on public.hospital_staff_roster
  for update to authenticated
  using ((select private.current_staff_role()) = 'admin')
  with check ((select private.current_staff_role()) = 'admin');
create policy "admin_delete_roster" on public.hospital_staff_roster
  for delete to authenticated
  using ((select private.current_staff_role()) = 'admin');

-- staff_attendance policies
create policy "admin_select_attendance" on public.staff_attendance
  for select to authenticated
  using ((select private.current_staff_role()) = 'admin');
create policy "admin_insert_attendance" on public.staff_attendance
  for insert to authenticated
  with check ((select private.current_staff_role()) = 'admin');
create policy "admin_update_attendance" on public.staff_attendance
  for update to authenticated
  using ((select private.current_staff_role()) = 'admin')
  with check ((select private.current_staff_role()) = 'admin');
create policy "admin_delete_attendance" on public.staff_attendance
  for delete to authenticated
  using ((select private.current_staff_role()) = 'admin');

-- staff_leaves policies
create policy "admin_select_leaves" on public.staff_leaves
  for select to authenticated
  using ((select private.current_staff_role()) = 'admin');
create policy "admin_insert_leaves" on public.staff_leaves
  for insert to authenticated
  with check ((select private.current_staff_role()) = 'admin');
create policy "admin_update_leaves" on public.staff_leaves
  for update to authenticated
  using ((select private.current_staff_role()) = 'admin')
  with check ((select private.current_staff_role()) = 'admin');
create policy "admin_delete_leaves" on public.staff_leaves
  for delete to authenticated
  using ((select private.current_staff_role()) = 'admin');

-- hospital_holidays policies
create policy "admin_select_holidays" on public.hospital_holidays
  for select to authenticated
  using ((select private.current_staff_role()) = 'admin');
create policy "admin_insert_holidays" on public.hospital_holidays
  for insert to authenticated
  with check ((select private.current_staff_role()) = 'admin');
create policy "admin_update_holidays" on public.hospital_holidays
  for update to authenticated
  using ((select private.current_staff_role()) = 'admin')
  with check ((select private.current_staff_role()) = 'admin');
create policy "admin_delete_holidays" on public.hospital_holidays
  for delete to authenticated
  using ((select private.current_staff_role()) = 'admin');

-- ============================================================================
-- Transactional RPCs for Bulk Attendance Marking & Leave Review Sync
-- ============================================================================
create or replace function public.admin_bulk_mark_attendance(
  p_date date,
  p_entries jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := (select private.current_staff_role());
  v_entry jsonb;
  v_count integer := 0;
  v_first_staff_id uuid := null;
begin
  if v_uid is null or v_role <> 'admin' then
    raise exception 'Only administrators can record staff attendance.' using errcode = '42501';
  end if;

  if p_date is null then
    raise exception 'Attendance date is required.' using errcode = '22023';
  end if;

  for v_entry in select * from jsonb_array_elements(coalesce(p_entries, '[]'::jsonb))
  loop
    if v_first_staff_id is null then
      v_first_staff_id := (v_entry->>'staff_id')::uuid;
    end if;
    insert into public.staff_attendance (
      staff_id,
      attendance_date,
      status,
      shift_template,
      check_in_time,
      check_out_time,
      worked_hours,
      overtime_hours,
      late_minutes,
      remarks,
      marked_by,
      updated_at
    )
    values (
      (v_entry->>'staff_id')::uuid,
      p_date,
      coalesce(v_entry->>'status', 'present'),
      coalesce(v_entry->>'shift_template', 'general'),
      nullif(trim(coalesce(v_entry->>'check_in_time', '')), ''),
      nullif(trim(coalesce(v_entry->>'check_out_time', '')), ''),
      coalesce((v_entry->>'worked_hours')::numeric, 0),
      coalesce((v_entry->>'overtime_hours')::numeric, 0),
      coalesce((v_entry->>'late_minutes')::integer, 0),
      coalesce(v_entry->>'remarks', ''),
      v_uid,
      now()
    )
    on conflict (staff_id, attendance_date) do update
      set status = excluded.status,
          shift_template = excluded.shift_template,
          check_in_time = excluded.check_in_time,
          check_out_time = excluded.check_out_time,
          worked_hours = excluded.worked_hours,
          overtime_hours = excluded.overtime_hours,
          late_minutes = excluded.late_minutes,
          remarks = excluded.remarks,
          marked_by = v_uid,
          updated_at = now();

    v_count := v_count + 1;
  end loop;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (
    v_uid,
    'attendance_bulk_marked',
    'staff_attendance',
    case when v_count = 1 then v_first_staff_id else null end,
    jsonb_build_object('date', p_date, 'records', v_count)
  );

  return jsonb_build_object('ok', true, 'count', v_count, 'date', p_date);
end;
$$;

revoke all on function public.admin_bulk_mark_attendance(date, jsonb) from public;
grant execute on function public.admin_bulk_mark_attendance(date, jsonb) to authenticated;

create or replace function public.admin_review_staff_leave(
  p_leave_id uuid,
  p_decision text,
  p_remarks text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := (select private.current_staff_role());
  v_leave record;
  v_day date;
  v_att_status text;
begin
  if v_uid is null or v_role <> 'admin' then
    raise exception 'Only administrators can approve or reject leave requests.' using errcode = '42501';
  end if;

  if p_decision not in ('approved', 'rejected', 'cancelled') then
    raise exception 'Invalid leave decision.' using errcode = '22023';
  end if;

  select * into v_leave from public.staff_leaves where id = p_leave_id;
  if not found then
    raise exception 'Leave request not found.' using errcode = 'P0002';
  end if;

  update public.staff_leaves
  set status = p_decision,
      admin_remarks = coalesce(p_remarks, ''),
      reviewed_by = v_uid,
      reviewed_at = now(),
      updated_at = now()
  where id = p_leave_id;

  if p_decision = 'approved' then
    v_att_status := case when v_leave.day_part = 'full_day' then 'on_leave' else 'half_day' end;
    v_day := v_leave.start_date;
    while v_day <= v_leave.end_date loop
      insert into public.staff_attendance (
        staff_id, attendance_date, status, worked_hours, remarks, marked_by
      )
      values (
        v_leave.staff_id,
        v_day,
        v_att_status,
        case when v_leave.day_part = 'full_day' then 0 else 4 end,
        format('Approved %s leave (%s)', v_leave.leave_type, v_leave.day_part),
        v_uid
      )
      on conflict (staff_id, attendance_date) do update
        set status = excluded.status,
            worked_hours = excluded.worked_hours,
            remarks = excluded.remarks,
            marked_by = v_uid,
            updated_at = now();
      v_day := v_day + 1;
    end loop;
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (
    v_uid,
    'leave_' || p_decision,
    'staff_leaves',
    p_leave_id,
    jsonb_build_object(
      'staff_id', v_leave.staff_id,
      'start_date', v_leave.start_date,
      'end_date', v_leave.end_date,
      'total_days', v_leave.total_days,
      'remarks', coalesce(p_remarks, '')
    )
  );

  return jsonb_build_object('ok', true, 'status', p_decision);
end;
$$;

revoke all on function public.admin_review_staff_leave(uuid, text, text) from public;
grant execute on function public.admin_review_staff_leave(uuid, text, text) to authenticated;

-- ============================================================================
-- Seed Existing Portal Accounts, Doctors, Support Staff, Attendance & Leaves
-- ============================================================================
do $$
declare
  v_dept_gen uuid;
  v_dept_lab uuid;
  v_dept_phm uuid;
  v_d integer;
  v_date date;
  v_rec record;
  v_nurse_id uuid;
  v_ward_id uuid;
  v_op_id uuid;
begin
  select id into v_dept_gen from public.departments where code = 'GEN' limit 1;
  select id into v_dept_lab from public.departments where code = 'LAB' limit 1;
  select id into v_dept_phm from public.departments where code = 'PHM' limit 1;

  -- Sync portal staff profiles
  insert into public.hospital_staff_roster (
    staff_profile_id, department_id, full_name, role_category, designation,
    phone, email, shift_template, expected_hours, base_salary_paise, join_date, is_active
  )
  select
    sp.id,
    case
      when sp.role = 'lab_tech' then v_dept_lab
      when sp.role = 'pharmacist' then v_dept_phm
      else v_dept_gen
    end,
    sp.full_name,
    sp.role,
    case
      when sp.role = 'admin' then 'Hospital Administrator'
      when sp.role = 'op_staff' then 'Senior OP Desk Coordinator'
      when sp.role = 'lab_tech' then 'Lead Lab Technologist'
      when sp.role = 'pharmacist' then 'Chief Pharmacist'
      else 'Hospital Staff'
    end,
    coalesce(sp.phone, ''),
    sp.email,
    'general',
    8.5,
    case
      when sp.role = 'admin' then 6500000
      when sp.role = 'pharmacist' then 3800000
      when sp.role = 'lab_tech' then 3400000
      else 2800000
    end,
    current_date - 180,
    sp.is_active
  from public.staff_profiles sp
  on conflict (staff_profile_id) do nothing;

  -- Sync hospital doctors
  insert into public.hospital_staff_roster (
    doctor_id, department_id, full_name, role_category, designation,
    shift_template, expected_hours, base_salary_paise, join_date, employment_type, is_active
  )
  select
    d.id,
    d.department_id,
    d.name,
    'doctor',
    d.specialization,
    'split',
    7.0,
    12000000,
    current_date - 365,
    'consultant',
    d.is_active
  from public.doctors d
  on conflict (doctor_id) do nothing;

  -- Add realistic nursing, ward, housekeeping, and security staff
  if not exists (select 1 from public.hospital_staff_roster where email = 'anjali.nurse@swethahospitals.com') then
    insert into public.hospital_staff_roster (
      department_id, full_name, role_category, designation, phone, email,
      shift_template, expected_hours, base_salary_paise, join_date
    ) values (
      v_dept_gen, 'Anjali Sharma', 'nurse', 'Head Staff Nurse (OP & Ward)', '+91 98480 11223',
      'anjali.nurse@swethahospitals.com', 'morning', 8.0, 3200000, current_date - 240
    );
  end if;

  if not exists (select 1 from public.hospital_staff_roster where email = 'raju.ward@swethahospitals.com') then
    insert into public.hospital_staff_roster (
      department_id, full_name, role_category, designation, phone, email,
      shift_template, expected_hours, base_salary_paise, join_date
    ) values (
      v_dept_gen, 'Raju Yadav', 'ward_staff', 'Senior Ward Attendant', '+91 98480 22334',
      'raju.ward@swethahospitals.com', 'evening', 8.0, 1850000, current_date - 150
    );
  end if;

  if not exists (select 1 from public.hospital_staff_roster where email = 'padma.care@swethahospitals.com') then
    insert into public.hospital_staff_roster (
      department_id, full_name, role_category, designation, phone, email,
      shift_template, expected_hours, base_salary_paise, join_date
    ) values (
      v_dept_gen, 'Padma Bai', 'housekeeping', 'Sanitation & Sterile Lead', '+91 98480 33445',
      'padma.care@swethahospitals.com', 'morning', 8.0, 1650000, current_date - 200
    );
  end if;

  if not exists (select 1 from public.hospital_staff_roster where email = 'suresh.sec@swethahospitals.com') then
    insert into public.hospital_staff_roster (
      department_id, full_name, role_category, designation, phone, email,
      shift_template, expected_hours, base_salary_paise, join_date
    ) values (
      v_dept_gen, 'Suresh Goud', 'security', '24/7 Campus Security Officer', '+91 98480 44556',
      'suresh.sec@swethahospitals.com', 'night', 10.0, 2100000, current_date - 300
    );
  end if;

  -- Seed past 14 days of realistic attendance (excluding today so admin can mark today or review live)
  for v_d in 1..14 loop
    v_date := current_date - v_d;
    for v_rec in select id, shift_template, expected_hours, role_category from public.hospital_staff_roster where is_active = true loop
      if extract(dow from v_date) = 0 and v_rec.role_category <> 'security' then
        insert into public.staff_attendance (staff_id, attendance_date, status, shift_template, worked_hours, remarks)
        values (v_rec.id, v_date, 'week_off', v_rec.shift_template, 0, 'Sunday weekly off')
        on conflict (staff_id, attendance_date) do nothing;
      elsif (v_d + ascii(substr(v_rec.id::text, 1, 1))) % 17 = 0 then
        insert into public.staff_attendance (staff_id, attendance_date, status, shift_template, check_in_time, check_out_time, worked_hours, late_minutes, remarks)
        values (v_rec.id, v_date, 'late', v_rec.shift_template, '09:52', '18:05', v_rec.expected_hours, 22, 'Traffic delay')
        on conflict (staff_id, attendance_date) do nothing;
      elsif (v_d + ascii(substr(v_rec.id::text, 2, 1))) % 23 = 0 then
        insert into public.staff_attendance (staff_id, attendance_date, status, shift_template, check_in_time, check_out_time, worked_hours, remarks)
        values (v_rec.id, v_date, 'half_day', v_rec.shift_template, '09:30', '13:30', 4.0, 'Half-day personal work')
        on conflict (staff_id, attendance_date) do nothing;
      else
        insert into public.staff_attendance (staff_id, attendance_date, status, shift_template, check_in_time, check_out_time, worked_hours, overtime_hours)
        values (
          v_rec.id,
          v_date,
          'present',
          v_rec.shift_template,
          '09:26',
          '18:10',
          v_rec.expected_hours,
          case when v_d % 5 = 0 then 1.0 else 0 end
        )
        on conflict (staff_id, attendance_date) do nothing;
      end if;
    end loop;
  end loop;

  -- Seed realistic leave requests
  select id into v_nurse_id from public.hospital_staff_roster where email = 'anjali.nurse@swethahospitals.com' limit 1;
  select id into v_ward_id from public.hospital_staff_roster where email = 'raju.ward@swethahospitals.com' limit 1;
  select id into v_op_id from public.hospital_staff_roster where role_category = 'op_staff' limit 1;

  if v_nurse_id is not null and not exists (select 1 from public.staff_leaves where staff_id = v_nurse_id) then
    insert into public.staff_leaves (staff_id, leave_type, day_part, start_date, end_date, total_days, reason, status)
    values (v_nurse_id, 'casual', 'full_day', current_date + 2, current_date + 3, 2.0, 'Family wedding out of town', 'pending');
  end if;

  if v_ward_id is not null and not exists (select 1 from public.staff_leaves where staff_id = v_ward_id) then
    insert into public.staff_leaves (staff_id, leave_type, day_part, start_date, end_date, total_days, reason, status)
    values (v_ward_id, 'sick', 'first_half', current_date + 1, current_date + 1, 0.5, 'Dental checkup morning session', 'pending');
  end if;

  if v_op_id is not null and not exists (select 1 from public.staff_leaves where staff_id = v_op_id) then
    insert into public.staff_leaves (staff_id, leave_type, day_part, start_date, end_date, total_days, reason, status, admin_remarks, reviewed_at)
    values (v_op_id, 'earned', 'full_day', current_date - 10, current_date - 9, 2.0, 'Annual family trip', 'approved', 'Backup OP coordinator assigned', now() - interval '11 days');
  end if;

  -- Seed upcoming holidays
  insert into public.hospital_holidays (holiday_date, title, holiday_type) values
    (date '2027-01-01', 'New Year Day (Skeleton Emergency Only)', 'restricted'),
    (date '2027-01-14', 'Sankranti / Pongal Festival', 'public'),
    (date '2027-01-26', 'Republic Day', 'public')
  on conflict (holiday_date) do nothing;
end $$;
