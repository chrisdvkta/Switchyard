import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getTheme = (): Theme =>
  document.documentElement.classList.contains("dark") ? "dark" : "light";

function toggleTheme() {
  const next = getTheme() === "dark" ? "light" : "dark";
  document.documentElement.classList.toggle("dark", next === "dark");
  localStorage.setItem("switchyard:theme", next);
  for (const listener of listeners) listener();
}

/** The first value is set by public/theme.js, before React starts. */
export function useTheme() {
  return { theme: useSyncExternalStore(subscribe, getTheme), toggleTheme };
}
