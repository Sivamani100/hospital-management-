"use client";

import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md border border-destructive/30 bg-[#fdf0eb] text-destructive">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h1 className="text-lg font-semibold tracking-tight text-foreground">
        Something went wrong
      </h1>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">
        {error.message || "An unexpected error occurred while loading this page."}
      </p>
      <Button size="sm" className="mt-5" onClick={() => reset()}>
        <RotateCcw className="h-3.5 w-3.5" />
        Try again
      </Button>
    </div>
  );
}
