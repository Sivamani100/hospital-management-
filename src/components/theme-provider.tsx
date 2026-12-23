"use client";

import * as React from "react";
import type { Lang } from "@/lib/i18n/dictionaries";

export type ThemeMode = "light" | "dark" | "system";

interface PrefsContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  recentPatients: { ref_no: string; name: string; visited_at: string }[];
  addRecentPatient: (p: { ref_no: string; name: string }) => void;
  pinnedItems: { id: string; type: "patient" | "test" | "medicine"; label: string; sub?: string; href?: string }[];
  togglePin: (item: { id: string; type: "patient" | "test" | "medicine"; label: string; sub?: string; href?: string }) => void;
}

const PrefsContext = React.createContext<PrefsContextValue | null>(null);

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
  const [theme, setThemeState] = React.useState<ThemeMode>("light");
  const [lang, setLangState] = React.useState<Lang>("en");
  const [recentPatients, setRecentPatients] = React.useState<
    { ref_no: string; name: string; visited_at: string }[]
  >([]);
  const [pinnedItems, setPinnedItems] = React.useState<
    { id: string; type: "patient" | "test" | "medicine"; label: string; sub?: string; href?: string }[]
  >([]);

  React.useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("sh_theme") as ThemeMode | null;
      const savedLang = localStorage.getItem("sh_lang") as Lang | null;
      const savedRecent = localStorage.getItem("sh_recent_patients");
      const savedPinned = localStorage.getItem("sh_pinned_items");
      if (savedTheme && ["light", "dark", "system"].includes(savedTheme)) setThemeState(savedTheme);
      if (savedLang && ["en", "te"].includes(savedLang)) setLangState(savedLang);
      if (savedRecent) setRecentPatients(JSON.parse(savedRecent));
      if (savedPinned) setPinnedItems(JSON.parse(savedPinned));
    } catch {
      // Ignore storage access issues
    }
  }, []);

  React.useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === "dark" ||
      (theme === "system" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.classList.toggle("dark", isDark);
  }, [theme]);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem("sh_theme", mode);
    } catch {}
  };

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("sh_lang", l);
    } catch {}
  };

  const addRecentPatient = React.useCallback((p: { ref_no: string; name: string }) => {
    setRecentPatients((prev) => {
      const next = [
        { ...p, visited_at: new Date().toISOString() },
        ...prev.filter((x) => x.ref_no !== p.ref_no),
      ].slice(0, 12);
      try {
        localStorage.setItem("sh_recent_patients", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const togglePin = React.useCallback(
    (item: { id: string; type: "patient" | "test" | "medicine"; label: string; sub?: string; href?: string }) => {
      setPinnedItems((prev) => {
        const exists = prev.some((x) => x.id === item.id && x.type === item.type);
        const next = exists
          ? prev.filter((x) => !(x.id === item.id && x.type === item.type))
          : [item, ...prev].slice(0, 40);
        try {
          localStorage.setItem("sh_pinned_items", JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    []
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
