import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintToolbar } from "@/components/print-toolbar";
import { formatDateTime, formatINRStrict, ROLE_LABELS } from "@/lib/utils";
import type { AuditLog, CashShift, StaffProfile } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PrintStaffActivityPage({
  params,
}: {
  params: Promise<{ staffId: string }>;
}) {
  const { staffId } = await params;
  const { staff, settings } = await requireStaff();

  // Strict authorization: staff may export ONLY their own full activity PDF; admin may export any staff member's.
  if (staff.role !== "admin" && staff.id !== staffId) {
    redirect("/errors/403");
  }

  const supabase = await createClient();
  const { data: targetData } = await supabase
    .from("staff_profiles")
    .select("*")
    .eq("id", staffId)
    .maybeSingle();

  if (!targetData) notFound();
  const target = targetData as StaffProfile;

  const [billsRes, paymentsRes, shiftsRes, auditRes] = await Promise.all([
    supabase
      .from("bills")
      .select("id, bill_number, bill_type, grand_total, payment_status, payment_method, created_at, patients(ref_no, name)")
      .eq("created_by", target.id)
      .order("created_at", { ascending: false })
      .limit(150),
    supabase
      .from("bill_payments")
      .select("id, amount, payment_method, is_refund, paid_at")
      .eq("collected_by", target.id)
      .order("paid_at", { ascending: false })
      .limit(150),
    supabase
      .from("cash_shifts")
      .select("*")
      .eq("staff_id", target.id)
      .order("opened_at", { ascending: false })
      .limit(40),
    supabase
      .from("audit_logs")
      .select("*")
      .eq("actor_id", target.id)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const bills = (billsRes.data ?? []) as unknown as {
    id: string;
    bill_number: string;
    bill_type: string;
    grand_total: number;
    payment_status: string;
    payment_method: string;
    created_at: string;
    patients: { ref_no: string; name: string } | null;
  }[];
  const payments = paymentsRes.data ?? [];
  const shifts = (shiftsRes.data ?? []) as CashShift[];
  const audits = (auditRes.data ?? []) as AuditLog[];

  const totalCollected = payments.reduce(
    (s, p) => s + (p.is_refund ? -Number(p.amount) : Number(p.amount)),
    0
  );

  const backHref = staff.role === "admin" ? "/admin/staff" : "/account";

  return (
    <div className="min-h-screen bg-[#f2f4f4] print:bg-white">
      <PrintToolbar
        title={`Staff Activity Report — ${target.full_name}`}
        backHref={backHref}
      />

      <div className="mx-auto my-5 max-w-[210mm] px-3 sm:px-4 print:my-0 print:px-0">
        <article className="print-surface flex min-h-[275mm] w-full flex-col justify-between border border-neutral-300 bg-white p-8 sm:p-[12mm] print:p-0 shadow-sm text-neutral-900">
          <div className="space-y-5">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#17504f] pb-3.5">
            <div className="flex items-center gap-3">
              <img src="/brand/logo-mark.png" alt="Swetha Hospitals" className="h-11 w-auto object-contain" />
              <div>
                <h1 className="text-lg font-bold text-[#17504f] leading-none">
                  <span className="text-[#e24b0e]">SWETHA</span> HOSPITALS
                </h1>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-700">
                  Staff Profile, Counter Shifts &amp; Action Log
                </p>
                <p className="text-[11px] text-neutral-600">{settings.address_line_1} · Ph: {settings.phone}</p>
              </div>
            </div>
            <div className="text-right text-xs tabular-nums">
              <p className="font-semibold text-neutral-900">{ROLE_LABELS[target.role]}</p>
              <p className="text-[11px] text-neutral-600">Status: {target.is_active ? "Active" : "Inactive"}</p>
              <p className="text-[11px] text-neutral-600">Printed: {formatDateTime(new Date().toISOString())}</p>
            </div>
          </header>

          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-b border-neutral-300 pb-3 text-xs">
            <div>
              <span className="text-neutral-500 block">Staff Name</span>
              <strong className="text-sm text-neutral-900">{target.full_name}</strong>
              <span className="block text-[11px] text-neutral-600">{target.email}</span>
            </div>
            <div>
              <span className="text-neutral-500 block">Phone</span>
              <strong className="font-mono tabular-nums text-neutral-900">{target.phone || "—"}</strong>
            </div>
            <div>
              <span className="text-neutral-500 block">Bills &amp; Payments</span>
              <strong className="text-sm text-neutral-900 tabular-nums">{formatINRStrict(totalCollected)}</strong>
              <span className="block text-[11px] text-neutral-600">{bills.length} bills · {payments.length} txns</span>
            </div>
            <div>
              <span className="text-neutral-500 block">Shifts &amp; Audit</span>
              <strong className="text-sm text-neutral-900 tabular-nums">{audits.length} events</strong>
              <span className="block text-[11px] text-neutral-600">{shifts.length} shifts</span>
            </div>
          </section>

          {shifts.length > 0 && (
            <section className="space-y-2 print-avoid-break">
              <h2 className="text-xs font-bold uppercase tracking-wide text-neutral-900 border-b border-neutral-400 pb-1">
                Counter Shifts ({shifts.length})
              </h2>
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-neutral-300 text-left text-neutral-600">
                    <th className="py-1">Dept</th>
                    <th className="py-1">Opened</th>
                    <th className="py-1">Closed</th>
                    <th className="py-1 text-right">Expected</th>
                    <th className="py-1 text-right">Counted</th>
                    <th className="py-1 text-right">Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 tabular-nums">
                  {shifts.map((s) => (
                    <tr key={s.id}>
                      <td className="py-1 uppercase">{s.department}</td>
                      <td className="py-1">{formatDateTime(s.opened_at)}</td>
                      <td className="py-1">{s.closed_at ? formatDateTime(s.closed_at) : "Open"}</td>
                      <td className="py-1 text-right">{s.expected_cash != null ? formatINRStrict(s.expected_cash) : "—"}</td>
                      <td className="py-1 text-right">{s.counted_cash != null ? formatINRStrict(s.counted_cash) : "—"}</td>
                      <td className="py-1 text-right font-semibold">{s.variance != null ? formatINRStrict(s.variance) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-neutral-900 border-b border-neutral-400 pb-1">
              Bills Created ({bills.length})
            </h2>
            {bills.length === 0 ? (
              <p className="text-xs text-neutral-500">No bills created by this staff account.</p>
            ) : (
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-neutral-300 text-left text-neutral-600">
                    <th className="py-1">Bill No</th>
                    <th className="py-1">Patient</th>
                    <th className="py-1">Dept</th>
                    <th className="py-1">Date</th>
                    <th className="py-1">Status</th>
                    <th className="py-1 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {bills.map((b) => (
                    <tr key={b.id}>
                      <td className="py-1 font-mono font-semibold">{b.bill_number}</td>
                      <td className="py-1">{b.patients ? `#${b.patients.ref_no} ${b.patients.name}` : "—"}</td>
                      <td className="py-1 uppercase">{b.bill_type}</td>
                      <td className="py-1 tabular-nums">{formatDateTime(b.created_at)}</td>
                      <td className="py-1 capitalize">{b.payment_status}</td>
                      <td className="py-1 text-right font-semibold tabular-nums">{formatINRStrict(b.grand_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-neutral-900 border-b border-neutral-400 pb-1">
              Audit Log ({audits.length})
            </h2>
            {audits.length === 0 ? (
              <p className="text-xs text-neutral-500">No audit actions recorded for this staff member.</p>
            ) : (
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-neutral-300 text-left text-neutral-600">
                    <th className="py-1 w-32">Time</th>
                    <th className="py-1 w-36">Action</th>
                    <th className="py-1">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {audits.map((a) => (
                    <tr key={a.id} className="print-avoid-break">
                      <td className="py-1.5 pr-2 text-neutral-600 tabular-nums align-top whitespace-nowrap">
                        {formatDateTime(a.created_at)}
                      </td>
                      <td className="py-1.5 pr-2 font-mono text-[10px] font-semibold text-neutral-800 align-top">
                        {a.action}
                      </td>
                      <td className="py-1.5 font-mono text-[10px] text-neutral-600 break-all align-top">
                        {a.entity_type} · {JSON.stringify(a.details)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          </div>

          <footer className="mt-6 border-t border-neutral-300 pt-3 flex items-center justify-between text-[10px] text-neutral-600">
            <span>{settings.hospital_name} Audit Export</span>
            <span>Printed by {staff.full_name}</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
