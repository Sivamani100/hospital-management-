"use client";

import * as React from "react";
import { Activity, Menu } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type ShellVariant = "op" | "lab" | "pharmacy" | "admin" | "doctor" | "desk";

const SIDEBAR_GROUPS: Record<ShellVariant, { labelWidth: string; rows: number }[]> = {
  op: [
    { labelWidth: "w-24", rows: 8 },
    { labelWidth: "w-16", rows: 5 },
  ],
  lab: [
    { labelWidth: "w-20", rows: 5 },
    { labelWidth: "w-16", rows: 5 },
  ],
  pharmacy: [
    { labelWidth: "w-20", rows: 6 },
    { labelWidth: "w-16", rows: 5 },
  ],
  admin: [
    { labelWidth: "w-28", rows: 4 },
    { labelWidth: "w-28", rows: 7 },
    { labelWidth: "w-32", rows: 7 },
  ],
  doctor: [
    { labelWidth: "w-24", rows: 5 },
    { labelWidth: "w-16", rows: 4 },
  ],
  desk: [
    { labelWidth: "w-20", rows: 6 },
    { labelWidth: "w-16", rows: 4 },
  ],
};

const BOTTOM_TAB_COUNT: Record<ShellVariant, number> = {
  op: 5,
  lab: 4,
  pharmacy: 5,
  admin: 5,
  doctor: 5,
  desk: 5,
};

function useSidebarCollapsedHint(): boolean {
  const subscribe = React.useCallback((cb: () => void) => {
    const h = () => cb();
    window.addEventListener("storage", h);
    window.addEventListener("swetha-bool-sh_sidebar_collapsed", h);
    return () => {
      window.removeEventListener("storage", h);
      window.removeEventListener("swetha-bool-sh_sidebar_collapsed", h);
    };
  }, []);
  const getSnapshot = React.useCallback(() => {
    try {
      return window.localStorage.getItem("sh_sidebar_collapsed") === "true" ? "true" : "false";
    } catch {
      return "false";
    }
  }, []);
  return React.useSyncExternalStore(subscribe, getSnapshot, () => "false") === "true";
}

/**
 * Full-layout AppShell chrome skeleton.
 * Zero I/O, zero auth calls, matches AppShell dimensions pixel-for-pixel so
 * route transitions feel instantaneous with zero layout flash.
 */
