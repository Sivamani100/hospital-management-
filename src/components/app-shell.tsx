"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  BedDouble,
  CalendarClock,
  ClipboardList,
  Clock,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MoreHorizontal,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { cn, getInitials, ROLE_LABELS, type StaffRole } from "@/lib/utils";
import type { StaffProfile } from "@/types/hospital";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RefSearchBox } from "@/components/ref-search-box";

interface NavItem {
  label: string;
  shortLabel: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  roles: StaffRole[];
  section: "OP" | "LAB" | "PHARMACY" | "SHIFT" | "ADMIN";
  exact?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "OP Desk", shortLabel: "Desk", href: "/op", icon: ClipboardList, roles: ["op_staff", "admin"], section: "OP", exact: true },
  { label: "New Patient", shortLabel: "New", href: "/op/new", icon: UserPlus, roles: ["op_staff", "admin"], section: "OP", exact: true },
  { label: "Old Patients", shortLabel: "Patients", href: "/op/patients", icon: Users, roles: ["op_staff", "admin"], section: "OP" },
  { label: "Appointments", shortLabel: "Appts", href: "/op/appointments", icon: CalendarClock, roles: ["op_staff", "admin"], section: "OP" },

  { label: "Lab Queue", shortLabel: "Queue", href: "/lab", icon: FlaskConical, roles: ["lab_tech", "admin"], section: "LAB" },
  { label: "Test Catalog", shortLabel: "Catalog", href: "/lab/catalog", icon: Activity, roles: ["lab_tech", "admin"], section: "LAB" },

  { label: "Dispense & Bill", shortLabel: "Bill", href: "/pharmacy", icon: Pill, roles: ["pharmacist", "admin"], section: "PHARMACY", exact: true },
  { label: "Stock & GRN", shortLabel: "Stock", href: "/pharmacy/inventory", icon: Package, roles: ["pharmacist", "admin"], section: "PHARMACY" },

  { label: "Counter Shift", shortLabel: "Shift", href: "/shift", icon: Clock, roles: ["op_staff", "lab_tech", "pharmacist", "admin"], section: "SHIFT" },

  { label: "Overview", shortLabel: "Overview", href: "/admin", icon: LayoutDashboard, roles: ["admin"], section: "ADMIN", exact: true },
  { label: "Analytics & P&L", shortLabel: "Reports", href: "/admin/analytics", icon: BarChart3, roles: ["admin"], section: "ADMIN" },
  { label: "Patients & Bills", shortLabel: "Bills", href: "/admin/patients", icon: ReceiptText, roles: ["admin"], section: "ADMIN" },
  { label: "IP & Bed Matrix", shortLabel: "IP Beds", href: "/admin/ip", icon: BedDouble, roles: ["admin"], section: "ADMIN" },
  { label: "Staff & Audit", shortLabel: "Staff", href: "/admin/staff", icon: ShieldCheck, roles: ["admin"], section: "ADMIN" },
  { label: "Master Catalog", shortLabel: "Catalog", href: "/admin/manage", icon: Settings, roles: ["admin"], section: "ADMIN" },
];

const SECTION_LABELS: Record<NavItem["section"], string> = {
  OP: "Outpatient (OP)",
  LAB: "Laboratory",
  PHARMACY: "Pharmacy",
  SHIFT: "Desk Operations",
  ADMIN: "Administration",
};

export interface NoticeBannerItem {
  id: string;
  title: string;
  body: string;
  priority: string;
}

