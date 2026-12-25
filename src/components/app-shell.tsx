"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Bell,
  Languages,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  User,
  X,
} from "lucide-react";
import { NAV_ITEMS, NAV_SECTIONS, type NavItemConfig } from "@/config/navigation";
import { usePrefs } from "@/components/theme-provider";
import { t, translateTitle } from "@/lib/i18n/dictionaries";
import { cn, getInitials, ROLE_LABELS } from "@/lib/utils";
import type { StaffProfile } from "@/types/hospital";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RefSearchBox } from "@/components/ref-search-box";

export interface NoticeBannerItem {
  id: string;
  title: string;
  body: string;
  priority: string;
}

function useStoredBoolean(key: string, fallback = false): [boolean, (next: boolean) => void] {
  const subscribe = React.useCallback(
    (cb: () => void) => {
      const h = () => cb();
      window.addEventListener("storage", h);
      window.addEventListener(`swetha-bool-${key}`, h);
      return () => {
        window.removeEventListener("storage", h);
        window.removeEventListener(`swetha-bool-${key}`, h);
      };
    },
    [key]
  );
  const getSnapshot = React.useCallback(() => {
    try {
      const val = window.localStorage.getItem(key);
      return val === null ? String(fallback) : val;
    } catch {
      return String(fallback);
    }
  }, [key, fallback]);
  const raw = React.useSyncExternalStore(subscribe, getSnapshot, () => String(fallback));
  const setVal = React.useCallback(
    (next: boolean) => {
      try {
        window.localStorage.setItem(key, String(next));
        window.dispatchEvent(new Event(`swetha-bool-${key}`));
      } catch {
        // Ignore restricted storage
      }
    },
    [key]
  );
  return [raw === "true", setVal];
}

function useStoredStringList(key: string): [string[], (id: string) => void] {
  const subscribe = React.useCallback(
    (cb: () => void) => {
      const h = () => cb();
      window.addEventListener("storage", h);
      window.addEventListener(`swetha-list-${key}`, h);
      return () => {
        window.removeEventListener("storage", h);
        window.removeEventListener(`swetha-list-${key}`, h);
      };
    },
    [key]
  );
  const getSnapshot = React.useCallback(() => {
    try {
      return window.localStorage.getItem(key) ?? "[]";
    } catch {
      return "[]";
    }
  }, [key]);
  const raw = React.useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  const list = React.useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  }, [raw]);

  const add = React.useCallback(
    (id: string) => {
      if (list.includes(id)) return;
      const next = [...list, id].slice(-100);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
        window.dispatchEvent(new Event(`swetha-list-${key}`));
      } catch {
        // Ignore restricted storage
      }
    },
    [key, list]
  );
  return [list, add];
}

