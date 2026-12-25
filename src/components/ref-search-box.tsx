"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Calendar, Loader2, MapPin, Phone, Search, User, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { RefNoPill } from "@/components/status-badge";
import { usePrefs } from "@/components/theme-provider";
import { t } from "@/lib/i18n/dictionaries";
import { formatDate, GENDER_LABELS, normalizeRefQuery } from "@/lib/utils";
import type { Patient } from "@/types/hospital";

export function RefSearchBox({
  targetBasePath = "/op/patient",
  placeholder,
  autoFocus = false,
  onSelect,
  className,
  inputClassName,
}: {
  targetBasePath?: string;
  placeholder?: string;
  autoFocus?: boolean;
  onSelect?: (patient: Patient) => void;
  className?: string;
  inputClassName?: string;
}) {
  const router = useRouter();
  const { lang } = usePrefs();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<Patient[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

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
    const timer = setTimeout(async () => {
      if (!term) {
        setResults([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const supabase = createClient();
        const safe = term.replace(/[,()%_]/g, "");
        const { data } = await supabase
          .from("patients")
          .select("id, ref_no, name, gender, age, phone, address, created_at, updated_at")
          .or(`ref_no.ilike.%${safe}%,phone.ilike.%${safe}%,name.ilike.%${safe}%,address.ilike.%${safe}%`)
          .order("created_at", { ascending: false })
          .limit(10);
        setResults((data ?? []) as Patient[]);
        setActiveIndex(0);
        setOpen(true);
      } finally {
        setLoading(false);
      }
    }, term ? 140 : 0);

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
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-teal" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.trim() && setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder ?? t(lang, "search_ref")}
          autoFocus={autoFocus}
          className={
            inputClassName ??
            "h-11 pl-9 pr-12 bg-card border-brand-teal/30 focus-visible:border-brand-teal"
          }
        />
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-brand-orange pointer-events-none" />
          ) : query.trim().length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults([]);
                setOpen(false);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-brand-teal/25 bg-card shadow-lg">
          {results.length === 0 && !loading ? (
            <div className="px-4 py-7 text-center text-xs text-muted-foreground">
              {lang === "te" ? `“${query.trim()}” కోసం రోగులు కనబడలేదు` : `No patient found for "${query.trim()}"`}
            </div>
          ) : (
            <ul className="divide-y divide-border/70 max-h-96 overflow-y-auto">
              {results.map((p, idx) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(p)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                      idx === activeIndex
                        ? "bg-brand-teal-soft border-l-4 border-l-brand-orange"
                        : "hover:bg-muted/60"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-brand-teal/25 bg-brand-teal-soft/70 text-brand-teal dark:text-[#7ad1d0]">
                        <User className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <RefNoPill refNo={p.ref_no} />
                          <span className="truncate text-sm font-semibold text-foreground">
                            {p.name}
                          </span>
                          <Badge variant="outline" className="text-[10px] tabular-nums">
                            {GENDER_LABELS[p.gender] ?? p.gender} · {p.age} yrs
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1 font-mono font-medium text-foreground tabular-nums">
                            <Phone className="h-3 w-3 text-brand-teal" />
                            {p.phone}
                          </span>
                          {p.address && (
                            <span className="inline-flex items-center gap-1 truncate max-w-[260px]">
                              <MapPin className="h-3 w-3 text-brand-orange shrink-0" />
                              {p.address}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 tabular-nums text-[11px]">
                            <Calendar className="h-3 w-3" />
                            Reg: {formatDate(p.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-brand-orange" />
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
