-- Migration 0014 / 20: Dedicated Doctor Role, Prescriptions, Clinical RLS, RPC & Seed Accounts

-- 1. Extend staff_profiles with 'doctor' role and link to public.doctors(id)
ALTER TABLE public.staff_profiles
  DROP CONSTRAINT IF EXISTS staff_profiles_role_check;

ALTER TABLE public.staff_profiles
  ADD CONSTRAINT staff_profiles_role_check
  CHECK (role = ANY (ARRAY['admin'::text, 'op_staff'::text, 'lab_tech'::text, 'pharmacist'::text, 'doctor'::text]));

ALTER TABLE public.staff_profiles
  ADD COLUMN IF NOT EXISTS doctor_id uuid REFERENCES public.doctors(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_staff_profiles_doctor_id
  ON public.staff_profiles (doctor_id)
  WHERE doctor_id IS NOT NULL;

-- 2. Private helper to resolve logged-in Doctor's public.doctors.id
CREATE OR REPLACE FUNCTION private.current_doctor_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT sp.doctor_id
  FROM public.staff_profiles sp
  WHERE sp.id = (SELECT auth.uid())
    AND sp.is_active = true
    AND sp.role = 'doctor'
  LIMIT 1;
$$;

-- 3. Sequence & Tables for Prescriptions
CREATE SEQUENCE IF NOT EXISTS public.rx_seq START 1001;
GRANT USAGE, SELECT ON SEQUENCE public.rx_seq TO authenticated;

CREATE TABLE IF NOT EXISTS public.prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rx_number text NOT NULL UNIQUE,
  visit_id uuid NOT NULL REFERENCES public.visits(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
  diagnosis text,
  clinical_notes text,
  lab_advice text,
  advice text,
  follow_up_date date,
  follow_up_notes text,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('draft', 'active', 'dispensed', 'cancelled')),
  version integer NOT NULL DEFAULT 1,
  created_by uuid REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.prescription_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id uuid NOT NULL REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  medicine_id uuid REFERENCES public.medicines(id) ON DELETE SET NULL,
  medicine_name text NOT NULL,
  dosage_form text NOT NULL DEFAULT '',
  strength text NOT NULL DEFAULT '',
  dose_regimen text NOT NULL DEFAULT '1-0-1',
  timing text NOT NULL DEFAULT 'After Food',
  duration_days integer NOT NULL DEFAULT 5 CHECK (duration_days > 0 AND duration_days <= 365),
  quantity integer NOT NULL DEFAULT 10 CHECK (quantity > 0),
  instructions text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prescriptions_visit_id ON public.prescriptions (visit_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_created ON public.prescriptions (patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor_created ON public.prescriptions (doctor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON public.prescriptions (status);
CREATE INDEX IF NOT EXISTS idx_prescription_items_rx_id ON public.prescription_items (prescription_id, sort_order);

-- 4. Enable RLS & policies on prescriptions and prescription_items
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_read_prescriptions ON public.prescriptions;
CREATE POLICY staff_read_prescriptions ON public.prescriptions
  FOR SELECT TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['admin', 'doctor', 'op_staff', 'pharmacist'])));

DROP POLICY IF EXISTS doctor_admin_insert_prescriptions ON public.prescriptions;
CREATE POLICY doctor_admin_insert_prescriptions ON public.prescriptions
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_staff_role(ARRAY['admin']))
    OR (
      (SELECT private.has_staff_role(ARRAY['doctor']))
      AND doctor_id = (SELECT private.current_doctor_id())
    )
  );

DROP POLICY IF EXISTS doctor_admin_update_prescriptions ON public.prescriptions;
CREATE POLICY doctor_admin_update_prescriptions ON public.prescriptions
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_staff_role(ARRAY['admin', 'pharmacist']))
    OR (
      (SELECT private.has_staff_role(ARRAY['doctor']))
      AND doctor_id = (SELECT private.current_doctor_id())
    )
  )
  WITH CHECK (
    (SELECT private.has_staff_role(ARRAY['admin', 'pharmacist']))
    OR (
      (SELECT private.has_staff_role(ARRAY['doctor']))
      AND doctor_id = (SELECT private.current_doctor_id())
    )
  );

