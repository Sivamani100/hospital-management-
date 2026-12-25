-- ============================================================================
-- Swetha Hospitals: Migration 0011
-- Purpose: Secure, non-PII public welcome showcase RPC + rate-limited
--          online appointment booking and contact inquiry RPCs.
-- ============================================================================

-- 1. Read-only public showcase (non-PII hospital info, active departments,
--    active doctors + weekly schedules, and safe aggregate facility counts).
create or replace function public.get_public_hospital_showcase()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_hospital jsonb;
  v_departments jsonb;
  v_doctors jsonb;
  v_stats jsonb;
begin
  select jsonb_build_object(
    'hospital_name', hs.hospital_name,
    'tagline', hs.tagline,
    'address_line_1', hs.address_line_1,
    'address_line_2', hs.address_line_2,
    'address_line_3', hs.address_line_3,
    'phone', hs.phone,
    'email', hs.email
  )
  into v_hospital
  from public.hospital_settings hs
  where hs.id = 1;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', d.id,
        'name', d.name,
        'code', d.code
      )
      order by d.name asc
    ),
    '[]'::jsonb
  )
  into v_departments
  from public.departments d
  where d.is_active = true
    and d.deleted_at is null;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', doc.id,
        'name', doc.name,
        'specialization', doc.specialization,
        'qualifications', doc.qualifications,
        'consultation_fee', doc.consultation_fee,
        'department_id', doc.department_id,
        'department_name', dept.name,
        'max_daily_tokens', doc.max_daily_tokens,
        'schedules', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'day_of_week', ds.day_of_week,
              'start_time', to_char(ds.start_time, 'HH24:MI'),
              'end_time', to_char(ds.end_time, 'HH24:MI')
            )
            order by ds.day_of_week asc, ds.start_time asc
          )
          from public.doctor_schedules ds
          where ds.doctor_id = doc.id
            and ds.is_active = true
        ), '[]'::jsonb)
      )
      order by doc.consultation_fee asc, doc.name asc
    ),
    '[]'::jsonb
  )
  into v_doctors
  from public.doctors doc
  left join public.departments dept on dept.id = doc.department_id
  where doc.is_active = true
    and doc.deleted_at is null;

  select jsonb_build_object(
    'doctor_count', (select count(*) from public.doctors where is_active = true and deleted_at is null),
    'department_count', (select count(*) from public.departments where is_active = true and deleted_at is null),
    'lab_test_count', (select count(*) from public.lab_tests where is_active = true and deleted_at is null),
    'bed_count', (select count(*) from public.beds where deleted_at is null)
  )
  into v_stats;

  return jsonb_build_object(
    'hospital', coalesce(v_hospital, '{}'::jsonb),
    'departments', v_departments,
    'doctors', v_doctors,
    'stats', v_stats
  );
end;
$$;

revoke all on function public.get_public_hospital_showcase() from public;
grant execute on function public.get_public_hospital_showcase() to anon, authenticated;

-- 2. Rate-limited public appointment booking RPC (writes to public.appointments
--    and notifies active OP & Admin staff in public.notifications).
create or replace function public.submit_public_appointment(
  p_doctor_id uuid,
  p_patient_name text,
  p_phone text,
  p_scheduled_date date,
  p_scheduled_time text,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := trim(coalesce(p_patient_name, ''));
  v_phone text := regexp_replace(trim(coalesce(p_phone, '')), '[^0-9+]', '', 'g');
  v_time text := trim(coalesce(p_scheduled_time, ''));
  v_reason text := left(trim(coalesce(p_reason, '')), 400);
  v_doc record;
  v_appt_id uuid;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'Please enter a valid patient name (2-100 characters).' using errcode = '22023';
  end if;

  if char_length(v_phone) < 10 or char_length(v_phone) > 15 then
    raise exception 'Please enter a valid 10-digit phone number.' using errcode = '22023';
  end if;

  if p_scheduled_date is null or p_scheduled_date < current_date or p_scheduled_date > (current_date + 60) then
    raise exception 'Please select an appointment date within the next 60 days.' using errcode = '22023';
  end if;

  if char_length(v_time) < 3 or char_length(v_time) > 20 then
    raise exception 'Please select a preferred appointment time.' using errcode = '22023';
  end if;

  if not private.check_rate_limit('pub_appt:' || md5(v_phone), 5, 900) then
    raise exception 'Too many appointment requests from this phone number. Please wait a few minutes.' using errcode = '42901';
  end if;

  select d.id, d.name, d.consultation_fee, dept.name as department_name
  into v_doc
  from public.doctors d
  left join public.departments dept on dept.id = d.department_id
  where d.id = p_doctor_id
    and d.is_active = true
    and d.deleted_at is null;

  if not found then
    raise exception 'Selected doctor is currently unavailable.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.appointments a
    where a.doctor_id = p_doctor_id
      and a.walk_in_phone = v_phone
      and a.scheduled_date = p_scheduled_date
      and a.status = 'scheduled'
  ) then
    raise exception 'An appointment for this phone number with % on % is already scheduled.', v_doc.name, p_scheduled_date using errcode = '23505';
  end if;

  insert into public.appointments (
    doctor_id,
    walk_in_name,
    walk_in_phone,
    scheduled_date,
    scheduled_time,
    reason,
    status,
    notes
  )
  values (
    v_doc.id,
    v_name,
    v_phone,
    p_scheduled_date,
    v_time,
    v_reason,
    'scheduled',
    'Booked via public welcome portal'
  )
  returning id into v_appt_id;

  insert into public.notifications (user_id, type, title, body, href)
  select
    sp.id,
    'info',
    'New Online Appointment Request',
    format('%s (%s) requested %s on %s at %s.', v_name, v_phone, v_doc.name, p_scheduled_date, v_time),
    '/op/appointments'
  from public.staff_profiles sp
  where sp.is_active = true
    and sp.role in ('op', 'admin');

  return jsonb_build_object(
    'ok', true,
    'appointment_id', v_appt_id,
    'doctor_name', v_doc.name,
    'department_name', coalesce(v_doc.department_name, 'General Consultation'),
    'consultation_fee', v_doc.consultation_fee,
    'scheduled_date', p_scheduled_date,
    'scheduled_time', v_time
  );
