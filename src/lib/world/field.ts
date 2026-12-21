import { MAP_H, MAP_W, activeRoom, isBlocked, tileAt, type Point, type RoomId } from "./map";
import { facing, type Hero } from "./engine";

/** Cuttable plants and the sparks they hide. Pure state, no rendering. */
export type DropKind = "spark" | "crystal";
/** A spark is one point; a crystal refills the lantern and is not counted. */
export interface Drop extends Point { kind: DropKind }
export interface Field { cut: ReadonlySet<string>; drops: readonly Drop[]; sparks: number }

const scanned = new Map<string, Point[]>();
function scan(ch: string): Point[] {
  const id: RoomId = activeRoom().id;
  const k = `${id}${ch}`;
  const hit = scanned.get(k);
  if (hit) return hit;
  const out: Point[] = [];
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (tileAt(x, y) === ch) out.push({ x, y });
  scanned.set(k, out);
  return out;
}
/** Bushes of the active room. */
export const bushes = (): readonly Point[] => scan("b");
/** Tall grass tiles of the active room. */
export const tallGrass = (): readonly Point[] => scan(",");

const key = (x: number, y: number) => `${x},${y}`;

export function createField(): Field {
  return { cut: new Set(), drops: [], sparks: 0 };
}

export function isCut(f: Field, x: number, y: number): boolean {
  return f.cut.has(key(x, y));
}

/** Blocking test for this field: a bush stops blocking once it is cut. */
export function blockedIn(f: Field): (x: number, y: number) => boolean {
  return (x, y) => (tileAt(x, y) === "b" ? !isCut(f, x, y) : isBlocked(x, y));
}

/** Tall grass: 60% nothing, 20% crystal, 20% spark. */
export function rollGrassDrop(r: number): DropKind | null {
  return r < 0.6 ? null : r < 0.8 ? "crystal" : "spark";
}

/** Bushes: 25% nothing, 75% spark. */
export function rollDrop(r: number): DropKind | null {
  return r < 0.25 ? null : "spark";
}

export interface SlashResult { field: Field; cut: Point | null; drop: Drop | null }

/** Swing at the faced tile: an uncut bush or tall grass is cut and may drop something there. */
export function slash(f: Field, hero: Hero, rand: () => number = Math.random): SlashResult {
  const t = facing(hero);
  const ch = tileAt(t.x, t.y);
  if ((ch !== "b" && ch !== ",") || isCut(f, t.x, t.y)) return { field: f, cut: null, drop: null };
  const kind = ch === "b" ? rollDrop(rand()) : rollGrassDrop(rand());
  const drop = kind ? { x: t.x, y: t.y, kind } : null;
  const cut = new Set(f.cut).add(key(t.x, t.y));
  return { field: { ...f, cut, drops: drop ? [...f.drops, drop] : f.drops }, cut: t, drop };
}

/** Collect what lies on (x, y), if anything. */
export function pickup(f: Field, x: number, y: number): { field: Field; got: DropKind | null } {
  const d = f.drops.find((v) => v.x === x && v.y === y);
  if (!d) return { field: f, got: null };
  return { field: { ...f, drops: f.drops.filter((v) => v !== d), sparks: f.sparks + (d.kind === "spark" ? 1 : 0) }, got: d.kind };
}
