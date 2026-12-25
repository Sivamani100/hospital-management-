import { Phone, Truck } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Supplier } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PharmacySuppliersPage() {
  const { staff, notices, navCounts } = await requireStaff(["pharmacist"]);
  const supabase = await createClient();
  const { data } = await supabase.from("suppliers").select("*").eq("is_active", true).order("name", { ascending: true });
  const suppliers = (data ?? []) as Supplier[];

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Pharmacy Suppliers">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {suppliers.map((s) => (
          <Card key={s.id}>
            <CardContent className="p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-brand-teal shrink-0" />
                  <h2 className="text-sm font-semibold">{s.name}</h2>
                </div>
                <Badge variant="default">Active</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{s.contact_person || "—"} · {s.address || "—"}</p>
              {s.gstin && <p className="font-mono text-[11px] text-muted-foreground">GSTIN: {s.gstin}</p>}
              {s.phone && (
                <a href={`tel:${s.phone}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-teal hover:underline tabular-nums">
                  <Phone className="h-3.5 w-3.5" /> {s.phone}
                </a>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
