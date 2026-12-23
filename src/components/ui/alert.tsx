import * as React from "react";
import { cn } from "@/lib/utils";

export function Alert({
  variant = "default",
  className,
  children,
}: {
  variant?: "default" | "orange" | "destructive";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed",
        variant === "default" && "border-brand-teal/20 bg-brand-teal-soft text-brand-teal",
        variant === "orange" && "border-brand-orange/25 bg-brand-orange-soft text-[#9a3207]",
        variant === "destructive" && "border-[#c43a08]/30 bg-[#fdf0eb] text-[#9a2e06]",
        className
      )}
    >
      {children}
    </div>
  );
}
