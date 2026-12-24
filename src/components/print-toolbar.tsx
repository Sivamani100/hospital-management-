"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PrintToolbar({
  title,
  backHref,
  format,
  onFormatChange,
  autoPrint = false,
}: {
  title: string;
  backHref?: string;
  format?: "thermal" | "a5" | "a4";
  onFormatChange?: (f: "thermal" | "a5" | "a4") => void;
  autoPrint?: boolean;
}) {
  const router = useRouter();

  React.useEffect(() => {
    if (!autoPrint) return;
    const t = setTimeout(() => window.print(), 350);
    return () => clearTimeout(t);
  }, [autoPrint]);

  return (
    <div className="no-print sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur-xs">
      <div className="mx-auto flex min-h-14 flex-wrap max-w-4xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => (backHref ? router.push(backHref) : router.back())}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Button>
          <span className="truncate text-sm font-medium text-foreground">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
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
                  {f === "thermal" ? "80mm Thermal" : f.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            Print
          </Button>
        </div>
      </div>
    </div>
  );
}
