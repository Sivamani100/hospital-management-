import { createClient } from "@/lib/supabase/server";
import { isExpired, isExpiringSoon } from "@/lib/constants";
import type { Notice } from "@/types/hospital";
import type { StaffRole } from "@/lib/utils";
import { getISTDateStr } from "@/lib/utils";

export type AlertCategory = "critical" | "stock" | "operations" | "notice";
export type AlertSeverity = "critical" | "warning" | "info";

export interface OperationalAlert {
  id: string;
  category: AlertCategory;
  severity: AlertSeverity;
  title: string;
  description: string;
  timestamp: string;
  href?: string;
  ctaLabel?: string;
  badge: string;
}

/**
 * Centralized role-scoped live Operational Alerts engine.
 * Reused across /notifications and cron/digest checks without any hardcoded fake data.
 * Every action href respects strict role separation (zero cross-role 403 links).
 */
export async function getOperationalAlertsForStaff(
  role: StaffRole,
  notices: Notice[]
): Promise<OperationalAlert[]> {
  const supabase = await createClient();
  const alerts: OperationalAlert[] = [];
  const twoHoursAgoIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const todayStr = getISTDateStr();

  const tasks: Promise<void>[] = [];

  // 1. Notices / Bulletins (all roles see their targeted notices)
  for (const n of notices) {
    alerts.push({
      id: `notice-${n.id}`,
      category: "notice",
      severity: n.priority === "urgent" ? "warning" : "info",
      title: n.title,
      description: n.body || "Hospital staff bulletin.",
      timestamp: n.created_at,
      href: "/messages",
      ctaLabel: "Open Bulletin",
      badge: n.priority === "urgent" ? "Urgent Notice" : "Notice",
    });
  }

  // 2. Critical Lab Reports (admin, op_staff, lab_tech, doctor)
  if (role === "admin" || role === "op_staff" || role === "lab_tech" || role === "doctor") {
    tasks.push(
      (async () => {
        const { data } = await supabase
          .from("lab_reports")
          .select("id, lab_order_id, title, report_date, patients(ref_no, name)")
          .eq("is_critical", true)
          .order("report_date", { ascending: false })
          .limit(20);
        const rows = (data ?? []) as unknown as {
          id: string;
          lab_order_id: string;
          title: string;
          report_date: string;
          patients: { ref_no: string; name: string } | null;
        }[];
        for (const r of rows) {
          alerts.push({
            id: `crit-${r.id}`,
            category: "critical",
            severity: "critical",
            title: `Critical Lab Value: ${r.title}`,
            description: r.patients ? `Patient #${r.patients.ref_no} (${r.patients.name})` : "Diagnostic result flagged critical.",
            timestamp: r.report_date,
            href: `/print/report/${r.id}`,
            ctaLabel: "View Report",
            badge: "Critical Lab",
          });
        }
      })()
    );
  }

  // 3. Overdue Pending Lab Orders (>2 hours) (lab_tech, admin)
  if (role === "lab_tech" || role === "admin") {
    tasks.push(
      (async () => {
        const { data } = await supabase
          .from("lab_orders")
          .select("id, order_number, status, created_at, patients(ref_no, name)")
          .in("status", ["sent", "in_progress"])
          .lte("created_at", twoHoursAgoIso)
          .order("created_at", { ascending: true })
          .limit(20);
        const rows = (data ?? []) as unknown as {
          id: string;
          order_number: string;
          status: string;
          created_at: string;
          patients: { ref_no: string; name: string } | null;
        }[];
        for (const o of rows) {
          const hrs = Math.max(2, Math.floor((Date.now() - new Date(o.created_at).getTime()) / 3_600_000));
          alerts.push({
            id: `lab-overdue-${o.id}`,
            category: "operations",
            severity: hrs >= 6 ? "critical" : "warning",
            title: `Overdue Lab Order ${o.order_number} (${hrs}h pending)`,
            description: o.patients ? `#${o.patients.ref_no} ${o.patients.name} — status: ${o.status.replace("_", " ")}` : "Awaiting processing",
            timestamp: o.created_at,
            href: role === "lab_tech" ? `/lab/orders/${o.id}` : o.patients ? `/admin/patients/${o.patients.ref_no}` : "/admin/patients",
            ctaLabel: role === "lab_tech" ? "Process Order" : "Inspect Chart",
            badge: "Lab TAT",
          });
        }
      })()
    );
  }

  // 4. Pharmacy Expired / Near-Expiry / Low Stock (pharmacist, admin)
  if (role === "pharmacist" || role === "admin") {
    tasks.push(
      (async () => {
        const { data } = await supabase
          .from("medicines")
          .select("id, name, form, batch_no, stock_qty, reorder_level, expiry_date, updated_at")
          .eq("is_active", true)
          .order("stock_qty", { ascending: true })
          .limit(200);
        for (const m of data ?? []) {
          if (isExpired(m.expiry_date)) {
            alerts.push({
              id: `med-exp-${m.id}`,
              category: "stock",
              severity: "critical",
              title: `Expired Batch: ${m.name} (${m.form})`,
              description: `Batch ${m.batch_no || "—"} expired on ${m.expiry_date}. Block dispensing immediately.`,
              timestamp: m.updated_at,
              href: role === "pharmacist" ? "/pharmacy/alerts" : "/admin/manage",
              ctaLabel: role === "pharmacist" ? "Review Batch" : "Catalog",
              badge: "Expired",
            });
          } else if (isExpiringSoon(m.expiry_date, 60)) {
            alerts.push({
              id: `med-soon-${m.id}`,
              category: "stock",
              severity: "warning",
              title: `Expiring Soon: ${m.name} (${m.form})`,
              description: `Batch ${m.batch_no || "—"} expires ${m.expiry_date} · ${m.stock_qty} units remaining.`,
              timestamp: m.updated_at,
              href: role === "pharmacist" ? "/pharmacy/alerts" : "/admin/manage",
              ctaLabel: role === "pharmacist" ? "View Alerts" : "Catalog",
              badge: "Expiry ≤60d",
            });
          }
          if (m.stock_qty <= m.reorder_level) {
            alerts.push({
              id: `med-low-${m.id}`,
              category: "stock",
              severity: m.stock_qty === 0 ? "critical" : "warning",
              title: m.stock_qty === 0 ? `Out of Stock: ${m.name} (${m.form})` : `Low Stock: ${m.name} (${m.form})`,
              description: `${m.stock_qty} left (reorder level: ${m.reorder_level}).`,
              timestamp: m.updated_at,
              href: role === "pharmacist" ? "/pharmacy/reorder" : "/admin/manage",
              ctaLabel: role === "pharmacist" ? "Reorder Sheet" : "Catalog",
              badge: m.stock_qty === 0 ? "Out of Stock" : "Low Stock",
            });
          }
        }
      })()
    );
  }

  // 5. OP Desk: Today's scheduled appointments + newly completed lab reports
  if (role === "op_staff") {
    tasks.push(
      (async () => {
        const [{ data: appts }, { data: recentDone }] = await Promise.all([
          supabase
            .from("appointments")
            .select("id, walk_in_name, scheduled_time, status, doctors(name), patients(name)")
            .eq("scheduled_date", todayStr)
            .eq("status", "scheduled")
            .order("scheduled_time", { ascending: true })
            .limit(12),
          supabase
            .from("lab_orders")
            .select("id, order_number, completed_at, patients(ref_no, name)")
            .eq("status", "completed")
            .gte("completed_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
            .order("completed_at", { ascending: false })
            .limit(10),
        ]);

        for (const a of (appts ?? []) as unknown as {
          id: string;
          walk_in_name: string;
          scheduled_time: string;
          doctors: { name: string } | null;
          patients: { name: string } | null;
        }[]) {
          const displayName = a.patients?.name || a.walk_in_name || "Patient";
          alerts.push({
            id: `appt-${a.id}`,
            category: "operations",
            severity: "info",
            title: `Appointment Due: ${displayName} (${String(a.scheduled_time).slice(0, 5)})`,
            description: a.doctors ? `Booked with ${a.doctors.name}` : "Scheduled for today",
            timestamp: new Date().toISOString(),
            href: "/op/appointments",
            ctaLabel: "Check In",
            badge: "Appointment",
          });
        }
        for (const o of (recentDone ?? []) as unknown as {
          id: string;
          order_number: string;
          completed_at: string;
          patients: { ref_no: string; name: string } | null;
        }[]) {
          alerts.push({
            id: `ready-${o.id}`,
            category: "operations",
            severity: "info",
            title: `Lab Reports Ready: ${o.patients?.name ?? o.order_number}`,
            description: o.patients ? `Ref #${o.patients.ref_no} — ready to print for consultation.` : o.order_number,
            timestamp: o.completed_at,
            href: o.patients ? `/op/patient/${o.patients.ref_no}` : "/op",
            ctaLabel: "Open Profile",
            badge: "Report Ready",
          });
        }
      })()
    );
  }

  // 6. Admin governance alerts: pending bills & shift variances
  if (role === "admin") {
    tasks.push(
      (async () => {
        const [{ data: pending }, { data: variances }] = await Promise.all([
          supabase
            .from("bills")
            .select("id, bill_number, bill_type, grand_total, created_at, patients(ref_no, name)")
            .eq("payment_status", "pending")
            .order("created_at", { ascending: false })
            .limit(10),
          supabase
            .from("cash_shifts")
            .select("id, department, variance, closed_at, staff_profiles(full_name)")
            .eq("status", "closed")
            .neq("variance", 0)
            .order("closed_at", { ascending: false })
            .limit(10),
        ]);

        for (const b of (pending ?? []) as unknown as {
          id: string;
          bill_number: string;
          bill_type: string;
          grand_total: number;
          created_at: string;
          patients: { ref_no: string; name: string } | null;
        }[]) {
          alerts.push({
            id: `bill-pend-${b.id}`,
            category: "operations",
            severity: "warning",
            title: `Pending Payment: ${b.bill_number} (₹${Number(b.grand_total).toFixed(2)})`,
            description: b.patients ? `${b.bill_type.toUpperCase()} · #${b.patients.ref_no} ${b.patients.name}` : b.bill_type.toUpperCase(),
            timestamp: b.created_at,
            href: "/admin/approvals",
            ctaLabel: "Review & Collect",
            badge: "Pending Bill",
          });
        }

        for (const s of (variances ?? []) as unknown as {
          id: string;
          department: string;
          variance: number;
          closed_at: string;
          staff_profiles: { full_name: string } | null;
        }[]) {
          alerts.push({
            id: `shift-var-${s.id}`,
            category: "operations",
            severity: "warning",
            title: `Cash Shift Variance (${s.department.toUpperCase()}): ₹${Number(s.variance).toFixed(2)}`,
            description: `Closed by ${s.staff_profiles?.full_name ?? "Counter Staff"}`,
            timestamp: s.closed_at,
            href: "/admin/shifts",
            ctaLabel: "Inspect Shift",
            badge: "Variance",
          });
        }
      })()
    );
  }

  await Promise.all(tasks);

  const severityRank: Record<AlertSeverity, number> = {
    critical: 0,
    warning: 1,
    info: 2,
  };
  return alerts.sort((a, b) => {
    const diff = severityRank[a.severity] - severityRank[b.severity];
    if (diff !== 0) return diff;
    return b.timestamp.localeCompare(a.timestamp);
  });
}
