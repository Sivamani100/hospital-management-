"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { RefNoPill } from "@/components/status-badge";
import { normalizeRefQuery } from "@/lib/utils";
import type { Patient } from "@/types/hospital";

export function RefSearchBox({
  targetBasePath = "/op/patient",
  placeholder = "Search Ref No (e.g. 000101), name, or phone...",
  autoFocus = false,
  onSelect,
  className,
}: {
  targetBasePath?: string;
  placeholder?: string;
  autoFocus?: boolean;
  onSelect?: (patient: Patient) => void;
  className?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<Patient[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  React.useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  React.useEffect(() => {
    const term = normalizeRefQuery(query);
    if (!term) {
      setResults([]);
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
          .limit(8);
        setResults((data ?? []) as Patient[]);
        setActiveIndex(0);
        setOpen(true);
      } finally {
        setLoading(false);
      }
    }, 160);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (patient: Patient) => {
    setOpen(false);
    setQuery("");
    if (onSelect) {
      onSelect(patient);
    } else {
      router.push(`${targetBasePath}/${patient.ref_no}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const chosen = results[activeIndex] ?? results[0];
      if (chosen) handleSelect(chosen);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className ?? ""}`}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.trim() && setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className="h-10 pl-9 pr-16 bg-white"
        />
        <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
          ) : (
            <kbd className="hidden sm:inline-flex h-5 items-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              Ctrl K
            </kbd>
          )}
        </div>
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-lg border border-border bg-white shadow-md">
          {results.length === 0 && !loading ? (
            <div className="px-4 py-6 text-center text-xs text-muted-foreground">
              No patient found for &ldquo;{query.trim()}&rdquo;
            </div>
          ) : (
            <ul className="divide-y divide-border/70 max-h-80 overflow-y-auto">
              {results.map((p, idx) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(p)}
                    className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      idx === activeIndex ? "bg-brand-teal-soft" : "hover:bg-muted/60"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-white text-brand-teal">
                        <User className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <RefNoPill refNo={p.ref_no} />
                          <span className="truncate text-sm font-medium text-foreground">
                            {p.name}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                          {p.gender} · {p.age} yrs · Ph: {p.phone}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
