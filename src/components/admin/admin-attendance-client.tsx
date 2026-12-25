"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  BarChart3,
  Calendar,
  CalendarCheck2,
  CalendarOff,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  FileSpreadsheet,
  Loader2,
  Mail,
  MoreHorizontal,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { downloadCsv } from "@/lib/csv";
import { cn, formatDate, formatINR } from "@/lib/utils";
import type { Database } from "@/types/database";

export type RosterRow = Database["public"]["Tables"]["hospital_staff_roster"]["Row"] & {
  departments: { id: string; name: string; code: string } | null;
};
export type AttendanceRow = Database["public"]["Tables"]["staff_attendance"]["Row"];
export type LeaveRow = Database["public"]["Tables"]["staff_leaves"]["Row"];
export type HolidayRow = Database["public"]["Tables"]["hospital_holidays"]["Row"];
export type DeptOption = { id: string; name: string; code: string };

type AttendanceStatus =
  | "present"
  | "late"
  | "half_day"
  | "absent"
  | "on_leave"
  | "week_off"
  | "holiday";

type ShiftTemplate = "morning" | "evening" | "night" | "general" | "split";

const ROLE_CATEGORIES = [
  { value: "doctor", label: "Doctor / Consultant" },
  { value: "nurse", label: "Staff Nurse" },
  { value: "op_staff", label: "OP Reception" },
  { value: "lab_tech", label: "Lab Technician" },
  { value: "pharmacist", label: "Pharmacist" },
  { value: "ward_staff", label: "Ward Boy / Attendant" },
  { value: "housekeeping", label: "Housekeeping" },
  { value: "security", label: "Security" },
  { value: "billing", label: "Billing & Accounts" },
  { value: "admin", label: "Administrator" },
  { value: "support", label: "Support Staff" },
] as const;

const SHIFT_OPTIONS: { value: ShiftTemplate; label: string; short: string; start: string; end: string }[] = [
  { value: "general", label: "General (09:30–18:00)", short: "09:30–18:00", start: "09:30", end: "18:00" },
  { value: "morning", label: "Morning (08:00–16:00)", short: "08:00–16:00", start: "08:00", end: "16:00" },
  { value: "evening", label: "Evening (14:00–22:00)", short: "14:00–22:00", start: "14:00", end: "22:00" },
  { value: "night", label: "Night (20:00–06:00)", short: "20:00–06:00", start: "20:00", end: "06:00" },
  { value: "split", label: "Split OP (09:30–13:30)", short: "09:30–13:30", start: "09:30", end: "13:30" },
];

const STATUS_CONFIG: Record<
  AttendanceStatus,
  { label: string; pill: string; activeBtn: string; dot: string }
> = {
  present: {
    label: "Present",
    pill: "bg-brand-teal-soft text-brand-teal border-brand-teal/25",
    activeBtn: "bg-brand-teal text-white border-brand-teal shadow-xs",
    dot: "bg-brand-teal",
  },
  late: {
    label: "Late",
    pill: "bg-brand-orange-soft text-brand-orange border-brand-orange/30",
    activeBtn: "bg-brand-orange text-white border-brand-orange shadow-xs",
    dot: "bg-brand-orange",
  },
  half_day: {
    label: "Half Day",
    pill: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
    activeBtn: "bg-amber-600 text-white border-amber-600 shadow-xs",
    dot: "bg-amber-500",
  },
  absent: {
    label: "Absent",
    pill: "bg-destructive/10 text-destructive border-destructive/30",
    activeBtn: "bg-destructive text-white border-destructive shadow-xs",
    dot: "bg-destructive",
  },
  on_leave: {
    label: "On Leave",
    pill: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30",
    activeBtn: "bg-sky-600 text-white border-sky-600 shadow-xs",
    dot: "bg-sky-500",
  },
  week_off: {
    label: "Week Off",
    pill: "bg-muted text-muted-foreground border-border",
    activeBtn: "bg-slate-600 text-white border-slate-600 shadow-xs",
    dot: "bg-slate-400",
  },
  holiday: {
    label: "Holiday",
    pill: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30",
    activeBtn: "bg-purple-600 text-white border-purple-600 shadow-xs",
    dot: "bg-purple-500",
  },
};

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function roleAvatarTint(role: string): string {
  if (role === "doctor" || role === "op_staff" || role === "admin") {
    return "bg-brand-teal text-white";
  }
  if (role === "lab_tech" || role === "pharmacist") {
    return "bg-brand-orange text-white";
  }
  if (role === "nurse") {
    return "bg-sky-600 text-white";
  }
  return "bg-slate-600 text-white";
}

