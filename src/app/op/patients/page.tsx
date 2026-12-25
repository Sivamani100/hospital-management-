import Link from "next/link";
import { UserPlus } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { PatientsDirectoryClient } from "@/components/op/patients-directory-client";
import type { Patient } from "@/types/hospital";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

export default async function OldPatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const { page = "1", q = "" } = await searchParams;
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeQuery = q.trim().replace(/^#/, "").replace(/[,()%_]/g, "");
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { staff, notices, navCounts } = await requireStaff(["op_staff"]);
  const supabase = await createClient();

  let queryBuilder = supabase
    .from("patients")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (safeQuery) {
    queryBuilder = queryBuilder.or(
      `ref_no.ilike.%${safeQuery}%,phone.ilike.%${safeQuery}%,name.ilike.%${safeQuery}%`
    );
  }

  const { data, count } = await queryBuilder;

  return (
    <AppShell
      navCounts={navCounts}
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
      <PatientsDirectoryClient
        initialPatients={(data ?? []) as Patient[]}
        totalCount={count ?? 0}
        page={currentPage}
        pageSize={PAGE_SIZE}
        initialQuery={q}
      />
    </AppShell>
  );
}