export function ShellSkeleton({
  variant = "desk",
  title,
  showBack = false,
  showAction = false,
  showSearch = true,
  children,
}: {
  variant?: ShellVariant;
  title?: string;
  showBack?: boolean;
  showAction?: boolean;
  showSearch?: boolean;
  children: React.ReactNode;
}) {
  const collapsed = useSidebarCollapsedHint();
  const groups = SIDEBAR_GROUPS[variant];
  const tabCount = BOTTOM_TAB_COUNT[variant];

  return (
    <div
      className="flex min-h-screen w-full bg-background overflow-x-clip"
      role="status"
      aria-busy="true"
      aria-label={title ? `Loading ${title}` : "Loading page"}
    >
      {/* Top shimmer accent line indicating active navigation */}
      <div className="fixed inset-x-0 top-0 z-50 h-[2px] overflow-hidden bg-brand-teal/10 pointer-events-none no-print">
        <div className="nav-progress-bar h-full w-1/2 rounded-full bg-gradient-to-r from-brand-teal via-brand-orange to-brand-teal" />
      </div>

      {/* Desktop Fixed Sidebar Skeleton */}
      <aside
        className={cn(
          "hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:flex-col lg:border-r lg:border-border bg-card no-print",
          collapsed ? "lg:w-[68px]" : "lg:w-[240px]"
        )}
      >
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-border px-3",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          {!collapsed && (
            <img
              src="/brand/logo-horizontal.png"
              alt="Swetha Hospitals"
              className="h-7 w-auto object-contain opacity-90"
            />
          )}
          <Skeleton className="h-8 w-8 rounded-md shrink-0" />
        </div>

        <div className="flex-1 overflow-hidden px-2.5 py-3.5 space-y-5">
          {groups.map((g, gi) => (
            <div key={gi} className="space-y-1">
              {!collapsed && <Skeleton className={cn("mb-2 ml-2.5 h-2.5 rounded", g.labelWidth)} />}
              {Array.from({ length: g.rows }).map((_, ri) => (
                <div
                  key={ri}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-2.5 py-1.5",
                    collapsed && "justify-center px-0"
                  )}
                >
                  <Skeleton className="h-4 w-4 rounded shrink-0" />
                  {!collapsed && (
                    <Skeleton
                      className={cn(
                        "h-3.5 rounded",
                        ri % 3 === 0 ? "w-28" : ri % 3 === 1 ? "w-24" : "w-32"
                      )}
                    />
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="shrink-0 border-t border-border p-2.5">
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2 py-1.5",
              collapsed && "flex-col justify-center px-0 gap-2"
            )}
          >
            <Skeleton className="h-8 w-8 rounded-md shrink-0" />
            {!collapsed && (
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-24 rounded" />
                <Skeleton className="h-2.5 w-16 rounded" />
              </div>
            )}
            <Skeleton className="h-7 w-7 rounded-md shrink-0" />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col",
          collapsed ? "lg:pl-[68px]" : "lg:pl-[240px]"
        )}
      >
        {/* Sticky Top Header Skeleton */}
        <header className="mobile-app-header lg:shadow-none sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 backdrop-blur-md px-3 sm:px-4 lg:px-6 no-print">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground/60 lg:hidden">
              <Menu className="h-4 w-4" />
            </span>
            {showBack && <Skeleton className="h-9 w-9 rounded-md shrink-0" />}
            <Activity className="hidden lg:block h-3.5 w-3.5 text-brand-teal/60 shrink-0" strokeWidth={2} />
            {title ? (
              <span className="truncate text-[14px] sm:text-[15px] font-semibold tracking-tight text-foreground/80">
                {title}
              </span>
            ) : (
              <Skeleton className="h-4 w-36 rounded" />
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {showSearch && variant !== "lab" && <Skeleton className="h-9 w-9 md:w-20 rounded-md" />}
            <Skeleton className="h-9 w-12 rounded-md" />
            <Skeleton className="h-9 w-9 rounded-md" />
            <Skeleton className="h-9 w-9 rounded-md" />
            <Skeleton className="h-9 w-9 rounded-md" />
            {showAction && <Skeleton className="hidden md:block h-8 w-28 rounded-md ml-1" />}
          </div>
        </header>

        {/* Body Content */}
        <main className="flex-1 px-3 py-4 pb-24 sm:px-4 sm:py-5 lg:px-8 lg:py-6 lg:pb-8">
          <div className="mx-auto w-full max-w-[1440px]">
            {showAction && (
              <div className="mb-4 flex gap-2 md:hidden no-print">
                <Skeleton className="h-9 w-32 rounded-md" />
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav Skeleton */}
      <nav
        aria-hidden="true"
        className="mobile-bottom-nav fixed bottom-0 inset-x-0 z-30 border-t border-border bg-card/95 backdrop-blur-md lg:hidden no-print pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid h-[68px] grid-flow-col auto-cols-fr">
          {Array.from({ length: tabCount }).map((_, i) => (
            <div key={i} className="flex flex-col items-center justify-center gap-1.5 px-1">
              <Skeleton className={cn("h-6 w-11 rounded-full", i === 0 && "opacity-90")} />
              <Skeleton className="h-2 w-9 rounded" />
            </div>
          ))}
        </div>
      </nav>
    </div>
  );
}

/* =========================================================================
   SHARED BUILDING BLOCKS
   ========================================================================= */

function KpiGridSkeleton({ count = 4, colsClass }: { count?: number; colsClass?: string }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3",
        colsClass ?? (count === 3 ? "lg:grid-cols-3" : count === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4")
      )}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-lg border border-border bg-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-24 rounded" />
            <Skeleton className="h-4 w-4 rounded" />
          </div>
          <Skeleton className="h-7 w-20 rounded" />
          <Skeleton className="h-2.5 w-28 rounded" />
        </div>
      ))}
    </div>
  );
}

function TableRowsSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <>
      {/* Mobile Card List Skeleton */}
      <div className="space-y-2.5 sm:hidden">
        {Array.from({ length: Math.min(rows, 5) }).map((_, i) => (
          <div key={i} className="rounded-lg border border-border bg-card p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-32 rounded" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-3 w-3/4 rounded" />
            <div className="flex items-center justify-between pt-1">
              <Skeleton className="h-3 w-20 rounded" />
              <Skeleton className="h-8 w-20 rounded-md" />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table Skeleton */}
      <div className="hidden sm:block overflow-hidden rounded-lg border border-border bg-card">
        <div className="grid grid-flow-col auto-cols-fr gap-4 border-b border-border bg-muted/35 px-4 py-3">
          {Array.from({ length: cols }).map((_, i) => (
            <Skeleton key={i} className={cn("h-3 rounded", i === 0 ? "w-24" : i === cols - 1 ? "w-14 ml-auto" : "w-20")} />
          ))}
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: rows }).map((_, r) => (
            <div key={r} className="grid grid-flow-col auto-cols-fr items-center gap-4 px-4 py-3.5">
              {Array.from({ length: cols }).map((_, c) => (
                <Skeleton
                  key={c}
                  className={cn(
                    "h-3.5 rounded",
                    c === 0
                      ? "w-28"
                      : c === cols - 1
                        ? "h-7 w-16 rounded-md ml-auto"
                        : r % 2 === 0
                          ? "w-24"
                          : "w-20"
                  )}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* =========================================================================
   SCREEN-MATCHED FULL LAYOUT SKELETON TEMPLATES
   ========================================================================= */

/** Legacy compact fallback exported for backward compatibility. */
export function PageSkeleton() {
  return (
    <div className="space-y-5">
      <KpiGridSkeleton count={4} />
      <TableRowsSkeleton rows={5} cols={4} />
    </div>
  );
}

/** Main portal dashboards: /op, /lab, /admin */
export function DashboardSkeleton({ variant = "op" }: { variant?: "op" | "lab" | "admin" }) {
  if (variant === "admin") {
    return (
      <div className="space-y-5">
        <KpiGridSkeleton count={4} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-border bg-card p-3.5 space-y-2">
              <Skeleton className="h-3 w-20 rounded" />
              <Skeleton className="h-5 w-16 rounded" />
            </div>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-lg border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-44 rounded" />
                <Skeleton className="h-3 w-64 rounded" />
              </div>
              <Skeleton className="h-7 w-24 rounded-md" />
            </div>
            <div className="flex h-[240px] items-end gap-3 pt-4">
              {[42, 68, 55, 82, 60, 74, 90].map((h, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-2 h-full justify-end">
                  <Skeleton className="w-full rounded-t-md" style={{ height: `${h}%` }} />
                  <Skeleton className="h-2.5 w-10 rounded" />
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-5 space-y-3.5">
            <Skeleton className="h-4 w-36 rounded" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex justify-between">
                  <Skeleton className="h-3 w-20 rounded" />
                  <Skeleton className="h-3 w-16 rounded" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
            <div className="border-t border-border pt-3 space-y-2">
              <Skeleton className="h-3.5 w-28 rounded" />
              <Skeleton className="h-9 w-full rounded-md" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
          </div>
        </div>
        <TableRowsSkeleton rows={5} cols={6} />
      </div>
    );
  }

  if (variant === "lab") {
    return (
      <div className="space-y-5">
        <KpiGridSkeleton count={4} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-10 w-full sm:max-w-sm rounded-md" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-20 rounded-md" />
            ))}
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-border bg-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-28 rounded" />
                  <Skeleton className="h-3 w-36 rounded" />
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Skeleton className="h-5 w-20 rounded-md" />
                <Skeleton className="h-5 w-16 rounded-md" />
                <Skeleton className="h-5 w-24 rounded-md" />
              </div>
              <div className="flex items-center justify-between border-t border-border pt-3">
                <Skeleton className="h-3 w-24 rounded" />
                <Skeleton className="h-8 w-24 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // OP Reception Dashboard
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-4 flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28 rounded" />
            <Skeleton className="h-3 w-48 rounded" />
          </div>
          <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
        </div>
        <div className="rounded-lg border border-border bg-card p-4 flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28 rounded" />
            <Skeleton className="h-3 w-48 rounded" />
          </div>
          <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
        </div>
      </div>
      <Skeleton className="h-12 w-full rounded-lg" />
      <KpiGridSkeleton count={4} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-lg border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="h-7 w-20 rounded-md" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <Skeleton className="h-3.5 w-44 rounded" />
                  <Skeleton className="h-3 w-32 rounded" />
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <Skeleton className="h-4 w-32 rounded" />
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="p-3.5 space-y-2">
                <Skeleton className="h-3.5 w-36 rounded" />
                <div className="flex justify-between items-center">
                  <Skeleton className="h-3 w-24 rounded" />
                  <Skeleton className="h-7 w-14 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** /op/new — 2-col registration form + sticky Bill #1 preview */
export function OpNewPatientSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-40 rounded" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-24 rounded" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-32 rounded" />
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-7 w-20 rounded-full" />
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-5 space-y-3">
          <Skeleton className="h-5 w-36 rounded" />
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-lg border border-border p-4 space-y-2">
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-36 rounded" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
                <Skeleton className="h-3 w-28 rounded" />
                <Skeleton className="h-3 w-20 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="space-y-4">
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <Skeleton className="h-5 w-32 rounded" />
          <div className="space-y-2.5 border-y border-border py-3">
            <div className="flex justify-between"><Skeleton className="h-3.5 w-24 rounded" /><Skeleton className="h-3.5 w-16 rounded" /></div>
            <div className="flex justify-between"><Skeleton className="h-3.5 w-28 rounded" /><Skeleton className="h-3.5 w-14 rounded" /></div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-9 rounded-md" />
            <Skeleton className="h-9 rounded-md" />
            <Skeleton className="h-9 rounded-md" />
          </div>
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      </div>
    </div>
  );
}

/** /op/patient/[refNo] & /admin/patients/[refNo] */
export function PatientProfileSkeleton() {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-border bg-card p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-32 rounded-full" />
          </div>
          <Skeleton className="h-6 w-52 rounded" />
          <Skeleton className="h-3.5 w-72 max-w-full rounded" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:min-w-[340px]">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-md border border-border bg-muted/20 p-3 space-y-1.5">
              <Skeleton className="h-3 w-16 rounded" />
              <Skeleton className="h-5 w-20 rounded" />
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-2.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-28 rounded-md" />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-11 w-full rounded-md" />
          <TableRowsSkeleton rows={5} cols={5} />
        </div>
        <div className="rounded-lg border border-border bg-card p-5 space-y-3">
          <Skeleton className="h-4 w-32 rounded" />
          <Skeleton className="h-16 w-full rounded-md" />
          <Skeleton className="h-16 w-full rounded-md" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
      </div>
    </div>
  );
}

/** /pharmacy — 3 KPIs + Ref lookup + split medicine search/cart + bill card */
export function PharmacyPosSkeleton() {
  return (
    <div className="space-y-5">
      <KpiGridSkeleton count={3} />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="h-11 w-full rounded-md" />
          </div>
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <Skeleton className="h-4 w-44 rounded" />
            <Skeleton className="h-11 w-full rounded-md" />
            <div className="space-y-2 pt-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
                  <div className="space-y-1.5">
                    <Skeleton className="h-3.5 w-40 rounded" />
                    <Skeleton className="h-3 w-24 rounded" />
                  </div>
                  <Skeleton className="h-8 w-20 rounded-md" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-5 space-y-4 h-fit">
          <Skeleton className="h-5 w-32 rounded" />
          <div className="space-y-2.5 border-y border-border py-3">
            <div className="flex justify-between"><Skeleton className="h-3.5 w-24 rounded" /><Skeleton className="h-3.5 w-16 rounded" /></div>
            <div className="flex justify-between"><Skeleton className="h-3.5 w-20 rounded" /><Skeleton className="h-3.5 w-14 rounded" /></div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-9 rounded-md" />
            <Skeleton className="h-9 rounded-md" />
            <Skeleton className="h-9 rounded-md" />
          </div>
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      </div>
      <TableRowsSkeleton rows={5} cols={5} />
    </div>
  );
}

/** /lab/orders/[orderId] */
export function OrderDetailSkeleton() {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-border bg-card p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <Skeleton className="h-6 w-48 rounded" />
          <Skeleton className="h-3.5 w-64 rounded" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-5 space-y-3">
          <Skeleton className="h-5 w-36 rounded" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between rounded-md border border-border p-3">
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-44 rounded" />
                <Skeleton className="h-3 w-24 rounded" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-border bg-card p-5 space-y-3">
          <Skeleton className="h-5 w-40 rounded" />
          <Skeleton className="h-36 w-full rounded-lg border border-dashed border-border" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-3">
        <Skeleton className="h-5 w-40 rounded" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-border p-3 space-y-2">
              <Skeleton className="h-36 w-full rounded-md" />
              <Skeleton className="h-3.5 w-32 rounded" />
              <Skeleton className="h-8 w-full rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Standard list / register / ledger pages */
export function ListTableSkeleton({
  kpis = 0,
  rows = 7,
  cols = 5,
  showFilters = true,
  showPagination = true,
}: {
  kpis?: number;
  rows?: number;
  cols?: number;
  showFilters?: boolean;
  showPagination?: boolean;
}) {
  return (
    <div className="space-y-5">
      {kpis > 0 && <KpiGridSkeleton count={kpis} />}
      {showFilters && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-10 w-full sm:max-w-sm rounded-md" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-28 rounded-md" />
          </div>
        </div>
      )}
      <TableRowsSkeleton rows={rows} cols={cols} />
      {showPagination && (
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-3.5 w-36 rounded" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-20 rounded-md" />
            <Skeleton className="h-9 w-20 rounded-md" />
          </div>
        </div>
      )}
    </div>
  );
}

/** /admin/analytics & /admin/finance */
export function AnalyticsSkeleton({ kpis = 5 }: { kpis?: number }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Skeleton className="h-9 w-20 rounded-md" />
          <Skeleton className="h-9 w-20 rounded-md" />
          <Skeleton className="h-9 w-20 rounded-md" />
        </div>
        <Skeleton className="h-9 w-28 rounded-md" />
      </div>
      <KpiGridSkeleton count={kpis} />
      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <Skeleton className="h-4 w-48 rounded" />
        <div className="flex h-[240px] items-end gap-2 pt-4">
          {[35, 50, 44, 65, 58, 72, 60, 84, 70, 62, 78, 90].map((h, i) => (
            <Skeleton key={i} className="flex-1 rounded-t-sm" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <TableRowsSkeleton rows={4} cols={4} />
        <TableRowsSkeleton rows={4} cols={4} />
      </div>
    </div>
  );
}

/** Card-grid screens: schedules, alerts, messages, suppliers, duplicates, catalog, health */
export function GridCardsSkeleton({
  kpis = 0,
  cards = 6,
  cols = 3,
  showFilters = true,
}: {
  kpis?: number;
  cards?: number;
  cols?: 2 | 3;
  showFilters?: boolean;
}) {
  return (
    <div className="space-y-5">
      {kpis > 0 && <KpiGridSkeleton count={kpis} />}
      {showFilters && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-24 rounded-md" />
          </div>
          <Skeleton className="h-9 w-full sm:w-56 rounded-md" />
        </div>
      )}
      <div className={cn("grid gap-3", cols === 2 ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3")}>
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-3/5 rounded" />
                <Skeleton className="h-3 w-4/5 rounded" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full shrink-0" />
            </div>
            <Skeleton className="h-2.5 w-full rounded-full" />
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <Skeleton className="h-3 w-20 rounded" />
              <Skeleton className="h-8 w-24 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Tabbed workspaces: account, settings, ip, staff, manage, imports, security, shift, support */
export function TabsWorkspaceSkeleton({
  tabs = 4,
  kpis = 0,
  layout = "table",
}: {
  tabs?: number;
  kpis?: number;
  layout?: "form" | "split" | "table";
}) {
  return (
    <div className="space-y-5">
      {kpis > 0 && <KpiGridSkeleton count={kpis} />}
      <div className="flex flex-wrap gap-2 border-b border-border pb-2.5">
        {Array.from({ length: tabs }).map((_, i) => (
          <Skeleton key={i} className={cn("h-9 rounded-md", i === 0 ? "w-28" : "w-24")} />
        ))}
      </div>
      {layout === "form" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, c) => (
            <div key={c} className="rounded-lg border border-border bg-card p-5 space-y-4">
              <Skeleton className="h-5 w-40 rounded" />
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3 w-24 rounded" />
                  <Skeleton className="h-10 w-full rounded-md" />
                </div>
              ))}
              <Skeleton className="h-10 w-32 rounded-md" />
            </div>
          ))}
        </div>
      ) : layout === "split" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-5 space-y-3 h-fit">
            <Skeleton className="h-5 w-36 rounded" />
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="lg:col-span-2">
            <TableRowsSkeleton rows={5} cols={4} />
          </div>
        </div>
      ) : (
        <TableRowsSkeleton rows={6} cols={5} />
      )}
    </div>
  );
}

/** Full-screen dark Waiting Room TV Board (/display/tokens) */
export function TvBoardSkeleton() {
  return (
    <div
      className="min-h-screen bg-[#0b1313] text-white flex flex-col justify-between p-4 sm:p-6 lg:p-8"
      role="status"
      aria-busy="true"
      aria-label="Loading waiting room token display"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-32 rounded-md bg-white/10 animate-pulse" />
          <div className="space-y-2">
            <div className="h-5 w-48 rounded bg-white/15 animate-pulse" />
            <div className="h-3 w-36 rounded bg-white/10 animate-pulse" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-8 w-28 rounded-full bg-white/10 animate-pulse" />
          <div className="h-10 w-24 rounded-md bg-white/10 animate-pulse" />
        </div>
      </div>

      <div className="grid flex-1 gap-4 py-6 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-white/10 bg-[#121e1e] p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="h-6 w-48 rounded bg-white/15 animate-pulse" />
                <div className="h-3.5 w-32 rounded bg-white/10 animate-pulse" />
              </div>
              <div className="h-6 w-20 rounded-full bg-white/10 animate-pulse" />
            </div>
            <div className="h-20 w-40 rounded-lg bg-white/10 animate-pulse" />
            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <div className="h-4 w-28 rounded bg-white/10 animate-pulse" />
              <div className="flex gap-2">
                <div className="h-6 w-12 rounded bg-white/10 animate-pulse" />
                <div className="h-6 w-12 rounded bg-white/10 animate-pulse" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="h-10 rounded-lg bg-white/5 border border-white/10 animate-pulse" />
    </div>
  );
}

/** Print document preview: sticky toolbar + centered paper sheet */
export function PrintDocumentSkeleton({ format = "a4" }: { format?: "a4" | "thermal" }) {
  return (
    <div className="min-h-screen bg-muted/40 p-4 sm:p-6" role="status" aria-busy="true" aria-label="Loading print preview">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3">
          <Skeleton className="h-9 w-24 rounded-md" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-28 rounded-md" />
          </div>
        </div>
        <div
          className={cn(
            "mx-auto rounded-lg border border-border bg-card p-6 sm:p-10 space-y-6 shadow-xs",
            format === "thermal" ? "max-w-[340px]" : "max-w-[794px]"
          )}
        >
          <div className="flex items-center justify-between border-b border-border pb-4">
            <Skeleton className="h-10 w-40 rounded" />
            <div className="space-y-1.5 text-right">
              <Skeleton className="h-4 w-28 rounded ml-auto" />
              <Skeleton className="h-3 w-36 rounded ml-auto" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-12 rounded-md" />
            <Skeleton className="h-12 rounded-md" />
          </div>
          <div className="space-y-2.5 pt-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex justify-between gap-4">
                <Skeleton className="h-4 flex-1 rounded" />
                <Skeleton className="h-4 w-20 rounded" />
              </div>
            ))}
          </div>
          <div className="border-t border-border pt-4 flex justify-end">
            <Skeleton className="h-8 w-36 rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Auth / Error minimal centered card skeleton */
export function AuthCardSkeleton() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4" role="status" aria-busy="true">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-col items-center gap-3">
          <img src="/brand/logo-horizontal.png" alt="Swetha Hospitals" className="h-9 w-auto object-contain opacity-85" />
          <Skeleton className="h-5 w-44 rounded" />
          <Skeleton className="h-3.5 w-60 rounded" />
        </div>
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-11 w-full rounded-md" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-11 w-full rounded-md" />
          </div>
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      </div>
    </div>
  );
}

