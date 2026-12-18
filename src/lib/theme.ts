import type { Theme } from "../data/themes";

export type { Theme };
export const THEMES: readonly Theme[] = ["lab", "editorial", "crt"];
export const THEME_EVENT = "themechange";

export function isTheme(v: unknown): v is Theme {
  return typeof v === "string" && (THEMES as readonly string[]).includes(v);
}

export function resolveTheme(stored: string | null, prefersDark: boolean): Theme {
  if (isTheme(stored)) return stored;
  return prefersDark ? "lab" : "editorial";
}

/** Switch theme, animating with the View Transitions API when supported, and persist it. */
export function applyTheme(t: Theme, doc: Document = document): void {
  const set = () => { doc.documentElement.dataset["theme"] = t; };
  if (typeof doc.startViewTransition === "function") doc.startViewTransition(set);
  else set();
  try { globalThis.localStorage?.setItem("theme", t); } catch { /* storage blocked: theme still applies */ }
  globalThis.dispatchEvent?.(new CustomEvent(THEME_EVENT, { detail: t }));
}

export function currentTheme(doc: Document = document): Theme {
  return resolveTheme(doc.documentElement.dataset["theme"] ?? null, true);
}
