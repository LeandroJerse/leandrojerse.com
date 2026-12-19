import type { Theme } from "../data/themes";

export type { Theme };
export const THEMES: readonly Theme[] = ["day", "night"];
export const THEME_EVENT = "themechange";

export function isTheme(v: unknown): v is Theme {
  return typeof v === "string" && (THEMES as readonly string[]).includes(v);
}

/** Stored choice wins; otherwise Day, the default world (DESIGN.md §2). */
export function resolveTheme(stored: string | null, _prefersDark: boolean): Theme {
  return isTheme(stored) ? stored : "day";
}

/**
 * Switch theme synchronously and persist it. No View Transition: the always-animating
 * overworld canvas makes the page snapshot time out and the switch is aborted.
 */
export function applyTheme(t: Theme, doc: Document = document): void {
  doc.documentElement.dataset["theme"] = t;
  try { globalThis.localStorage?.setItem("theme", t); } catch { /* storage blocked: theme still applies */ }
  globalThis.dispatchEvent?.(new CustomEvent(THEME_EVENT, { detail: t }));
}

export function currentTheme(doc: Document = document): Theme {
  return resolveTheme(doc.documentElement.dataset["theme"] ?? null, true);
}
