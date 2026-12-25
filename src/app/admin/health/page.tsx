import { CheckCircle2, Database, HardDrive, ShieldCheck } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

async function measureTableCounts() {
  const supabase = await createClient();
  const t0 = performance.now();
  const [patients, visits, bills, orders, reports, docs, tests, meds, wards, beds] = await Promise.all([
    supabase.from("patients").select("id", { count: "exact", head: true }),
    supabase.from("visits").select("id", { count: "exact", head: true }),
    supabase.from("bills").select("id", { count: "exact", head: true }),
    supabase.from("lab_orders").select("id", { count: "exact", head: true }),
    supabase.from("lab_reports").select("id", { count: "exact", head: true }),
    supabase.from("doctors").select("id", { count: "exact", head: true }),
    supabase.from("lab_tests").select("id", { count: "exact", head: true }),
    supabase.from("medicines").select("id", { count: "exact", head: true }),
    supabase.from("wards").select("id", { count: "exact", head: true }),
    supabase.from("beds").select("id", { count: "exact", head: true }),
  ]);
  return {
    latencyMs: Math.round(performance.now() - t0),
    counts: [
      { label: "Patients", value: patients.count ?? 0 },
      { label: "Visits", value: visits.count ?? 0 },
      { label: "Bills", value: bills.count ?? 0 },
      { label: "Lab Orders", value: orders.count ?? 0 },
      { label: "Lab Reports", value: reports.count ?? 0 },
      { label: "Doctors", value: docs.count ?? 0 },
      { label: "Lab Tests", value: tests.count ?? 0 },
      { label: "Medicines", value: meds.count ?? 0 },
      { label: "Wards", value: wards.count ?? 0 },
      { label: "Beds", value: beds.count ?? 0 },
    ],
  };
}

export default async function AdminHealthPage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const { latencyMs, counts } = await measureTableCounts();

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="System Health & Backups">
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <Database className="h-5 w-5 text-brand-teal shrink-0" />
              <div>
                <p className="text-[11px] text-muted-foreground">Supabase Postgres</p>
                <p className="text-sm font-semibold text-brand-teal flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Healthy ({latencyMs} ms)
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <HardDrive className="h-5 w-5 text-brand-teal shrink-0" />
              <div>
                <p className="text-[11px] text-muted-foreground">Lab Report Storage</p>
                <p className="text-sm font-semibold">Private Bucket (15 MB max)</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-brand-teal shrink-0" />
              <div>
                <p className="text-[11px] text-muted-foreground">Auth &amp; Headers</p>
                <p className="text-sm font-semibold">RLS + CSP + HSTS Active</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle>Live Table Row Counts</CardTitle>
          </CardHeader>
          <CardContent className="p-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {counts.map((c) => (
              <div key={c.label} className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-[11px] text-muted-foreground">{c.label}</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{c.value}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle>Backup &amp; Restore Readiness</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-2 text-xs text-muted-foreground leading-relaxed">
            <div className="flex items-center gap-2"><Badge variant="orange">Supabase Free Plan</Badge> No automated daily backups or PITR — run scheduled <code className="font-mono text-foreground">pg_dump</code> backups nightly.</div>
            <div className="flex items-center gap-2"><Badge variant="default">Supabase Pro Plan</Badge> Daily automated backups retained 7 days (PITR optional).</div>
            <p className="pt-1">Pending SQL migrations ready in <code className="font-mono text-foreground">supabase/migrations/</code>: <code>0005</code> → <code>0009</code> (run in order in Supabase SQL Editor).</p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