end;
$$;

revoke all on function public.submit_public_appointment(uuid, text, text, date, text, text) from public;
grant execute on function public.submit_public_appointment(uuid, text, text, date, text, text) to anon, authenticated;

-- 3. Rate-limited public contact inquiry RPC (writes to public.tickets
--    and notifies active OP & Admin staff in public.notifications).
create or replace function public.submit_public_inquiry(
  p_first_name text,
  p_last_name text,
  p_contact text,
  p_service text,
  p_message text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_first text := trim(coalesce(p_first_name, ''));
  v_last text := trim(coalesce(p_last_name, ''));
  v_full text := trim(concat_ws(' ', nullif(v_first, ''), nullif(v_last, '')));
  v_contact text := trim(coalesce(p_contact, ''));
  v_service text := trim(coalesce(p_service, 'General Consultation'));
  v_message text := left(trim(coalesce(p_message, '')), 1200);
  v_cat text;
  v_ticket_no text;
begin
  if char_length(v_first) < 2 or char_length(v_full) > 100 then
    raise exception 'Please enter your name (at least 2 characters).' using errcode = '22023';
  end if;

  if char_length(v_contact) < 5 or char_length(v_contact) > 120 then
    raise exception 'Please enter a valid email or phone number.' using errcode = '22023';
  end if;

  if char_length(v_message) < 5 then
    raise exception 'Please include a brief message about how we can help.' using errcode = '22023';
  end if;

  if not private.check_rate_limit('pub_inq:' || md5(lower(v_contact)), 5, 900) then
    raise exception 'Too many inquiries submitted recently. Please wait a few minutes or call reception directly.' using errcode = '42901';
  end if;

  v_cat := case
    when lower(v_service) like '%lab%' or lower(v_service) like '%diag%' then 'lab'
    when lower(v_service) like '%pharm%' or lower(v_service) like '%med%' then 'pharmacy'
    when lower(v_service) like '%bill%' or lower(v_service) like '%refund%' then 'billing'
    else 'general'
  end;

  v_ticket_no := 'INQ-' || to_char(now(), 'YYMMDD') || '-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');

  insert into public.tickets (
    ticket_number,
    category,
    priority,
    status,
    subject,
    description
  )
  values (
    v_ticket_no,
    v_cat,
    'medium',
    'open',
    left(format('Public Inquiry: %s (%s)', v_full, v_service), 160),
    format('From: %s%sContact: %s%sService: %s%s%sMessage:%s%s',
      v_full, chr(10),
      v_contact, chr(10),
      v_service, chr(10), chr(10), chr(10),
      v_message
    )
  );

  insert into public.notifications (user_id, type, title, body, href)
  select
    sp.id,
    'info',
    'New Public Contact Inquiry (' || v_ticket_no || ')',
    format('%s (%s) inquired about %s.', v_full, v_contact, v_service),
    '/admin/manage'
  from public.staff_profiles sp
  where sp.is_active = true
    and sp.role in ('admin', 'op');

  return jsonb_build_object(
    'ok', true,
    'ticket_number', v_ticket_no
  );
end;
$$;

revoke all on function public.submit_public_inquiry(text, text, text, text, text) from public;
grant execute on function public.submit_public_inquiry(text, text, text, text, text) to anon, authenticated;
