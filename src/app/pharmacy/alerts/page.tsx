import Link from "next/link";
import { AlertTriangle, PackagePlus } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isExpired, isExpiringSoon } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { Medicine } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PharmacyAlertsPage() {
  const { staff, notices, navCounts } = await requireStaff(["pharmacist"]);
  const supabase = await createClient();

  const { data } = await supabase.from("medicines").select("*").eq("is_active", true).order("stock_qty", { ascending: true });
  const meds = (data ?? []) as Medicine[];

  const expired = meds.filter((m) => isExpired(m.expiry_date));
  const expiring = meds.filter((m) => isExpiringSoon(m.expiry_date, 90));
  const low = meds.filter((m) => m.stock_qty <= m.reorder_level);

  const sections = [
    { title: "Expired Batches (Blocked from Dispensing)", items: expired, tone: "destructive" as const },
    { title: "Expiring Within 90 Days", items: expiring, tone: "orange" as const },
    { title: "Low Stock (At or Below Reorder Level)", items: low, tone: "orange" as const },
  ];

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="Expiry & Low Stock Alerts"
      actions={
        <Button asChild size="sm">
          <Link href="/pharmacy/inventory"><PackagePlus className="h-3.5 w-3.5" /> Open Stock &amp; GRN</Link>
        </Button>
      }
    >
      <div className="space-y-5">
        {sections.map((sec) => (
          <Card key={sec.title}>
            <CardHeader className="pb-2 border-b border-border flex flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-brand-orange" />
                {sec.title}
              </CardTitle>
              <Badge variant={sec.items.length > 0 ? sec.tone : "outline"}>{sec.items.length}</Badge>
            </CardHeader>
            <CardContent className="p-4">
              {sec.items.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3">All clear — zero items flagged here.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {sec.items.map((m) => (
                    <div key={m.id} className="rounded-md border border-border bg-muted/25 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">{m.name} ({m.form})</span>
                        <span className="font-mono font-bold text-brand-orange tabular-nums">{m.stock_qty} left</span>
                      </div>
                      <p className="text-muted-foreground">Batch: {m.batch_no || "—"} · Exp: {m.expiry_date ? formatDate(m.expiry_date) : "—"}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
