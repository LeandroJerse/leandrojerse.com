import type { Theme } from "./theme";

/** Typed page-wide event bus shared by terminal, command palette and instruments. */
export interface BusEvents {
  theme: Theme;
  sound: boolean;
  guardrail: "a" | "b" | "c";
  "open-project": string;
  "open-terminal": void;
  "open-palette": HTMLElement | null;
  /** Sparks collected in the playable world. */
  sparks: number;
  /** The command palette opened or closed. */
  palette: boolean;
  /** Hero life in half hearts (0–6). */
  life: number;
  /** The visitor made the hero act for the first time in this visit. */
  played: void;
}

const PREFIX = "lj:";
/** window in the browser (shared by every island); a private target elsewhere (tests, SSR). */
const target: EventTarget = typeof window !== "undefined" ? window : new EventTarget();

export function emit<K extends keyof BusEvents>(type: K, detail: BusEvents[K]): void {
  target.dispatchEvent(new CustomEvent(PREFIX + type, { detail }));
}

export function on<K extends keyof BusEvents>(type: K, fn: (detail: BusEvents[K]) => void): () => void {
  const h = (e: Event) => fn((e as CustomEvent<BusEvents[K]>).detail);
  target.addEventListener(PREFIX + type, h);
  return () => target.removeEventListener(PREFIX + type, h);
}