/** Public marketing / legal / help page skeleton */
export function PublicPageSkeleton() {
  return (
    <div className="min-h-screen bg-background" role="status" aria-busy="true">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <img src="/brand/logo-horizontal.png" alt="Swetha Hospitals" className="h-8 w-auto object-contain" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-20 rounded-md" />
            <Skeleton className="h-9 w-24 rounded-md" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
        <Skeleton className="h-8 w-64 rounded" />
        <Skeleton className="h-4 w-full max-w-2xl rounded" />
        <div className="space-y-3 rounded-lg border border-border bg-card p-6">
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-11/12 rounded" />
          <Skeleton className="h-4 w-4/5 rounded" />
          <Skeleton className="h-4 w-3/4 rounded" />
        </div>
      </main>
    </div>
  );
}

/** Neutral centered brand loader for root `/` redirects */
export function CenteredBrandSkeleton() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 gap-4" role="status" aria-busy="true" aria-label="Loading Swetha Hospitals">
      <div className="fixed inset-x-0 top-0 h-[2px] overflow-hidden bg-brand-teal/10">
        <div className="nav-progress-bar h-full w-1/2 bg-gradient-to-r from-brand-teal via-brand-orange to-brand-teal" />
      </div>
      <img src="/brand/logo-horizontal.png" alt="Swetha Hospitals" className="h-10 w-auto object-contain opacity-90" />
      <div className="w-48 space-y-2">
        <Skeleton className="h-2 w-full rounded-full" />
        <Skeleton className="h-2 w-2/3 mx-auto rounded-full" />
      </div>
    </div>
  );
}

