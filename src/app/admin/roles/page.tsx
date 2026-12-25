import { Check, Minus } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import {
  PERMISSION_MODULES,
  ROLE_PERMISSIONS,
  type AppRole,
  type PermissionKey,
} from "@/config/permissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROLE_LABELS } from "@/lib/utils";

const ROLES: AppRole[] = ["admin", "op_staff", "lab_tech", "pharmacist"];

export const dynamic = "force-dynamic";

export default async function AdminRolesPage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Roles & Permissions Matrix">
      <div className="space-y-5">
        <Card>
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Centralized permission map from <code className="font-mono text-foreground">src/config/permissions.ts</code> mirrored by Supabase Row Level Security. Apply migration <code className="font-mono text-foreground">0006</code> to unlock custom editable roles.
            </span>
            <Badge variant="default">38 Permission Keys</Badge>
          </CardContent>
        </Card>

        {PERMISSION_MODULES.map((mod) => (
          <Card key={mod.key} className="overflow-hidden">
            <CardHeader className="pb-2 border-b border-border">
              <CardTitle>{mod.key}</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Permission</TableHead>
                  {ROLES.map((r) => (
                    <TableHead key={r} className="text-center">{ROLE_LABELS[r]}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {mod.permissions.map((perm) => (
                  <TableRow key={perm}>
                    <TableCell className="font-mono text-xs">{perm}</TableCell>
                    {ROLES.map((r) => {
                      const allowed = ROLE_PERMISSIONS[r].includes(perm as PermissionKey);
                      return (
                        <TableCell key={r} className="text-center">
                          {allowed ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-teal-soft text-brand-teal">
                              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                            </span>
                          ) : (
                            <Minus className="mx-auto h-3.5 w-3.5 text-muted-foreground/40" />
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
