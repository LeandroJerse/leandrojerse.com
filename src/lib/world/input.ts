import type { Dir } from "./engine";

export type Action = Dir | "interact" | "attack";

const KEYS: Record<string, Action> = {
  w: "up", arrowup: "up", s: "down", arrowdown: "down",
  a: "left", arrowleft: "left", d: "right", arrowright: "right",
  " ": "interact", enter: "interact",
  x: "attack", j: "attack",
};

/** Modified keys (Ctrl+D, Cmd+A, Alt+Left...) always belong to the browser. */
export function keyToAction(key: string, mods: { ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean } = {}): Action | null {
  if (mods.ctrlKey || mods.metaKey || mods.altKey) return null;
  return KEYS[key.toLowerCase()] ?? null;
}
