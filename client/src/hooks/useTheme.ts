import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

type ThemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "theme";
const MEDIA_QUERY = "(prefers-color-scheme: dark)";

const isBrowser = typeof window !== "undefined";

function computeIsDark(theme: ThemePreference) {
  if (!isBrowser) return false;
  const prefersDark = window.matchMedia(MEDIA_QUERY).matches;
  return theme === "dark" || (theme === "system" && prefersDark);
}

function applyTheme(theme: ThemePreference) {
  if (!isBrowser) return;
  const root = document.documentElement;
  const dark = computeIsDark(theme);
  root.classList.toggle("dark", dark);
  root.setAttribute("data-theme", dark ? "dark" : "light");
}

function getResolvedDarkSnapshot() {
  if (!isBrowser) return false;
  return document.documentElement.classList.contains("dark");
}

function subscribeResolvedDark(callback: () => void) {
  const el = document.documentElement;
  const obs = new MutationObserver(callback);
  obs.observe(el, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}

/** True when the UI is actually in dark mode (including system preference). */
export function useResolvedDarkMode(): boolean {
  return useSyncExternalStore(
    subscribeResolvedDark,
    getResolvedDarkSnapshot,
    () => false
  );
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemePreference>("system");

  useEffect(() => {
    if (!isBrowser) return;
    const stored = window.localStorage.getItem(
      STORAGE_KEY
    ) as ThemePreference | null;
    const initial = stored ?? "system";
    setThemeState(initial);
    applyTheme(initial);

    const media = window.matchMedia(MEDIA_QUERY);
    const handleChange = () => {
      if (!window.localStorage.getItem(STORAGE_KEY)) {
        applyTheme("system");
      }
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  const setTheme = useCallback((value: ThemePreference) => {
    setThemeState(value);
    if (!isBrowser) return;
    if (value === "system") {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, value);
    }
    applyTheme(value);
  }, []);

  return { theme, setTheme };
}
