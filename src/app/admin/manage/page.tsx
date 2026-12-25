import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { AdminManageClient } from "@/components/admin/admin-manage-client";
import type {
  Department,
  Doctor,
  LabPackage,
  LabTest,
  Medicine,
  Supplier,
} from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function AdminManagePage() {
  const { staff, settings, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const [deptsRes, docsRes, testsRes, pkgsRes, medsRes, supsRes] = await Promise.all([
    supabase.from("departments").select("*").order("sort_order", { ascending: true }),
    supabase.from("doctors").select("*").order("sort_order", { ascending: true }).order("name", { ascending: true }),
    supabase.from("lab_tests").select("*").order("short_code", { ascending: true }),
    supabase.from("lab_packages").select("*, lab_package_items(lab_test_id, lab_tests(short_code))").order("code", { ascending: true }),
    supabase.from("medicines").select("*").order("name", { ascending: true }),
    supabase.from("suppliers").select("*").order("name", { ascending: true }),
  ]);

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="Master Catalog & Settings"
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
        departments={(deptsRes.data ?? []) as Department[]}
        doctors={(docsRes.data ?? []) as Doctor[]}
        labTests={(testsRes.data ?? []) as LabTest[]}
        labPackages={
          (pkgsRes.data ?? []) as unknown as (LabPackage & {
            lab_package_items: { lab_test_id: string; lab_tests: { short_code: string } | null }[];
          })[]
        }
        medicines={(medsRes.data ?? []) as Medicine[]}
        suppliers={(supsRes.data ?? []) as Supplier[]}
      />
    </AppShell>
  );
}
