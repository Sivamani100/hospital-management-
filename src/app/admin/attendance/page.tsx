import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { subDays } from "date-fns";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  AdminAttendanceClient,
  type AttendanceRow,
  type DeptOption,
  type HolidayRow,
  type LeaveRow,
  type RosterRow,
} from "@/components/admin/admin-attendance-client";
import { getISTDateStr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAttendancePage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const todayStr = getISTDateStr();
  const todayBase = new Date(`${todayStr}T12:00:00+05:30`);
  const windowStart = getISTDateStr(subDays(todayBase, 35));

  const [rosterRes, attRes, leavesRes, holRes, deptRes] = await Promise.all([
    supabase
      .from("hospital_staff_roster")
      .select("*, departments(id, name, code)")
      .order("employee_code", { ascending: true }),
    supabase
      .from("staff_attendance")
      .select("*")
      .gte("attendance_date", windowStart)
      .order("attendance_date", { ascending: false })
      .limit(2000),
    supabase
      .from("staff_leaves")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("hospital_holidays")
      .select("*")
      .order("holiday_date", { ascending: true }),
    supabase
      .from("departments")
      .select("id, name, code")
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("name", { ascending: true }),
  ]);

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="Staff Roster, Attendance & Leaves"
      actions={
        <Button asChild size="sm" variant="outline">
          <Link href="/admin/staff">
            <ShieldCheck className="h-3.5 w-3.5" />
            Portal Accounts
          </Link>
        </Button>
      }
    >
      <AdminAttendanceClient
        roster={(rosterRes.data ?? []) as unknown as RosterRow[]}
        attendance={(attRes.data ?? []) as AttendanceRow[]}
        leaves={(leavesRes.data ?? []) as LeaveRow[]}
        holidays={(holRes.data ?? []) as HolidayRow[]}
        departments={(deptRes.data ?? []) as DeptOption[]}
        todayStr={todayStr}
      />
    </AppShell>
  );
}
