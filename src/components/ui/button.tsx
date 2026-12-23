import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer select-none touch-manipulation",
  {
    variants: {
      variant: {
        default:
          "bg-brand-teal text-white hover:bg-brand-teal-mid active:bg-[#113d3c] shadow-none",
        orange:
          "bg-brand-orange text-white hover:bg-brand-orange-mid active:bg-[#c13c08] shadow-none",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-[#a93207]",
        outline:
          "border border-border bg-card text-foreground hover:bg-muted hover:text-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[#e5ecec] dark:hover:bg-[#1f2e2e]",
        ghost:
          "text-foreground hover:bg-muted hover:text-foreground",
        link: "text-brand-teal underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-[44px] sm:min-h-0 sm:h-9 px-4 py-2",
        sm: "min-h-[40px] sm:min-h-0 sm:h-8 rounded-md px-3 text-xs",
        lg: "h-11 sm:h-10 rounded-md px-5 text-sm font-medium",
        xl: "h-12 sm:h-11 rounded-md px-6 text-sm font-medium",
        icon: "h-11 w-11 sm:h-9 sm:w-9",
        "icon-sm": "h-10 w-10 sm:h-8 sm:w-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<{ className?: string }>;
      return React.cloneElement(child, {
        className: cn(buttonVariants({ variant, size }), className, child.props.className),
        ...props,
      });
    }
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
