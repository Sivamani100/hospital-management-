import {
  Activity,
  BarChart3,
  BedDouble,
  Bookmark,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  FlaskConical,
  HeartPulse,
  HelpCircle,
  History,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  Package,
  Pill,
  ReceiptText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Tv,
  Users,
  UserPlus,
} from "lucide-react";
import type { StaffRole } from "@/lib/utils";

export interface NavItemConfig {
  label: string;
  shortLabel: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  roles: StaffRole[];
  section: "OP" | "LAB" | "PHARMACY" | "WORKSPACE" | "ADMIN";
  exact?: boolean;
}

export const NAV_SECTIONS: Record<NavItemConfig["section"], string> = {
  OP: "Outpatient (OP)",
  LAB: "Laboratory",
  PHARMACY: "Pharmacy",
  WORKSPACE: "Workspace",
  ADMIN: "Administration",
};

export const NAV_ITEMS: NavItemConfig[] = [
  // OP
  { label: "OP Desk", shortLabel: "Desk", href: "/op", icon: ClipboardList, roles: ["op_staff", "admin"], section: "OP", exact: true },
  { label: "New Patient", shortLabel: "New", href: "/op/new", icon: UserPlus, roles: ["op_staff", "admin"], section: "OP", exact: true },
  { label: "Old Patients", shortLabel: "Patients", href: "/op/patients", icon: Users, roles: ["op_staff", "admin"], section: "OP" },
  { label: "Appointments", shortLabel: "Appts", href: "/op/appointments", icon: CalendarClock, roles: ["op_staff", "admin"], section: "OP" },
  { label: "Token Display", shortLabel: "Tokens", href: "/display/tokens", icon: Tv, roles: ["op_staff", "admin"], section: "OP" },

  // LAB
  { label: "Lab Queue", shortLabel: "Queue", href: "/lab", icon: FlaskConical, roles: ["lab_tech", "admin"], section: "LAB", exact: true },
  { label: "Test Catalog", shortLabel: "Catalog", href: "/lab/catalog", icon: Activity, roles: ["lab_tech", "admin"], section: "LAB" },

  // PHARMACY
  { label: "Dispense & Bill", shortLabel: "Bill", href: "/pharmacy", icon: Pill, roles: ["pharmacist", "admin"], section: "PHARMACY", exact: true },
  { label: "Stock & GRN", shortLabel: "Stock", href: "/pharmacy/inventory", icon: Package, roles: ["pharmacist", "admin"], section: "PHARMACY" },

  // WORKSPACE
  { label: "Counter Shift", shortLabel: "Shift", href: "/shift", icon: Clock, roles: ["op_staff", "lab_tech", "pharmacist", "admin"], section: "WORKSPACE" },
  { label: "Saved & Pinned", shortLabel: "Saved", href: "/saved", icon: Bookmark, roles: ["op_staff", "lab_tech", "pharmacist", "admin"], section: "WORKSPACE" },
  { label: "Recent Activity", shortLabel: "History", href: "/history", icon: History, roles: ["op_staff", "lab_tech", "pharmacist", "admin"], section: "WORKSPACE" },
  { label: "Support & Help", shortLabel: "Support", href: "/support", icon: LifeBuoy, roles: ["op_staff", "lab_tech", "pharmacist", "admin"], section: "WORKSPACE" },
  { label: "Help Center", shortLabel: "Guides", href: "/help", icon: HelpCircle, roles: ["op_staff", "lab_tech", "pharmacist", "admin"], section: "WORKSPACE" },

  // ADMIN
  { label: "Overview", shortLabel: "Home", href: "/admin", icon: LayoutDashboard, roles: ["admin"], section: "ADMIN", exact: true },
  { label: "Analytics & P&L", shortLabel: "Reports", href: "/admin/analytics", icon: BarChart3, roles: ["admin"], section: "ADMIN" },
  { label: "Patients & Bills", shortLabel: "Bills", href: "/admin/patients", icon: ReceiptText, roles: ["admin"], section: "ADMIN" },
  { label: "IP & Bed Matrix", shortLabel: "IP Beds", href: "/admin/ip", icon: BedDouble, roles: ["admin"], section: "ADMIN" },
  { label: "Users & Staff", shortLabel: "Users", href: "/admin/staff", icon: Users, roles: ["admin"], section: "ADMIN" },
  { label: "Roles & Access", shortLabel: "Roles", href: "/admin/roles", icon: ShieldCheck, roles: ["admin"], section: "ADMIN" },
  { label: "Approvals Queue", shortLabel: "Approvals", href: "/admin/approvals", icon: ClipboardCheck, roles: ["admin"], section: "ADMIN" },
  { label: "Support Desk", shortLabel: "Tickets", href: "/admin/support", icon: LifeBuoy, roles: ["admin"], section: "ADMIN" },
  { label: "Announcements", shortLabel: "Notices", href: "/admin/announcements", icon: Megaphone, roles: ["admin"], section: "ADMIN" },
  { label: "Master Catalog", shortLabel: "Catalog", href: "/admin/manage", icon: Settings, roles: ["admin"], section: "ADMIN" },
  { label: "Import / Export", shortLabel: "CSV/XLS", href: "/admin/imports", icon: FileSpreadsheet, roles: ["admin"], section: "ADMIN" },
  { label: "Security Events", shortLabel: "Security", href: "/admin/security", icon: ShieldAlert, roles: ["admin"], section: "ADMIN" },
  { label: "Recycle Bin", shortLabel: "Trash", href: "/admin/recycle-bin", icon: Trash2, roles: ["admin"], section: "ADMIN" },
  { label: "Feature Flags", shortLabel: "Flags", href: "/admin/settings", icon: Sliders, roles: ["admin"], section: "ADMIN" },
  { label: "System Health", shortLabel: "Health", href: "/admin/health", icon: HeartPulse, roles: ["admin"], section: "ADMIN" },
];
