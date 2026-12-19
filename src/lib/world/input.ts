import type { Dir } from "./engine";

export type Action = Dir | "interact" | "attack";

const KEYS: Record<string, Action> = {
  w: "up", arrowup: "up", s: "down", arrowdown: "down",
  a: "left", arrowleft: "left", d: "right", arrowright: "right",
  " ": "interact", enter: "interact",
  x: "attack", j: "attack",
};

export function keyToAction(key: string): Action | null {
  return KEYS[key.toLowerCase()] ?? null;
}
