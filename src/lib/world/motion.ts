import type { Dir } from "./engine";
import type { Point } from "./map";

/**
 * Tile movement that always looks continuous: one step per STEP_MS, slides that last exactly one step,
 * slides that start from where the sprite is drawn, and a key stack so releasing one key keeps the other.
 */
export const STEP_MS = 140;

export interface Motion {
  keys: Dir[];
  lastStepAt: number;
  from: Point;
  to: Point;
  at: number;
  /** How long the current step takes: a diagonal is longer than a straight one. */
  ms: number;
}

export function createMotion(p: Point): Motion {
  return { keys: [], lastStepAt: -Infinity, from: { ...p }, to: { ...p }, at: -Infinity, ms: STEP_MS };
}

export const pressKey = (m: Motion, d: Dir): Motion => ({ ...m, keys: [...m.keys.filter((k) => k !== d), d] });
export const releaseKey = (m: Motion, d: Dir): Motion => ({ ...m, keys: m.keys.filter((k) => k !== d) });
export const releaseAll = (m: Motion): Motion => ({ ...m, keys: [] });
export const currentDir = (m: Motion): Dir | null => m.keys[m.keys.length - 1] ?? null;
/** The other axis when two keys are held, so W+D walks diagonally. */
export const crossDir = (m: Motion): Dir | null => {
  const main = currentDir(m), upright = (d: Dir) => d === "up" || d === "down";
  return main ? m.keys.findLast((k) => upright(k) !== upright(main)) ?? null : null;
};
export const canStep = (m: Motion, now: number): boolean => now - m.lastStepAt >= m.ms;
/** When a step taken now really began: walking on, it follows the last one with no gap between frames. */
export const stepTime = (m: Motion, now: number): number => { const due = m.lastStepAt + m.ms; return now >= due && now - due < 34 ? due : now; };

/** Drawn position in tiles. */
export function renderPos(m: Motion, now: number, ms = m.ms): Point {
  const k = Math.max(0, Math.min(1, (now - m.at) / ms));
  return { x: m.from.x + (m.to.x - m.from.x) * k, y: m.from.y + (m.to.y - m.from.y) * k };
}

/** Begin sliding to `to` from wherever the sprite is right now. */
export function startSlide(m: Motion, to: Point, now: number, ms = STEP_MS): Motion {
  return { ...m, from: renderPos(m, now), to: { ...to }, at: now, ms };
}

/** Place without animation (respawn, restart). */
export const snap = (m: Motion, p: Point): Motion => ({ ...m, from: { ...p }, to: { ...p }, at: -Infinity, ms: STEP_MS });

export const walkFrame = (moving: boolean, now: number): 0 | 1 => (moving ? ((Math.floor(now / STEP_MS) % 2) as 0 | 1) : 0);
