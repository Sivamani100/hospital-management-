"use client";

import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import { usePrefs } from "@/components/theme-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";

export function SavedClient() {
  const { pinnedItems, togglePin } = usePrefs();
  if (pinnedItems.length === 0) {
    return (
      <EmptyState
        icon={Bookmark}
        title="No saved items yet"
        description="Pin frequent patients, lab tests, or medicines here for instant 1-tap access."
      />
    );
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {pinnedItems.map((it) => (
        <Card key={`${it.type}-${it.id}`}>
          <CardContent className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0">
              <Badge variant="outline" className="uppercase text-[10px]">{it.type}</Badge>
              {it.href ? (
                <Link href={it.href} className="mt-1.5 block truncate text-sm font-semibold hover:text-brand-teal">
                  {it.label}
                </Link>
              ) : (
                <p className="mt-1.5 truncate text-sm font-semibold">{it.label}</p>
              )}
              {it.sub && <p className="text-xs text-muted-foreground">{it.sub}</p>}
            </div>
            <button
              type="button"
              onClick={() => togglePin(it)}
              className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
              aria-label="Remove pinned item"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
