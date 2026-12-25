import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { LabOrderDetailClient } from "@/components/lab/lab-order-detail-client";
import type { LabOrderWithDetails, LabReport } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function LabOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const { staff, notices, navCounts } = await requireStaff(["lab_tech"]);
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("lab_orders")
    .select(
      "*, patients(id, ref_no, name, age, gender, phone), lab_order_items(*), lab_reports(*), bills(id, bill_number, grand_total, payment_status, payment_method)"
    )
    .eq("id", orderId)
    .maybeSingle();

  if (!order) notFound();

  const typedOrder = order as unknown as LabOrderWithDetails;
  const rawReports = [...((typedOrder.lab_reports ?? []) as LabReport[])].sort((a, b) =>
    a.report_date < b.report_date ? 1 : -1
  );

  const signedMap = new Map<string, string>();
  const paths = rawReports
    .map((r) => r.file_path)
    .filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from("lab-reports")
      .createSignedUrls(paths, 3600);
    for (const item of signedList ?? []) {
      if (item.path && item.signedUrl) {
        signedMap.set(item.path, item.signedUrl);
      }
    }
  }

  const reportsWithUrls = rawReports.map((r) => ({
    ...r,
    signed_url: r.file_path ? signedMap.get(r.file_path) ?? null : null,
  }));

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title={`Lab Order ${typedOrder.order_number}`}
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/lab">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Queue
          </Link>
        </Button>
      }
    >
      <LabOrderDetailClient order={typedOrder} reports={reportsWithUrls} />
    </AppShell>
  );
}