DROP POLICY IF EXISTS doctor_admin_delete_prescriptions ON public.prescriptions;
CREATE POLICY doctor_admin_delete_prescriptions ON public.prescriptions
  FOR DELETE TO authenticated
  USING (
    (SELECT private.has_staff_role(ARRAY['admin']))
    OR (
      (SELECT private.has_staff_role(ARRAY['doctor']))
      AND doctor_id = (SELECT private.current_doctor_id())
    )
  );

DROP POLICY IF EXISTS staff_read_prescription_items ON public.prescription_items;
CREATE POLICY staff_read_prescription_items ON public.prescription_items
  FOR SELECT TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['admin', 'doctor', 'op_staff', 'pharmacist'])));

DROP POLICY IF EXISTS doctor_admin_manage_prescription_items ON public.prescription_items;
CREATE POLICY doctor_admin_manage_prescription_items ON public.prescription_items
  FOR ALL TO authenticated
  USING (
    (SELECT private.has_staff_role(ARRAY['admin']))
    OR EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_items.prescription_id
        AND p.doctor_id = (SELECT private.current_doctor_id())
    )
  )
  WITH CHECK (
    (SELECT private.has_staff_role(ARRAY['admin']))
    OR EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_items.prescription_id
        AND p.doctor_id = (SELECT private.current_doctor_id())
    )
  );

-- 5. Expand clinical read/write RLS for 'doctor' role across related tables
DROP POLICY IF EXISTS staff_read_lab_orders ON public.lab_orders;
CREATE POLICY staff_read_lab_orders ON public.lab_orders
  FOR SELECT TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'lab_tech', 'doctor'])));

DROP POLICY IF EXISTS staff_read_lab_order_items ON public.lab_order_items;
CREATE POLICY staff_read_lab_order_items ON public.lab_order_items
  FOR SELECT TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'lab_tech', 'doctor'])));

DROP POLICY IF EXISTS staff_read_lab_reports ON public.lab_reports;
CREATE POLICY staff_read_lab_reports ON public.lab_reports
  FOR SELECT TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'lab_tech', 'doctor'])));

DROP POLICY IF EXISTS staff_read_medicines ON public.medicines;
CREATE POLICY staff_read_medicines ON public.medicines
  FOR SELECT TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['admin', 'pharmacist', 'op_staff', 'doctor'])));

DROP POLICY IF EXISTS staff_read_pharmacy_sales ON public.pharmacy_sales;
CREATE POLICY staff_read_pharmacy_sales ON public.pharmacy_sales
  FOR SELECT TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'pharmacist', 'doctor'])));

DROP POLICY IF EXISTS staff_read_pharmacy_sale_items ON public.pharmacy_sale_items;
CREATE POLICY staff_read_pharmacy_sale_items ON public.pharmacy_sale_items
  FOR SELECT TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'pharmacist', 'doctor'])));

DROP POLICY IF EXISTS doctor_update_own_visits ON public.visits;
CREATE POLICY doctor_update_own_visits ON public.visits
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_staff_role(ARRAY['doctor']))
    AND doctor_id = (SELECT private.current_doctor_id())
  )
  WITH CHECK (
    (SELECT private.has_staff_role(ARRAY['doctor']))
    AND doctor_id = (SELECT private.current_doctor_id())
  );

DROP POLICY IF EXISTS doctor_insert_vitals ON public.patient_vitals;
CREATE POLICY doctor_insert_vitals ON public.patient_vitals
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_staff_role(ARRAY['doctor'])));

DROP POLICY IF EXISTS doctor_insert_allergies ON public.patient_allergies;
CREATE POLICY doctor_insert_allergies ON public.patient_allergies
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_staff_role(ARRAY['doctor'])));

