-- Migration 0016 / 23: Add visit_id reference on patient_followups
-- Fixes doctor_save_prescription follow-up sync when p_follow_up_date is set.

ALTER TABLE public.patient_followups
  ADD COLUMN IF NOT EXISTS visit_id uuid REFERENCES public.visits(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_patient_followups_visit_id
  ON public.patient_followups (visit_id)
  WHERE visit_id IS NOT NULL;
