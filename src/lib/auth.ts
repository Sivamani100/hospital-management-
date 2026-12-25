import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { StaffProfile, HospitalSettings, Notice } from "@/types/hospital";
import { getISTDateStr, getISTDayOfWeek, type StaffRole } from "@/lib/utils";
import { isExpired, isExpiringSoon } from "@/lib/constants";

const DEFAULT_SETTINGS: HospitalSettings = {
  id: 1,
  hospital_name: "Swetha Hospitals",
  tagline: "A Better Place To Get Better",
  address_line_1: "Main Road, Near Bus Stand",
  address_line_2: "Your City — PIN 500001",
  address_line_3: "Ph: +91 90000 00000 · 24/7 Emergency",
  phone: "+91 90000 00000",
  email: "contact@swethahospitals.com",
  gstin: "",
  drug_license_no: "",
  default_bill_format: "thermal",
  bill_footer: "Thank you for visiting Swetha Hospitals.",
  updated_at: new Date().toISOString(),
};

async function computeRoleNavCounts(
  role: StaffRole,
  noticeCount: number,
  doctorId?: string | null
): Promise<Record<string, number>> {
  const supabase = await createClient();
  const todayStr = getISTDateStr();
  const todayDow = getISTDayOfWeek();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const counts: Record<string, number> = {
    "/notifications": noticeCount,
    "/messages": noticeCount,
  };

  try {
    if (role === "op_staff") {
      const [patRes, queueRes, apptRes, schedRes, readyLabsRes] = await Promise.all([
        supabase.from("patients").select("id", { count: "exact", head: true }),
        supabase
          .from("visits")
          .select("id", { count: "exact", head: true })
          .eq("visit_date", todayStr)
          .neq("status", "cancelled")
          .neq("status", "completed"),
        supabase
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .eq("status", "scheduled")
          .gte("scheduled_date", todayStr),
        supabase
          .from("doctor_schedules")
          .select("id", { count: "exact", head: true })
          .eq("day_of_week", todayDow)
          .eq("is_active", true),
        supabase
          .from("lab_orders")
          .select("id", { count: "exact", head: true })
          .eq("status", "completed")
          .gte("completed_at", sevenDaysAgo),
      ]);
      counts["/op/patients"] = patRes.count ?? 0;
      counts["/op/outreach"] = patRes.count ?? 0;
      counts["/op/queue"] = queueRes.count ?? 0;
      counts["/op/appointments"] = apptRes.count ?? 0;
      counts["/op/schedules"] = schedRes.count ?? 0;
      counts["/op/followups"] = (readyLabsRes.count ?? 0) + (apptRes.count ?? 0);
      counts["/notifications"] = noticeCount + (readyLabsRes.count ?? 0);
    } else if (role === "lab_tech") {
      const [queueRes, sampleRes, critRes, repRes, catRes] = await Promise.all([
        supabase
          .from("lab_orders")
          .select("id", { count: "exact", head: true })
          .in("status", ["sent", "in_progress"]),
        supabase
          .from("lab_orders")
          .select("id", { count: "exact", head: true })
          .in("status", ["sent", "in_progress"])
          .is("sample_collected_at", null),
        supabase
          .from("lab_reports")
          .select("id", { count: "exact", head: true })
          .eq("is_critical", true),
        supabase.from("lab_reports").select("id", { count: "exact", head: true }),
        supabase
          .from("lab_tests")
          .select("id", { count: "exact", head: true })
          .eq("is_active", true),
      ]);
      counts["/lab"] = queueRes.count ?? 0;
      counts["/lab/samples"] = sampleRes.count ?? 0;
      counts["/lab/critical"] = critRes.count ?? 0;
      counts["/lab/reports"] = repRes.count ?? 0;
      counts["/lab/catalog"] = catRes.count ?? 0;
      counts["/notifications"] = noticeCount + (critRes.count ?? 0);
    } else if (role === "pharmacist") {
      const [medsRes, salesRes, supRes] = await Promise.all([
        supabase
          .from("medicines")
          .select("stock_qty, reorder_level, expiry_date")
          .eq("is_active", true),
        supabase
          .from("bills")
          .select("id", { count: "exact", head: true })
          .eq("bill_type", "pharmacy"),
        supabase
          .from("suppliers")
          .select("id", { count: "exact", head: true })
          .eq("is_active", true),
      ]);
      const meds = medsRes.data ?? [];
      const low = meds.filter((m) => m.stock_qty <= m.reorder_level).length;
      const expAlerts = meds.filter(
        (m) =>
          isExpired(m.expiry_date) ||
          isExpiringSoon(m.expiry_date, 60) ||
          m.stock_qty <= m.reorder_level
      ).length;
      counts["/pharmacy/inventory"] = meds.length;
      counts["/pharmacy/alerts"] = expAlerts;
      counts["/pharmacy/reorder"] = low;
      counts["/pharmacy/sales"] = salesRes.count ?? 0;
      counts["/pharmacy/suppliers"] = supRes.count ?? 0;
      counts["/notifications"] = noticeCount + expAlerts;
    } else if (role === "doctor" && doctorId) {
      const [queueRes, visitsRes, rxRes, ipRes, critRes] = await Promise.all([
        supabase
          .from("visits")
          .select("id", { count: "exact", head: true })
          .eq("doctor_id", doctorId)
          .eq("visit_date", todayStr)
          .in("status", ["registered", "lab_ordered", "reports_ready"]),
        supabase
          .from("visits")
          .select("patient_id")
          .eq("doctor_id", doctorId)
          .limit(500),
        supabase
          .from("prescriptions")
          .select("id", { count: "exact", head: true })
          .eq("doctor_id", doctorId)
          .is("deleted_at", null),
        supabase
          .from("ip_admissions")
          .select("id", { count: "exact", head: true })
          .eq("doctor_id", doctorId)
          .eq("status", "admitted"),
        supabase
          .from("lab_reports")
          .select("id", { count: "exact", head: true })
          .eq("is_critical", true)
          .gte("report_date", sevenDaysAgo),
      ]);
      const uniquePatients = new Set((visitsRes.data ?? []).map((v) => v.patient_id)).size;
      counts["/doctor"] = queueRes.count ?? 0;
      counts["/doctor/patients"] = uniquePatients;
      counts["/doctor/prescriptions"] = rxRes.count ?? 0;
      counts["/doctor/ip"] = ipRes.count ?? 0;
      counts["/notifications"] = noticeCount + (critRes.count ?? 0);
    } else if (role === "admin") {
      const [pendRes, billsRes, patRes, ipRes, schedRes, shiftRes, staffRes, rosterRes, voidRes] =
        await Promise.all([
          supabase
            .from("bills")
            .select("id", { count: "exact", head: true })
            .eq("payment_status", "pending"),
          supabase.from("bills").select("id", { count: "exact", head: true }),
          supabase.from("patients").select("id", { count: "exact", head: true }),
          supabase
            .from("ip_admissions")
            .select("id", { count: "exact", head: true })
            .eq("status", "admitted"),
          supabase
            .from("doctor_schedules")
            .select("id", { count: "exact", head: true })
            .eq("is_active", true),
          supabase
            .from("cash_shifts")
            .select("id", { count: "exact", head: true })
            .eq("status", "open"),
          supabase
            .from("staff_profiles")
            .select("id", { count: "exact", head: true })
            .eq("is_active", true),
          supabase
            .from("hospital_staff_roster")
            .select("id", { count: "exact", head: true })
            .eq("is_active", true)
            .is("deleted_at", null),
          supabase
            .from("bills")
            .select("id", { count: "exact", head: true })
            .eq("payment_status", "void"),
        ]);
      counts["/admin/approvals"] = pendRes.count ?? 0;
      counts["/admin/patients"] = billsRes.count ?? 0;
      counts["/admin/outreach"] = patRes.count ?? 0;
      counts["/admin/ip"] = ipRes.count ?? 0;
      counts["/admin/schedules"] = schedRes.count ?? 0;
      counts["/admin/shifts"] = shiftRes.count ?? 0;
      counts["/admin/attendance"] = rosterRes.count ?? 0;
      counts["/admin/staff"] = staffRes.count ?? 0;
      counts["/admin/announcements"] = noticeCount;
      counts["/admin/recycle-bin"] = voidRes.count ?? 0;
    }
  } catch {
    // Non-critical sidebar badges; never fail page rendering if a count query hiccups.
  }

  return counts;
}

