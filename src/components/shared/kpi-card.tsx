import * as React from "react";
import { cn } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tone?: "default" | "teal" | "orange" | "destructive";
  className?: string;
}) {
  return (
    <div className={cn("rounded-lg border border-border bg-card p-4", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        {Icon && (
          <Icon
            className={cn(
              "h-4 w-4 shrink-0",
              tone === "teal" && "text-brand-teal",
              tone === "orange" && "text-brand-orange",
              tone === "destructive" && "text-destructive",
              tone === "default" && "text-muted-foreground"
            )}
            strokeWidth={1.75}
          />
        )}
      </div>
      <p
        className={cn(
          "mt-1.5 text-xl sm:text-2xl font-semibold tabular-nums tracking-tight",
          tone === "teal" && "text-brand-teal dark:text-[#7ad1d0]",
          tone === "orange" && "text-brand-orange",
          tone === "destructive" && "text-destructive",
          tone === "default" && "text-foreground"
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