DROP POLICY IF EXISTS doctor_update_allergies ON public.patient_allergies;
CREATE POLICY doctor_update_allergies ON public.patient_allergies
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['doctor'])))
  WITH CHECK ((SELECT private.has_staff_role(ARRAY['doctor'])));

DROP POLICY IF EXISTS doctor_write_own_discharge ON public.discharge_summaries;
CREATE POLICY doctor_write_own_discharge ON public.discharge_summaries
  FOR ALL TO authenticated
  USING (
    (SELECT private.has_staff_role(ARRAY['doctor']))
    AND EXISTS (
      SELECT 1 FROM public.ip_admissions a
      WHERE a.id = discharge_summaries.admission_id
        AND a.doctor_id = (SELECT private.current_doctor_id())
    )
  )
  WITH CHECK (
    (SELECT private.has_staff_role(ARRAY['doctor']))
    AND EXISTS (
      SELECT 1 FROM public.ip_admissions a
      WHERE a.id = discharge_summaries.admission_id
        AND a.doctor_id = (SELECT private.current_doctor_id())
    )
  );

DROP POLICY IF EXISTS doctor_read_own_leaves ON public.doctor_leaves;
CREATE POLICY doctor_read_own_leaves ON public.doctor_leaves
  FOR SELECT TO authenticated
  USING (
    (SELECT private.has_staff_role(ARRAY['doctor']))
    AND doctor_id = (SELECT private.current_doctor_id())
  );

DROP POLICY IF EXISTS doctor_insert_own_leaves ON public.doctor_leaves;
CREATE POLICY doctor_insert_own_leaves ON public.doctor_leaves
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_staff_role(ARRAY['doctor']))
    AND doctor_id = (SELECT private.current_doctor_id())
  );

DROP POLICY IF EXISTS doctor_manage_followups ON public.patient_followups;
CREATE POLICY doctor_manage_followups ON public.patient_followups
  FOR ALL TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'doctor'])))
  WITH CHECK ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'doctor'])));

