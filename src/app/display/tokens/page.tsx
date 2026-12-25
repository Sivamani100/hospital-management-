import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  TokenDisplayClient,
  type TokenBoardDoctor,
} from "@/components/op/token-display-client";

export const dynamic = "force-dynamic";

async function loadTokenBoard() {
  const supabase = await createClient();
  // Use IST date so Waiting Room TV always aligns with Swetha Hospitals local clinic day
  const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

  const [docsRes, visitsRes] = await Promise.all([
    supabase
      .from("doctors")
      .select("id, name, specialization, consultation_fee")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("visits")
      .select("doctor_id, token_no, status, patients(name, ref_no)")
      .eq("visit_date", todayStr)
      .order("token_no", { ascending: true }),
  ]);

  const visits = (visitsRes.data ?? []) as unknown as {
    doctor_id: string;
    token_no: number | null;
    status: string;
    patients: { name: string; ref_no: string } | null;
  }[];

  const board: TokenBoardDoctor[] = (docsRes.data ?? []).map((doc) => {
    const dVisits = visits.filter((v) => v.doctor_id === doc.id && v.status !== "cancelled");
    const waiting = dVisits.filter((v) => v.status !== "completed");
    const active = waiting[0] ?? dVisits[dVisits.length - 1] ?? null;
    const nextTokens = waiting
      .slice(1, 4)
      .map((w) => (w.token_no != null ? `MR-${w.token_no}` : null))
      .filter((x): x is string => Boolean(x));

    return {
      id: doc.id,
      name: doc.name,
      specialization: doc.specialization,
      currentToken: active?.token_no ?? null,
      waitingCount: waiting.length,
      totalToday: dVisits.length,
      recentPatient: active?.patients?.name ?? null,
      nextTokens,
      status: waiting.length > 0 ? "calling" : dVisits.length > 0 ? "done" : "idle",
    };
  });

  return board;
}

export default async function TokenDisplayPage() {
  const { settings } = await requireStaff(["op_staff"]);
  const board = await loadTokenBoard();

  return <TokenDisplayClient initialDoctors={board} hospitalName={settings.hospital_name} />;
}
