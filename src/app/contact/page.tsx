import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { PublicChrome } from "@/components/public-chrome";
import { Card, CardContent } from "@/components/ui/card";

export default function ContactPage() {
  return (
    <PublicChrome>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-ink">Contact Swetha Hospitals</h1>
        <p className="text-sm text-muted-foreground">
          Update exact branch address and phone numbers anytime inside Admin → Master Catalog → Settings.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { icon: Phone, label: "Reception & Emergency", value: "+91 90000 00000 (24/7)" },
            { icon: Mail, label: "Email", value: "contact@swethahospitals.com" },
            { icon: MapPin, label: "Address", value: "Main Road, Near Bus Stand — Update in Admin Settings" },
            { icon: Clock, label: "OP Timings", value: "Mon–Sat: 9:30 AM – 1:30 PM & 5:30 PM – 8:30 PM" },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <Card key={c.label}>
                <CardContent className="flex items-start gap-3 p-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-teal-soft text-brand-teal">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">{c.label}</p>
                    <p className="mt-0.5 text-sm font-medium text-foreground">{c.value}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </PublicChrome>
  );
}
