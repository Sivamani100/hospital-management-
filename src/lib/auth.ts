import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { StaffProfile, HospitalSettings, Notice } from "@/types/hospital";
import type { StaffRole } from "@/lib/utils";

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

const loadAuthContext = cache(
  async (): Promise<{
    staff: StaffProfile;
    settings: HospitalSettings;
    notices: Notice[];
  } | null> => {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const uid = claimsData?.claims?.sub;
    if (!uid) return null;

    // Fetch staff profile, hospital settings, and active notices in a single
    // parallel round-trip instead of chaining sequential awaits per request.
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
        .limit(3),
    ]);

    if (!staffRes.data) return null;
    const staff = staffRes.data as StaffProfile;
    const filteredNotices = ((noticesRes.data ?? []) as Notice[]).filter(
      (n) => n.target_role === "all" || n.target_role === staff.role || staff.role === "admin"
    );

    return {
      staff,
      settings: (settingsRes.data as HospitalSettings | null) ?? DEFAULT_SETTINGS,
      notices: filteredNotices,
    };
  }
);

export const getCurrentStaff = cache(async (): Promise<StaffProfile | null> => {
  const ctx = await loadAuthContext();
  return ctx?.staff ?? null;
});

export async function requireStaff(
  allowedRoles?: StaffRole[]
): Promise<{ staff: StaffProfile; settings: HospitalSettings; notices: Notice[] }> {
  const ctx = await loadAuthContext();
  if (!ctx) {
    redirect("/login");
  }

  if (allowedRoles && !allowedRoles.includes(ctx.staff.role)) {
    redirect("/errors/403");
  }

  return ctx;
}
