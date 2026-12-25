"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  ListOrdered,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RefNoPill, VisitStatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { cn, formatTime } from "@/lib/utils";

export interface QueueVisitRow {
  id: string;
  visit_number: string;
  token_no: number | null;
  status: string;
  chief_complaint: string | null;
  created_at: string;
  doctor_id: string;
  patients: { ref_no: string; name: string; age: number; gender: string; phone: string } | null;
  doctors: { name: string; specialization: string } | null;
}

export function OpQueueClient({
  visits,
  doctors,
  initialDoctorFilter = "all",
}: {
  visits: QueueVisitRow[];
  doctors: { id: string; name: string }[];
  initialDoctorFilter?: string;
}) {
  const router = useRouter();
  const [doctorFilter, setDoctorFilter] = React.useState(initialDoctorFilter || "all");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const supabase = createClient();
    const ch = supabase
      .channel("op-token-queue-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "visits" }, () => router.refresh())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [router]);

  const filtered = visits.filter((v) => doctorFilter === "all" || v.doctor_id === doctorFilter);
  const waiting = filtered.filter((v) => v.status === "registered");
  const atLab = filtered.filter((v) => v.status === "lab_ordered");
  const reportsReady = filtered.filter((v) => v.status === "reports_ready");
  const done = filtered.filter((v) => v.status === "completed");

  const updateStatus = async (visitId: string, nextStatus: string) => {
    setBusyId(visitId);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("visits").update({ status: nextStatus }).eq("id", visitId);
      if (error) { toast.error(error.message); return; }
      toast.success(`Queue updated to ${nextStatus.replace("_", " ")}`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4"><p className="text-[11px] text-muted-foreground">Waiting</p><p className="mt-1 text-2xl font-semibold text-brand-orange tabular-nums">{waiting.length}</p></div>
        <div className="rounded-lg border border-border bg-card p-4"><p className="text-[11px] text-muted-foreground">At Lab</p><p className="mt-1 text-2xl font-semibold tabular-nums">{atLab.length}</p></div>
        <div className="rounded-lg border border-border bg-card p-4"><p className="text-[11px] text-muted-foreground">Reports Ready</p><p className="mt-1 text-2xl font-semibold text-brand-teal tabular-nums">{reportsReady.length}</p></div>
        <div className="rounded-lg border border-border bg-card p-4"><p className="text-[11px] text-muted-foreground">Completed</p><p className="mt-1 text-2xl font-semibold tabular-nums">{done.length}</p></div>
      </div>

      {/* Doctor Filter Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setDoctorFilter("all")}
          className={cn(
            "rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer",
            doctorFilter === "all" ? "border-brand-teal bg-brand-teal text-white" : "border-border bg-card text-muted-foreground hover:bg-muted"
          )}
        >
          All Doctors ({visits.length})
        </button>
        {doctors.map((d) => {
          const cnt = visits.filter((v) => v.doctor_id === d.id).length;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => setDoctorFilter(d.id)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer",
                doctorFilter === d.id ? "border-brand-teal bg-brand-teal text-white" : "border-border bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              {d.name} ({cnt})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ListOrdered}
          title="No MR numbers issued today"
          description="Register a new patient or check in an appointment to start today's queue."
          action={<Button asChild size="sm"><Link href="/op/new">New Patient</Link></Button>}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => (
            <Card key={v.id} className={v.status === "reports_ready" ? "border-brand-teal/50" : ""}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-10 min-w-[3.25rem] px-1.5 shrink-0 items-center justify-center rounded-md bg-brand-orange-soft border border-brand-orange/30 font-mono text-xs font-bold text-[#b53a07] tabular-nums">
                      {v.token_no ? `MR-${v.token_no}` : "—"}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{v.patients?.name ?? "—"}</p>
                      <div className="flex items-center gap-1.5">
                        {v.patients && <RefNoPill refNo={v.patients.ref_no} className="text-[10px] px-1.5 py-0" />}
                        <span className="text-[11px] text-muted-foreground tabular-nums">{formatTime(v.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  <VisitStatusBadge status={v.status} />
                </div>

                <div className="text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">{v.doctors?.name ?? "—"}</p>
                  {v.chief_complaint && <p className="mt-0.5 truncate">C/O: {v.chief_complaint}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border">
                  {v.patients && (
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/op/patient/${v.patients.ref_no}`}>
                        Profile <ArrowRight className="h-3 w-3" />
                      </Link>
                    </Button>
                  )}
                  <Button asChild size="sm" variant="ghost">
                    <Link href={`/print/op-sheet/${v.id}`}>
                      <FileText className="h-3.5 w-3.5" /> Sheet
                    </Link>
                  </Button>
                  {v.status !== "completed" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busyId === v.id}
                      onClick={() => updateStatus(v.id, "completed")}
                      className="ml-auto"
                    >
                      {busyId === v.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      Done
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
