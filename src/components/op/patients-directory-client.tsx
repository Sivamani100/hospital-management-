"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Loader2, Search, UserPlus, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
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
import { formatDate, GENDER_LABELS, normalizeRefQuery } from "@/lib/utils";
import type { Patient } from "@/types/hospital";

export function PatientsDirectoryClient({
  initialPatients,
}: {
  initialPatients: (Patient & {
    visit_count?: number;
    report_count?: number;
  })[];
}) {
  const [query, setQuery] = React.useState("");
  const [patients, setPatients] = React.useState(initialPatients);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    const term = normalizeRefQuery(query);
    if (!term) {
      setPatients(initialPatients);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const supabase = createClient();
        const safe = term.replace(/[,()%_]/g, "");
        const { data } = await supabase
          .from("patients")
          .select("*")
          .or(`ref_no.ilike.%${safe}%,phone.ilike.%${safe}%,name.ilike.%${safe}%`)
          .order("created_at", { ascending: false })
          .limit(50);
        setPatients((data ?? []) as Patient[]);
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query, initialPatients]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Ref No (000101), name, or phone..."
            className="h-10 pl-9 pr-9 bg-card"
            autoFocus
          />
          {loading && (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {patients.length} patient{patients.length === 1 ? "" : "s"}
        </span>
      </div>

      <Card className="overflow-hidden">
        {patients.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title={query ? "No matching patients" : "No patients yet"}
              description={
                query
                  ? "Check the 6-digit reference number, name, or phone number."
                  : "Register a new patient to start building the directory."
              }
              action={
                !query ? (
                  <Button asChild size="sm">
                    <Link href="/op/new">
                      <UserPlus className="h-3.5 w-3.5" />
                      New Patient
                    </Link>
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            {/* Mobile Cards (<640px) — zero horizontal scroll */}
            <ul className="divide-y divide-border sm:hidden">
              {patients.map((p) => (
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
                  {patients.map((p) => (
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
      </Card>
    </div>
  );
}