/** Doctor Consultation Queue dashboard skeleton */
export function DoctorQueueSkeleton() {
  return (
    <div className="space-y-5">
      {/* Doctor Identity Card */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Skeleton className="h-12 w-12 rounded-xl shrink-0" />
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-44 rounded" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <Skeleton className="h-3 w-56 rounded" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-32 rounded-md" />
          <Skeleton className="h-8 w-28 rounded-md" />
        </div>
      </div>

      {/* 4 Clinical KPI Cards */}
      <KpiGridSkeleton count={4} />

      {/* Filter Tabs + Search Card */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-28 rounded-md" />
            ))}
          </div>
          <Skeleton className="h-8 w-40 rounded-md" />
        </div>
        <Skeleton className="h-9 w-full rounded-md" />
      </div>

      {/* Queue Rows */}
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-border bg-card p-4 sm:p-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-40 rounded" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-72 max-w-full rounded" />
              <Skeleton className="h-3 w-52 rounded" />
            </div>
            <div className="flex gap-2 shrink-0">
              <Skeleton className="h-8 w-24 rounded-md" />
              <Skeleton className="h-8 w-28 rounded-md" />
              <Skeleton className="h-8 w-36 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Doctor Consultation & Prescription Workbench skeleton */
export function DoctorConsultSkeleton() {
  return (
    <div className="space-y-5">
      {/* Patient Safety Header + Vitals + History Counts */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-48 rounded" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <Skeleton className="h-3.5 w-80 max-w-full rounded" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-8 w-20 rounded-md" />
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-8 w-28 rounded-md" />
            <Skeleton className="h-8 w-36 rounded-md" />
          </div>
        </div>
        <div className="flex flex-wrap gap-3 rounded-lg border border-border bg-muted/25 px-3.5 py-2.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-24 rounded" />
          ))}
        </div>
      </div>

      {/* Left Rx Editor + Right Clinical History Split */}
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] items-start">
        {/* Left: Rx Workbench */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-60 rounded" />
              <Skeleton className="h-3 w-72 rounded" />
            </div>
            <div className="flex gap-1.5">
              <Skeleton className="h-7 w-20 rounded-md" />
              <Skeleton className="h-7 w-24 rounded-md" />
              <Skeleton className="h-7 w-20 rounded-md" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-14 w-full rounded-md" />
            <Skeleton className="h-14 w-full rounded-md" />
          </div>
          <Skeleton className="h-16 w-full rounded-md" />

          {/* Medicine Picker + Lines */}
          <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
            <Skeleton className="h-4 w-44 rounded" />
            <Skeleton className="h-9 w-full rounded-md" />
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="rounded-lg border border-border bg-card p-3 space-y-2">
                <Skeleton className="h-4 w-48 rounded" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <Skeleton className="h-8 w-full rounded" />
                  <Skeleton className="h-8 w-full rounded" />
                  <Skeleton className="h-8 w-full rounded" />
                  <Skeleton className="h-8 w-full rounded" />
                </div>
              </div>
            ))}
          </div>

          <Skeleton className="h-14 w-full rounded-md" />
          <Skeleton className="h-20 w-full rounded-md" />
          <div className="flex justify-between pt-2 border-t border-border">
            <Skeleton className="h-9 w-28 rounded-md" />
            <div className="flex gap-2">
              <Skeleton className="h-9 w-40 rounded-md" />
              <Skeleton className="h-9 w-44 rounded-md" />
            </div>
          </div>
        </div>

        {/* Right: History, Past Rx, Labs, Vitals */}
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-1.5 rounded-lg border border-border bg-card p-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full rounded-md" />
            ))}
          </div>
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <Skeleton className="h-4 w-48 rounded" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-lg border border-border p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-28 rounded" />
                  <Skeleton className="h-4 w-20 rounded" />
                </div>
                <Skeleton className="h-3.5 w-full rounded" />
                <Skeleton className="h-3 w-3/4 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
