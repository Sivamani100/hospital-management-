import { PublicChrome } from "@/components/public-chrome";
import { Card, CardContent } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <PublicChrome>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-ink">About Swetha Hospitals</h1>
        <p className="text-sm text-brand-graphite leading-relaxed">
          Swetha Hospitals — <em>A Better Place To Get Better</em> — provides accessible outpatient consultations, in-house diagnostic laboratories, inpatient wards, and a full-service pharmacy connected by a single digital patient record.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { title: "Patient-First Flow", body: "One permanent 6-digit reference number links every visit, receipt, and lab report across years." },
            { title: "Transparent Billing", body: "Consultation fees, lab test charges, and medicine MRPs are standardized in the hospital catalog." },
            { title: "Private & Secure", body: "Diagnostic reports are stored privately with role-restricted access and expiring print links." },
          ].map((c) => (
            <Card key={c.title}>
              <CardContent className="p-5 space-y-1.5">
                <h2 className="text-sm font-semibold">{c.title}</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">{c.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </PublicChrome>
  );
}
