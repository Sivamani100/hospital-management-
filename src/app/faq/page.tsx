import { PublicChrome } from "@/components/public-chrome";
import { Card, CardContent } from "@/components/ui/card";

const FAQS = [
  { q: "How do I look up a returning patient?", a: "Enter the 6-digit reference number (e.g. 000101), phone number, or name inside the OP or Pharmacy search bar, or press Ctrl+K anywhere." },
  { q: "Can OP staff edit a doctor fee or lab test price?", a: "No. Fees and lab prices are pulled automatically from the hospital master catalog on the server so billing stays consistent." },
  { q: "How do I print only one specific lab report?", a: "Open the patient profile, click Lab Reports, and click 'Print This Report' on the specific report row you need." },
  { q: "Can OP staff upload or delete lab reports?", a: "No. Only Laboratory technicians and Administrators can upload report files. OP Reception has strictly view and print access." },
  { q: "What happens when an Admin voids a Pharmacy bill?", a: "Bills are never deleted. Voiding keeps the audit trail and automatically restores dispensed medicine stock." },
  { q: "How do I get a staff account?", a: "Hospital staff accounts are created and assigned roles by the Administrator. Public self-signup is disabled by default for patient data security." },
];

export default function FaqPage() {
  return (
    <PublicChrome>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-ink">Frequently Asked Questions</h1>
        <div className="space-y-3">
          {FAQS.map((f) => (
            <Card key={f.q}>
              <CardContent className="p-5 space-y-1.5">
                <h2 className="text-sm font-semibold text-foreground">{f.q}</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.a}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </PublicChrome>
  );
}
