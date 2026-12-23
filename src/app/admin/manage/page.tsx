import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { AdminManageClient } from "@/components/admin/admin-manage-client";
import type { Doctor, IpAdmission, LabTest, Medicine } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function AdminManagePage() {
  const { staff, settings } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const [docsRes, testsRes, medsRes, ipRes] = await Promise.all([
    supabase
      .from("doctors")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("lab_tests")
      .select("*")
      .order("short_code", { ascending: true }),
    supabase
      .from("medicines")
      .select("*")
      .order("name", { ascending: true }),
    supabase
      .from("ip_admissions")
      .select("*, patients(ref_no, name), doctors(name)")
      .order("admitted_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <AppShell
      staff={staff}
      title="Master Data, IP & Settings"
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/admin">
            <ArrowLeft className="h-3.5 w-3.5" />
            Overview
          </Link>
        </Button>
      }
    >
      <AdminManageClient
        settings={settings}
        doctors={(docsRes.data ?? []) as Doctor[]}
        labTests={(testsRes.data ?? []) as LabTest[]}
        medicines={(medsRes.data ?? []) as Medicine[]}
        ipAdmissions={
          (ipRes.data ?? []) as unknown as (IpAdmission & {
            patients: { ref_no: string; name: string } | null;
            doctors: { name: string } | null;
          })[]
        }
      />
    </AppShell>
  );
}
