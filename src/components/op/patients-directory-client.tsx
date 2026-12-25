"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search, UserPlus, Users, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { RefNoPill } from "@/components/status-badge";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { formatDate, GENDER_LABELS } from "@/lib/utils";
import type { Patient } from "@/types/hospital";

export function PatientsDirectoryClient({
  initialPatients,
  totalCount,
  page,
  pageSize,
  initialQuery = "",
}: {
  initialPatients: Patient[];
  totalCount: number;
  page: number;
  pageSize: number;
  initialQuery?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState(initialQuery);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/op/patients?q=${encodeURIComponent(trimmed)}&page=1` : "/op/patients");
  };

  const handleClear = () => {
    setQuery("");
    router.push("/op/patients");
  };

  const buildPageHref = (targetPage: number) => {
    const params = new URLSearchParams();
    if (initialQuery.trim()) params.set("q", initialQuery.trim());
    params.set("page", String(targetPage));
    return `/op/patients?${params.toString()}`;
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 gap-2 max-w-lg">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Ref No (000101), name, or phone..."
              className="h-10 pl-9 pr-9 bg-card"
            />
            {query && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Button type="submit" size="default">Search</Button>
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {totalCount} record{totalCount === 1 ? "" : "s"} total
        </span>
      </form>

      <Card className="overflow-hidden">
        {initialPatients.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title={initialQuery ? "No matching patients" : "No patients yet"}
              description={
                initialQuery
                  ? "Check the 6-digit reference number, name, or phone number."
                  : "Register a new patient to start building the directory."
              }
              action={
                !initialQuery ? (
                  <Button asChild size="sm">
                    <Link href="/op/new">
                      <UserPlus className="h-3.5 w-3.5" />
                      New Patient
                    </Link>
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={handleClear}>
                    Clear Search
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            {/* Mobile Cards (<640px) — zero horizontal scroll */}
            <ul className="divide-y divide-border sm:hidden">
              {initialPatients.map((p) => (
                <li key={p.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <RefNoPill refNo={p.ref_no} />
                      <span className="truncate text-sm font-semibold text-foreground">{p.name}</span>
                    </div>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {GENDER_LABELS[p.gender] ?? p.gender} · {p.age} yrs · {p.phone}
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm" className="shrink-0">
                    <Link href={`/op/patient/${p.ref_no}`}>Open</Link>
                  </Button>
                </li>
              ))}
            </ul>

            {/* Desktop Table (>=640px) */}
            <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ref No</TableHead>
                    <TableHead>Patient Name</TableHead>
                    <TableHead>Gender / Age</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead className="hidden md:table-cell">Registered</TableHead>
                    <TableHead className="text-right">Profile</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {initialPatients.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell><RefNoPill refNo={p.ref_no} /></TableCell>
                      <TableCell className="font-medium text-foreground">{p.name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {GENDER_LABELS[p.gender] ?? p.gender} · {p.age} yrs
                      </TableCell>
                      <TableCell className="text-xs text-foreground tabular-nums">{p.phone}</TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground tabular-nums">
                        {formatDate(p.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/op/patient/${p.ref_no}`}>
                            Open
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}

        <PaginationBar
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          buildHref={buildPageHref}
        />
      </Card>
    </div>
  );
}
