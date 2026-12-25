"use client";

import * as React from "react";
import type { Lang } from "@/lib/i18n/dictionaries";

export type ThemeMode = "light" | "dark" | "system";
export interface RecentPatientPref {
  ref_no: string;
  name: string;
  visited_at: string;
}
export interface PinnedItemPref {
  id: string;
  type: "patient" | "test" | "medicine";
  label: string;
  sub?: string;
  href?: string;
}

interface PrefsContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  recentPatients: RecentPatientPref[];
  addRecentPatient: (p: { ref_no: string; name: string }) => void;
  pinnedItems: PinnedItemPref[];
  togglePin: (item: PinnedItemPref) => void;
}

const PrefsContext = React.createContext<PrefsContextValue | null>(null);

function useStoredString(key: string, fallback: string): [string, (next: string) => void] {
  const subscribe = React.useCallback(
    (cb: () => void) => {
      const h = () => cb();
      window.addEventListener("storage", h);
      window.addEventListener(`swetha-pref-${key}`, h);
      return () => {
        window.removeEventListener("storage", h);
        window.removeEventListener(`swetha-pref-${key}`, h);
      };
    },
    [key]
  );
  const getSnapshot = React.useCallback(() => {
    try {
      return window.localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  }, [key, fallback]);
  const val = React.useSyncExternalStore(subscribe, getSnapshot, () => fallback);
  const setVal = React.useCallback(
    (next: string) => {
      try {
        window.localStorage.setItem(key, next);
        window.dispatchEvent(new Event(`swetha-pref-${key}`));
      } catch {
        // Ignore storage restrictions
      }
    },
    [key]
  );
  return [val, setVal];
}

export function usePrefs() {
  const ctx = React.useContext(PrefsContext);
  if (!ctx) {
    return {
      theme: "light" as ThemeMode,
      setTheme: () => {},
      lang: "en" as Lang,
      setLang: () => {},
      recentPatients: [],
      addRecentPatient: () => {},
      pinnedItems: [],
      togglePin: () => {},
    };
  }
  return ctx;
}

export function ThemeLangProvider({ children }: { children: React.ReactNode }) {
  const [rawTheme, setRawTheme] = useStoredString("sh_theme", "light");
  const [rawLang, setRawLang] = useStoredString("sh_lang", "en");
  const [rawRecent, setRawRecent] = useStoredString("sh_recent_patients", "[]");
  const [rawPinned, setRawPinned] = useStoredString("sh_pinned_items", "[]");

  const theme: ThemeMode = ["light", "dark", "system"].includes(rawTheme)
    ? (rawTheme as ThemeMode)
    : "light";
  const lang: Lang = rawLang === "te" ? "te" : "en";

  const recentPatients = React.useMemo<RecentPatientPref[]>(() => {
    try {
      const parsed = JSON.parse(rawRecent);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [rawRecent]);

  const pinnedItems = React.useMemo<PinnedItemPref[]>(() => {
    try {
      const parsed = JSON.parse(rawPinned);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [rawPinned]);

  React.useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === "dark" ||
      (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.classList.toggle("dark", isDark);
    root.lang = lang === "te" ? "te" : "en";
  }, [theme, lang]);

  const setTheme = React.useCallback(
    (mode: ThemeMode) => setRawTheme(mode),
    [setRawTheme]
  );

  const setLang = React.useCallback(
    (l: Lang) => setRawLang(l),
    [setRawLang]
  );

  const addRecentPatient = React.useCallback(
    (p: { ref_no: string; name: string }) => {
      const next = [
        { ...p, visited_at: new Date().toISOString() },
        ...recentPatients.filter((x) => x.ref_no !== p.ref_no),
      ].slice(0, 12);
      setRawRecent(JSON.stringify(next));
    },
    [recentPatients, setRawRecent]
  );

  const togglePin = React.useCallback(
    (item: PinnedItemPref) => {
      const exists = pinnedItems.some((x) => x.id === item.id && x.type === item.type);
      const next = exists
        ? pinnedItems.filter((x) => !(x.id === item.id && x.type === item.type))
        : [item, ...pinnedItems].slice(0, 40);
      setRawPinned(JSON.stringify(next));
    },
    [pinnedItems, setRawPinned]
  );

  return (
    <PrefsContext.Provider
      value={{
        theme,
        setTheme,
        lang,
        setLang,
        recentPatients,
        addRecentPatient,
        pinnedItems,
        togglePin,
      }}
    >
      {children}
    </PrefsContext.Provider>
  );
}
