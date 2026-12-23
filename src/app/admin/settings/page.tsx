import { requireStaff } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { FEATURE_FLAGS } from "@/config/feature-flags";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminSettingsFlagsPage() {
  const { staff, settings, notices } = await requireStaff(["admin"]);

  return (
    <AppShell staff={staff} notices={notices} title="Feature Flags & App Settings">
      <div className="space-y-5 max-w-3xl">
        <Card>
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle>Active Hospital Configuration</CardTitle>
          </CardHeader>
          <CardContent className="p-5 grid gap-3 sm:grid-cols-2 text-xs">
            <div><span className="text-muted-foreground">Hospital Name:</span> <strong className="ml-1">{settings.hospital_name}</strong></div>
            <div><span className="text-muted-foreground">Default Bill Roll:</span> <strong className="ml-1 uppercase">{settings.default_bill_format}</strong></div>
            <div><span className="text-muted-foreground">Phone:</span> <strong className="ml-1 tabular-nums">{settings.phone}</strong></div>
            <div><span className="text-muted-foreground">Email:</span> <strong className="ml-1">{settings.email}</strong></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle>Feature Switches Registry</CardTitle>
            <p className="text-xs text-muted-foreground">
              Defined in <code className="font-mono">src/config/feature-flags.ts</code>. Apply migration <code className="font-mono">0006</code> to persist live runtime toggles in Postgres.
            </p>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {FEATURE_FLAGS.map((f) => (
                <li key={f.key} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div>
                    <p className="text-sm font-medium">{f.label}</p>
                    <p className="text-xs text-muted-foreground">{f.description}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{f.key}</p>
                  </div>
                  <Badge variant={f.defaultEnabled ? "default" : "outline"}>
                    {f.defaultEnabled ? "Default On" : "Default Off"}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