export function AppShell({
  staff,
  title,
  actions,
  notices = [],
  children,
}: {
  staff: StaffProfile;
  title?: string;
  actions?: React.ReactNode;
  notices?: NoticeBannerItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [dismissedNoticeIds, setDismissedNoticeIds] = React.useState<string[]>([]);

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(staff.role));
  const sections = Array.from(new Set(visibleItems.map((i) => i.section)));

  const homeHref =
    staff.role === "admin"
      ? "/admin"
      : staff.role === "op_staff"
        ? "/op"
        : staff.role === "lab_tech"
          ? "/lab"
          : "/pharmacy";

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    if (item.href === "/op/patients" && pathname.startsWith("/op/patient/")) return true;
    return pathname === item.href || pathname.startsWith(item.href + "/");
  };

  // Keyboard Ctrl+K global quick search for OP / Admin / Pharmacy
  React.useEffect(() => {
    if (staff.role === "lab_tech") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [staff.role]);

  // Mobile Bottom Nav items (role-aware, max 5 clean thumb buttons)
  const bottomNavItems = React.useMemo(() => {
    if (staff.role === "admin") {
      return [
        visibleItems.find((i) => i.href === "/admin")!,
        visibleItems.find((i) => i.href === "/op")!,
        visibleItems.find((i) => i.href === "/lab")!,
        visibleItems.find((i) => i.href === "/pharmacy")!,
      ].filter(Boolean);
    }
    if (staff.role === "op_staff") {
      return [
        visibleItems.find((i) => i.href === "/op")!,
        visibleItems.find((i) => i.href === "/op/new")!,
        visibleItems.find((i) => i.href === "/op/patients")!,
        visibleItems.find((i) => i.href === "/op/appointments")!,
        visibleItems.find((i) => i.href === "/shift")!,
      ].filter(Boolean);
    }
    return visibleItems.slice(0, 4);
  }, [staff.role, visibleItems]);

  const activeNotices = notices.filter((n) => !dismissedNoticeIds.includes(n.id));

  const renderSidebar = (isMobile = false) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-3.5">
        <Link
          href={homeHref}
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center overflow-hidden"
        >
          {!isMobile && collapsed ? (
            <img
              src="/brand/logo-mark.png"
              alt="Swetha Hospitals"
              className="h-6 w-auto mx-auto object-contain"
            />
          ) : (
            <img
              src="/brand/logo-horizontal.png"
              alt="Swetha Hospitals"
              className="h-7 w-auto object-contain"
            />
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted cursor-pointer"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            className="hidden lg:inline-flex rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3.5 space-y-5">
        {sections.map((section) => {
          const items = visibleItems.filter((i) => i.section === section);
          return (
            <div key={section}>
              {(!collapsed || isMobile) && (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/80">
                  {SECTION_LABELS[section]}
                </p>
              )}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const active = isActive(item);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={!isMobile && collapsed ? item.label : undefined}
                      onClick={() => isMobile && setMobileOpen(false)}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                        !isMobile && collapsed && "justify-center px-0",
                        active
                          ? "bg-brand-teal-soft text-brand-teal"
                          : "text-brand-graphite hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active
                            ? "text-brand-teal"
                            : "text-muted-foreground group-hover:text-foreground"
                        )}
                        strokeWidth={active ? 2 : 1.75}
                      />
                      {(isMobile || !collapsed) && (
                        <>
                          <span className="truncate">{item.label}</span>
                          {active && (
                            <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-orange shrink-0" />
                          )}
                        </>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Staff Footer */}
      <div className="shrink-0 border-t border-border p-2.5">
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-md px-2 py-2",
            !isMobile && collapsed && "flex-col justify-center px-0 gap-2"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-brand-teal/20 bg-brand-teal-soft text-xs font-semibold text-brand-teal">
            {getInitials(staff.full_name)}
          </div>
          {(isMobile || !collapsed) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-foreground">
                {staff.full_name}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {ROLE_LABELS[staff.role]}
              </p>
            </div>
          )}
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              title="Sign out"
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-brand-orange transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-background overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:flex-col lg:border-r lg:border-border transition-[width] duration-150 no-print",
          collapsed ? "lg:w-[68px]" : "lg:w-[236px]"
        )}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Slide-over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-[#060606]/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[268px] max-w-[85vw] border-r border-border shadow-xl">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-[padding] duration-150",
          collapsed ? "lg:pl-[68px]" : "lg:pl-[236px]"
        )}
      >
        {/* Sticky Top App Bar (Desktop + Mobile) */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2.5 border-b border-border bg-white/95 backdrop-blur-xs px-3 sm:px-4 lg:px-6 no-print">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted lg:hidden cursor-pointer"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <img
              src="/brand/logo-mark.png"
              alt="Swetha Hospitals"
              className="h-5 w-auto shrink-0 object-contain lg:hidden"
            />
            <Activity className="hidden lg:block h-3.5 w-3.5 text-brand-teal shrink-0" strokeWidth={2} />
            <h1 className="truncate text-[14px] sm:text-[15px] font-semibold tracking-tight text-foreground">
              {title ?? "Swetha Hospitals"}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {staff.role !== "lab_tech" && (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-muted/40 px-2.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                title="Quick patient lookup (Ctrl+K)"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Find patient...</span>
                <kbd className="hidden xl:inline-flex rounded border border-border bg-white px-1 font-mono text-[10px]">
                  Ctrl K
                </kbd>
              </button>
            )}
            {actions && <div className="hidden sm:flex items-center gap-2">{actions}</div>}
          </div>
        </header>

        {/* Active Hospital Notices Banner */}
        {activeNotices.length > 0 && (
          <div className="space-y-1.5 px-3 pt-3 sm:px-4 lg:px-8 no-print">
            {activeNotices.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "mx-auto flex max-w-[1320px] items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs",
                  n.priority === "urgent"
                    ? "border-brand-orange/35 bg-brand-orange-soft text-[#9a3207]"
                    : "border-brand-teal/20 bg-brand-teal-soft text-brand-teal"
                )}
              >
                <div className="flex items-start gap-2 min-w-0">
                  <Megaphone className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="font-semibold">{n.title}</span>
                    {n.body && <span className="opacity-90"> — {n.body}</span>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedNoticeIds((prev) => [...prev, n.id])}
                  className="rounded p-0.5 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                  aria-label="Dismiss notice"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 px-3 py-4 pb-24 sm:px-4 sm:py-5 lg:px-8 lg:py-6 lg:pb-8">
          <div className="mx-auto w-full max-w-[1320px]">
            {/* Mobile-only secondary actions strip */}
            {actions && (
              <div className="mb-4 flex flex-wrap items-center gap-2 sm:hidden no-print">
                {actions}
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-border bg-white/95 backdrop-blur-sm lg:hidden no-print pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid h-16 grid-flow-col auto-cols-fr">
          {bottomNavItems.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-colors",
                  active ? "text-brand-teal" : "text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                    active && "bg-brand-teal-soft text-brand-teal"
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={active ? 2.2 : 1.75} />
                </span>
                <span className="truncate max-w-full leading-none">{item.shortLabel}</span>
              </Link>
            );
          })}
          {staff.role === "admin" && (
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium text-muted-foreground cursor-pointer"
            >
              <span className="flex h-7 w-11 items-center justify-center rounded-full">
                <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <span className="leading-none">More</span>
            </button>
          )}
        </div>
      </nav>

      {/* Global Quick Patient Lookup Dialog */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-lg p-5" onClose={() => setSearchOpen(false)}>
          <DialogHeader className="mb-3">
            <DialogTitle>Quick Patient Search</DialogTitle>
          </DialogHeader>
          <RefSearchBox
            autoFocus
            targetBasePath="/op/patient"
            placeholder="Type 6-digit Ref No (000101), name, or phone..."
            onSelect={(p) => {
              setSearchOpen(false);
              window.location.href =
                staff.role === "pharmacist"
                  ? `/pharmacy?ref=${p.ref_no}`
                  : `/op/patient/${p.ref_no}`;
            }}
          />
          <p className="mt-3 text-[11px] text-muted-foreground">
            Use arrow keys and press Enter to jump directly to the patient profile.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
