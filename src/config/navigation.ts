import {
  Activity,
  AlertTriangle,
  BarChart3,
  BedDouble,
  Bell,
  Bookmark,
  Calculator,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  Clock,
  CopyCheck,
  FileCheck2,
  FileSpreadsheet,
  FlaskConical,
  HeartPulse,
  History,
  LayoutDashboard,
  ListOrdered,
  Megaphone,
  MessageCircleHeart,
  MessageSquareText,
  Package,
  PackagePlus,
  PhoneCall,
  Pill,
  ReceiptText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Stethoscope,
  TestTube2,
  Trash2,
  Truck,
  Tv,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import type { StaffRole } from "@/lib/utils";

export interface NavItemConfig {
  label: string;
  shortLabel: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  roles: StaffRole[];
  section: "DOCTOR" | "OP" | "LAB" | "PHARMACY" | "ADMIN_MAIN" | "ADMIN_OPS" | "ADMIN_GOV" | "DESK";
  exact?: boolean;
  badgeTone?: "teal" | "orange";
}

export const NAV_SECTIONS: Record<NavItemConfig["section"], string> = {
  DOCTOR: "Doctor Console",
  OP: "Outpatient (OP)",
  LAB: "Laboratory",
  PHARMACY: "Pharmacy",
  ADMIN_MAIN: "Hospital Overview",
  ADMIN_OPS: "Operations & Catalog",
  ADMIN_GOV: "Governance & System",
  DESK: "My Desk",
};

/**
 * STRICT ROLE SEPARATION:
 * Each role sees ONLY the screens belonging to its own department.
 * - admin      -> Admin suite only (zero OP/Lab/Pharmacy/Doctor counter links)
 * - doctor     -> Doctor clinical console only (own queue, patients, prescriptions, IP, schedule)
 * - op_staff   -> OP reception suite only
 * - lab_tech   -> Laboratory suite only
 * - pharmacist -> Pharmacy suite only
 */
export const NAV_ITEMS: NavItemConfig[] = [
  // ================= DOCTOR CONSOLE ONLY =================
  { label: "Consultation Queue", shortLabel: "Queue", href: "/doctor", icon: Stethoscope, roles: ["doctor"], section: "DOCTOR", exact: true, badgeTone: "orange" },
  { label: "My Patients", shortLabel: "Patients", href: "/doctor/patients", icon: Users, roles: ["doctor"], section: "DOCTOR", badgeTone: "teal" },
  { label: "Prescriptions (Rx)", shortLabel: "Rx", href: "/doctor/prescriptions", icon: ClipboardList, roles: ["doctor"], section: "DOCTOR", badgeTone: "teal" },
  { label: "IP Rounds & Discharge", shortLabel: "IP Beds", href: "/doctor/ip", icon: BedDouble, roles: ["doctor"], section: "DOCTOR", badgeTone: "orange" },
  { label: "My Schedule & Leave", shortLabel: "Schedule", href: "/doctor/schedules", icon: CalendarClock, roles: ["doctor"], section: "DOCTOR", badgeTone: "teal" },
  // ================= OP RECEPTION ONLY =================
  { label: "OP Desk", shortLabel: "Desk", href: "/op", icon: ClipboardList, roles: ["op_staff"], section: "OP", exact: true },
  { label: "New Patient", shortLabel: "New", href: "/op/new", icon: UserPlus, roles: ["op_staff"], section: "OP", exact: true },
  { label: "Old Patients", shortLabel: "Patients", href: "/op/patients", icon: Users, roles: ["op_staff"], section: "OP", badgeTone: "teal" },
  { label: "MR Queue", shortLabel: "MR Queue", href: "/op/queue", icon: ListOrdered, roles: ["op_staff"], section: "OP", badgeTone: "orange" },
  { label: "Follow-Ups", shortLabel: "Follow-Up", href: "/op/followups", icon: PhoneCall, roles: ["op_staff"], section: "OP", badgeTone: "orange" },
  { label: "Appointments", shortLabel: "Appts", href: "/op/appointments", icon: CalendarClock, roles: ["op_staff"], section: "OP", badgeTone: "teal" },
  { label: "Doctor Schedules", shortLabel: "Timings", href: "/op/schedules", icon: Clock, roles: ["op_staff"], section: "OP", badgeTone: "teal" },
  { label: "WhatsApp & Calls", shortLabel: "Outreach", href: "/op/outreach", icon: MessageCircleHeart, roles: ["op_staff"], section: "OP", badgeTone: "orange" },
  { label: "Waiting Room TV", shortLabel: "TV", href: "/display/tokens", icon: Tv, roles: ["op_staff"], section: "OP" },

  // ================= LABORATORY ONLY =================
  { label: "Lab Queue", shortLabel: "Queue", href: "/lab", icon: FlaskConical, roles: ["lab_tech"], section: "LAB", exact: true, badgeTone: "orange" },
  { label: "Sample Tracker", shortLabel: "Samples", href: "/lab/samples", icon: TestTube2, roles: ["lab_tech"], section: "LAB", badgeTone: "orange" },
  { label: "Critical & TAT", shortLabel: "Critical", href: "/lab/critical", icon: AlertTriangle, roles: ["lab_tech"], section: "LAB", badgeTone: "orange" },
  { label: "Reports Register", shortLabel: "Reports", href: "/lab/reports", icon: FileCheck2, roles: ["lab_tech"], section: "LAB", badgeTone: "teal" },
  { label: "Test Catalog", shortLabel: "Catalog", href: "/lab/catalog", icon: Activity, roles: ["lab_tech"], section: "LAB", badgeTone: "teal" },

  // ================= PHARMACY ONLY =================
  { label: "Dispense & Bill", shortLabel: "Bill", href: "/pharmacy", icon: Pill, roles: ["pharmacist"], section: "PHARMACY", exact: true },
  { label: "Sales History", shortLabel: "Sales", href: "/pharmacy/sales", icon: ReceiptText, roles: ["pharmacist"], section: "PHARMACY", badgeTone: "teal" },
  { label: "Stock & GRN", shortLabel: "Stock", href: "/pharmacy/inventory", icon: Package, roles: ["pharmacist"], section: "PHARMACY", badgeTone: "teal" },
  { label: "Expiry & Low Stock", shortLabel: "Alerts", href: "/pharmacy/alerts", icon: AlertTriangle, roles: ["pharmacist"], section: "PHARMACY", badgeTone: "orange" },
  { label: "Reorder & PO", shortLabel: "Reorder", href: "/pharmacy/reorder", icon: PackagePlus, roles: ["pharmacist"], section: "PHARMACY", badgeTone: "orange" },
  { label: "Suppliers", shortLabel: "Suppliers", href: "/pharmacy/suppliers", icon: Truck, roles: ["pharmacist"], section: "PHARMACY", badgeTone: "teal" },

  // ================= COUNTER & DOCTOR WORKSPACE (Non-Admin) =================
  { label: "Alerts Center", shortLabel: "Alerts", href: "/notifications", icon: Bell, roles: ["op_staff", "lab_tech", "pharmacist", "doctor"], section: "DESK", badgeTone: "orange" },
  { label: "Messages & Bulletins", shortLabel: "Messages", href: "/messages", icon: MessageSquareText, roles: ["op_staff", "lab_tech", "pharmacist", "doctor"], section: "DESK", badgeTone: "teal" },
  { label: "Counter Shift", shortLabel: "Shift", href: "/shift", icon: Clock, roles: ["op_staff", "lab_tech", "pharmacist"], section: "DESK" },
  { label: "Saved Items", shortLabel: "Saved", href: "/saved", icon: Bookmark, roles: ["op_staff", "lab_tech", "pharmacist", "doctor"], section: "DESK" },
  { label: "My Activity", shortLabel: "History", href: "/history", icon: History, roles: ["op_staff", "lab_tech", "pharmacist", "doctor"], section: "DESK" },

  // ================= ADMIN SUITE ONLY =================
  { label: "Overview", shortLabel: "Home", href: "/admin", icon: LayoutDashboard, roles: ["admin"], section: "ADMIN_MAIN", exact: true },
  { label: "Analytics & P&L", shortLabel: "P&L", href: "/admin/analytics", icon: BarChart3, roles: ["admin"], section: "ADMIN_MAIN" },
  { label: "GST & Payouts", shortLabel: "Finance", href: "/admin/finance", icon: Calculator, roles: ["admin"], section: "ADMIN_MAIN" },
  { label: "Approvals Queue", shortLabel: "Approvals", href: "/admin/approvals", icon: ClipboardCheck, roles: ["admin"], section: "ADMIN_MAIN", badgeTone: "orange" },

  { label: "Patients & Bills", shortLabel: "Bills", href: "/admin/patients", icon: ReceiptText, roles: ["admin"], section: "ADMIN_OPS", badgeTone: "teal" },
  { label: "Duplicate Finder", shortLabel: "Duplicates", href: "/admin/duplicates", icon: CopyCheck, roles: ["admin"], section: "ADMIN_OPS" },
  { label: "IP Wards & Beds", shortLabel: "IP Beds", href: "/admin/ip", icon: BedDouble, roles: ["admin"], section: "ADMIN_OPS", badgeTone: "orange" },
  { label: "Doctor Schedules", shortLabel: "Schedules", href: "/admin/schedules", icon: CalendarClock, roles: ["admin"], section: "ADMIN_OPS", badgeTone: "teal" },
  { label: "Shift Oversight", shortLabel: "Shifts", href: "/admin/shifts", icon: Clock, roles: ["admin"], section: "ADMIN_OPS", badgeTone: "teal" },
  { label: "Master Catalog", shortLabel: "Catalog", href: "/admin/manage", icon: Settings, roles: ["admin"], section: "ADMIN_OPS" },
  { label: "WhatsApp & Calls", shortLabel: "Outreach", href: "/admin/outreach", icon: MessageCircleHeart, roles: ["admin"], section: "ADMIN_OPS", badgeTone: "orange" },
  { label: "Import & Export", shortLabel: "CSV", href: "/admin/imports", icon: FileSpreadsheet, roles: ["admin"], section: "ADMIN_OPS" },

  { label: "Staff & Attendance", shortLabel: "Attendance", href: "/admin/attendance", icon: UserCheck, roles: ["admin"], section: "ADMIN_GOV", badgeTone: "teal" },
  { label: "Staff & Access", shortLabel: "Staff", href: "/admin/staff", icon: Users, roles: ["admin"], section: "ADMIN_GOV", badgeTone: "teal" },
  { label: "Permissions", shortLabel: "Roles", href: "/admin/roles", icon: ShieldCheck, roles: ["admin"], section: "ADMIN_GOV" },
  { label: "Announcements", shortLabel: "Notices", href: "/admin/announcements", icon: Megaphone, roles: ["admin"], section: "ADMIN_GOV", badgeTone: "teal" },
  { label: "Messages & Alerts", shortLabel: "Alerts", href: "/messages", icon: MessageSquareText, roles: ["admin"], section: "ADMIN_GOV", badgeTone: "orange" },
  { label: "Security & Audit", shortLabel: "Security", href: "/admin/security", icon: ShieldAlert, roles: ["admin"], section: "ADMIN_GOV" },
  { label: "Recycle Bin", shortLabel: "Trash", href: "/admin/recycle-bin", icon: Trash2, roles: ["admin"], section: "ADMIN_GOV", badgeTone: "orange" },
  { label: "Hospital Settings", shortLabel: "Settings", href: "/admin/settings", icon: Sliders, roles: ["admin"], section: "ADMIN_GOV" },
  { label: "System Health", shortLabel: "Health", href: "/admin/health", icon: HeartPulse, roles: ["admin"], section: "ADMIN_GOV" },
];
