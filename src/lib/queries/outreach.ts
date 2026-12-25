import { createClient } from "@/lib/supabase/server";

export interface OutreachPatientRow {
  id: string;
  ref_no: string;
  name: string;
  phone: string;
  age: number;
  gender: string;
  lastVisitDate: string | null;
  lastDoctor: string | null;
  recentPharmacyDate: string | null;
  recentLabCompletedDate: string | null;
  upcomingApptDate: string | null;
  segments: ("all" | "course_due" | "lab_ready" | "appointment")[];
}

export interface OutreachCampaignRecord {
  id: string;
  title: string;
  campaign_type: string;
  channel: string;
  audience_segment: string;
  message_template: string;
  recipient_count: number;
  status: string;
  created_at: string;
}

export interface MessagingIntegrationState {
  whatsapp_provider: string;
  whatsapp_business_phone: string;
  whatsapp_phone_number_id: string;
  whatsapp_enabled: boolean;
  voice_provider: string;
  virtual_caller_id: string;
  voice_enabled: boolean;
}

export async function loadOutreachWorkspaceData() {
  const supabase = await createClient();
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

  const [patientsRes, visitsRes, salesRes, labsRes, apptsRes] = await Promise.all([
    supabase
      .from("patients")
      .select("id, ref_no, name, phone, age, gender, created_at")
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("visits")
      .select("patient_id, visit_date, doctors(name)")
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("pharmacy_sales")
      .select("patient_id, created_at")
      .gte("created_at", fourteenDaysAgo)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("lab_orders")
      .select("patient_id, completed_at")
      .eq("status", "completed")
      .gte("completed_at", fourteenDaysAgo)
      .order("completed_at", { ascending: false })
      .limit(200),
    supabase
      .from("appointments")
      .select("patient_id, scheduled_date, status")
      .eq("status", "scheduled")
      .limit(150),
  ]);

  const visitByPat = new Map<string, { date: string; doctor: string | null }>();
  for (const v of (visitsRes.data ?? []) as unknown as {
    patient_id: string;
    visit_date: string;
    doctors: { name: string } | null;
  }[]) {
    if (!visitByPat.has(v.patient_id)) {
      visitByPat.set(v.patient_id, { date: v.visit_date, doctor: v.doctors?.name ?? null });
    }
  }

  const pharmByPat = new Map<string, string>();
  for (const s of salesRes.data ?? []) {
    if (s.patient_id && !pharmByPat.has(s.patient_id)) {
      pharmByPat.set(s.patient_id, s.created_at);
    }
  }

  const labByPat = new Map<string, string>();
  for (const l of labsRes.data ?? []) {
    if (l.patient_id && l.completed_at && !labByPat.has(l.patient_id)) {
      labByPat.set(l.patient_id, l.completed_at);
    }
  }

  const apptByPat = new Map<string, string>();
  for (const a of apptsRes.data ?? []) {
    if (a.patient_id && !apptByPat.has(a.patient_id)) {
      apptByPat.set(a.patient_id, a.scheduled_date);
    }
  }

  const patients: OutreachPatientRow[] = (patientsRes.data ?? []).map((p) => {
    const v = visitByPat.get(p.id);
    const pharmDate = pharmByPat.get(p.id) ?? null;
    const labDate = labByPat.get(p.id) ?? null;
    const apptDate = apptByPat.get(p.id) ?? null;
    const segments: OutreachPatientRow["segments"] = ["all"];
    if (pharmDate && pharmDate <= twoDaysAgo) segments.push("course_due");
    else if (pharmDate) segments.push("course_due");
    if (labDate) segments.push("lab_ready");
    if (apptDate) segments.push("appointment");

    return {
      id: p.id,
      ref_no: p.ref_no,
      name: p.name,
      phone: p.phone,
      age: p.age,
      gender: p.gender,
      lastVisitDate: v?.date ?? null,
      lastDoctor: v?.doctor ?? null,
      recentPharmacyDate: pharmDate,
      recentLabCompletedDate: labDate,
      upcomingApptDate: apptDate,
      segments,
    };
  });

  // Optional Migration 0010 tables (gracefully return empty if 0010 not applied yet)
  let campaigns: OutreachCampaignRecord[] = [];
  let integration: MessagingIntegrationState | null = null;
  let dbReady = true;

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sbAny = supabase as any;
    const [campRes, intRes] = await Promise.all([
      sbAny
        .from("outreach_campaigns")
        .select("id, title, campaign_type, channel, audience_segment, message_template, recipient_count, status, created_at")
        .order("created_at", { ascending: false })
        .limit(30),
      sbAny
        .from("messaging_integrations")
        .select("*")
        .eq("id", 1)
        .maybeSingle(),
    ]);
    if (campRes.error || intRes.error) {
      dbReady = false;
    } else {
      campaigns = (campRes.data ?? []) as OutreachCampaignRecord[];
      integration = (intRes.data as MessagingIntegrationState | null) ?? null;
    }
  } catch {
    dbReady = false;
  }

  return { patients, campaigns, integration, dbReady };
}