const loadAuthContext = cache(
  async (): Promise<{
    staff: StaffProfile;
    settings: HospitalSettings;
    notices: Notice[];
    navCounts: Record<string, number>;
  } | null> => {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const uid = claimsData?.claims?.sub;
    if (!uid) return null;

    // Fetch staff profile, hospital settings, and active notices in a single parallel round-trip
    const [staffRes, settingsRes, noticesRes] = await Promise.all([
      supabase
        .from("staff_profiles")
        .select("*")
        .eq("id", uid)
        .eq("is_active", true)
        .maybeSingle(),
      supabase.from("hospital_settings").select("*").eq("id", 1).maybeSingle(),
      supabase
        .from("notices")
        .select("id, title, body, priority, target_role, is_active, created_by, created_at")
        .eq("is_active", true)
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    if (!staffRes.data) return null;
    const staff = staffRes.data as StaffProfile;
    const filteredNotices = ((noticesRes.data ?? []) as Notice[]).filter(
      (n) => n.target_role === "all" || n.target_role === staff.role || staff.role === "admin"
    );

    const navCounts = await computeRoleNavCounts(
      staff.role,
      filteredNotices.length,
      staff.doctor_id
    );

    return {
      staff,
      settings: (settingsRes.data as HospitalSettings | null) ?? DEFAULT_SETTINGS,
      notices: filteredNotices,
      navCounts,
    };
  }
);

export const getCurrentStaff = cache(async (): Promise<StaffProfile | null> => {
  const ctx = await loadAuthContext();
  return ctx?.staff ?? null;
});

export async function requireStaff(
  allowedRoles?: StaffRole[]
): Promise<{
  staff: StaffProfile;
  settings: HospitalSettings;
  notices: Notice[];
  navCounts: Record<string, number>;
}> {
  const ctx = await loadAuthContext();
  if (!ctx) {
    redirect("/login");
  }

  if (allowedRoles && !allowedRoles.includes(ctx.staff.role)) {
    redirect("/errors/403");
  }

  return ctx;
}
