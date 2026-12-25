"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileDown, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrefs } from "@/components/theme-provider";
import { t } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function getEmbeddedSnapshot(): boolean {
  try {
    return (
      window.self !== window.top ||
      new URLSearchParams(window.location.search).get("drawer") === "1"
    );
  } catch {
    return false;
  }
}

export function PrintToolbar({
  title,
  backHref,
  format,
  onFormatChange,
  autoPrint = false,
  extraActions,
}: {
  title: string;
  backHref?: string;
  format?: "thermal" | "a5" | "a4";
  onFormatChange?: (f: "thermal" | "a5" | "a4") => void;
  autoPrint?: boolean;
  extraActions?: React.ReactNode;
}) {
  const router = useRouter();
  const { lang } = usePrefs();
  const inDrawer = React.useSyncExternalStore(
    emptySubscribe,
    getEmbeddedSnapshot,
    () => false
  );

  React.useEffect(() => {
    const prev = document.title;
    if (title) document.title = title;
    return () => {
      document.title = prev;
    };
  }, [title]);

  React.useEffect(() => {
    if (!autoPrint) return;
    const timer = setTimeout(() => window.print(), 350);
    return () => clearTimeout(timer);
  }, [autoPrint]);

  if (inDrawer) {
    if (!format && !extraActions) return null;
    return (
      <div className="no-print sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur-xs">
        <div className="mx-auto flex flex-wrap max-w-5xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
          {format && onFormatChange ? (
            <div className="inline-flex items-center rounded-md border border-border bg-muted/60 p-0.5">
              {(["thermal", "a5", "a4"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => onFormatChange(f)}
                  className={cn(
                    "rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                    format === f
                      ? "bg-card text-foreground border border-border/80"
                      : "text-muted-foreground hover:text-foreground border border-transparent"
                  )}
                >
                  {f === "thermal" ? "Small Bill (80mm)" : f.toUpperCase()}
                </button>
              ))}
            </div>
          ) : (
            <span className="text-xs font-medium text-muted-foreground truncate">
              {title}
            </span>
          )}
          {extraActions && <div className="flex flex-wrap items-center gap-2">{extraActions}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="no-print sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur-xs">
      <div className="mx-auto flex min-h-14 flex-wrap max-w-5xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => (backHref ? router.push(backHref) : router.back())}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t(lang, "back")}
          </Button>
          <span className="truncate text-sm font-medium text-foreground">
            {title}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {format && onFormatChange && (
            <div className="inline-flex items-center rounded-md border border-border bg-muted/60 p-0.5">
              {(["thermal", "a5", "a4"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => onFormatChange(f)}
                  className={cn(
                    "rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                    format === f
                      ? "bg-card text-foreground border border-border/80"
                      : "text-muted-foreground hover:text-foreground border border-transparent"
                  )}
                >
                  {f === "thermal" ? "Small Bill (80mm)" : f.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          {extraActions}

          <Button size="sm" variant="orange" onClick={() => window.print()}>
            <FileDown className="h-3.5 w-3.5" />
            Save PDF
          </Button>

          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            {t(lang, "print")}
          </Button>
        </div>
      </div>
    </div>
  );
}
