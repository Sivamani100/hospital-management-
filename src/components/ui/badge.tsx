import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-brand-teal/20 bg-brand-teal-soft text-brand-teal",
        solid: "border-transparent bg-brand-teal text-white",
        orange: "border-brand-orange/25 bg-brand-orange-soft text-[#b53a07]",
        outline: "border-border bg-white text-muted-foreground",
        secondary: "border-transparent bg-muted text-foreground",
        destructive: "border-[#c43a08]/25 bg-[#fdf0eb] text-[#a93207]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