-- 6. Allow doctors to also advise/create pending lab orders via create_lab_order_and_bill
CREATE OR REPLACE FUNCTION public.create_lab_order_and_bill(
  p_patient_id uuid,
  p_visit_id uuid DEFAULT NULL::uuid,
  p_test_ids uuid[] DEFAULT '{}'::uuid[],
  p_discount numeric DEFAULT 0,
  p_payment_method text DEFAULT 'cash'::text,
  p_payment_status text DEFAULT 'paid'::text,
  p_send_now boolean DEFAULT false,
  p_clinical_notes text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_actor uuid;
  v_patient public.patients%rowtype;
  v_visit_id uuid := p_visit_id;
  v_unique_ids uuid[];
  v_test record;
  v_subtotal numeric(10,2) := 0;
  v_discount numeric(10,2) := greatest(coalesce(p_discount, 0), 0);
  v_grand numeric(10,2);
  v_count integer := 0;
  v_bill public.bills%rowtype;
  v_order public.lab_orders%rowtype;
  v_bill_num text;
  v_order_num text;
  v_pay_status text := case when p_payment_status in ('paid', 'pending') then p_payment_status else 'pending' end;
  v_pay_method text := case when v_pay_status = 'paid' and p_payment_method in ('cash', 'upi', 'card') then p_payment_method else 'pending' end;
  v_order_status text := case when p_send_now then 'sent' else 'draft' end;
begin
  v_actor := private.assert_staff_role(array['admin', 'op_staff', 'doctor']);

  select * into v_patient from public.patients where id = p_patient_id;
  if not found then raise exception 'Patient not found'; end if;

  select array_agg(distinct x) into v_unique_ids from unnest(coalesce(p_test_ids, '{}')) as x;
  if v_unique_ids is null or array_length(v_unique_ids, 1) is null then
    raise exception 'Select at least one lab test';
  end if;

  for v_test in
    select * from public.lab_tests where id = any(v_unique_ids) and is_active = true
  loop
    v_subtotal := v_subtotal + v_test.price;
    v_count := v_count + 1;
  end loop;

  if v_count = 0 then
    raise exception 'No valid active lab tests found';
  end if;

  if v_discount > v_subtotal then
    v_discount := v_subtotal;
  end if;
  v_grand := v_subtotal - v_discount;

  if v_visit_id is null then
    select id into v_visit_id from public.visits
    where patient_id = p_patient_id
    order by created_at desc limit 1;
  end if;

  v_bill_num := private.next_bill_number('lab');
  v_order_num := 'LBR-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYYMMDD') || '-' || lpad(nextval('public.lab_order_seq')::text, 4, '0');

  insert into public.bills (
    bill_number, bill_type, patient_id, visit_id,
    subtotal, discount, tax_total, grand_total,
    payment_method, payment_status, paid_at, notes, created_by
  ) values (
    v_bill_num, 'lab', v_patient.id, v_visit_id,
    v_subtotal, v_discount, 0, v_grand,
    v_pay_method, v_pay_status,
    case when v_pay_status = 'paid' then now() else null end,
    'Lab Tests (' || v_count || ')',
    v_actor
  ) returning * into v_bill;

  insert into public.lab_orders (
    order_number, visit_id, patient_id, bill_id,
    status, payment_status, clinical_notes,
    sent_at, created_by
  ) values (
    v_order_num, v_visit_id, v_patient.id, v_bill.id,
    v_order_status, v_pay_status, nullif(trim(coalesce(p_clinical_notes, '')), ''),
    case when p_send_now then now() else null end,
    v_actor
  ) returning * into v_order;

  for v_test in
    select * from public.lab_tests where id = any(v_unique_ids) and is_active = true order by short_code
  loop
    insert into public.bill_items (
      bill_id, item_type, item_ref_id, code, description,
      quantity, unit_price, gst_percent, tax_amount, line_total
    ) values (
      v_bill.id, 'lab_test', v_test.id, v_test.short_code, v_test.full_name,
      1, v_test.price, 0, 0, v_test.price
    );

    insert into public.lab_order_items (
      lab_order_id, lab_test_id, test_code_snapshot,
      test_name_snapshot, category_snapshot, price_snapshot, status
    ) values (
      v_order.id, v_test.id, v_test.short_code,
      v_test.full_name, v_test.category, v_test.price, 'pending'
    );
  end loop;

  if v_visit_id is not null and p_send_now then
    update public.visits set status = 'lab_ordered' where id = v_visit_id and status = 'registered';
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (v_actor, 'create_lab_order_and_bill', 'lab_order', v_order.id, jsonb_build_object('order_number', v_order_num, 'bill_number', v_bill_num, 'test_count', v_count, 'total', v_grand, 'sent', p_send_now));

  return jsonb_build_object('order', to_jsonb(v_order), 'bill', to_jsonb(v_bill));
end;
$function$;

