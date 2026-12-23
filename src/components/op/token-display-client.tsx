"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  RefreshCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";

export interface TokenBoardDoctor {
  id: string;
  name: string;
  specialization: string;
  currentToken: number | null;
  waitingCount: number;
  totalToday: number;
  recentPatient: string | null;
  nextTokens: string[];
  status: "calling" | "done" | "idle";
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // Ignore autoplay restriction errors
  }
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
  const [dateLabel, setDateLabel] = React.useState("");
  const [liveState, setLiveState] = React.useState<"live" | "polling">("polling");
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [soundOn, setSoundOn] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const prevSigRef = React.useRef<string>("");

  React.useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClock(
        now.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          timeZone: "Asia/Kolkata",
        })
      );
      setDateLabel(
        now.toLocaleDateString("en-IN", {
          weekday: "short",
          day: "2-digit",
          month: "short",
          year: "numeric",
          timeZone: "Asia/Kolkata",
        })
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  React.useEffect(() => {
    const sig = initialDoctors.map((d) => `${d.id}:${d.currentToken}`).join("|");
    if (prevSigRef.current && prevSigRef.current !== sig && soundOn) {
      playChime();
    }
    prevSigRef.current = sig;
  }, [initialDoctors, soundOn]);

  React.useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("token-tv-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "visits" }, () => {
        router.refresh();
      })
      .subscribe((status) => {
        setLiveState(status === "SUBSCRIBED" ? "live" : "polling");
      });

    // Reliable 15s polling fallback for waiting room TVs
    const pollId = setInterval(() => router.refresh(), 15000);

    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollId);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
  }, [router]);

  const handleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // Fullscreen may be blocked by browser policy
    }
  };

  const handleManualRefresh = () => {
    setRefreshing(true);
    router.refresh();
    setTimeout(() => setRefreshing(false), 600);
  };

  const totalWaiting = initialDoctors.reduce((s, d) => s + d.waitingCount, 0);
  const totalToday = initialDoctors.reduce((s, d) => s + d.totalToday, 0);

  return (
    <div className="min-h-screen w-full bg-[#0b1313] text-white p-4 sm:p-6 lg:p-8 flex flex-col justify-between">
      {/* TV Header */}
      <header className="flex flex-col gap-4 border-b border-white/15 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="rounded-lg bg-white px-3 py-2 shrink-0">
            <img src="/brand/logo-horizontal.png" alt={hospitalName} className="h-7 sm:h-8 w-auto object-contain" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-2xl font-semibold tracking-tight truncate">
                Outpatient Token Board
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                <span className={`h-1.5 w-1.5 rounded-full ${liveState === "live" ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
                {liveState === "live" ? "Live" : "Auto-sync 15s"}
              </span>
            </div>
            <p className="text-xs text-white/65 mt-0.5">
              {totalWaiting} waiting · {totalToday} visits today — please keep your 6-digit Ref No ready
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          <div className="flex items-center gap-1.5">
            <Link
              href="/op"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/20 bg-white/5 px-3 text-xs font-medium text-white/90 hover:bg-white/15"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              OP Desk
            </Link>
            <button
              type="button"
              onClick={handleManualRefresh}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-white/5 text-white/85 hover:bg-white/15 cursor-pointer"
              title="Refresh board"
              aria-label="Refresh board"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                if (next) playChime();
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-white/5 text-white/85 hover:bg-white/15 cursor-pointer"
              title={soundOn ? "Mute chime" : "Enable token chime"}
              aria-label={soundOn ? "Mute chime" : "Enable token chime"}
            >
              {soundOn ? <Volume2 className="h-4 w-4 text-[#ff9366]" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleFullscreen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-white/5 text-white/85 hover:bg-white/15 cursor-pointer"
              title={isFullscreen ? "Exit fullscreen" : "Fullscreen TV mode"}
              aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen TV mode"}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>

          <div className="text-right">
            <p className="font-mono text-xl sm:text-3xl font-semibold text-[#ff9366] tabular-nums leading-none">
              {clock}
            </p>
            <p className="text-[11px] text-white/55 mt-1">{dateLabel}</p>
          </div>
        </div>
      </header>

      {/* Main Full-Width Doctor Token Cards */}
      <main className="my-6 grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 items-stretch w-full">
        {initialDoctors.map((doc) => (
          <div
            key={doc.id}
            className={`flex flex-col justify-between rounded-xl border p-6 transition-colors ${
              doc.status === "calling"
                ? "border-[#ff8754]/50 bg-[#142222]"
                : "border-white/15 bg-white/[0.04]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-lg font-semibold leading-snug">{doc.name}</p>
                <p className="mt-0.5 text-xs text-white/65">{doc.specialization}</p>
              </div>
              <Badge
                variant={doc.status === "calling" ? "orange" : "outline"}
                className={doc.status === "calling" ? "shrink-0" : "shrink-0 border-white/25 text-white/70"}
              >
                {doc.status === "calling" ? "Active" : doc.status === "done" ? "Done" : "Ready"}
              </Badge>
            </div>

            <div className="my-7 text-center">
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/55">
                {doc.status === "calling" ? "Now Serving" : "Last Token"}
              </p>
              <p className="mt-2 font-mono text-5xl sm:text-6xl font-bold text-[#ff8754] tabular-nums leading-none">
                {doc.currentToken != null ? `T-${doc.currentToken}` : "—"}
              </p>
              <p className="mt-3 text-sm text-white/85 truncate min-h-[20px]">
                {doc.recentPatient ?? "Waiting for next patient"}
              </p>
            </div>

            <div className="space-y-3 border-t border-white/10 pt-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-white/60">Next Up</span>
                <div className="flex flex-wrap justify-end gap-1.5">
                  {doc.nextTokens.length > 0 ? (
                    doc.nextTokens.map((tk) => (
                      <span
                        key={tk}
                        className="rounded border border-white/20 bg-white/10 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
                      >
                        {tk}
                      </span>
                    ))
                  ) : (
                    <span className="text-white/40">—</span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Waiting / Total Today</span>
                <span className="font-mono font-semibold tabular-nums text-emerald-300">
                  {doc.waitingCount} / {doc.totalToday}
                </span>
              </div>
            </div>
          </div>
        ))}
      </main>

      <footer className="flex flex-col gap-1 border-t border-white/10 pt-4 text-center text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
        <span>{hospitalName} · A Better Place To Get Better</span>
        <span>Keep your 6-digit Ref No slip ready for consultation, lab &amp; pharmacy.</span>
      </footer>
    </div>
  );
}
