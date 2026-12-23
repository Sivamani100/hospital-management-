import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { NewPatientForm } from "@/components/op/new-patient-form";
import type { Doctor } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function NewPatientPage() {
  const { staff, settings, notices } = await requireStaff(["op_staff", "admin"]);
  const supabase = await createClient();

  const [doctorsRes, previewRes] = await Promise.all([
    supabase
      .from("doctors")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase.rpc("get_next_ref_preview"),
  ]);

  const doctors = (doctorsRes.data ?? []) as Doctor[];
  const nextRefPreview = (previewRes.data as string | null) ?? "000101";

  return (
    <AppShell
      staff={staff}
      notices={notices}
      title="New Patient Registration"
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/op">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to OP
          </Link>
        </Button>
      }
    >
      <NewPatientForm
        doctors={doctors}
        nextRefPreview={nextRefPreview}
        settings={settings}
      />
    </AppShell>
  );
}