-- 7. Transactional RPC: Save or update a visit prescription + medicine items atomically
CREATE OR REPLACE FUNCTION public.doctor_save_prescription(
  p_visit_id uuid,
  p_prescription_id uuid DEFAULT NULL,
  p_chief_complaint text DEFAULT NULL,
  p_diagnosis text DEFAULT NULL,
  p_clinical_notes text DEFAULT NULL,
  p_lab_advice text DEFAULT NULL,
  p_advice text DEFAULT NULL,
  p_follow_up_date date DEFAULT NULL,
  p_follow_up_notes text DEFAULT NULL,
  p_status text DEFAULT 'active',
  p_visit_status text DEFAULT NULL,
  p_items jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid;
  v_actor_role text;
  v_actor_doctor_id uuid;
  v_visit public.visits%ROWTYPE;
  v_rx public.prescriptions%ROWTYPE;
  v_rx_num text;
  v_clean_status text := CASE WHEN p_status IN ('draft', 'active', 'dispensed', 'cancelled') THEN p_status ELSE 'active' END;
  v_item jsonb;
  v_idx integer := 0;
  v_med_name text;
  v_dur integer;
  v_qty integer;
BEGIN
  v_actor := private.assert_staff_role(ARRAY['doctor', 'admin']);
  SELECT sp.role, sp.doctor_id INTO v_actor_role, v_actor_doctor_id
  FROM public.staff_profiles sp
  WHERE sp.id = v_actor;

  SELECT * INTO v_visit FROM public.visits WHERE id = p_visit_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Visit not found';
  END IF;

  IF v_actor_role = 'doctor' AND (v_actor_doctor_id IS NULL OR v_actor_doctor_id <> v_visit.doctor_id) THEN
    RAISE EXCEPTION 'Forbidden: this patient visit belongs to another doctor' USING ERRCODE = '42501';
  END IF;

  IF p_prescription_id IS NOT NULL THEN
    SELECT * INTO v_rx
    FROM public.prescriptions
    WHERE id = p_prescription_id AND visit_id = p_visit_id;
  ELSE
    SELECT * INTO v_rx
    FROM public.prescriptions
    WHERE visit_id = p_visit_id AND deleted_at IS NULL
    ORDER BY created_at DESC
    LIMIT 1;
  END IF;

  IF FOUND THEN
    UPDATE public.prescriptions
    SET
      diagnosis = NULLIF(TRIM(COALESCE(p_diagnosis, '')), ''),
      clinical_notes = NULLIF(TRIM(COALESCE(p_clinical_notes, '')), ''),
      lab_advice = NULLIF(TRIM(COALESCE(p_lab_advice, '')), ''),
      advice = NULLIF(TRIM(COALESCE(p_advice, '')), ''),
      follow_up_date = p_follow_up_date,
      follow_up_notes = NULLIF(TRIM(COALESCE(p_follow_up_notes, '')), ''),
      status = v_clean_status,
      version = version + 1,
      updated_by = v_actor,
      updated_at = now()
    WHERE id = v_rx.id
    RETURNING * INTO v_rx;
  ELSE
    v_rx_num := 'RX-' || to_char(now() AT TIME ZONE 'Asia/Kolkata', 'YYYYMMDD') || '-' || lpad(nextval('public.rx_seq')::text, 4, '0');
    INSERT INTO public.prescriptions (
      rx_number, visit_id, patient_id, doctor_id,
      diagnosis, clinical_notes, lab_advice, advice,
      follow_up_date, follow_up_notes, status, created_by, updated_by
    ) VALUES (
      v_rx_num, v_visit.id, v_visit.patient_id, v_visit.doctor_id,
      NULLIF(TRIM(COALESCE(p_diagnosis, '')), ''),
      NULLIF(TRIM(COALESCE(p_clinical_notes, '')), ''),
      NULLIF(TRIM(COALESCE(p_lab_advice, '')), ''),
      NULLIF(TRIM(COALESCE(p_advice, '')), ''),
      p_follow_up_date,
      NULLIF(TRIM(COALESCE(p_follow_up_notes, '')), ''),
      v_clean_status, v_actor, v_actor
    )
    RETURNING * INTO v_rx;
  END IF;

  DELETE FROM public.prescription_items WHERE prescription_id = v_rx.id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_items, '[]'::jsonb))
  LOOP
    v_med_name := TRIM(COALESCE(v_item->>'medicine_name', ''));
    IF v_med_name = '' THEN
      CONTINUE;
    END IF;
    v_dur := GREATEST(1, LEAST(365, COALESCE(NULLIF(v_item->>'duration_days', '')::integer, 5)));
    v_qty := GREATEST(1, COALESCE(NULLIF(v_item->>'quantity', '')::integer, 10));

    INSERT INTO public.prescription_items (
      prescription_id, medicine_id, medicine_name, dosage_form, strength,
      dose_regimen, timing, duration_days, quantity, instructions, sort_order
    ) VALUES (
      v_rx.id,
      NULLIF(TRIM(COALESCE(v_item->>'medicine_id', '')), '')::uuid,
      v_med_name,
      COALESCE(TRIM(v_item->>'dosage_form'), ''),
      COALESCE(TRIM(v_item->>'strength'), ''),
      COALESCE(NULLIF(TRIM(v_item->>'dose_regimen'), ''), '1-0-1'),
      COALESCE(NULLIF(TRIM(v_item->>'timing'), ''), 'After Food'),
      v_dur,
      v_qty,
      NULLIF(TRIM(COALESCE(v_item->>'instructions', '')), ''),
      v_idx
    );
    v_idx := v_idx + 1;
  END LOOP;

  -- Update visit complaint and status if provided
  UPDATE public.visits
  SET
    chief_complaint = COALESCE(NULLIF(TRIM(COALESCE(p_chief_complaint, '')), ''), chief_complaint),
    status = CASE
      WHEN p_visit_status IN ('registered', 'lab_ordered', 'reports_ready', 'completed', 'cancelled')
        THEN p_visit_status
      ELSE status
    END,
    updated_at = now()
  WHERE id = v_visit.id;

  -- Sync follow-up reminder when doctor sets a follow_up_date
  IF p_follow_up_date IS NOT NULL THEN
    INSERT INTO public.patient_followups (
      patient_id, doctor_id, visit_id, due_date, reason, status, created_by
    )
    SELECT
      v_visit.patient_id,
      v_visit.doctor_id,
      v_visit.id,
      p_follow_up_date,
      COALESCE(NULLIF(TRIM(COALESCE(p_follow_up_notes, '')), ''), COALESCE(NULLIF(TRIM(COALESCE(p_diagnosis, '')), ''), 'Doctor review follow-up')),
      'pending',
      v_actor
    WHERE NOT EXISTS (
      SELECT 1 FROM public.patient_followups pf
      WHERE pf.visit_id = v_visit.id AND pf.status = 'pending'
    );
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, details)
  VALUES (
    v_actor,
    'doctor_save_prescription',
    'prescription',
    v_rx.id,
    jsonb_build_object('rx_number', v_rx.rx_number, 'visit_id', v_visit.id, 'item_count', v_idx, 'status', v_clean_status)
  );

  RETURN jsonb_build_object('prescription', to_jsonb(v_rx), 'item_count', v_idx);
