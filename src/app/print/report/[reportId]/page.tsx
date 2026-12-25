import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  PrintReportClient,
  type ReportSheetItem,
} from "@/components/print-report-client";
import type { LabOrderItem, LabReport, Patient } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PrintReportPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;
  const { staff, settings } = await requireStaff(["op_staff", "lab_tech", "admin", "doctor"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("lab_reports")
    .select("*, patients(*)")
    .eq("id", reportId)
    .maybeSingle();

  if (!data) notFound();

  const report = data as unknown as LabReport & { patients: Patient };

  // Load sibling reports & full order details so user can view/download full order report sheet
  const [orderRes, siblingsRes] = await Promise.all([
    supabase
      .from("lab_orders")
      .select("order_number, status, clinical_notes, sample_collected_at, completed_at, lab_order_items(*)")
      .eq("id", report.lab_order_id)
      .maybeSingle(),
    supabase
      .from("lab_reports")
      .select("*")
      .eq("lab_order_id", report.lab_order_id)
      .order("report_date", { ascending: true }),
  ]);

  const rawSiblings = ((siblingsRes.data ?? []) as LabReport[]);
  const reportsToSign = rawSiblings.length > 0 ? rawSiblings : [report];

  const signedMap = new Map<string, string>();
  const signablePaths = reportsToSign
    .map((r) => r.file_path)
    .filter((p): p is string => Boolean(p));
  if (signablePaths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from("lab-reports")
      .createSignedUrls(signablePaths, 3600);
    for (const s of signedList ?? []) {
      if (s.path && s.signedUrl) signedMap.set(s.path, s.signedUrl);
    }
  }

  const allOrderReports: ReportSheetItem[] = reportsToSign.map((r) => ({
    ...r,
    signed_url: r.file_path ? signedMap.get(r.file_path) ?? null : null,
  }));
  const primaryReport =
    allOrderReports.find((r) => r.id === report.id) ?? allOrderReports[0];

  const orderData = orderRes.data as unknown as {
    order_number: string;
    status: string;
    clinical_notes: string | null;
    sample_collected_at: string | null;
    completed_at: string | null;
    lab_order_items: LabOrderItem[];
  } | null;

  const backHref =
    staff.role === "lab_tech"
      ? `/lab/orders/${report.lab_order_id}`
      : staff.role === "admin"
        ? `/admin/patients/${report.patients.ref_no}`
        : `/op/patient/${report.patients.ref_no}`;

  return (
    <PrintReportClient
      primaryReport={primaryReport}
      allOrderReports={allOrderReports}
      orderMeta={
        orderData
          ? {
              order_number: orderData.order_number,
              status: orderData.status,
              clinical_notes: orderData.clinical_notes,
              sample_collected_at: orderData.sample_collected_at,
              completed_at: orderData.completed_at,
            }
          : null
      }
      orderItems={orderData?.lab_order_items ?? []}
      patient={report.patients}
      settings={settings}
      backHref={backHref}
    />
  );
}
