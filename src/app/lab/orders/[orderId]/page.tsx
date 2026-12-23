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
  const { staff, notices } = await requireStaff(["lab_tech", "admin"]);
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
  const rawReports = (typedOrder.lab_reports ?? []) as LabReport[];

  const reportsWithUrls = await Promise.all(
    rawReports
      .sort((a, b) => (a.report_date < b.report_date ? 1 : -1))
      .map(async (r) => {
        const { data: signed } = await supabase.storage
          .from("lab-reports")
          .createSignedUrl(r.file_path, 3600);
        return { ...r, signed_url: signed?.signedUrl ?? null };
      })
  );

  return (
    <AppShell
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
