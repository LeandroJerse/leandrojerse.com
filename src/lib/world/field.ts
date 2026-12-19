import { MAP_H, MAP_W, isBlocked, tileAt, type Point } from "./map";
import { facing, type Hero } from "./engine";

/** Cuttable bushes and collectable gems (DESIGN.md §5.3). Pure state, no rendering. */
export type GemKind = "green" | "blue" | "red";
export const GEM_VALUE: Record<GemKind, number> = { green: 1, blue: 5, red: 20 };

export interface Gem extends Point { kind: GemKind }
export interface Field { cut: ReadonlySet<string>; gems: readonly Gem[]; total: number }

export const BUSHES: readonly Point[] = (() => {
  const out: Point[] = [];
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (tileAt(x, y) === "b") out.push({ x, y });
  return out;
})();

const key = (x: number, y: number) => `${x},${y}`;

export function createField(): Field {
  return { cut: new Set(), gems: [], total: 0 };
}

export function isCut(f: Field, x: number, y: number): boolean {
  return f.cut.has(key(x, y));
}

/** Blocking test for this field: a bush stops blocking once it is cut. */
export function blockedIn(f: Field): (x: number, y: number) => boolean {
  return (x, y) => (tileAt(x, y) === "b" ? !isCut(f, x, y) : isBlocked(x, y));
}

/** Map a uniform roll in [0, 1) to a drop: 35% nothing, 45% green, 15% blue, 5% red. */
export function rollDrop(r: number): GemKind | null {
  if (r < 0.35) return null;
  if (r < 0.8) return "green";
  if (r < 0.95) return "blue";
  return "red";
}

export interface SlashResult { field: Field; cut: Point | null; drop: Gem | null }

/** Swing at the faced tile: an uncut bush is cut and may drop a gem there. */
export function slash(f: Field, hero: Hero, rand: () => number = Math.random): SlashResult {
  const t = facing(hero);
  if (tileAt(t.x, t.y) !== "b" || isCut(f, t.x, t.y)) return { field: f, cut: null, drop: null };
  const kind = rollDrop(rand());
  const drop = kind ? { x: t.x, y: t.y, kind } : null;
  const cut = new Set(f.cut).add(key(t.x, t.y));
  return { field: { ...f, cut, gems: drop ? [...f.gems, drop] : f.gems }, cut: t, drop };
}

/** Collect the gem lying on (x, y), if any. */
export function pickup(f: Field, x: number, y: number): { field: Field; got: GemKind | null } {
  const g = f.gems.find((v) => v.x === x && v.y === y);
  if (!g) return { field: f, got: null };
  return { field: { ...f, gems: f.gems.filter((v) => v !== g), total: f.total + GEM_VALUE[g.kind] }, got: g.kind };
}
