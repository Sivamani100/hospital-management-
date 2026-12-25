import Link from "next/link";
import { Tv } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { OpQueueClient, type QueueVisitRow } from "@/components/op/op-queue-client";
import { getISTDateStr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OpQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ doctorId?: string }>;
}) {
  const { doctorId = "all" } = await searchParams;
  const { staff, notices, navCounts } = await requireStaff(["op_staff"]);
  const supabase = await createClient();
  const todayStr = getISTDateStr();

  const [visitsRes, docsRes] = await Promise.all([
    supabase
      .from("visits")
      .select("id, visit_number, token_no, status, chief_complaint, created_at, doctor_id, patients(ref_no, name, age, gender, phone), doctors(name, specialization)")
      .eq("visit_date", todayStr)
      .order("token_no", { ascending: true }),
    supabase.from("doctors").select("id, name").eq("is_active", true).order("sort_order", { ascending: true }),
  ]);

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="Today's MR Number Queue"
      actions={
        <Button asChild size="sm" variant="outline">
          <Link href="/display/tokens"><Tv className="h-3.5 w-3.5" /> TV Screen</Link>
        </Button>
      }
    >
      <OpQueueClient
        visits={(visitsRes.data ?? []) as unknown as QueueVisitRow[]}
        doctors={docsRes.data ?? []}
        initialDoctorFilter={doctorId}
      />
    </AppShell>
  );
}