END;
$$;

GRANT EXECUTE ON FUNCTION public.doctor_save_prescription(
  uuid, uuid, text, text, text, text, text, date, text, text, text, jsonb
) TO authenticated;

-- 8. Seed 4 real Doctor login accounts (linked to public.doctors) + initial prescriptions
DO $$
DECLARE
  v_doc RECORD;
  v_uid uuid;
  v_pw text := extensions.crypt('Swetha@123456', extensions.gen_salt('bf'));
BEGIN
  FOR v_doc IN
    SELECT * FROM (
      VALUES
        ('ba04e7e9-c365-49f2-a4c6-7c623638a255'::uuid, 'dr.krishna@swethahospitals.com', 'Dr. Krishna Chaitanya', '+91 98480 20101'),
        ('e8f64731-38c5-43e7-91ed-f9f44e0f32d7'::uuid, 'dr.kavitha@swethahospitals.com', 'Dr. Kavitha Reddy', '+91 98480 20102'),
        ('e08520e2-acab-4e6d-8c33-523275bc70a9'::uuid, 'dr.rajeshwari@swethahospitals.com', 'Dr. Rajeshwari Devi', '+91 98480 20103'),
        ('a561d9f1-411f-4986-8624-2d101054b500'::uuid, 'dr.suresh@swethahospitals.com', 'Dr. Suresh Babu Naidu', '+91 98480 20104')
    ) AS t(doc_id, email, full_name, phone)
  LOOP
    SELECT id INTO v_uid FROM auth.users WHERE email = v_doc.email LIMIT 1;
    IF v_uid IS NULL THEN
      v_uid := gen_random_uuid();
      INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, recovery_token,
        email_change_token_new, email_change, is_sso_user
      ) VALUES (
        '00000000-0000-0000-0000-000000000000'::uuid,
        v_uid, 'authenticated', 'authenticated', v_doc.email, v_pw,
        now(),
        jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'role', 'doctor'),
        jsonb_build_object('full_name', v_doc.full_name),
        now(), now(), '', '', '', '', false
      );

      INSERT INTO auth.identities (
        id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
      ) VALUES (
        gen_random_uuid(),
        v_uid,
        jsonb_build_object('sub', v_uid::text, 'email', v_doc.email, 'email_verified', true),
        'email',
        v_uid::text,
        now(), now(), now()
      );
    END IF;

    INSERT INTO public.staff_profiles (id, email, full_name, role, phone, doctor_id, is_active, status)
    VALUES (v_uid, v_doc.email, v_doc.full_name, 'doctor', v_doc.phone, v_doc.doc_id, true, 'active')
    ON CONFLICT (id) DO UPDATE SET
      role = 'doctor',
      doctor_id = EXCLUDED.doctor_id,
      full_name = EXCLUDED.full_name,
      is_active = true,
      status = 'active';
  END LOOP;
