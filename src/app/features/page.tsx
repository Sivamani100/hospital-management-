import { PublicChrome } from "@/components/public-chrome";
import { Card, CardContent } from "@/components/ui/card";

export default function FeaturesPage() {
  const sections = [
    { title: "Outpatient (OP) Desk", items: ["Sequential 6-digit Ref No (000101+)", "Daily doctor MR Number generation", "Automatic locked consultation fees", "Shortcut lab test search (CUE, CBC, RBS)", "Individual single-report printing", "Vitals, BMI, allergies & appointment booking"] },
    { title: "Laboratory Portal", items: ["Live Realtime queue from OP", "Sample collection timestamping", "Multi-photo, camera & PDF report uploads", "Critical value flagging back to OP", "Private encrypted Supabase Storage", "Test catalog & diagnostic panels"] },
    { title: "Pharmacy Portal", items: ["Patient Ref No lookup + Allergy alert banner", "Alphabetical prefix search (do → Dolo 650)", "GST-inclusive MRP calculation", "Expired batch dispensing block", "GRN stock receive & supplier tracking", "Full immutable stock movement ledger"] },
    { title: "Admin & Governance", items: ["Revenue vs Expenses P&L analytics", "Split payments, refunds & audit-safe voids", "Visual IP ward & bed matrix", "Discharge summaries (A4 printable)", "Staff shift cash reconciliation", "Role-based access & immutable audit logs"] },
  ];

  return (
    <PublicChrome>
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-ink">Departments &amp; System Features</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Built end-to-end with Next.js and Supabase for fast hospital counter operations.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {sections.map((s) => (
            <Card key={s.title}>
              <CardContent className="p-5 space-y-3">
                <h2 className="text-base font-semibold text-brand-teal">{s.title}</h2>
                <ul className="space-y-1.5 text-xs text-brand-graphite">
                  {s.items.map((it) => (
                    <li key={it} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand-orange shrink-0" />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </PublicChrome>
  );
}
