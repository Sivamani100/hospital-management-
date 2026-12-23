import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  TokenDisplayClient,
  type TokenBoardDoctor,
} from "@/components/op/token-display-client";

export const dynamic = "force-dynamic";

export default async function TokenDisplayPage() {
  const { settings } = await requireStaff(["op_staff", "admin"]);
  const supabase = await createClient();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [docsRes, visitsRes] = await Promise.all([
    supabase.from("doctors").select("id, name, specialization").eq("is_active", true).order("sort_order", { ascending: true }),
    supabase
      .from("visits")
      .select("doctor_id, token_no, status, patients(name)")
      .eq("visit_date", todayStr)
      .order("token_no", { ascending: false }),
  ]);

  const visits = (visitsRes.data ?? []) as unknown as {
    doctor_id: string;
    token_no: number | null;
    status: string;
    patients: { name: string } | null;
  }[];

  const board: TokenBoardDoctor[] = (docsRes.data ?? []).map((doc) => {
    const dVisits = visits.filter((v) => v.doctor_id === doc.id);
    const active = dVisits.find((v) => v.status !== "completed" && v.status !== "cancelled") ?? dVisits[0];
    return {
      id: doc.id,
      name: doc.name,
      specialization: doc.specialization,
      currentToken: active?.token_no ?? null,
      waitingCount: dVisits.filter((v) => v.status !== "completed" && v.status !== "cancelled").length,
      recentPatient: active?.patients?.name ?? null,
    };
  });

  return <TokenDisplayClient initialDoctors={board} hospitalName={settings.hospital_name} />;
}
