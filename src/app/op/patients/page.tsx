import Link from "next/link";
import { UserPlus } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { PatientsDirectoryClient } from "@/components/op/patients-directory-client";
import type { Patient } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function OldPatientsPage() {
  const { staff, notices } = await requireStaff(["op_staff", "admin"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("patients")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <AppShell
      staff={staff}
      notices={notices}
      title="Old Patients"
      actions={
        <Button asChild size="sm">
          <Link href="/op/new">
            <UserPlus className="h-3.5 w-3.5" />
            New Patient
          </Link>
        </Button>
      }
    >
      <PatientsDirectoryClient initialPatients={(data ?? []) as Patient[]} />
    </AppShell>
  );
}
