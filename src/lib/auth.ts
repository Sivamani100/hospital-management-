import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { StaffProfile, HospitalSettings, Notice } from "@/types/hospital";
import { ROLE_HOME, type StaffRole } from "@/lib/utils";

export async function getCurrentStaff(): Promise<StaffProfile | null> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const uid = claimsData?.claims?.sub;
  if (!uid) return null;

  const { data } = await supabase
    .from("staff_profiles")
    .select("*")
    .eq("id", uid)
    .eq("is_active", true)
    .maybeSingle();

  if (!data) return null;
  return data as StaffProfile;
}

export async function requireStaff(
  allowedRoles?: StaffRole[]
): Promise<{ staff: StaffProfile; settings: HospitalSettings; notices: Notice[] }> {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect("/login");
  }

  if (allowedRoles && !allowedRoles.includes(staff.role)) {
    redirect(ROLE_HOME[staff.role] ?? "/login");
  }

  const supabase = await createClient();
  const [{ data: settings }, { data: notices }] = await Promise.all([
    supabase.from("hospital_settings").select("*").eq("id", 1).maybeSingle(),
    supabase
      .from("notices")
      .select("*")
      .eq("is_active", true)
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const fallbackSettings: HospitalSettings = settings ?? {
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

  const filteredNotices = ((notices ?? []) as Notice[]).filter(
    (n) => n.target_role === "all" || n.target_role === staff.role || staff.role === "admin"
  );

  return { staff, settings: fallbackSettings, notices: filteredNotices };
}
