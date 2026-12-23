-- 0005_revoke_anon_hardening.sql
-- Hardens the 16 tables added in Migration 05 so unauthenticated (anon) requests
-- return HTTP 401 instead of HTTP 200 []. (RLS already blocks every row.)

revoke all on
  public.departments,
  public.doctor_schedules,
  public.patient_vitals,
  public.patient_allergies,
  public.wards,
  public.beds,
  public.discharge_summaries,
  public.bill_payments,
  public.lab_packages,
  public.lab_package_items,
  public.suppliers,
  public.medicine_stock_movements,
  public.appointments,
  public.hospital_expenses,
  public.cash_shifts,
  public.notices
from anon;

-- Ensure private helper schema stays unexposed
revoke all on schema private from public, anon;
