"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, CopyCheck, Download, Phone, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RefNoPill } from "@/components/status-badge";
import { downloadCsv } from "@/lib/csv";
import { formatDate, GENDER_LABELS } from "@/lib/utils";
import type { Patient } from "@/types/hospital";

export interface DuplicateGroup {
  key: string;
  reason: "Same Phone Number" | "Same Name & Age";
  label: string;
  patients: Patient[];
}

export function AdminDuplicatesClient({
  totalScanned,
  groups,
}: {
  totalScanned: number;
  groups: DuplicateGroup[];
}) {
  const [query, setQuery] = React.useState("");
  const [filterReason, setFilterReason] = React.useState<"all" | "phone" | "name">("all");

  const filtered = groups.filter((g) => {
    if (filterReason === "phone" && g.reason !== "Same Phone Number") return false;
    if (filterReason === "name" && g.reason !== "Same Name & Age") return false;
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return (
      g.label.toLowerCase().includes(term) ||
      g.patients.some(
        (p) =>
          p.ref_no.toLowerCase().includes(term) ||
          p.name.toLowerCase().includes(term) ||
          p.phone.toLowerCase().includes(term)
      )
    );
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Records Scanned</p>
            <p className="mt-1.5 text-2xl font-semibold tabular-nums">{totalScanned}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Potential Duplicate Groups</p>
            <p className="mt-1.5 text-2xl font-semibold text-brand-orange tabular-nums">{groups.length}</p>
          </CardContent>
        </Card>
        <Card className="col-span-2 lg:col-span-1">
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">By Phone Match</p>
            <p className="mt-1.5 text-2xl font-semibold text-brand-teal tabular-nums">
              {groups.filter((g) => g.reason === "Same Phone Number").length}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, phone, or Ref No..."
            className="pl-9 bg-card"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-border bg-muted/50 p-1 text-xs">
            {(
              [
                ["all", "All"],
                ["phone", "Phone"],
                ["name", "Name + Age"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterReason(k)}
                className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                  filterReason === k ? "bg-card text-foreground border border-border" : "text-muted-foreground"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={filtered.length === 0}
            onClick={() =>
              downloadCsv(
                "swetha-duplicate-candidates.csv",
                ["Match Reason", "Match Key", "Ref No", "Name", "Age", "Gender", "Phone", "Registered"],
                filtered.flatMap((g) =>
                  g.patients.map((p) => [
                    g.reason,
                    g.label,
                    p.ref_no,
                    p.name,
                    p.age,
                    p.gender,
                    p.phone,
                    p.created_at,
                  ])
                )
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-2">
            <CheckCircle2 className="h-8 w-8 text-brand-teal mx-auto" />
            <p className="text-sm font-semibold">No duplicate patient records found</p>
            <p className="text-xs text-muted-foreground">
              Every scanned patient record has a distinct phone number and name/age profile. Note: families sharing one mobile number are grouped under phone matches for manual review.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((g) => (
            <Card key={g.key} className="overflow-hidden">
              <CardHeader className="pb-3 border-b border-border flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
                <CardTitle className="flex items-center gap-2 text-sm">
                  {g.reason === "Same Phone Number" ? (
                    <Phone className="h-4 w-4 text-brand-teal" />
                  ) : (
                    <Users className="h-4 w-4 text-brand-orange" />
                  )}
                  <span>{g.label}</span>
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant={g.reason === "Same Phone Number" ? "default" : "orange"}>
                    {g.reason}
                  </Badge>
                  <Badge variant="outline">{g.patients.length} profiles</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0 divide-y divide-border">
                {g.patients.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                      <RefNoPill refNo={p.ref_no} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{p.name}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {p.age} yrs · {GENDER_LABELS[p.gender]} · {p.phone} · Registered {formatDate(p.created_at)}
                        </p>
                      </div>
                    </div>
                    <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
                      <Link href={`/admin/patients/${p.ref_no}`}>Inspect Chart</Link>
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardContent className="p-4 flex items-start gap-2.5 text-xs text-muted-foreground">
          <CopyCheck className="h-4 w-4 text-brand-teal shrink-0 mt-0.5" />
          <span>
            Automatic merging is intentionally read-only here so billing, lab reports, and audit logs linked to a patient&apos;s 6-digit Ref No are never altered accidentally. Verify records side-by-side before consolidating.
          </span>
        </CardContent>
      </Card>
    </div>
  );
}
