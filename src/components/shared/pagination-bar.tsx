"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PaginationBar({
  page,
  pageSize,
  totalCount,
  buildHref,
}: {
  page: number;
  pageSize: number;
  totalCount: number;
  buildHref: (targetPage: number) => string;
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const from = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(totalCount, safePage * pageSize);

  return (
    <div className="flex flex-col gap-2 border-t border-border bg-muted/20 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted-foreground tabular-nums">
        Showing <strong className="text-foreground">{from}</strong>–<strong className="text-foreground">{to}</strong> of{" "}
        <strong className="text-foreground">{totalCount}</strong>
      </p>
      <div className="flex items-center justify-between gap-2 sm:justify-end">
        {safePage > 1 ? (
          <Button asChild size="sm" variant="outline">
            <Link href={buildHref(safePage - 1)}>
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </Link>
          </Button>
        ) : (
          <Button size="sm" variant="outline" disabled>
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </Button>
        )}
        <span className="px-2 font-mono text-[11px] text-muted-foreground tabular-nums">
          Page {safePage} / {totalPages}
        </span>
        {safePage < totalPages ? (
          <Button asChild size="sm" variant="outline">
            <Link href={buildHref(safePage + 1)}>
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        ) : (
          <Button size="sm" variant="outline" disabled>
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
