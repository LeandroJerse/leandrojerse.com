import type { Dir } from "./engine";

export type Action = Dir | "interact";

const KEYS: Record<string, Action> = {
  w: "up", arrowup: "up", s: "down", arrowdown: "down",
  a: "left", arrowleft: "left", d: "right", arrowright: "right",
  " ": "interact", enter: "interact",
};

export function keyToAction(key: string): Action | null {
  return KEYS[key.toLowerCase()] ?? null;
}
