import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatINR } from "@/lib/utils";
import type { LabPackage, LabTest } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function LabCatalogPage() {
  const { staff, notices, navCounts } = await requireStaff(["lab_tech"]);
  const supabase = await createClient();

  const [testsRes, pkgsRes] = await Promise.all([
    supabase.from("lab_tests").select("*").eq("is_active", true).order("short_code", { ascending: true }),
    supabase.from("lab_packages").select("*, lab_package_items(lab_tests(short_code))").eq("is_active", true).order("code", { ascending: true }),
  ]);

  const tests = (testsRes.data ?? []) as LabTest[];
  const packages = (pkgsRes.data ?? []) as unknown as (LabPackage & {
    lab_package_items: { lab_tests: { short_code: string } | null }[];
  })[];

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Test Catalog & Panels">
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {packages.map((p) => (
            <Card key={p.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="orange" className="font-mono font-semibold">{p.code}</Badge>
                  <span className="text-sm font-semibold text-brand-teal tabular-nums">
                    {formatINR(p.bundle_price)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-foreground">{p.name}</p>
                <p className="text-[11px] text-muted-foreground leading-snug">{p.description}</p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {p.lab_package_items.map((it, idx) =>
                    it.lab_tests ? (
                      <Badge key={idx} variant="outline" className="font-mono text-[10px]">
                        {it.lab_tests.short_code}
                      </Badge>
                    ) : null
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="overflow-hidden">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>All Active Lab Tests ({tests.length})</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shortcut</TableHead>
                <TableHead>Full Name</TableHead>
                <TableHead className="hidden sm:table-cell">Category</TableHead>
                <TableHead className="hidden md:table-cell">Sample Type</TableHead>
                <TableHead className="text-right">Fee</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tests.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <Badge variant="outline" className="font-mono font-semibold">{t.short_code}</Badge>
                  </TableCell>
                  <TableCell className="font-medium text-sm">{t.full_name}</TableCell>
                  <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">{t.category}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{t.sample_type}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatINR(t.price)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </AppShell>
  );
}
