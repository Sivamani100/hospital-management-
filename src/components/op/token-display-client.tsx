"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";

export interface TokenBoardDoctor {
  id: string;
  name: string;
  specialization: string;
  currentToken: number | null;
  waitingCount: number;
  recentPatient: string | null;
}

export function TokenDisplayClient({
  initialDoctors,
  hospitalName,
}: {
  initialDoctors: TokenBoardDoctor[];
  hospitalName: string;
}) {
  const router = useRouter();
  const [clock, setClock] = React.useState("");

  React.useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);

  React.useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("token-tv-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "visits" }, () => router.refresh())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [router]);

  return (
    <div className="min-h-screen bg-[#0c1414] text-white p-6 sm:p-10 flex flex-col justify-between">
      <header className="flex items-center justify-between gap-4 border-b border-white/15 pb-6">
        <div className="flex items-center gap-4">
          <div className="rounded-lg bg-white px-3 py-2">
            <img src="/brand/logo-horizontal.png" alt={hospitalName} className="h-8 object-contain" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Outpatient Token Board</h1>
            <p className="text-xs text-white/65">Live updates — please watch your doctor&apos;s queue</p>
          </div>
        </div>
        <div className="text-right font-mono text-2xl sm:text-3xl font-semibold text-[#ff9366] tabular-nums">
          {clock}
        </div>
      </header>

      <main className="my-8 grid flex-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 items-stretch">
        {initialDoctors.map((doc) => (
          <div
            key={doc.id}
            className="flex flex-col justify-between rounded-xl border border-white/15 bg-white/5 p-6"
          >
            <div>
              <p className="text-lg font-semibold leading-snug">{doc.name}</p>
              <p className="mt-1 text-xs text-white/65">{doc.specialization}</p>
            </div>

            <div className="my-8 text-center">
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">Current Token</p>
              <p className="mt-2 font-mono text-5xl sm:text-6xl font-bold text-[#ff8754] tabular-nums">
                {doc.currentToken ? `T-${doc.currentToken}` : "—"}
              </p>
              {doc.recentPatient && (
                <p className="mt-2 text-sm text-white/80 truncate">{doc.recentPatient}</p>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-xs text-white/65">In Queue Today</span>
              <Badge variant="solid" className="font-mono tabular-nums">{doc.waitingCount}</Badge>
            </div>
          </div>
        ))}
      </main>

      <footer className="border-t border-white/10 pt-4 text-center text-xs text-white/50">
        {hospitalName} · A Better Place To Get Better · Keep your 6-digit Ref No slip ready.
      </footer>
    </div>
  );
}
