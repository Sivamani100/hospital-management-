import Link from "next/link";
import { Search } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefNoPill } from "@/components/status-badge";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function GlobalSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const term = q.trim().replace(/[,()%_]/g, "");
  const { staff, notices, navCounts } = await requireStaff();
  const supabase = await createClient();

  const [patientsRes, billsRes, testsRes] = term
    ? await Promise.all([
        staff.role === "lab_tech"
          ? Promise.resolve({ data: [] })
          : supabase.from("patients").select("id, ref_no, name, phone, age, gender").or(`ref_no.ilike.%${term}%,name.ilike.%${term}%,phone.ilike.%${term}%`).limit(12),
        staff.role === "lab_tech"
          ? Promise.resolve({ data: [] })
          : supabase.from("bills").select("id, bill_number, bill_type, grand_total").ilike("bill_number", `%${term}%`).limit(12),
        staff.role === "pharmacist"
          ? Promise.resolve({ data: [] })
          : supabase.rpc("search_lab_tests", { p_query: term }),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  const patientHref = (refNo: string) =>
    staff.role === "admin"
      ? `/admin/patients/${refNo}`
      : staff.role === "pharmacist"
        ? `/pharmacy?ref=${refNo}`
        : `/op/patient/${refNo}`;

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Global Search">
      <div className="space-y-5 max-w-4xl">
        <form action="/search" method="get" className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              defaultValue={q}
              placeholder={
                staff.role === "lab_tech"
                  ? "Search lab tests (e.g. CUE, CBC, RBS, LFT)..."
                  : staff.role === "pharmacist"
                    ? "Search patients (000101) or bills (PHM-2026)..."
                    : "Search patients (000101), bills (OP-2026), or tests (CUE)..."
              }
              className="pl-9 h-10 bg-card"
              autoFocus
            />
          </div>
          <Button type="submit">Search</Button>
        </form>

        {term && (
          <div className="grid gap-4 md:grid-cols-2">
            {staff.role !== "lab_tech" && (
            <Card>
              <CardHeader className="pb-2 border-b border-border">
                <CardTitle>Patients ({(patientsRes.data ?? []).length})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {(patientsRes.data ?? []).length === 0 ? (
                  <p className="p-4 text-xs text-muted-foreground">No matching patients.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {(patientsRes.data ?? []).map((p) => (
                      <li key={p.id}>
                        <Link href={patientHref(p.ref_no)} className="flex items-center justify-between px-4 py-3 hover:bg-muted/50">
                          <div className="flex items-center gap-2">
                            <RefNoPill refNo={p.ref_no} />
                            <span className="text-sm font-medium">{p.name}</span>
                          </div>
                          <span className="text-xs text-muted-foreground tabular-nums">{p.phone}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
            )}

            <div className="space-y-4">
              {staff.role !== "lab_tech" && (
              <Card>
                <CardHeader className="pb-2 border-b border-border">
                  <CardTitle>Bills ({(billsRes.data ?? []).length})</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {(billsRes.data ?? []).length === 0 ? (
                    <p className="p-4 text-xs text-muted-foreground">No matching bills.</p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {(billsRes.data ?? []).map((b) => (
                        <li key={b.id}>
                          <Link href={`/print/bill/${b.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-muted/50 text-xs">
                            <span className="font-mono font-semibold">{b.bill_number}</span>
                            <span className="font-semibold tabular-nums">{formatINR(b.grand_total)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
              )}

              {staff.role !== "pharmacist" && (
              <Card>
                <CardHeader className="pb-2 border-b border-border">
                  <CardTitle>Lab Tests ({(testsRes.data ?? []).length})</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {(testsRes.data ?? []).length === 0 ? (
                    <p className="p-4 text-xs text-muted-foreground">No matching lab tests.</p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {(testsRes.data ?? []).slice(0, 6).map((t) => (
                        <li key={t.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="font-mono">{t.short_code}</Badge>
                            <span className="truncate">{t.full_name}</span>
                          </div>
                          <span className="font-semibold tabular-nums">{formatINR(t.price)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
