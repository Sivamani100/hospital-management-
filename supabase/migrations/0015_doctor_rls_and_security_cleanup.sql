-- Migration 0015 / 22: Security & performance hardening on Doctor, Attendance & Follow-up policies

-- 1. Revoke PUBLIC & anon execute on internal staff RPCs
REVOKE ALL ON FUNCTION public.admin_bulk_mark_attendance(date, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_bulk_mark_attendance(date, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_review_staff_leave(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_staff_leave(uuid, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.doctor_save_prescription(
  uuid, uuid, text, text, text, text, text, date, text, text, text, jsonb
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.doctor_save_prescription(
  uuid, uuid, text, text, text, text, text, date, text, text, text, jsonb
) TO authenticated;

-- 2. Covering FK indexes on prescriptions & prescription_items
CREATE INDEX IF NOT EXISTS idx_prescription_items_medicine_id
  ON public.prescription_items (medicine_id)
  WHERE medicine_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_prescriptions_created_by
  ON public.prescriptions (created_by)
  WHERE created_by IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_prescriptions_updated_by
  ON public.prescriptions (updated_by)
  WHERE updated_by IS NOT NULL;

-- 3. Consolidate permissive RLS policies per role/action cleanly
-- 3a. prescription_items: separate INSERT/UPDATE/DELETE from SELECT
DROP POLICY IF EXISTS doctor_admin_manage_prescription_items ON public.prescription_items;

CREATE POLICY doctor_admin_insert_prescription_items ON public.prescription_items
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_staff_role(ARRAY['admin']))
    OR EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_items.prescription_id
        AND p.doctor_id = (SELECT private.current_doctor_id())
    )
  );

CREATE POLICY doctor_admin_update_prescription_items ON public.prescription_items
  FOR UPDATE TO authenticated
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

CREATE POLICY doctor_admin_delete_prescription_items ON public.prescription_items
  FOR DELETE TO authenticated
  USING (
    (SELECT private.has_staff_role(ARRAY['admin']))
    OR EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_items.prescription_id
        AND p.doctor_id = (SELECT private.current_doctor_id())
    )
  );

-- 3b. patient_allergies: merge doctor into existing single INSERT/UPDATE policy
DROP POLICY IF EXISTS doctor_insert_allergies ON public.patient_allergies;
DROP POLICY IF EXISTS staff_insert_patient_allergies ON public.patient_allergies;
CREATE POLICY staff_insert_patient_allergies ON public.patient_allergies
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'pharmacist', 'doctor'])));

DROP POLICY IF EXISTS doctor_update_allergies ON public.patient_allergies;
DROP POLICY IF EXISTS staff_update_patient_allergies ON public.patient_allergies;
CREATE POLICY staff_update_patient_allergies ON public.patient_allergies
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'pharmacist', 'doctor'])))
  WITH CHECK ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'pharmacist', 'doctor'])));

-- 3c. patient_vitals: merge doctor into existing single INSERT policy
DROP POLICY IF EXISTS doctor_insert_vitals ON public.patient_vitals;
DROP POLICY IF EXISTS op_admin_insert_vitals ON public.patient_vitals;
CREATE POLICY op_admin_insert_vitals ON public.patient_vitals
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'doctor'])));

-- 3d. visits: merge doctor own-visit update into single UPDATE policy
DROP POLICY IF EXISTS doctor_update_own_visits ON public.visits;
DROP POLICY IF EXISTS op_admin_update_visits ON public.visits;
CREATE POLICY op_admin_update_visits ON public.visits
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_staff_role(ARRAY['admin', 'op_staff']))
    OR (
      (SELECT private.has_staff_role(ARRAY['doctor']))
      AND doctor_id = (SELECT private.current_doctor_id())
    )
  )
  WITH CHECK (
    (SELECT private.has_staff_role(ARRAY['admin', 'op_staff']))
    OR (
      (SELECT private.has_staff_role(ARRAY['doctor']))
      AND doctor_id = (SELECT private.current_doctor_id())
    )
  );

-- 3e. discharge_summaries: merge doctor write into single INSERT/UPDATE policies (SELECT already open via staff_read_discharge)
DROP POLICY IF EXISTS doctor_write_own_discharge ON public.discharge_summaries;
DROP POLICY IF EXISTS admin_op_write_discharge ON public.discharge_summaries;
CREATE POLICY admin_op_write_discharge ON public.discharge_summaries
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_staff_role(ARRAY['admin', 'op_staff']))
    OR (
      (SELECT private.has_staff_role(ARRAY['doctor']))
      AND EXISTS (
        SELECT 1 FROM public.ip_admissions a
        WHERE a.id = discharge_summaries.admission_id
          AND a.doctor_id = (SELECT private.current_doctor_id())
      )
    )
  );

DROP POLICY IF EXISTS admin_op_update_discharge ON public.discharge_summaries;
CREATE POLICY admin_op_update_discharge ON public.discharge_summaries
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_staff_role(ARRAY['admin', 'op_staff']))
    OR (
      (SELECT private.has_staff_role(ARRAY['doctor']))
      AND EXISTS (
        SELECT 1 FROM public.ip_admissions a
        WHERE a.id = discharge_summaries.admission_id
          AND a.doctor_id = (SELECT private.current_doctor_id())
      )
    )
  )
  WITH CHECK (
    (SELECT private.has_staff_role(ARRAY['admin', 'op_staff']))
    OR (
      (SELECT private.has_staff_role(ARRAY['doctor']))
      AND EXISTS (
        SELECT 1 FROM public.ip_admissions a
        WHERE a.id = discharge_summaries.admission_id
          AND a.doctor_id = (SELECT private.current_doctor_id())
      )
    )
  );

-- 3f. doctor_leaves: consolidate SELECT & INSERT
DROP POLICY IF EXISTS doctor_read_own_leaves ON public.doctor_leaves;
DROP POLICY IF EXISTS staff_read_doctor_leaves ON public.doctor_leaves;
CREATE POLICY staff_read_doctor_leaves ON public.doctor_leaves
  FOR SELECT TO authenticated
  USING (
    (SELECT private.has_staff_role(ARRAY['admin', 'op_staff']))
    OR (
      (SELECT private.has_staff_role(ARRAY['doctor']))
      AND doctor_id = (SELECT private.current_doctor_id())
    )
  );

DROP POLICY IF EXISTS doctor_insert_own_leaves ON public.doctor_leaves;
DROP POLICY IF EXISTS admin_insert_doctor_leaves ON public.doctor_leaves;
CREATE POLICY admin_insert_doctor_leaves ON public.doctor_leaves
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_staff_role(ARRAY['admin']))
    OR (
      (SELECT private.has_staff_role(ARRAY['doctor']))
      AND doctor_id = (SELECT private.current_doctor_id())
    )
  );

-- 3g. patient_followups: keep single policy covering admin, op_staff, doctor
DROP POLICY IF EXISTS doctor_manage_followups ON public.patient_followups;
DROP POLICY IF EXISTS op_admin_manage_followups ON public.patient_followups;
CREATE POLICY op_admin_manage_followups ON public.patient_followups
  FOR ALL TO authenticated
  USING ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'doctor'])))
  WITH CHECK ((SELECT private.has_staff_role(ARRAY['admin', 'op_staff', 'doctor'])));
