import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintBillClient } from "@/components/print-bill-client";
import type { BillWithItems } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PrintBillPage({
  params,
}: {
  params: Promise<{ billId: string }>;
}) {
  const { billId } = await params;
  const { staff, settings } = await requireStaff();
  const supabase = await createClient();

  const { data } = await supabase
    .from("bills")
    .select("*, patients(id, ref_no, name, age, gender, phone), bill_items(*)")
    .eq("id", billId)
    .maybeSingle();

  if (!data) notFound();

  const bill = data as unknown as BillWithItems;
  const backHref =
    staff.role === "admin"
      ? "/admin/patients"
      : staff.role === "pharmacist"
        ? "/pharmacy"
        : staff.role === "lab_tech"
          ? "/lab"
          : bill.patients
            ? `/op/patient/${bill.patients.ref_no}`
            : "/op";

  return <PrintBillClient bill={bill} settings={settings} backHref={backHref} />;
}
