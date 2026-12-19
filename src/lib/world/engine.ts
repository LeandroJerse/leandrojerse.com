import { isBlocked, locationAt, spawn, type LocationId, type Point } from "./map";

export type Dir = "up" | "down" | "left" | "right";
export interface Hero { x: number; y: number; dir: Dir; frame: 0 | 1 }

export const DELTA: Record<Dir, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

/** A hero standing on the active room's spawn. */
export function createHero(at: Point = spawn()): Hero {
  return { x: at.x, y: at.y, dir: "down", frame: 0 };
}

/** Turn toward `dir` and move one tile when it is free. `blocked` lets cut bushes and open gates through. */
export function step(h: Hero, dir: Dir, blocked: (x: number, y: number) => boolean = isBlocked): Hero {
  const n = { x: h.x + DELTA[dir].x, y: h.y + DELTA[dir].y };
  if (blocked(n.x, n.y)) return { ...h, dir };
  return { x: n.x, y: n.y, dir, frame: h.frame === 0 ? 1 : 0 };
}

export function facing(h: Hero): Point {
  return { x: h.x + DELTA[h.dir].x, y: h.y + DELTA[h.dir].y };
}

/** The place the hero is facing in the active room. */
export function interactTarget(h: Hero): LocationId | null {
  const f = facing(h);
  return locationAt(f.x, f.y);
}
