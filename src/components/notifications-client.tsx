"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CheckCheck,
  Clock,
  Megaphone,
  Package,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KpiCard } from "@/components/shared/kpi-card";
import { usePrefs } from "@/components/theme-provider";
import { formatDateTime } from "@/lib/utils";
import type { AlertCategory, OperationalAlert } from "@/lib/queries/alerts";

function useLocalStringList(storageKey: string): [string[], (next: string[]) => void] {
  const subscribe = React.useCallback(
    (onStoreChange: () => void) => {
      const handler = () => onStoreChange();
      window.addEventListener("storage", handler);
      window.addEventListener(`swetha-ls-${storageKey}`, handler);
      return () => {
        window.removeEventListener("storage", handler);
        window.removeEventListener(`swetha-ls-${storageKey}`, handler);
      };
    },
    [storageKey]
  );

  const getSnapshot = React.useCallback(() => {
    try {
      return window.localStorage.getItem(storageKey) ?? "[]";
    } catch {
      return "[]";
    }
  }, [storageKey]);

  const raw = React.useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  const list = React.useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  }, [raw]);

  const setList = React.useCallback(
    (next: string[]) => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next.slice(-300)));
        window.dispatchEvent(new Event(`swetha-ls-${storageKey}`));
      } catch {
        // Ignore storage errors on restricted browsers
      }
    },
    [storageKey]
  );

  return [list, setList];
}

export function NotificationsClient({
  staffId,
  alerts,
}: {
  staffId: string;
  alerts: OperationalAlert[];
}) {
  const { lang } = usePrefs();
  const [tab, setTab] = React.useState<"all" | AlertCategory | "unread">("all");
  const [readIds, setReadIds] = useLocalStringList(`swetha_read_alerts_${staffId}`);

  const markOneRead = (id: string) => {
    if (readIds.includes(id)) return;
    setReadIds([...readIds, id]);
  };

  const markAllRead = () => {
    const merged = Array.from(new Set([...readIds, ...alerts.map((a) => a.id)]));
    setReadIds(merged);
  };

  const unreadCount = alerts.filter((a) => !readIds.includes(a.id)).length;
  const criticalCount = alerts.filter((a) => a.severity === "critical").length;
  const stockCount = alerts.filter((a) => a.category === "stock").length;
  const opsCount = alerts.filter((a) => a.category === "operations").length;

  const visible = alerts.filter((a) => {
    if (tab === "unread") return !readIds.includes(a.id);
    if (tab === "all") return true;
    return a.category === tab;
  });

  const iconFor = (cat: AlertCategory) => {
    if (cat === "critical") return AlertTriangle;
    if (cat === "stock") return Package;
    if (cat === "operations") return Clock;
    return Megaphone;
  };

  return (
    <div className="space-y-5 w-full">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label={lang === "te" ? "చదవని అలర్ట్స్" : "Unread Alerts"} value={unreadCount} tone={unreadCount > 0 ? "orange" : "teal"} icon={Bell} />
        <KpiCard label={lang === "te" ? "అత్యవసర ప్రాధాన్యత" : "Critical Priority"} value={criticalCount} tone={criticalCount > 0 ? "destructive" : "default"} icon={AlertTriangle} />
        <KpiCard label={lang === "te" ? "స్టాక్ / ఎక్స్‌పైరీ" : "Stock / Expiry"} value={stockCount} tone={stockCount > 0 ? "orange" : "default"} icon={Package} />
        <KpiCard label={lang === "te" ? "ఆపరేషన్లు" : "Operations"} value={opsCount} tone="teal" icon={Clock} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="all">{lang === "te" ? "అన్నీ" : "All"} ({alerts.length})</TabsTrigger>
            <TabsTrigger value="unread">{lang === "te" ? "చదవనివి" : "Unread"} ({unreadCount})</TabsTrigger>
            <TabsTrigger value="critical">{lang === "te" ? "క్రిటికల్" : "Critical"}</TabsTrigger>
            <TabsTrigger value="operations">{lang === "te" ? "ఆపరేషన్లు" : "Operations"}</TabsTrigger>
            {stockCount > 0 && <TabsTrigger value="stock">{lang === "te" ? "స్టాక్" : "Stock"}</TabsTrigger>}
            <TabsTrigger value="notice">{lang === "te" ? "ప్రకటనలు" : "Notices"}</TabsTrigger>
          </TabsList>
        </Tabs>

        {unreadCount > 0 && (
          <Button size="sm" variant="outline" onClick={markAllRead} className="w-full sm:w-auto">
            <CheckCheck className="h-3.5 w-3.5" />
            {lang === "te" ? "అన్నీ చదివినట్లు గుర్తుంచు" : "Mark All Read"}
          </Button>
        )}
      </div>

      {visible.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Bell className="h-8 w-8 text-muted-foreground/45 mb-2" />
            <p className="text-sm font-medium">All caught up</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Zero alerts in this view right now. Live checks refresh every time you open this screen.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {visible.map((a) => {
            const Icon = iconFor(a.category);
            const isRead = readIds.includes(a.id);
            return (
              <Card
                key={a.id}
                className={
                  !isRead && a.severity === "critical"
                    ? "border-destructive/45 bg-card"
                    : !isRead && a.severity === "warning"
                      ? "border-brand-orange/40 bg-card"
                      : isRead
                        ? "opacity-75 bg-card"
                        : "bg-card"
                }
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${
                        a.severity === "critical"
                          ? "border-destructive/30 bg-[#fdf0eb] dark:bg-[#3a180d] text-destructive dark:text-[#ff9e74]"
                          : a.severity === "warning"
                            ? "border-brand-orange/30 bg-brand-orange-soft text-brand-orange"
                            : "border-brand-teal/25 bg-brand-teal-soft text-brand-teal dark:text-[#7ad1d0]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!isRead && <span className="h-2 w-2 rounded-full bg-brand-orange shrink-0" aria-label="Unread" />}
                        <Badge
                          variant={
                            a.severity === "critical"
                              ? "destructive"
                              : a.severity === "warning"
                                ? "orange"
                                : "default"
                          }
                        >
                          {a.badge}
                        </Badge>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {formatDateTime(a.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-foreground">{a.title}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">{a.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 sm:flex-col sm:items-end">
                    {a.href && (
                      <Button asChild size="sm" variant="outline" onClick={() => markOneRead(a.id)}>
                        <Link href={a.href}>
                          {a.ctaLabel ?? "Open"}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    )}
                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => markOneRead(a.id)}
                        className="text-[11px] font-medium text-muted-foreground hover:text-brand-teal cursor-pointer px-1 py-1"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