export function AppShell({
  staff,
  title,
  backHref,
  actions,
  notices = [],
  navCounts = {},
  children,
}: {
  staff: StaffProfile;
  title?: string;
  backHref?: string;
  actions?: React.ReactNode;
  notices?: NoticeBannerItem[];
  navCounts?: Record<string, number>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme, lang, setLang } = usePrefs();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = useStoredBoolean("sh_sidebar_collapsed", false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [dismissedNoticeIds, dismissNotice] = useStoredStringList(`sh_dismissed_notices_${staff.id}`);
  const [navTarget, setNavTarget] = React.useState<string | null>(null);

  const isNavigating = navTarget !== null && navTarget !== pathname;

  React.useEffect(() => {
    if (!isNavigating) return;
    const timer = window.setTimeout(() => setNavTarget(null), 8000);
    return () => window.clearTimeout(timer);
  }, [isNavigating]);

  const markNav = React.useCallback(
    (href: string) => {
      if (href && href !== pathname) setNavTarget(href);
    },
    [pathname]
  );

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(staff.role));
  const sections = Array.from(new Set(visibleItems.map((i) => i.section)));

  const homeHref =
    staff.role === "admin"
      ? "/admin"
      : staff.role === "doctor"
        ? "/doctor"
        : staff.role === "op_staff"
          ? "/op"
          : staff.role === "lab_tech"
            ? "/lab"
            : "/pharmacy";

  const isActive = (item: NavItemConfig) => {
    if (item.exact) return pathname === item.href;
    if (item.href === "/op/patients" && pathname.startsWith("/op/patient/")) return true;
    if (item.href === "/doctor/patients" && (pathname.startsWith("/doctor/patient") || pathname.startsWith("/doctor/consult"))) return true;
    return pathname === item.href || pathname.startsWith(item.href + "/");
  };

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

  const bottomNavItems = React.useMemo(() => {
    const pick = (hrefs: string[]) =>
      hrefs
        .map((href) => visibleItems.find((i) => i.href === href))
        .filter((x): x is NavItemConfig => Boolean(x));

    if (staff.role === "admin") {
      return pick(["/admin", "/admin/analytics", "/admin/patients", "/admin/ip"]);
    }
    if (staff.role === "doctor") {
      return pick(["/doctor", "/doctor/patients", "/doctor/prescriptions", "/doctor/ip", "/doctor/schedules"]);
    }
    if (staff.role === "op_staff") {
      return pick(["/op", "/op/new", "/op/patients", "/op/queue", "/shift"]);
    }
    if (staff.role === "lab_tech") {
      return pick(["/lab", "/lab/samples", "/lab/reports", "/lab/catalog"]);
    }
    return pick(["/pharmacy", "/pharmacy/sales", "/pharmacy/inventory", "/pharmacy/alerts", "/shift"]);
  }, [staff.role, visibleItems]);

  const activeNotices = notices.filter((n) => !dismissedNoticeIds.includes(n.id));

  const renderSidebar = (isMobile = false) => (
    <div className={cn("flex h-full flex-col bg-card", isMobile && "rounded-r-[28px] overflow-hidden")}>
      {isMobile ? (
        <div className="shrink-0 bg-[#17504f] text-white px-4 pt-4 pb-5 rounded-br-[24px] shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <Link
              href={homeHref}
              prefetch={true}
              onClick={() => {
                markNav(homeHref);
                setMobileOpen(false);
              }}
              className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-2xs"
            >
              <img src="/brand/logo-horizontal.png" alt="Swetha Hospitals" className="h-5 w-auto object-contain" />
            </Link>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <Link
            href="/account"
            prefetch={true}
            onClick={() => {
              markNav("/account");
              setMobileOpen(false);
            }}
            className="flex items-center gap-3 rounded-2xl bg-white/12 px-3 py-2.5 hover:bg-white/20 transition-colors"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#17504f] text-sm font-bold">
              {getInitials(staff.full_name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold text-white leading-tight">{staff.full_name}</p>
              <p className="truncate text-xs text-white/80 mt-0.5">{ROLE_LABELS[staff.role]}</p>
            </div>
          </Link>
        </div>
      ) : (
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-border px-3",
            collapsed ? "justify-center gap-1" : "justify-between"
          )}
        >
          {!collapsed && (
            <Link
              href={homeHref}
              prefetch={true}
              onClick={() => markNav(homeHref)}
              className="flex items-center overflow-hidden"
            >
              <img src="/brand/logo-horizontal.png" alt="Swetha Hospitals" className="h-7 w-auto object-contain" />
            </Link>
          )}

          <button
            type="button"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? t(lang, "expand_sidebar") : t(lang, "collapse_sidebar")}
            aria-label={collapsed ? t(lang, "expand_sidebar") : t(lang, "collapse_sidebar")}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>
      )}

      <nav className={cn("flex-1 overflow-y-auto", isMobile ? "px-3.5 py-4 space-y-5" : "px-2.5 py-3.5 space-y-5")} aria-label="Main navigation">
        {sections.map((section) => {
          const items = visibleItems.filter((i) => i.section === section);
          return (
            <div key={section}>
              {(!collapsed || isMobile) && (
                <p className={cn(
                  "mb-2 uppercase tracking-[0.08em] text-muted-foreground/80",
                  isMobile ? "px-3 text-[11px] font-bold" : "mb-1.5 px-2.5 text-[10px] font-semibold"
                )}>
                  {t(lang, `section.${section}`, NAV_SECTIONS[section])}
                </p>
              )}
              <div className={isMobile ? "space-y-1" : "space-y-0.5"}>
                {items.map((item) => {
                  const active = isActive(item);
                  const Icon = item.icon;
                  const labelText = t(lang, `nav.${item.href}`, item.label);
                  const badgeCount = navCounts[item.href];
                  const showCount = typeof badgeCount === "number" && badgeCount > 0;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch={true}
                      title={!isMobile && collapsed ? (showCount ? `${labelText} (${badgeCount})` : labelText) : undefined}
                      onClick={() => {
                        markNav(item.href);
                        if (isMobile) setMobileOpen(false);
                      }}
                      className={cn(
                        "relative group flex items-center transition-colors duration-150",
                        isMobile
                          ? "gap-3 rounded-2xl px-3.5 py-3 text-[14px] font-semibold"
                          : "gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium",
                        !isMobile && collapsed && "justify-center px-0",
                        active
                          ? isMobile
                            ? "bg-brand-teal-soft text-[#17504f] dark:text-[#7ad1d0] font-bold"
                            : "bg-brand-teal-soft text-brand-teal dark:text-[#7ad1d0] border-l-2 border-l-brand-orange"
                          : "text-brand-graphite hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Icon
                        className={cn(
                          "shrink-0",
                          isMobile ? "h-[18px] w-[18px]" : "h-4 w-4",
                          active
                            ? "text-brand-teal dark:text-[#7ad1d0]"
                            : "text-muted-foreground group-hover:text-foreground"
                        )}
                        strokeWidth={active ? 2.1 : 1.75}
                      />
                      {(isMobile || !collapsed) ? (
                        <>
                          <span className="truncate">{labelText}</span>
                          {showCount ? (
                            <span
                              className={cn(
                                "ml-auto inline-flex min-w-[22px] items-center justify-center rounded-full border px-2 py-0.5 font-semibold tabular-nums shrink-0",
                                isMobile ? "text-[11px]" : "text-[10px]",
                                item.badgeTone === "orange"
                                  ? "border-brand-orange/35 bg-brand-orange-soft text-[#b53a07] dark:text-[#ff9e74]"
                                  : "border-brand-teal/25 bg-brand-teal-soft text-brand-teal dark:text-[#7ad1d0]"
                              )}
                            >
                              {badgeCount > 999 ? "999+" : badgeCount}
                            </span>
                          ) : active ? (
                            <span className="ml-auto h-2 w-2 rounded-full bg-brand-orange shrink-0" />
                          ) : null}
                        </>
                      ) : showCount ? (
                        <span
                          className={cn(
                            "absolute right-1 top-1 h-2 w-2 rounded-full",
                            item.badgeTone === "orange" ? "bg-brand-orange" : "bg-brand-teal"
                          )}
                        />
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Mobile Theme + Language + Sign Out */}
      {isMobile ? (
        <div className="shrink-0 border-t border-border p-3.5 space-y-2.5 bg-muted/20">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "te" : "en")}
              className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground cursor-pointer"
            >
              <Languages className="h-3.5 w-3.5 text-brand-teal" />
              <span>{lang === "en" ? "తెలుగు" : "English"}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground cursor-pointer"
            >
              {theme === "dark" ? <Sun className="h-3.5 w-3.5 text-brand-orange" /> : <Moon className="h-3.5 w-3.5 text-brand-teal" />}
              <span>{theme === "dark" ? "Light" : "Dark"}</span>
            </button>
          </div>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-destructive/25 bg-card text-xs font-semibold text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t(lang, "sign_out")}
            </button>
          </form>
        </div>
      ) : (
        <div className="shrink-0 border-t border-border p-2.5">
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2 py-1.5",
              collapsed && "flex-col justify-center px-0 gap-2"
            )}
          >
            <Link
              href="/account"
              prefetch={true}
              onClick={() => markNav("/account")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-brand-teal/20 bg-brand-teal-soft text-xs font-semibold text-brand-teal dark:text-[#7ad1d0]"
              title={t(lang, "my_account")}
            >
              {getInitials(staff.full_name)}
            </Link>
            {!collapsed && (
              <Link
                href="/account"
                prefetch={true}
                onClick={() => markNav("/account")}
                className="min-w-0 flex-1 hover:opacity-80"
              >
                <p className="truncate text-xs font-medium text-foreground">{staff.full_name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{ROLE_LABELS[staff.role]}</p>
              </Link>
            )}
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                title={t(lang, "sign_out")}
                aria-label={t(lang, "sign_out")}
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-brand-orange transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-background overflow-x-clip">
      {isNavigating && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 h-[2px] overflow-hidden bg-brand-teal/15 pointer-events-none no-print"
        >
          <div className="nav-progress-bar h-full w-1/2 rounded-full bg-gradient-to-r from-brand-teal via-brand-orange to-brand-teal" />
        </div>
      )}
      <aside
        className={cn(
          "hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:flex-col lg:border-r lg:border-border transition-[width] duration-150 no-print",
          collapsed ? "lg:w-[68px]" : "lg:w-[240px]"
        )}
      >
        {renderSidebar(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-[#060606]/45 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-[290px] max-w-[84vw] rounded-r-[28px] shadow-2xl overflow-hidden">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-[padding] duration-150",
          collapsed ? "lg:pl-[68px]" : "lg:pl-[240px]"
        )}
      >
        <header
          className={cn(
            "mobile-app-header lg:shadow-none sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 no-print",
            staff.role === "op_staff"
              ? "bg-[#17504f] text-white border-b-0 lg:border-b lg:border-border lg:bg-card/95 lg:text-foreground lg:backdrop-blur-md"
              : "border-b border-border bg-card/95 backdrop-blur-md"
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className={cn(
                "inline-flex h-10 w-10 shrink-0 items-center justify-center lg:hidden cursor-pointer",
                staff.role === "op_staff"
                  ? "rounded-full text-white hover:bg-white/15"
                  : "rounded-md border border-border text-muted-foreground hover:bg-muted"
              )}
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            {backHref && (
              <Link
                href={backHref}
                prefetch={true}
                onClick={() => markNav(backHref)}
                className={cn(
                  "inline-flex h-9 w-9 shrink-0 items-center justify-center",
                  staff.role === "op_staff"
                    ? "rounded-full text-white hover:bg-white/15 lg:rounded-md lg:border lg:border-border lg:text-muted-foreground lg:hover:bg-muted lg:hover:text-foreground"
                    : "rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
                aria-label="Go back"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
            )}
            <Activity className="hidden lg:block h-3.5 w-3.5 text-brand-teal shrink-0" strokeWidth={2} />
            <h1
              className={cn(
                "truncate tracking-tight",
                staff.role === "op_staff"
                  ? "text-[16px] font-bold text-white lg:text-[15px] lg:font-semibold lg:text-foreground"
                  : "text-[14px] sm:text-[15px] font-semibold text-foreground"
              )}
            >
              {translateTitle(lang, title)}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {staff.role !== "lab_tech" && (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className={cn(
                  "inline-flex h-9 items-center gap-2 text-xs cursor-pointer",
                  staff.role === "op_staff"
                    ? "w-9 justify-center rounded-full text-white hover:bg-white/15 lg:w-auto lg:rounded-md lg:border lg:border-border lg:bg-muted/40 lg:px-2.5 lg:text-muted-foreground lg:hover:bg-muted lg:hover:text-foreground"
                    : "rounded-md border border-border bg-muted/40 px-2.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
                aria-label={t(lang, "quick_find")}
              >
                <Search className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                <span className="hidden md:inline lg:inline">{t(lang, "find")}</span>
                <kbd className="hidden xl:inline-flex rounded border border-border bg-card px-1 font-mono text-[10px]">
                  Ctrl K
                </kbd>
              </button>
            )}

            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "te" : "en")}
              className={cn(
                "inline-flex h-9 items-center gap-1 px-2 text-[11px] font-semibold cursor-pointer",
                staff.role === "op_staff"
                  ? "rounded-full bg-white/12 text-white hover:bg-white/20 lg:rounded-md lg:border lg:border-border lg:bg-transparent lg:text-muted-foreground lg:hover:bg-muted lg:hover:text-foreground"
                  : "rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
              title={t(lang, "switch_lang")}
              aria-label={t(lang, "switch_lang")}
            >
              <Languages className="h-3.5 w-3.5 hidden sm:inline" />
              <span>{lang === "en" ? "EN" : "తె"}</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className={cn(
                "inline-flex h-9 w-9 items-center justify-center cursor-pointer",
                staff.role === "op_staff"
                  ? "rounded-full text-white hover:bg-white/15 lg:rounded-md lg:border lg:border-border lg:text-muted-foreground lg:hover:bg-muted lg:hover:text-foreground"
                  : "rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
              title={t(lang, "toggle_theme")}
              aria-label={t(lang, "toggle_theme")}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              href="/notifications"
              prefetch={true}
              onClick={() => markNav("/notifications")}
              className={cn(
                "relative inline-flex h-9 w-9 items-center justify-center",
                staff.role === "op_staff"
                  ? "rounded-full text-white hover:bg-white/15 lg:rounded-md lg:border lg:border-border lg:text-muted-foreground lg:hover:bg-muted lg:hover:text-foreground"
                  : "rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
              title={t(lang, "notifications")}
              aria-label={t(lang, "notifications")}
            >
              <Bell className="h-4 w-4" />
              {activeNotices.length > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand-orange" />
              )}
            </Link>

            <Link
              href="/account"
              prefetch={true}
              onClick={() => markNav("/account")}
              className={cn(
                "inline-flex h-9 w-9 items-center justify-center",
                staff.role === "op_staff"
                  ? "rounded-full text-white hover:bg-white/15 lg:rounded-md lg:border lg:border-border lg:text-muted-foreground lg:hover:bg-muted lg:hover:text-foreground"
                  : "rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
              title={t(lang, "my_account")}
              aria-label={t(lang, "my_account")}
            >
              <User className="h-4 w-4" />
            </Link>

            {actions && <div className="hidden md:flex items-center gap-2 ml-1">{actions}</div>}
          </div>
        </header>

        {activeNotices.length > 0 && (
          <div className="space-y-1.5 px-3 pt-3 sm:px-4 lg:px-8 no-print">
            {activeNotices.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "mx-auto flex w-full max-w-[1440px] items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs",
                  n.priority === "urgent"
                    ? "border-brand-orange/35 bg-brand-orange-soft text-[#9a3207] dark:text-[#ffb496]"
                    : "border-brand-teal/20 bg-brand-teal-soft text-brand-teal dark:text-[#8fd8d7]"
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
                  onClick={() => dismissNotice(n.id)}
                  className="rounded p-1 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                  aria-label={t(lang, "dismiss")}
                  title={t(lang, "dismiss")}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <main className="flex-1 px-3 py-4 pb-24 sm:px-4 sm:py-5 lg:px-8 lg:py-6 lg:pb-8">
          <div className="mx-auto w-full max-w-[1440px]">
            {actions && staff.role !== "op_staff" && (
              <div className="mb-4 flex flex-wrap items-center gap-2 md:hidden no-print">{actions}</div>
            )}
            {children}
          </div>
        </main>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="mobile-bottom-nav fixed bottom-0 inset-x-0 z-30 border-t border-border/80 bg-white/95 dark:bg-card/95 backdrop-blur-md lg:hidden no-print pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid h-[64px] grid-flow-col auto-cols-fr items-center px-1">
          {bottomNavItems.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            const isPrimaryCreate = item.href === "/op/new";
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => markNav(item.href)}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-medium active:scale-95 transition-transform min-h-[48px]",
                  active ? "text-foreground font-semibold" : "text-muted-foreground"
                )}
              >
                {isPrimaryCreate ? (
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full shadow-xs transition-colors",
                      active ? "bg-brand-orange text-white" : "bg-[#0c1212] text-white dark:bg-brand-teal"
                    )}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2.25} />
                  </span>
                ) : (
                  <span
                    className={cn(
                      "relative flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                      active && "bg-brand-teal-soft text-brand-teal dark:text-[#7ad1d0]"
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.25 : 1.75} />
                  </span>
                )}
                <span className="truncate max-w-full leading-none">{t(lang, `nav.${item.href}.short`, item.shortLabel)}</span>
              </Link>
            );
          })}
          {staff.role === "admin" && (
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium text-muted-foreground cursor-pointer min-h-[48px]"
            >
              <span className="flex h-7 w-11 items-center justify-center rounded-full">
                <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <span className="leading-none">{t(lang, "more")}</span>
            </button>
          )}
        </div>
      </nav>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-2xl p-5 sm:p-6" onClose={() => setSearchOpen(false)}>
          <DialogHeader className="mb-3">
            <DialogTitle className="flex items-center gap-2">
              <Search className="h-4 w-4 text-brand-orange" />
              {t(lang, "quick_find")}
            </DialogTitle>
          </DialogHeader>
          <RefSearchBox
            autoFocus
            targetBasePath="/op/patient"
            placeholder={t(lang, "search_ref")}
            onSelect={(p) => {
              setSearchOpen(false);
              if (staff.role === "pharmacist") {
                router.push(`/pharmacy?ref=${p.ref_no}`);
              } else if (staff.role === "admin") {
                router.push(`/admin/patients/${p.ref_no}`);
              } else if (staff.role === "doctor") {
                router.push(`/doctor/patients/${p.ref_no}`);
              } else {
                router.push(`/op/patient/${p.ref_no}`);
              }
            }}
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{t(lang, "search_hint")}</span>
            <Link href="/search" onClick={() => setSearchOpen(false)} className="text-brand-teal hover:underline font-semibold">
              {t(lang, "full_search")}
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