END $$;

-- Seed sample prescriptions on existing visits so Doctor Desk, OP Sheet & Pharmacy have starter clinical data
DO $$
DECLARE
  v_rx_id uuid;
  v_med_aciloc uuid := '42bb293f-3b02-46c1-b37a-4836c4583128'::uuid;
  v_med_aug uuid := '8cbde4b0-cdf1-4648-91dc-bcd5c1af2a76'::uuid;
  v_med_ascoril uuid := 'c079f52a-b8a0-4f76-bc0e-502603000bc0'::uuid;
  v_med_beco uuid := '791ef547-af79-407d-a119-3396da47e747'::uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.visits WHERE id = '1ef76c3f-0fcc-4f27-9e39-c7c6fa40b038'::uuid)
     AND NOT EXISTS (SELECT 1 FROM public.prescriptions WHERE visit_id = '1ef76c3f-0fcc-4f27-9e39-c7c6fa40b038'::uuid) THEN
    INSERT INTO public.prescriptions (
      rx_number, visit_id, patient_id, doctor_id,
      diagnosis, clinical_notes, lab_advice, advice,
      follow_up_date, follow_up_notes, status
    ) VALUES (
      'RX-20261224-1001',
      '1ef76c3f-0fcc-4f27-9e39-c7c6fa40b038'::uuid,
      '06a4f1ac-c2d1-4e23-8161-5051dd79cd97'::uuid,
      'ba04e7e9-c365-49f2-a4c6-7c623638a255'::uuid,
      'Acute Upper Respiratory Tract Infection',
      'Afebrile now. Mild pharyngeal congestion. Chest clear bilaterally.',
      'CBC, CRP reviewed — borderline leukocytosis',
      'Warm saline gargles twice daily. Plenty of warm fluids. Avoid cold beverages.',
      CURRENT_DATE + 5,
      'Review if cough or fever persists beyond 5 days.',
      'active'
    ) RETURNING id INTO v_rx_id;

    INSERT INTO public.prescription_items (
      prescription_id, medicine_id, medicine_name, dosage_form, strength,
      dose_regimen, timing, duration_days, quantity, instructions, sort_order
    ) VALUES
      (v_rx_id, v_med_aug, 'Augmentin 625 Duo', 'TAB', '625 mg', '1-0-1', 'After Food', 5, 10, 'Complete full 5-day course', 0),
      (v_rx_id, v_med_aciloc, 'Aciloc 150', 'TAB', '150 mg', '1-0-1', 'Before Food', 5, 10, 'Take 30 mins before meals', 1),
      (v_rx_id, v_med_ascoril, 'Ascoril LS Syrup', 'SYR', '100 ml', '1-1-1', 'After Food', 5, 1, '10 ml three times daily for cough', 2),
      (v_rx_id, v_med_beco, 'Becosules Z', 'CAP', 'Standard', '0-1-0', 'After Food', 10, 10, 'Once daily after lunch', 3);
  END IF;
END $$;