function formatReadableDate(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function shiftDefaults(template: string) {
  return SHIFT_OPTIONS.find((s) => s.value === template) ?? SHIFT_OPTIONS[0];
}

function calcWorkedHours(inTime: string, outTime: string): number {
  if (!inTime || !outTime || !inTime.includes(":") || !outTime.includes(":")) return 0;
  const [ih, im] = inTime.split(":").map(Number);
  const [oh, om] = outTime.split(":").map(Number);
  if ([ih, im, oh, om].some(Number.isNaN)) return 0;
  let mins = oh * 60 + om - (ih * 60 + im);
  if (mins < 0) mins += 24 * 60;
  return Math.round((mins / 60) * 100) / 100;
}

function addDays(dateStr: string, delta: number): string {
  const dt = new Date(`${dateStr}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

function diffDaysInclusive(startStr: string, endStr: string): number {
  const a = new Date(`${startStr}T12:00:00Z`).getTime();
  const b = new Date(`${endStr}T12:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return 1;
  return Math.round((b - a) / (24 * 60 * 60 * 1000)) + 1;
}

export function AdminAttendanceClient({
  roster,
  attendance,
  leaves,
  holidays,
  departments,
  todayStr,
}: {
  roster: RosterRow[];
  attendance: AttendanceRow[];
  leaves: LeaveRow[];
  holidays: HolidayRow[];
  departments: DeptOption[];
  todayStr: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState("register");

  // Filters
  const [selectedDate, setSelectedDate] = React.useState(todayStr);
  const [statusFilter, setStatusFilter] = React.useState<"all" | "unmarked" | AttendanceStatus>("all");
  const [searchTerm, setSearchTerm] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [deptFilter, setDeptFilter] = React.useState("all");
  const [rosterStatusFilter, setRosterStatusFilter] = React.useState<
    "active" | "inactive" | "archived" | "all"
  >("active");

  // Selection + Saving state
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [busyStaffId, setBusyStaffId] = React.useState<string | null>(null);
  const [bulkSaving, setBulkSaving] = React.useState(false);

  // Optimistic local attendance overrides for snappy 1-tap UI
  const [optimisticAtt, setOptimisticAtt] = React.useState<
    Record<string, { status: AttendanceStatus; checkIn: string; checkOut: string; worked: number; ot: number; lateMins: number; remarks: string }>
  >({});

  // Time & Remarks editor modal for a single staff member
  const [editAttTarget, setEditAttTarget] = React.useState<RosterRow | null>(null);
  const [eaStatus, setEaStatus] = React.useState<AttendanceStatus>("present");
  const [eaShift, setEaShift] = React.useState<ShiftTemplate>("general");
  const [eaIn, setEaIn] = React.useState("09:30");
  const [eaOut, setEaOut] = React.useState("18:00");
  const [eaLateMins, setEaLateMins] = React.useState("0");
  const [eaRemarks, setEaRemarks] = React.useState("");

  // Add/Edit Staff dialog
  const [staffDialogOpen, setStaffDialogOpen] = React.useState(false);
  const [editingStaff, setEditingStaff] = React.useState<RosterRow | null>(null);
  const [stName, setStName] = React.useState("");
  const [stRole, setStRole] = React.useState<string>("nurse");
  const [stDept, setStDept] = React.useState<string>(departments[0]?.id ?? "");
  const [stDesig, setStDesig] = React.useState("");
  const [stPhone, setStPhone] = React.useState("");
  const [stEmail, setStEmail] = React.useState("");
  const [stEmergency, setStEmergency] = React.useState("");
  const [stShift, setStShift] = React.useState<ShiftTemplate>("general");
  const [stHours, setStHours] = React.useState("8");
  const [stSalaryRs, setStSalaryRs] = React.useState("25000");
  const [stEmpType, setStEmpType] = React.useState("full_time");
  const [stJoinDate, setStJoinDate] = React.useState(todayStr);
  const [stAnnualQ, setStAnnualQ] = React.useState("18");
  const [stSickQ, setStSickQ] = React.useState("10");
  const [stCasualQ, setStCasualQ] = React.useState("6");
  const [stStatus, setStStatus] = React.useState<"active" | "on_leave" | "suspended" | "inactive">("active");
  const [stNotes, setStNotes] = React.useState("");
  const [savingStaff, setSavingStaff] = React.useState(false);
  const [archiveTarget, setArchiveTarget] = React.useState<RosterRow | null>(null);

  // 360° Staff Profile Modal
  const [profileStaff, setProfileStaff] = React.useState<RosterRow | null>(null);

  // Leave management state
  const [leaveFilter, setLeaveFilter] = React.useState<"all" | "pending" | "approved" | "rejected">("all");
  const [leaveModalOpen, setLeaveModalOpen] = React.useState(false);
  const [lvStaffId, setLvStaffId] = React.useState(roster[0]?.id ?? "");
  const [lvType, setLvType] = React.useState("casual");
  const [lvDayPart, setLvDayPart] = React.useState<"full_day" | "first_half" | "second_half">("full_day");
  const [lvStart, setLvStart] = React.useState(todayStr);
  const [lvEnd, setLvEnd] = React.useState(todayStr);
  const [lvReason, setLvReason] = React.useState("");
  const [lvAutoApprove, setLvAutoApprove] = React.useState(false);
  const [savingLeave, setSavingLeave] = React.useState(false);

  const [reviewTarget, setReviewTarget] = React.useState<{
    leave: LeaveRow;
    decision: "approved" | "rejected";
  } | null>(null);
  const [reviewRemarks, setReviewRemarks] = React.useState("");
  const [reviewingLeave, setReviewingLeave] = React.useState(false);

  // Holiday modal
  const [holidayModalOpen, setHolidayModalOpen] = React.useState(false);
  const [holDate, setHolDate] = React.useState(todayStr);
  const [holTitle, setHolTitle] = React.useState("");
  const [holType, setHolType] = React.useState<"public" | "restricted" | "hospital_event">("public");
  const [savingHoliday, setSavingHoliday] = React.useState(false);

  const activeRoster = React.useMemo(
    () => roster.filter((r) => r.is_active && !r.deleted_at),
    [roster]
  );

  const rosterById = React.useMemo(() => {
    const map = new Map<string, RosterRow>();
    roster.forEach((r) => map.set(r.id, r));
    return map;
  }, [roster]);

  const holidayForDate = React.useMemo(
    () => holidays.find((h) => h.holiday_date === selectedDate) ?? null,
    [holidays, selectedDate]
  );

  const savedByStaffForDate = React.useMemo(() => {
    const map = new Map<string, AttendanceRow>();
    attendance.forEach((a) => {
      if (a.attendance_date === selectedDate) map.set(a.staff_id, a);
    });
    return map;
  }, [attendance, selectedDate]);

  const getRecordForDate = React.useCallback(
    (staffId: string) => {
      const opt = optimisticAtt[`${selectedDate}:${staffId}`];
      if (opt) return opt;
      const saved = savedByStaffForDate.get(staffId);
      if (!saved) return null;
      return {
        status: saved.status as AttendanceStatus,
        checkIn: saved.check_in_time ?? "",
        checkOut: saved.check_out_time ?? "",
        worked: Number(saved.worked_hours ?? 0),
        ot: Number(saved.overtime_hours ?? 0),
        lateMins: Number(saved.late_minutes ?? 0),
        remarks: saved.remarks ?? "",
      };
    },
    [optimisticAtt, savedByStaffForDate, selectedDate]
  );

  const changeDate = (next: string) => {
    setSelectedDate(next);
    setSelectedIds([]);
  };

  // Counts for selectedDate status filter pills
  const dayCounts = React.useMemo(() => {
    const c = {
      all: activeRoster.length,
      unmarked: 0,
      present: 0,
      late: 0,
      half_day: 0,
      absent: 0,
      on_leave: 0,
      week_off: 0,
      holiday: 0,
    };
    activeRoster.forEach((p) => {
      const rec = getRecordForDate(p.id);
      if (!rec) c.unmarked += 1;
      else c[rec.status] += 1;
    });
    return c;
  }, [activeRoster, getRecordForDate]);

  // Filtered staff in Daily Roll-Call
  const filteredRegisterStaff = React.useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return activeRoster.filter((p) => {
      const rec = getRecordForDate(p.id);
      if (statusFilter === "unmarked" && rec !== null) return false;
      if (
        statusFilter !== "all" &&
        statusFilter !== "unmarked" &&
        rec?.status !== statusFilter
      ) {
        return false;
      }
      if (roleFilter !== "all" && p.role_category !== roleFilter) return false;
      if (deptFilter !== "all" && p.department_id !== deptFilter) return false;
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.employee_code.toLowerCase().includes(q) ||
        p.designation.toLowerCase().includes(q) ||
        (p.departments?.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [activeRoster, getRecordForDate, statusFilter, roleFilter, deptFilter, searchTerm]);

  // Build entry payload for a status
  const buildEntryForStatus = (
    person: RosterRow,
    status: AttendanceStatus,
    overrides?: {
      shift_template?: ShiftTemplate;
      check_in_time?: string;
      check_out_time?: string;
      late_minutes?: number;
      remarks?: string;
    }
  ) => {
    const shift = overrides?.shift_template ?? (person.shift_template as ShiftTemplate);
    const def = shiftDefaults(shift);
    const nonWorking = ["absent", "on_leave", "week_off", "holiday"].includes(status);
    const checkIn =
      overrides?.check_in_time !== undefined
        ? overrides.check_in_time
        : nonWorking
        ? ""
        : status === "late"
        ? "09:50"
        : def.start;
    const checkOut =
      overrides?.check_out_time !== undefined
        ? overrides.check_out_time
        : nonWorking
        ? ""
        : status === "half_day"
        ? "13:30"
        : def.end;
    const expected = Number(person.expected_hours ?? 8);
    const worked = nonWorking
      ? 0
      : status === "half_day"
      ? Math.round((expected / 2) * 10) / 10
      : calcWorkedHours(checkIn, checkOut) || expected;
    const ot = nonWorking ? 0 : Math.max(0, Math.round((worked - expected) * 10) / 10);
    const lateMins =
      overrides?.late_minutes !== undefined
        ? overrides.late_minutes
        : status === "late"
        ? 20
        : 0;
    const remarks =
      overrides?.remarks !== undefined
        ? overrides.remarks
        : status === "holiday" && holidayForDate
        ? holidayForDate.title
        : "";
    return {
      staff_id: person.id,
      status,
      shift_template: shift,
      check_in_time: checkIn,
      check_out_time: checkOut,
      worked_hours: worked,
      overtime_hours: ot,
      late_minutes: lateMins,
      remarks,
    };
  };

  // Instant 1-tap attendance save for a single staff member
  const handleQuickMarkOne = async (
    person: RosterRow,
    status: AttendanceStatus,
    overrides?: {
      shift_template?: ShiftTemplate;
      check_in_time?: string;
      check_out_time?: string;
      late_minutes?: number;
      remarks?: string;
    }
  ) => {
    if (busyStaffId) return;
    const entry = buildEntryForStatus(person, status, overrides);
    const key = `${selectedDate}:${person.id}`;
    setOptimisticAtt((prev) => ({
      ...prev,
      [key]: {
        status,
        checkIn: entry.check_in_time,
        checkOut: entry.check_out_time,
        worked: entry.worked_hours,
        ot: entry.overtime_hours,
        lateMins: entry.late_minutes,
        remarks: entry.remarks,
      },
    }));
    setBusyStaffId(person.id);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("admin_bulk_mark_attendance", {
        p_date: selectedDate,
        p_entries: [entry],
      });
      if (error) {
        toast.error(error.message);
        setOptimisticAtt((prev) => {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        });
        return;
      }
      toast.success(`${person.full_name} → ${STATUS_CONFIG[status].label}`);
      router.refresh();
    } finally {
      setBusyStaffId(null);
    }
  };

  // Bulk mark visible or selected staff
  const handleBulkMark = async (
    targetList: RosterRow[],
    status: AttendanceStatus,
    label: string
  ) => {
    if (targetList.length === 0 || bulkSaving) return;
    setBulkSaving(true);
    try {
      const entries = targetList.map((p) => buildEntryForStatus(p, status));
      const supabase = createClient();
      const { error } = await supabase.rpc("admin_bulk_mark_attendance", {
        p_date: selectedDate,
        p_entries: entries,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      setOptimisticAtt((prev) => {
        const next = { ...prev };
        entries.forEach((e) => {
          next[`${selectedDate}:${e.staff_id}`] = {
            status: e.status,
            checkIn: e.check_in_time,
            checkOut: e.check_out_time,
            worked: e.worked_hours,
            ot: e.overtime_hours,
            lateMins: e.late_minutes,
            remarks: e.remarks,
          };
        });
        return next;
      });
      setSelectedIds([]);
      toast.success(label);
      router.refresh();
    } finally {
      setBulkSaving(false);
    }
  };

  const openEditTimes = (person: RosterRow) => {
    const rec = getRecordForDate(person.id);
    const def = shiftDefaults(person.shift_template);
    setEditAttTarget(person);
    setEaStatus(rec?.status ?? (holidayForDate ? "holiday" : "present"));
    setEaShift((person.shift_template as ShiftTemplate) ?? "general");
    setEaIn(rec?.checkIn || def.start);
    setEaOut(rec?.checkOut || def.end);
    setEaLateMins(String(rec?.lateMins ?? 0));
    setEaRemarks(rec?.remarks ?? "");
  };

  const handleSaveEditTimes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAttTarget) return;
    await handleQuickMarkOne(editAttTarget, eaStatus, {
      shift_template: eaShift,
      check_in_time: eaIn,
      check_out_time: eaOut,
      late_minutes: Math.max(0, Number(eaLateMins || 0)),
      remarks: eaRemarks.trim(),
    });
    setEditAttTarget(null);
  };

  // Filtered Directory
  const filteredDirectory = React.useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return roster.filter((r) => {
      if (rosterStatusFilter === "active" && (!r.is_active || r.deleted_at)) return false;
      if (rosterStatusFilter === "inactive" && (r.is_active || r.deleted_at)) return false;
      if (rosterStatusFilter === "archived" && !r.deleted_at) return false;
      if (rosterStatusFilter === "all" && r.deleted_at) return false;
      if (roleFilter !== "all" && r.role_category !== roleFilter) return false;
      if (deptFilter !== "all" && r.department_id !== deptFilter) return false;
      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        r.employee_code.toLowerCase().includes(q) ||
        r.designation.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q)
      );
    });
  }, [roster, rosterStatusFilter, roleFilter, deptFilter, searchTerm]);

  // Add / Edit Staff
  const openAddStaff = () => {
    setEditingStaff(null);
    setStName("");
    setStRole("nurse");
    setStDept(departments[0]?.id ?? "");
    setStDesig("");
    setStPhone("");
    setStEmail("");
    setStEmergency("");
    setStShift("general");
    setStHours("8");
    setStSalaryRs("25000");
    setStEmpType("full_time");
    setStJoinDate(todayStr);
    setStAnnualQ("18");
    setStSickQ("10");
    setStCasualQ("6");
    setStStatus("active");
    setStNotes("");
    setStaffDialogOpen(true);
  };

  const openEditStaff = (s: RosterRow) => {
    setEditingStaff(s);
    setStName(s.full_name);
    setStRole(s.role_category);
    setStDept(s.department_id ?? "");
    setStDesig(s.designation ?? "");
    setStPhone(s.phone ?? "");
    setStEmail(s.email ?? "");
    setStEmergency(s.emergency_contact ?? "");
    setStShift((s.shift_template as ShiftTemplate) ?? "general");
    setStHours(String(s.expected_hours ?? 8));
    setStSalaryRs(String(Math.round(Number(s.base_salary_paise ?? 0) / 100)));
    setStEmpType(s.employment_type ?? "full_time");
    setStJoinDate(s.join_date ?? todayStr);
    setStAnnualQ(String(s.leave_quota_annual ?? 18));
    setStSickQ(String(s.leave_quota_sick ?? 10));
    setStCasualQ(String(s.leave_quota_casual ?? 6));
    setStStatus((s.status as typeof stStatus) ?? "active");
    setStNotes(s.notes ?? "");
    setStaffDialogOpen(true);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingStaff) return;
    if (!stName.trim()) {
      toast.error("Staff full name is required.");
      return;
    }
    setSavingStaff(true);
    try {
      const supabase = createClient();
      const salaryPaise = Math.max(0, Math.round(Number(stSalaryRs || 0) * 100));
      const payload = {
        full_name: stName.trim(),
        role_category: stRole,
        department_id: stDept || null,
        designation: stDesig.trim(),
        phone: stPhone.trim(),
        email: stEmail.trim(),
        emergency_contact: stEmergency.trim(),
        shift_template: stShift,
        expected_hours: Math.min(24, Math.max(1, Number(stHours || 8))),
        base_salary_paise: salaryPaise,
        employment_type: stEmpType,
        join_date: stJoinDate || todayStr,
        leave_quota_annual: Math.max(0, Math.round(Number(stAnnualQ || 18))),
        leave_quota_sick: Math.max(0, Math.round(Number(stSickQ || 10))),
        leave_quota_casual: Math.max(0, Math.round(Number(stCasualQ || 6))),
        status: stStatus,
        is_active: stStatus === "active" || stStatus === "on_leave",
        notes: stNotes.trim(),
      };

      if (editingStaff) {
        const { error } = await supabase
          .from("hospital_staff_roster")
          .update(payload)
          .eq("id", editingStaff.id);
        if (error) {
          toast.error(error.message);
          return;
        }
        toast.success(`Updated ${payload.full_name}`);
      } else {
        const { error } = await supabase.from("hospital_staff_roster").insert({
          ...payload,
          employee_code: "",
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        toast.success(`Added ${payload.full_name} to hospital staff`);
      }
      setStaffDialogOpen(false);
      router.refresh();
    } finally {
      setSavingStaff(false);
    }
  };

  const handleToggleSuspend = async (person: RosterRow) => {
    const supabase = createClient();
    const nextSuspended = person.status !== "suspended";
    const { error } = await supabase
      .from("hospital_staff_roster")
      .update({
        status: nextSuspended ? "suspended" : "active",
        is_active: !nextSuspended,
      })
      .eq("id", person.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`${person.full_name} ${nextSuspended ? "suspended" : "reactivated"}`);
    setProfileStaff(null);
    router.refresh();
  };

  const handleArchiveRestore = async (person: RosterRow, restore: boolean) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("hospital_staff_roster")
      .update({
        deleted_at: restore ? null : new Date().toISOString(),
        is_active: restore,
        status: restore ? "active" : "inactive",
      })
      .eq("id", person.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`${person.full_name} ${restore ? "restored" : "archived"}`);
    setProfileStaff(null);
    router.refresh();
  };

  // Leave handlers
  const handleCreateLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingLeave || !lvStaffId) return;
    if (lvDayPart === "full_day" && lvEnd < lvStart) {
      toast.error("End date cannot be earlier than start date.");
      return;
    }
    setSavingLeave(true);
    try {
      const supabase = createClient();
      const totalDays =
        lvDayPart === "full_day" ? diffDaysInclusive(lvStart, lvEnd) : 0.5;
      const { data: inserted, error } = await supabase
        .from("staff_leaves")
        .insert({
          staff_id: lvStaffId,
          leave_type: lvType,
          day_part: lvDayPart,
          start_date: lvStart,
          end_date: lvDayPart === "full_day" ? lvEnd : lvStart,
          total_days: totalDays,
          reason: lvReason.trim(),
          status: "pending",
        })
        .select("id")
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }

      if (lvAutoApprove && inserted?.id) {
        const { error: revErr } = await supabase.rpc("admin_review_staff_leave", {
          p_leave_id: inserted.id,
          p_decision: "approved",
          p_remarks: "Direct admin approval",
        });
        if (revErr) {
          toast.error(revErr.message);
          return;
        }
        toast.success("Leave approved and attendance updated");
      } else {
        toast.success("Leave request submitted");
      }
      setLeaveModalOpen(false);
      setLvReason("");
      router.refresh();
    } finally {
      setSavingLeave(false);
    }
  };

  const handleConfirmLeaveReview = async () => {
    if (!reviewTarget || reviewingLeave) return;
    setReviewingLeave(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("admin_review_staff_leave", {
        p_leave_id: reviewTarget.leave.id,
        p_decision: reviewTarget.decision,
        p_remarks: reviewRemarks.trim(),
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(
        reviewTarget.decision === "approved"
          ? "Leave approved & synced to attendance register"
          : "Leave request rejected"
      );
      setReviewTarget(null);
      setReviewRemarks("");
      router.refresh();
    } finally {
      setReviewingLeave(false);
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingHoliday || !holTitle.trim()) return;
    setSavingHoliday(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("hospital_holidays").insert({
        holiday_date: holDate,
        title: holTitle.trim(),
        holiday_type: holType,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Hospital holiday added");
      setHolidayModalOpen(false);
      setHolTitle("");
      router.refresh();
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from("hospital_holidays").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Holiday removed");
    router.refresh();
  };

  // Analytics calculations
  const kpis = React.useMemo(() => {
    const markedCount = activeRoster.length - dayCounts.unmarked;
    const workingPresent = dayCounts.present + dayCounts.late + dayCounts.half_day;
    const pendingLeaves = leaves.filter((l) => l.status === "pending").length;
    const last30Start = addDays(todayStr, -29);
    const recent30 = attendance.filter((a) => a.attendance_date >= last30Start);
    const totalHours30 =
      Math.round(recent30.reduce((sum, a) => sum + Number(a.worked_hours ?? 0), 0) * 10) / 10;
    const overtime30 =
      Math.round(recent30.reduce((sum, a) => sum + Number(a.overtime_hours ?? 0), 0) * 10) / 10;
    const rate =
      activeRoster.length > 0 && markedCount > 0
        ? Math.round((workingPresent / activeRoster.length) * 100)
        : 0;
    return {
      totalActive: activeRoster.length,
      markedCount,
      workingPresent,
      pendingLeaves,
      totalHours30,
      overtime30,
      rate,
    };
  }, [activeRoster.length, attendance, dayCounts, leaves, todayStr]);

  const last14Dates = React.useMemo(() => {
    const list: string[] = [];
    for (let i = 13; i >= 0; i--) list.push(addDays(todayStr, -i));
    return list;
  }, [todayStr]);

  const chartSeries = React.useMemo(() => {
    return last14Dates.map((d) => {
      const dayRows = attendance.filter((a) => a.attendance_date === d);
      return {
        date: d.slice(5),
        Present: dayRows.filter((r) => r.status === "present").length,
        Late: dayRows.filter((r) => r.status === "late").length,
        HalfDay: dayRows.filter((r) => r.status === "half_day").length,
        LeaveOrAbsent: dayRows.filter((r) => ["on_leave", "absent"].includes(r.status)).length,
      };
    });
  }, [attendance, last14Dates]);

  const staffMonthlyMetrics = React.useMemo(() => {
    const last30Start = addDays(todayStr, -29);
    const map = new Map<
      string,
      {
        person: RosterRow;
        presentDays: number;
        lateDays: number;
        halfDays: number;
        absentDays: number;
        leaveDays: number;
        totalHours: number;
        overtime: number;
        attPct: number;
        baseRupees: number;
        estNet: number;
        recentDots: { date: string; status: AttendanceStatus | "unmarked" }[];
      }
    >();

    activeRoster.forEach((person) => {
      const logs = attendance.filter(
        (a) => a.staff_id === person.id && a.attendance_date >= last30Start
      );
      const presentDays = logs.filter((l) => l.status === "present").length;
      const lateDays = logs.filter((l) => l.status === "late").length;
      const halfDays = logs.filter((l) => l.status === "half_day").length;
      const absentDays = logs.filter((l) => l.status === "absent").length;
      const leaveDays = logs.filter((l) => l.status === "on_leave").length;
      const totalHours =
        Math.round(logs.reduce((s, l) => s + Number(l.worked_hours ?? 0), 0) * 10) / 10;
      const overtime =
        Math.round(logs.reduce((s, l) => s + Number(l.overtime_hours ?? 0), 0) * 10) / 10;
      const opps = presentDays + lateDays + halfDays + absentDays;
      const attPct =
        opps > 0
          ? Math.round(((presentDays + lateDays + halfDays * 0.5) / opps) * 100)
          : 100;
      const baseRupees = Number(person.base_salary_paise ?? 0) / 100;
      const lopDeduction = Math.round((baseRupees / 30) * absentDays);
      const estNet = Math.max(0, Math.round(baseRupees - lopDeduction));
      const logByDate = new Map<string, AttendanceRow>();
      logs.forEach((l) => logByDate.set(l.attendance_date, l));
      const recentDots = last14Dates.map((d) => ({
        date: d,
        status: (logByDate.get(d)?.status as AttendanceStatus) ?? "unmarked",
      }));
      map.set(person.id, {
        person,
        presentDays,
        lateDays,
        halfDays,
        absentDays,
        leaveDays,
        totalHours,
        overtime,
        attPct,
        baseRupees,
        estNet,
        recentDots,
      });
    });
    return map;
  }, [activeRoster, attendance, last14Dates, todayStr]);

  const metricsList = React.useMemo(
    () => Array.from(staffMonthlyMetrics.values()),
    [staffMonthlyMetrics]
  );

  const shiftCoverage = React.useMemo(() => {
    return SHIFT_OPTIONS.map((s) => ({
      ...s,
      count: activeRoster.filter((r) => r.shift_template === s.value).length,
    }));
  }, [activeRoster]);

  const deptBreakdown = React.useMemo(() => {
    const map = new Map<
      string,
      { name: string; staffCount: number; hours: number; present: number; totalOps: number }
    >();
    metricsList.forEach((m) => {
      const deptName = m.person.departments?.name ?? "Support & Administration";
      const cur = map.get(deptName) ?? {
        name: deptName,
        staffCount: 0,
        hours: 0,
        present: 0,
        totalOps: 0,
      };
      cur.staffCount += 1;
      cur.hours += m.totalHours;
      cur.present += m.presentDays + m.lateDays;
      cur.totalOps += m.presentDays + m.lateDays + m.halfDays + m.absentDays;
      map.set(deptName, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.staffCount - a.staffCount);
  }, [metricsList]);

  const filteredLeaves = React.useMemo(
    () => leaves.filter((l) => (leaveFilter === "all" ? true : l.status === leaveFilter)),
    [leaves, leaveFilter]
  );

  const getQuotaUsage = React.useCallback(
    (staffId: string) => {
      const personLeaves = leaves.filter((l) => l.staff_id === staffId && l.status === "approved");
      return {
        casual: personLeaves
          .filter((l) => l.leave_type === "casual")
          .reduce((s, l) => s + Number(l.total_days), 0),
        sick: personLeaves
          .filter((l) => l.leave_type === "sick")
          .reduce((s, l) => s + Number(l.total_days), 0),
        earned: personLeaves
          .filter((l) => l.leave_type === "earned")
          .reduce((s, l) => s + Number(l.total_days), 0),
      };
    },
    [leaves]
  );

  const handleExportAttendanceCsv = () => {
    const rows = filteredRegisterStaff.map((p) => {
      const rec = getRecordForDate(p.id);
      return [
        p.employee_code,
        p.full_name,
        p.role_category,
        p.departments?.name ?? "-",
        selectedDate,
        rec?.status ?? "unmarked",
        p.shift_template,
        rec?.checkIn || "-",
        rec?.checkOut || "-",
        rec?.worked ?? 0,
        rec?.ot ?? 0,
        rec?.lateMins ?? 0,
        rec?.remarks ?? "",
      ];
    });
    downloadCsv(
      `swetha-attendance-${selectedDate}.csv`,
      ["Emp Code", "Name", "Role", "Department", "Date", "Status", "Shift", "Check In", "Check Out", "Worked Hrs", "OT Hrs", "Late Mins", "Remarks"],
      rows
    );
    toast.success("Attendance CSV downloaded");
  };

  const handleExportPayrollCsv = () => {
    downloadCsv(
      `swetha-workforce-payroll-${todayStr}.csv`,
      ["Emp Code", "Name", "Role", "Department", "Present", "Late", "Half Days", "Leave", "Absent", "Total Hrs", "OT Hrs", "Att %", "Base Salary INR", "Est Net Payout INR"],
      metricsList.map((m) => [
        m.person.employee_code,
        m.person.full_name,
        m.person.role_category,
        m.person.departments?.name ?? "-",
        m.presentDays,
        m.lateDays,
        m.halfDays,
        m.leaveDays,
        m.absentDays,
        m.totalHours,
        m.overtime,
        `${m.attPct}%`,
        m.baseRupees,
        m.estNet,
      ])
    );
    toast.success("Workforce analytics & payroll CSV downloaded");
  };

  const handleExportRosterCsv = () => {
    downloadCsv(
      `swetha-staff-roster-${todayStr}.csv`,
      ["Emp Code", "Full Name", "Role", "Department", "Designation", "Phone", "Email", "Shift", "Join Date", "Salary INR", "Status"],
      filteredDirectory.map((r) => [
        r.employee_code,
        r.full_name,
        r.role_category,
        r.departments?.name ?? "-",
        r.designation,
        r.phone,
        r.email,
        r.shift_template,
        r.join_date,
        Math.round(Number(r.base_salary_paise ?? 0) / 100),
        r.status,
      ])
    );
    toast.success("Staff roster CSV downloaded");
  };

  return (
    <div className="space-y-4">
      {/* Top Date & Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-border bg-card p-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Previous day"
              onClick={() => changeDate(addDays(selectedDate, -1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => changeDate(e.target.value || todayStr)}
              aria-label="Select attendance date"
              className="bg-transparent px-1.5 text-xs font-medium text-foreground focus:outline-none"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Next day"
              onClick={() => changeDate(addDays(selectedDate, 1))}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <span className="text-sm font-medium text-foreground hidden sm:inline">
            {formatReadableDate(selectedDate)}
          </span>
          {selectedDate === todayStr ? (
            <Badge className="bg-brand-teal-soft text-brand-teal border border-brand-teal/25 px-2 py-0.5 text-[11px]">
              Today
            </Badge>
          ) : (
            <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={() => changeDate(todayStr)}>
              Today
            </Button>
          )}
          {holidayForDate && (
            <Badge variant="outline" className="bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30 px-2 py-0.5 text-[11px]">
              Holiday: {holidayForDate.title}
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" className="h-8 px-3 text-xs" onClick={() => setLeaveModalOpen(true)}>
            <Calendar className="h-3.5 w-3.5" />
            Apply Leave
          </Button>
          <Button size="sm" className="h-8 px-3 text-xs" onClick={openAddStaff}>
            <UserPlus className="h-3.5 w-3.5" />
            Add Staff
          </Button>
        </div>
      </div>

      {/* 4 Compact KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Active Staff</span>
              <Users className="h-3.5 w-3.5 text-brand-teal" />
            </div>
            <p className="mt-1 text-xl font-semibold text-brand-ink tabular-nums">
              {kpis.totalActive}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Doctors, nurses &amp; counters</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>On Duty ({selectedDate === todayStr ? "Today" : selectedDate})</span>
              <UserCheck className="h-3.5 w-3.5 text-brand-teal" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-semibold text-brand-teal tabular-nums">
                {kpis.workingPresent}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                / {kpis.totalActive} ({kpis.markedCount} marked)
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted flex">
              {kpis.totalActive > 0 && (
                <>
                  <div className="h-full bg-brand-teal" style={{ width: `${(dayCounts.present / kpis.totalActive) * 100}%` }} />
                  <div className="h-full bg-brand-orange" style={{ width: `${((dayCounts.late + dayCounts.half_day) / kpis.totalActive) * 100}%` }} />
                  <div className="h-full bg-sky-500" style={{ width: `${(dayCounts.on_leave / kpis.totalActive) * 100}%` }} />
                  <div className="h-full bg-destructive" style={{ width: `${(dayCounts.absent / kpis.totalActive) * 100}%` }} />
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-colors hover:border-brand-orange/40"
          onClick={() => setActiveTab("leaves")}
        >
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Pending Leaves</span>
              <CalendarOff className="h-3.5 w-3.5 text-brand-orange" />
            </div>
            <p className={cn("mt-1 text-xl font-semibold tabular-nums", kpis.pendingLeaves > 0 ? "text-brand-orange" : "text-foreground")}>
              {kpis.pendingLeaves}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Click to approve / reject</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Work Hours (30d)</span>
              <Clock className="h-3.5 w-3.5 text-brand-teal" />
            </div>
            <p className="mt-1 text-xl font-semibold tabular-nums">{kpis.totalHours30}h</p>
            <p className="mt-0.5 text-[11px] text-brand-orange font-medium">+{kpis.overtime30}h overtime</p>
          </CardContent>
        </Card>
      </div>

      {/* Main 4 Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full sm:w-auto overflow-x-auto">
          <TabsTrigger value="register" className="text-xs px-3 py-1.5">
            <CalendarCheck2 className="h-3.5 w-3.5" />
            Daily Roll-Call
          </TabsTrigger>
          <TabsTrigger value="roster" className="text-xs px-3 py-1.5">
            <Users className="h-3.5 w-3.5" />
            Staff Directory ({activeRoster.length})
          </TabsTrigger>
          <TabsTrigger value="leaves" className="text-xs px-3 py-1.5">
            <CalendarOff className="h-3.5 w-3.5" />
            Leaves &amp; Holidays
            {kpis.pendingLeaves > 0 && (
              <Badge variant="orange" className="ml-1 px-1.5 py-0 text-[10px]">
                {kpis.pendingLeaves}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="analytics" className="text-xs px-3 py-1.5">
            <BarChart3 className="h-3.5 w-3.5" />
            Analytics &amp; Payroll
          </TabsTrigger>
        </TabsList>

        {/* ==============================================================
            TAB 1: DAILY ROLL-CALL (Clean 1-Tap Cards, Auto-Saves Instantly)
        ============================================================== */}
        <TabsContent value="register" className="space-y-4">
          {/* Filter & Bulk Bar */}
          <Card>
            <CardContent className="p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "all", label: `All (${dayCounts.all})` },
                    { id: "unmarked", label: `Unmarked (${dayCounts.unmarked})` },
                    { id: "present", label: `Present (${dayCounts.present})` },
                    { id: "late", label: `Late (${dayCounts.late})` },
                    { id: "half_day", label: `Half Day (${dayCounts.half_day})` },
                    { id: "absent", label: `Absent (${dayCounts.absent})` },
                    { id: "on_leave", label: `Leave (${dayCounts.on_leave})` },
                  ].map((chip) => {
                    const active = statusFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setStatusFilter(chip.id as typeof statusFilter)}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer",
                          active
                            ? "bg-brand-teal text-white border-brand-teal"
                            : "bg-background text-muted-foreground border-border hover:text-foreground"
                        )}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 px-3 text-xs"
                    disabled={bulkSaving || filteredRegisterStaff.length === 0}
                    onClick={() =>
                      handleBulkMark(
                        filteredRegisterStaff,
                        "present",
                        `Marked ${filteredRegisterStaff.length} staff Present for ${selectedDate}`
                      )
                    }
                  >
                    {bulkSaving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    Mark All Present
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 px-3 text-xs"
                    onClick={handleExportAttendanceCsv}
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV
                  </Button>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search name, EMP code, dept..."
                    className="h-8 pl-8 text-xs bg-background"
                  />
                </div>
                <Select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="h-8 text-xs bg-background"
                >
                  <option value="all">All Roles</option>
                  {ROLE_CATEGORIES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </Select>
                <Select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="h-8 text-xs bg-background"
                >
                  <option value="all">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </div>

              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-md border border-brand-teal/30 bg-brand-teal-soft px-3.5 py-2 text-sm">
                  <span className="font-semibold text-brand-teal">
                    {selectedIds.length} selected
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(["present", "late", "half_day", "absent", "week_off", "holiday"] as AttendanceStatus[]).map(
                      (st) => (
                        <Button
                          key={st}
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={bulkSaving}
                          onClick={() =>
                            handleBulkMark(
                              selectedIds
                                .map((id) => rosterById.get(id))
                                .filter((p): p is RosterRow => Boolean(p)),
                              st,
                              `Updated ${selectedIds.length} staff to ${STATUS_CONFIG[st].label}`
                            )
                          }
                          className="h-8 px-2.5 text-xs"
                        >
                          {STATUS_CONFIG[st].label}
                        </Button>
                      )
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedIds([])}
                      className="h-8 px-2.5 text-xs"
                    >
                      Clear
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {filteredRegisterStaff.length === 0 ? (
            <Card>
              <CardContent className="p-10 text-center space-y-3">
                <Users className="mx-auto h-8 w-8 text-muted-foreground/60" />
                <p className="text-sm font-medium text-foreground">
                  No staff members match this filter.
                </p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setStatusFilter("all");
                    setRoleFilter("all");
                    setDeptFilter("all");
                    setSearchTerm("");
                  }}
                >
                  Reset Filters
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Desktop Roll-Call Table */}
              <Card className="hidden lg:block overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10 text-xs">
                        <input
                          type="checkbox"
                          aria-label="Select all visible"
                          checked={
                            filteredRegisterStaff.length > 0 &&
                            filteredRegisterStaff.every((s) => selectedIds.includes(s.id))
                          }
                          onChange={(e) =>
                            setSelectedIds(
                              e.target.checked ? filteredRegisterStaff.map((s) => s.id) : []
                            )
                          }
                          className="h-4 w-4 accent-brand-teal"
                        />
                      </TableHead>
                      <TableHead className="text-xs py-3">Staff Member</TableHead>
                      <TableHead className="text-xs py-3">Role &amp; Shift</TableHead>
                      <TableHead className="text-xs py-3">Status / Time</TableHead>
                      <TableHead className="text-right text-xs py-3">Quick Mark (1-Tap)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRegisterStaff.map((person) => {
                      const rec = getRecordForDate(person.id);
                      const def = shiftDefaults(person.shift_template);
                      const isBusy = busyStaffId === person.id;
                      const checked = selectedIds.includes(person.id);

                      return (
                        <TableRow key={person.id}>
                          <TableCell className="py-3.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              aria-label={`Select ${person.full_name}`}
                              onChange={(e) =>
                                setSelectedIds((prev) =>
                                  e.target.checked
                                    ? [...prev, person.id]
                                    : prev.filter((x) => x !== person.id)
                                )
                              }
                              className="h-4 w-4 accent-brand-teal cursor-pointer"
                            />
                          </TableCell>
                          <TableCell className="py-3.5">
                            <div className="flex items-center gap-3.5">
                              <button
                                type="button"
                                onClick={() => setProfileStaff(person)}
                                className={cn(
                                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold cursor-pointer",
                                  roleAvatarTint(person.role_category)
                                )}
                              >
                                {initialsOf(person.full_name)}
                              </button>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => setProfileStaff(person)}
                                  className="text-sm font-semibold text-foreground hover:text-brand-teal hover:underline cursor-pointer text-left"
                                >
                                  {person.full_name}
                                </button>
                                <p className="text-xs font-mono text-muted-foreground mt-0.5">
                                  {person.employee_code}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-3.5">
                            <p className="text-sm font-medium text-foreground">
                              {person.designation || person.role_category}
                            </p>
                            <p className="text-xs text-muted-foreground capitalize mt-0.5">
                              {person.departments?.name ? `${person.departments.name} · ` : ""}
                              {person.shift_template} ({def.short})
                            </p>
                          </TableCell>
                          <TableCell className="py-3.5">
                            {rec ? (
                              <div className="space-y-1">
                                <Badge
                                  variant="outline"
                                  className={cn("text-xs px-2.5 py-0.5", STATUS_CONFIG[rec.status].pill)}
                                >
                                  {STATUS_CONFIG[rec.status].label}
                                  {rec.worked > 0 ? ` · ${rec.worked}h` : ""}
                                </Badge>
                                {(rec.checkIn || rec.remarks) && (
                                  <p className="text-xs text-muted-foreground tabular-nums">
                                    {rec.checkIn ? `${rec.checkIn}–${rec.checkOut || "--:--"}` : ""}
                                    {rec.lateMins > 0 ? ` (+${rec.lateMins}m)` : ""}
                                    {rec.remarks ? ` · ${rec.remarks}` : ""}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <Badge variant="orange" className="text-xs px-2.5 py-0.5">
                                Unmarked
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              {(["present", "late", "half_day", "absent"] as AttendanceStatus[]).map(
                                (st) => {
                                  const isCurrent = rec?.status === st;
                                  return (
                                    <button
                                      key={st}
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleQuickMarkOne(person, st)}
                                      className={cn(
                                        "h-9 rounded-md border px-3.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60",
                                        isCurrent
                                          ? STATUS_CONFIG[st].activeBtn
                                          : "border-border bg-background text-foreground hover:bg-muted"
                                      )}
                                    >
                                      {isBusy && isCurrent ? (
                                        <Loader2 className="inline h-3.5 w-3.5 animate-spin mr-1" />
                                      ) : isCurrent ? (
                                        <Check className="inline h-3.5 w-3.5 mr-1" />
                                      ) : null}
                                      {STATUS_CONFIG[st].label}
                                    </button>
                                  );
                                }
                              )}
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => openEditTimes(person)}
                                className="h-9 px-2.5 text-xs"
                                title="Edit times, week-off, leave or notes"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Card>

              {/* Mobile Roll-Call Cards (<lg) */}
              <div className="grid gap-3 lg:hidden">
                {filteredRegisterStaff.map((person) => {
                  const rec = getRecordForDate(person.id);
                  const isBusy = busyStaffId === person.id;
                  return (
                    <Card key={person.id}>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => setProfileStaff(person)}
                            className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                          >
                            <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold", roleAvatarTint(person.role_category))}>
                              {initialsOf(person.full_name)}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">{person.full_name}</p>
                              <p className="text-xs text-muted-foreground truncate">
                                {person.employee_code} · {person.designation || person.role_category}
                              </p>
                            </div>
                          </button>
                          {rec ? (
                            <Badge variant="outline" className={cn("text-xs px-2 py-0.5 shrink-0", STATUS_CONFIG[rec.status].pill)}>
                              {STATUS_CONFIG[rec.status].label}
                            </Badge>
                          ) : (
                            <Badge variant="orange" className="text-xs px-2 py-0.5 shrink-0">Unmarked</Badge>
                          )}
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {(["present", "late", "half_day", "absent"] as AttendanceStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickMarkOne(person, st)}
                              className={cn(
                                "h-9 rounded-md border text-xs font-medium cursor-pointer",
                                rec?.status === st ? STATUS_CONFIG[st].activeBtn : "border-border bg-background text-foreground"
                              )}
                            >
                              {STATUS_CONFIG[st].label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => openEditTimes(person)}
                            className="h-9 rounded-md border border-border bg-background text-xs font-medium text-muted-foreground cursor-pointer"
                          >
                            Times
                          </button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </TabsContent>

        {/* ==============================================================
            TAB 2: STAFF DIRECTORY (Compact Table + 14-day Dot Strip)
        ============================================================== */}
        <TabsContent value="roster" className="space-y-4">
          <Card>
            <CardContent className="p-3.5 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid gap-2 sm:grid-cols-4 flex-1">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search name, email, EMP code..."
                    className="h-8 pl-8 text-xs bg-background"
                  />
                </div>
                <Select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="h-8 text-xs bg-background"
                >
                  <option value="all">All Roles</option>
                  {ROLE_CATEGORIES.map((rc) => (
                    <option key={rc.value} value={rc.value}>
                      {rc.label}
                    </option>
                  ))}
                </Select>
                <Select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="h-8 text-xs bg-background"
                >
                  <option value="all">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
                <Select
                  value={rosterStatusFilter}
                  onChange={(e) =>
                    setRosterStatusFilter(e.target.value as typeof rosterStatusFilter)
                  }
                  className="h-8 text-xs bg-background"
                >
                  <option value="active">Active Roster</option>
                  <option value="inactive">Suspended / Inactive</option>
                  <option value="archived">Archived / Deleted</option>
                  <option value="all">All Non-Archived</option>
                </Select>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button size="sm" variant="outline" className="h-8 px-3 text-xs" onClick={handleExportRosterCsv}>
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </Button>
                <Button size="sm" className="h-8 px-3 text-xs" onClick={openAddStaff}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Staff
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hidden md:block overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs py-3">Staff Member</TableHead>
                  <TableHead className="text-xs py-3">Role &amp; Dept</TableHead>
                  <TableHead className="text-xs py-3">14-Day Trend</TableHead>
                  <TableHead className="text-xs py-3">30d Att.</TableHead>
                  <TableHead className="text-xs py-3">Salary</TableHead>
                  <TableHead className="text-xs py-3">Status</TableHead>
                  <TableHead className="text-right text-xs py-3">Manage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDirectory.map((person) => {
                  const metrics = staffMonthlyMetrics.get(person.id);
                  return (
                    <TableRow key={person.id}>
                      <TableCell className="py-3.5">
                        <div className="flex items-center gap-3.5">
                          <button
                            type="button"
                            onClick={() => setProfileStaff(person)}
                            className={cn(
                              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold cursor-pointer",
                              roleAvatarTint(person.role_category)
                            )}
                          >
                            {initialsOf(person.full_name)}
                          </button>
                          <div>
                            <button
                              type="button"
                              onClick={() => setProfileStaff(person)}
                              className="text-sm font-semibold text-foreground hover:text-brand-teal hover:underline cursor-pointer text-left"
                            >
                              {person.full_name}
                            </button>
                            <p className="text-xs font-mono text-muted-foreground mt-0.5">
                              {person.employee_code} {person.phone ? `· ${person.phone}` : ""}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-3.5">
                        <p className="text-sm font-medium text-foreground">{person.designation || person.role_category}</p>
                        <p className="text-xs text-muted-foreground capitalize mt-0.5">
                          {person.departments?.name ?? "Support"} · {person.shift_template}
                        </p>
                      </TableCell>
                      <TableCell className="py-3.5">
                        {metrics && (
                          <div className="flex items-center gap-1.5">
                            {metrics.recentDots.map((dot) => (
                              <span
                                key={dot.date}
                                title={`${dot.date}: ${dot.status === "unmarked" ? "Unmarked" : STATUS_CONFIG[dot.status].label}`}
                                className={cn(
                                  "h-2.5 w-2.5 rounded-full",
                                  dot.status === "unmarked"
                                    ? "bg-muted border border-border"
                                    : STATUS_CONFIG[dot.status].dot
                                )}
                              />
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="py-3.5 tabular-nums">
                        <span className="text-sm font-semibold text-brand-teal">{metrics?.attPct ?? 100}%</span>
                        <span className="block text-xs text-muted-foreground">{metrics?.totalHours ?? 0}h</span>
                      </TableCell>
                      <TableCell className="py-3.5 text-sm font-medium tabular-nums">
                        {formatINR(Math.round(Number(person.base_salary_paise ?? 0) / 100))}
                      </TableCell>
                      <TableCell className="py-3.5">
                        <Badge
                          variant={person.deleted_at ? "outline" : person.status === "active" ? "default" : "orange"}
                          className="capitalize text-xs px-2.5 py-0.5"
                        >
                          {person.deleted_at ? "Archived" : person.status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button size="sm" variant="outline" onClick={() => setProfileStaff(person)} className="h-9 px-3 text-xs">
                            360° Profile
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => openEditStaff(person)} className="h-9 px-2.5 text-xs">
                            <Edit3 className="h-4 w-4" />
                          </Button>
                          {person.deleted_at && (
                            <Button size="sm" variant="outline" onClick={() => handleArchiveRestore(person, true)} className="h-9 px-2.5 text-xs">
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>

          <div className="grid gap-3 md:hidden">
            {filteredDirectory.map((person) => {
              const metrics = staffMonthlyMetrics.get(person.id);
              return (
                <Card key={person.id}>
                  <CardContent className="p-4 flex items-center justify-between gap-3">
                    <button type="button" onClick={() => setProfileStaff(person)} className="flex items-center gap-3 min-w-0 text-left cursor-pointer">
                      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold", roleAvatarTint(person.role_category))}>
                        {initialsOf(person.full_name)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{person.full_name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {person.employee_code} · {metrics?.attPct ?? 100}% · {formatINR(Math.round(Number(person.base_salary_paise ?? 0) / 100))}
                        </p>
                      </div>
                    </button>
                    <div className="flex gap-1.5 shrink-0">
                      <Button size="sm" variant="outline" className="h-9 px-3 text-xs" onClick={() => setProfileStaff(person)}>
                        View
                      </Button>
                      <Button size="sm" variant="ghost" className="h-9 px-2.5" onClick={() => openEditStaff(person)}>
                        <Edit3 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* ==============================================================
            TAB 3: LEAVES & HOLIDAY CALENDAR
        ============================================================== */}
        <TabsContent value="leaves" className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-[1.4fr_0.9fr]">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {(["all", "pending", "approved", "rejected"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setLeaveFilter(st)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-sm font-medium capitalize border cursor-pointer",
                        leaveFilter === st
                          ? "bg-brand-teal text-white border-brand-teal"
                          : "bg-card text-foreground border-border hover:bg-muted"
                      )}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <Button onClick={() => setLeaveModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Apply Leave
                </Button>
              </div>

              {filteredLeaves.length === 0 ? (
                <Card>
                  <CardContent className="p-10 text-center text-sm text-muted-foreground">
                    No leave requests match this filter.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {filteredLeaves.map((lv) => {
                    const person = rosterById.get(lv.staff_id);
                    const quotas = getQuotaUsage(lv.staff_id);
                    return (
                      <Card key={lv.id}>
                        <CardContent className="p-5 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-base font-semibold text-foreground">
                                {person?.full_name ?? "Staff Member"}
                              </span>
                              <Badge variant="outline" className="text-xs font-mono">
                                {person?.employee_code ?? "-"}
                              </Badge>
                              <Badge
                                variant={
                                  lv.status === "approved"
                                    ? "default"
                                    : lv.status === "pending"
                                    ? "orange"
                                    : "outline"
                                }
                                className="capitalize text-xs"
                              >
                                {lv.status}
                              </Badge>
                            </div>
                            <p className="text-sm font-medium text-brand-teal tabular-nums">
                              <span className="capitalize">{lv.leave_type}</span> ·{" "}
                              {lv.total_days} day(s) ({lv.day_part.replace("_", " ")}) ·{" "}
                              {formatDate(lv.start_date)}
                              {lv.end_date !== lv.start_date ? ` → ${formatDate(lv.end_date)}` : ""}
                            </p>
                            {lv.reason && (
                              <p className="text-sm text-muted-foreground">{lv.reason}</p>
                            )}
                            {person && (
                              <p className="text-xs text-muted-foreground">
                                Balances left: Annual {Math.max(0, person.leave_quota_annual - quotas.earned)} · Sick {Math.max(0, person.leave_quota_sick - quotas.sick)} · Casual {Math.max(0, person.leave_quota_casual - quotas.casual)}
                              </p>
                            )}
                            {lv.admin_remarks && (
                              <p className="text-xs text-foreground/80">
                                Review note: {lv.admin_remarks}
                              </p>
                            )}
                          </div>

                          {lv.status === "pending" && (
                            <div className="flex gap-2 shrink-0">
                              <Button
                                variant="outline"
                                className="text-destructive border-destructive/30 hover:bg-destructive/10"
                                onClick={() => {
                                  setReviewRemarks("");
                                  setReviewTarget({ leave: lv, decision: "rejected" });
                                }}
                              >
                                <XCircle className="h-4 w-4" />
                                Reject
                              </Button>
                              <Button
                                onClick={() => {
                                  setReviewRemarks("");
                                  setReviewTarget({ leave: lv, decision: "approved" });
                                }}
                              >
                                <Check className="h-4 w-4" />
                                Approve
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>

            <Card className="h-fit">
              <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
                <CardTitle className="text-base">Hospital Holidays</CardTitle>
                <Button size="sm" variant="outline" onClick={() => setHolidayModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </CardHeader>
              <CardContent className="p-5 space-y-3">
                {holidays.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No holidays configured.</p>
                ) : (
                  holidays.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between gap-2.5 rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">{h.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatDate(h.holiday_date)} ·{" "}
                          <span className="capitalize">{h.holiday_type.replace("_", " ")}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteHoliday(h.id)}
                        aria-label={`Remove ${h.title}`}
                        className="rounded p-1.5 text-muted-foreground hover:text-destructive hover:bg-muted cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ==============================================================
            TAB 4: ANALYTICS, SHIFT COVERAGE & PAYROLL
        ============================================================== */}
        <TabsContent value="analytics" className="space-y-6">
          {/* Shift Coverage Strip */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-5">
            {shiftCoverage.map((sc) => (
              <Card key={sc.value}>
                <CardContent className="p-4">
                  <p className="text-sm font-medium capitalize text-muted-foreground">
                    {sc.value} Shift
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold text-brand-ink tabular-nums">
                    {sc.count} <span className="text-sm font-normal text-muted-foreground">staff</span>
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums mt-0.5">{sc.short}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.35fr_0.85fr]">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">14-Day Attendance Trend</CardTitle>
              </CardHeader>
              <CardContent className="h-[280px] pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartSeries}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="date" fontSize={12} />
                    <YAxis fontSize={12} allowDecimals={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar dataKey="Present" stackId="a" fill="#17504f" />
                    <Bar dataKey="Late" stackId="a" fill="#e24b0e" />
                    <Bar dataKey="HalfDay" stackId="a" fill="#236969" />
                    <Bar dataKey="LeaveOrAbsent" stackId="a" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Department Staffing &amp; Attendance %</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3.5 pt-2">
                {deptBreakdown.map((d) => {
                  const pct =
                    d.totalOps > 0 ? Math.round((d.present / d.totalOps) * 100) : 100;
                  return (
                    <div key={d.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-foreground">{d.name}</span>
                        <span className="text-muted-foreground tabular-nums">
                          {d.staffCount} staff · <strong className="text-brand-teal">{pct}%</strong>
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-teal to-brand-orange"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand-teal" />
                  100% Punctuality Stars (30d)
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 pt-2">
                {metricsList
                  .filter((m) => m.attPct >= 98 && m.lateDays === 0)
                  .map((m) => (
                    <Badge
                      key={m.person.id}
                      variant="outline"
                      className="bg-brand-teal-soft text-brand-teal border-brand-teal/25 px-3 py-1 text-xs cursor-pointer"
                      onClick={() => setProfileStaff(m.person)}
                    >
                      {m.person.full_name} ({m.totalHours}h)
                    </Badge>
                  ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-brand-orange" />
                  Late / Absent Follow-ups
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 pt-2">
                {metricsList.filter((m) => m.lateDays > 0 || m.absentDays > 0).length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Zero late or absent exceptions in the last 30 days.
                  </p>
                ) : (
                  metricsList
                    .filter((m) => m.lateDays > 0 || m.absentDays > 0)
                    .map((m) => (
                      <Badge
                        key={m.person.id}
                        variant="orange"
                        className="px-3 py-1 text-xs cursor-pointer"
                        onClick={() => setProfileStaff(m.person)}
                      >
                        {m.person.full_name}: {m.lateDays} late, {m.absentDays} absent
                      </Badge>
                    ))
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <CardHeader className="pb-3.5 border-b border-border flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">30-Day Hours &amp; Payroll Summary</CardTitle>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Calculated directly from attendance records, approved leaves &amp; base salaries.
                </p>
              </div>
              <Button variant="outline" onClick={handleExportPayrollCsv}>
                <FileSpreadsheet className="h-4 w-4" />
                Export Payroll CSV
              </Button>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs py-3">Staff Member</TableHead>
                  <TableHead className="text-xs py-3">Present</TableHead>
                  <TableHead className="text-xs py-3">Late / HD</TableHead>
                  <TableHead className="text-xs py-3">Leave / Abs</TableHead>
                  <TableHead className="text-xs py-3">Hours</TableHead>
                  <TableHead className="text-xs py-3">Rate</TableHead>
                  <TableHead className="text-right text-xs py-3">Base Pay</TableHead>
                  <TableHead className="text-right text-xs py-3">Est. Net</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metricsList.map((m) => (
                  <TableRow key={m.person.id}>
                    <TableCell className="py-3.5">
                      <button
                        type="button"
                        onClick={() => setProfileStaff(m.person)}
                        className="text-left hover:underline cursor-pointer"
                      >
                        <p className="text-sm font-semibold text-foreground">
                          {m.person.full_name}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {m.person.employee_code} · {m.person.departments?.name ?? m.person.role_category}
                        </p>
                      </button>
                    </TableCell>
                    <TableCell className="py-3.5 text-sm font-medium tabular-nums">
                      {m.presentDays}d
                    </TableCell>
                    <TableCell className="py-3.5 text-sm tabular-nums">
                      {m.lateDays}L / {m.halfDays}HD
                    </TableCell>
                    <TableCell className="py-3.5 text-sm tabular-nums">
                      {m.leaveDays}L / {m.absentDays}A
                    </TableCell>
                    <TableCell className="py-3.5 text-sm tabular-nums">
                      {m.totalHours}h{" "}
                      {m.overtime > 0 && (
                        <span className="text-xs text-brand-teal">(+{m.overtime}h)</span>
                      )}
                    </TableCell>
                    <TableCell className="py-3.5">
                      <Badge
                        variant={m.attPct >= 90 ? "default" : "orange"}
                        className="text-xs tabular-nums px-2.5 py-0.5"
                      >
                        {m.attPct}%
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3.5 text-right text-sm tabular-nums">
                      {formatINR(m.baseRupees)}
                    </TableCell>
                    <TableCell className="py-3.5 text-right text-sm font-semibold text-brand-teal tabular-nums">
                      {formatINR(m.estNet)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ==============================================================
          EDIT EXACT CHECK-IN/OUT TIMES, WEEK OFF, LEAVE & NOTES DIALOG
      ============================================================== */}
      <Dialog open={Boolean(editAttTarget)} onOpenChange={(o) => !o && setEditAttTarget(null)}>
        <DialogContent onClose={() => setEditAttTarget(null)} className="sm:max-w-md">
          {editAttTarget && (
            <form onSubmit={handleSaveEditTimes} className="space-y-4">
              <DialogHeader>
                <DialogTitle>{editAttTarget.full_name}</DialogTitle>
                <DialogDescription>
                  Update attendance details for {formatReadableDate(selectedDate)}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Status</Label>
                  <Select
                    value={eaStatus}
                    onChange={(e) => setEaStatus(e.target.value as AttendanceStatus)}
                  >
                    {(Object.keys(STATUS_CONFIG) as AttendanceStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {STATUS_CONFIG[st].label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Shift</Label>
                  <Select
                    value={eaShift}
                    onChange={(e) => setEaShift(e.target.value as ShiftTemplate)}
                  >
                    {SHIFT_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {!["absent", "on_leave", "week_off", "holiday"].includes(eaStatus) && (
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <Label>Check In</Label>
                    <Input type="time" value={eaIn} onChange={(e) => setEaIn(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Check Out</Label>
                    <Input type="time" value={eaOut} onChange={(e) => setEaOut(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Late (mins)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={eaLateMins}
                      onChange={(e) => setEaLateMins(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <Label>Remarks</Label>
                <Input
                  value={eaRemarks}
                  onChange={(e) => setEaRemarks(e.target.value)}
                  placeholder="Optional shift swap or absence note..."
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditAttTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busyStaffId === editAttTarget.id}>
                  {busyStaffId === editAttTarget.id && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Save Attendance
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ==============================================================
          ADD / EDIT STAFF DIALOG
      ============================================================== */}
      <Dialog open={staffDialogOpen} onOpenChange={setStaffDialogOpen}>
        <DialogContent onClose={() => setStaffDialogOpen(false)} className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingStaff ? `Edit ${editingStaff.full_name}` : "Add New Hospital Staff Member"}
            </DialogTitle>
            <DialogDescription>
              Manage staff details across doctors, nurses, counters, ward boys, and support teams.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveStaff} className="mt-3 space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Full Name *</Label>
                <Input required value={stName} onChange={(e) => setStName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Role Category *</Label>
                <Select value={stRole} onChange={(e) => setStRole(e.target.value)}>
                  {ROLE_CATEGORIES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Department</Label>
                <Select value={stDept} onChange={(e) => setStDept(e.target.value)}>
                  <option value="">General / Support</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Designation</Label>
                <Input
                  value={stDesig}
                  onChange={(e) => setStDesig(e.target.value)}
                  placeholder="e.g. Senior Staff Nurse"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input type="tel" value={stPhone} onChange={(e) => setStPhone(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Email</Label>
                <Input type="email" value={stEmail} onChange={(e) => setStEmail(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Emergency Contact</Label>
                <Input value={stEmergency} onChange={(e) => setStEmergency(e.target.value)} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <Label>Shift Slot</Label>
                <Select
                  value={stShift}
                  onChange={(e) => setStShift(e.target.value as ShiftTemplate)}
                >
                  {SHIFT_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.value}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Expected Hrs</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="1"
                  max="24"
                  value={stHours}
                  onChange={(e) => setStHours(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Monthly Salary (₹)</Label>
                <Input
                  type="number"
                  min="0"
                  value={stSalaryRs}
                  onChange={(e) => setStSalaryRs(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Join Date</Label>
                <Input
                  type="date"
                  value={stJoinDate}
                  onChange={(e) => setStJoinDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-5">
              <div className="space-y-1">
                <Label>Employment</Label>
                <Select value={stEmpType} onChange={(e) => setStEmpType(e.target.value)}>
                  <option value="full_time">Full Time</option>
                  <option value="part_time">Part Time</option>
                  <option value="contract">Contract</option>
                  <option value="consultant">Consultant</option>
                  <option value="intern">Intern</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select
                  value={stStatus}
                  onChange={(e) => setStStatus(e.target.value as typeof stStatus)}
                >
                  <option value="active">Active</option>
                  <option value="on_leave">On Leave</option>
                  <option value="suspended">Suspended</option>
                  <option value="inactive">Inactive</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Annual Leave</Label>
                <Input type="number" min="0" value={stAnnualQ} onChange={(e) => setStAnnualQ(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Sick Leave</Label>
                <Input type="number" min="0" value={stSickQ} onChange={(e) => setStSickQ(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Casual Leave</Label>
                <Input type="number" min="0" value={stCasualQ} onChange={(e) => setStCasualQ(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1">
              <Label>HR Notes</Label>
              <Textarea
                rows={2}
                value={stNotes}
                onChange={(e) => setStNotes(e.target.value)}
                placeholder="Ward assignment, certificates, remarks..."
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStaffDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingStaff}>
                {savingStaff && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingStaff ? "Save Updates" : "Add Staff Member"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ==============================================================
          STAFF 360° PROFILE MODAL
      ============================================================== */}
      <Dialog open={Boolean(profileStaff)} onOpenChange={(o) => !o && setProfileStaff(null)}>
        <DialogContent onClose={() => setProfileStaff(null)} className="sm:max-w-2xl">
          {profileStaff && (() => {
            const summary = staffMonthlyMetrics.get(profileStaff.id);
            const quotas = getQuotaUsage(profileStaff.id);
            const personLogs = attendance
              .filter((a) => a.staff_id === profileStaff.id)
              .sort((a, b) => b.attendance_date.localeCompare(a.attendance_date))
              .slice(0, 14);
            return (
              <div className="space-y-4">
                <DialogHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3 pr-6">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                          roleAvatarTint(profileStaff.role_category)
                        )}
                      >
                        {initialsOf(profileStaff.full_name)}
                      </div>
                      <div>
                        <DialogTitle>{profileStaff.full_name}</DialogTitle>
                        <DialogDescription>
                          {profileStaff.employee_code} · {profileStaff.designation || profileStaff.role_category}
                          {profileStaff.departments?.name ? ` · ${profileStaff.departments.name}` : ""}
                        </DialogDescription>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {profileStaff.staff_profile_id && (
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/print/staff/${profileStaff.staff_profile_id}`}>
                            Activity PDF
                          </Link>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const target = profileStaff;
                          setProfileStaff(null);
                          openEditStaff(target);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleSuspend(profileStaff)}
                      >
                        {profileStaff.status === "suspended" ? "Activate" : "Suspend"}
                      </Button>
                      {!profileStaff.deleted_at && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => setArchiveTarget(profileStaff)}
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </DialogHeader>

                {/* Contact Row */}
                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                  {profileStaff.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-brand-teal" />
                      {profileStaff.phone}
                    </span>
                  )}
                  {profileStaff.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5 text-brand-teal" />
                      {profileStaff.email}
                    </span>
                  )}
                  <span>Joined {formatDate(profileStaff.join_date)}</span>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
                  <div className="rounded-lg border border-border bg-background p-3">
                    <p className="text-muted-foreground">30d Attendance</p>
                    <p className="mt-1 text-lg font-semibold text-brand-teal tabular-nums">
                      {summary?.attPct ?? 100}%
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-3">
                    <p className="text-muted-foreground">Hours Worked</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {summary?.totalHours ?? 0}h
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-3">
                    <p className="text-muted-foreground">Late / Absent</p>
                    <p className="mt-1 text-lg font-semibold text-brand-orange tabular-nums">
                      {summary?.lateDays ?? 0} / {summary?.absentDays ?? 0}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-3">
                    <p className="text-muted-foreground">Base Salary</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {formatINR(Math.round(Number(profileStaff.base_salary_paise ?? 0) / 100))}
                    </p>
                  </div>
                </div>

                {/* Leave Quota Bars */}
                <div className="rounded-xl border border-border bg-background p-3.5 space-y-2.5">
                  <p className="text-xs font-semibold text-foreground">Leave Quota Remaining</p>
                  <div className="grid gap-3 sm:grid-cols-3 text-xs">
                    {[
                      { label: "Annual / Earned", used: quotas.earned, total: profileStaff.leave_quota_annual },
                      { label: "Sick Leave", used: quotas.sick, total: profileStaff.leave_quota_sick },
                      { label: "Casual Leave", used: quotas.casual, total: profileStaff.leave_quota_casual },
                    ].map((q) => (
                      <div key={q.label} className="space-y-1">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">{q.label}</span>
                          <span className="font-semibold tabular-nums">
                            {Math.max(0, q.total - q.used)}/{q.total}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-brand-teal"
                            style={{ width: `${q.total > 0 ? Math.min(100, (q.used / q.total) * 100) : 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent 14 Attendance Records */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-foreground">Recent Attendance Entries</p>
                  <div className="max-h-48 overflow-y-auto rounded-lg border border-border divide-y divide-border text-xs">
                    {personLogs.length === 0 ? (
                      <p className="p-3 text-muted-foreground">No attendance entries yet.</p>
                    ) : (
                      personLogs.map((l) => (
                        <div key={l.id} className="flex items-center justify-between px-3 py-2">
                          <div>
                            <span className="font-medium tabular-nums">
                              {formatDate(l.attendance_date)}
                            </span>
                            <span className="ml-2 text-muted-foreground">
                              {l.check_in_time || "-"} – {l.check_out_time || "-"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums text-muted-foreground">{l.worked_hours}h</span>
                            <Badge
                              variant="outline"
                              className={cn("text-[10px]", STATUS_CONFIG[l.status as AttendanceStatus]?.pill)}
                            >
                              {STATUS_CONFIG[l.status as AttendanceStatus]?.label ?? l.status}
                            </Badge>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Apply Leave Modal */}
      <Dialog open={leaveModalOpen} onOpenChange={setLeaveModalOpen}>
        <DialogContent onClose={() => setLeaveModalOpen(false)} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record / Apply Staff Leave</DialogTitle>
            <DialogDescription>
              Submit full-day, half-day, or multi-day leave for any hospital staff member.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateLeave} className="mt-3 space-y-3.5">
            <div className="space-y-1">
              <Label>Staff Member *</Label>
              <Select value={lvStaffId} onChange={(e) => setLvStaffId(e.target.value)}>
                {activeRoster.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.full_name} ({r.employee_code} · {r.role_category})
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Leave Type</Label>
                <Select value={lvType} onChange={(e) => setLvType(e.target.value)}>
                  <option value="casual">Casual Leave</option>
                  <option value="sick">Sick Leave</option>
                  <option value="earned">Earned / Annual</option>
                  <option value="emergency">Emergency</option>
                  <option value="comp_off">Comp-Off</option>
                  <option value="maternity">Maternity</option>
                  <option value="paternity">Paternity</option>
                  <option value="unpaid">Unpaid (LOP)</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Day Option</Label>
                <Select
                  value={lvDayPart}
                  onChange={(e) => setLvDayPart(e.target.value as typeof lvDayPart)}
                >
                  <option value="full_day">Full Day(s)</option>
                  <option value="first_half">First Half (0.5d)</option>
                  <option value="second_half">Second Half (0.5d)</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Start Date</Label>
                <Input type="date" required value={lvStart} onChange={(e) => setLvStart(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>End Date</Label>
                <Input
                  type="date"
                  required
                  disabled={lvDayPart !== "full_day"}
                  min={lvStart}
                  value={lvDayPart !== "full_day" ? lvStart : lvEnd}
                  onChange={(e) => setLvEnd(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Reason</Label>
              <Textarea
                rows={2}
                required
                value={lvReason}
                onChange={(e) => setLvReason(e.target.value)}
                placeholder="Reason for leave..."
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={lvAutoApprove}
                onChange={(e) => setLvAutoApprove(e.target.checked)}
                className="h-4 w-4 accent-brand-teal"
              />
              <span>Approve immediately and mark On Leave in Attendance</span>
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLeaveModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingLeave}>
                {savingLeave && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Leave
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review Leave Modal */}
      <Dialog open={Boolean(reviewTarget)} onOpenChange={(o) => !o && setReviewTarget(null)}>
        <DialogContent onClose={() => setReviewTarget(null)} className="sm:max-w-md">
          {reviewTarget && (
            <div className="space-y-3.5">
              <DialogHeader>
                <DialogTitle>
                  {reviewTarget.decision === "approved"
                    ? "Approve Leave Request?"
                    : "Reject Leave Request?"}
                </DialogTitle>
                <DialogDescription>
                  {rosterById.get(reviewTarget.leave.staff_id)?.full_name ?? "Staff"} ·{" "}
                  {formatDate(reviewTarget.leave.start_date)} to{" "}
                  {formatDate(reviewTarget.leave.end_date)} ({reviewTarget.leave.total_days}d)
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-1">
                <Label>Admin Review Note (optional)</Label>
                <Textarea
                  rows={2}
                  value={reviewRemarks}
                  onChange={(e) => setReviewRemarks(e.target.value)}
                  placeholder="Backup staff / approval remarks..."
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setReviewTarget(null)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant={reviewTarget.decision === "rejected" ? "destructive" : "default"}
                  disabled={reviewingLeave}
                  onClick={handleConfirmLeaveReview}
                >
                  {reviewingLeave && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm {reviewTarget.decision === "approved" ? "Approval" : "Rejection"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Holiday Modal */}
      <Dialog open={holidayModalOpen} onOpenChange={setHolidayModalOpen}>
        <DialogContent onClose={() => setHolidayModalOpen(false)} className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Hospital Holiday</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddHoliday} className="mt-3 space-y-3.5">
            <div className="space-y-1">
              <Label>Holiday Date</Label>
              <Input type="date" required value={holDate} onChange={(e) => setHolDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Title</Label>
              <Input
                required
                value={holTitle}
                onChange={(e) => setHolTitle(e.target.value)}
                placeholder="e.g. Independence Day"
              />
            </div>
            <div className="space-y-1">
              <Label>Type</Label>
              <Select value={holType} onChange={(e) => setHolType(e.target.value as typeof holType)}>
                <option value="public">Public Holiday</option>
                <option value="restricted">Restricted / Emergency Only</option>
                <option value="hospital_event">Hospital Event</option>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setHolidayModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingHoliday}>
                {savingHoliday && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Holiday
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Archive Confirmation */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(o) => !o && setArchiveTarget(null)}
        title="Archive staff member?"
        description={
          archiveTarget
            ? `Move ${archiveTarget.full_name} (${archiveTarget.employee_code}) to archived roster? Attendance and leave history remain preserved.`
            : ""
        }
        confirmLabel="Archive"
        destructive
        onConfirm={async () => {
          if (archiveTarget) await handleArchiveRestore(archiveTarget, false);
        }}
      />
    </div>
  );
}
