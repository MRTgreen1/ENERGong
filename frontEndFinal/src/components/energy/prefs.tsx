import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { STORAGE_KEY, defaultPrefs, type Prefs } from "@/lib/energy";

const PrefsCtx = createContext<{
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  hydrated: boolean;
}>({ prefs: defaultPrefs, setPrefs: () => {}, hydrated: false });

export const usePrefs = () => useContext(PrefsCtx);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setState] = useState<Prefs>(defaultPrefs);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed: Prefs = raw ? { ...defaultPrefs, ...JSON.parse(raw) } : defaultPrefs;
      const next = { ...parsed, visits: parsed.visits + 1 };
      setState(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      setState(defaultPrefs);
    }
    setHydrated(true);
  }, []);

  const setPrefs = (p: Partial<Prefs>) =>
    setState((prev) => {
      const next = { ...prev, ...p };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

  return <PrefsCtx.Provider value={{ prefs, setPrefs, hydrated }}>{children}</PrefsCtx.Provider>;
}
