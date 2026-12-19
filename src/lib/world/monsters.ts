import { LOCATIONS, isBlocked, locationAt, tileAt, type Point } from "./map";
import type { Dir } from "./engine";

/** Light patrol combat (DESIGN.md §5.4): slimes by day, bats by night, same rules. */
export interface Monster {
  id: number;
  x: number;
  y: number;
  home: Point;
  hp: number;
  alive: boolean;
  dir: Dir;
  flashUntil: number;
  /** The story's Hallucination slime: tougher, short patrol, never respawns. */
  boss?: boolean;
}

export const MONSTER_SPAWNS: readonly Point[] = [{ x: 11, y: 1 }, { x: 17, y: 6 }, { x: 9, y: 10 }, { x: 5, y: 7 }];
export const PATROL_RADIUS = 2;
export const HALLUCINATION_ID = 99;
/** Guards the path just east of the forge door. */
const HALLUCINATION_HOME: Point = { x: 6, y: 4 };
const HP = 2;

const DELTA: Record<Dir, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const DOORS = new Set(LOCATIONS.flatMap((l) => l.approach.map((p) => `${p.x},${p.y}`)));

export function createMonsters(): Monster[] {
  const patrol: Monster[] = MONSTER_SPAWNS.map((p, id) => ({ id, x: p.x, y: p.y, home: { ...p }, hp: HP, alive: true, dir: "down", flashUntil: 0 }));
  const h = HALLUCINATION_HOME;
  return [...patrol, { id: HALLUCINATION_ID, x: h.x, y: h.y, home: { ...h }, hp: 3, alive: true, dir: "down", flashUntil: 0, boss: true }];
}

/** Tiles a monster may stand on: free ground that is not a door or the tile in front of one. */
function walkable(x: number, y: number): boolean {
  return !isBlocked(x, y) && !DOORS.has(`${x},${y}`) && locationAt(x, y) === null && tileAt(x, y) !== "=";
}

const CHOICES: (Dir | null)[] = ["up", "down", "left", "right", null];

/** One patrol step. Choosing the hero's tile is an attack: the monster stays put. */
export function moveMonster(m: Monster, rand: () => number, hero: Point, occupied: ReadonlySet<string>): { monster: Monster; attacked: boolean } {
  if (!m.alive) return { monster: m, attacked: false };
  const dir = CHOICES[Math.min(CHOICES.length - 1, Math.floor(rand() * CHOICES.length))]!;
  if (!dir) return { monster: m, attacked: false };
  const n = { x: m.x + DELTA[dir].x, y: m.y + DELTA[dir].y };
  if (n.x === hero.x && n.y === hero.y) return { monster: { ...m, dir }, attacked: true };
  const home = Math.abs(n.x - m.home.x) + Math.abs(n.y - m.home.y) <= (m.boss ? 1 : PATROL_RADIUS);
  if (!home || !walkable(n.x, n.y) || occupied.has(`${n.x},${n.y}`)) return { monster: { ...m, dir }, attacked: false };
  return { monster: { ...m, x: n.x, y: n.y, dir }, attacked: false };
}

/** Sword hit from a hero facing `dir`: knockback one tile when free, flash, two hits defeat. */
export function hitMonster(m: Monster, dir: Dir, now: number): { monster: Monster; defeated: boolean } {
  const n = { x: m.x + DELTA[dir].x, y: m.y + DELTA[dir].y };
  const moved = walkable(n.x, n.y) ? n : { x: m.x, y: m.y };
  const hp = m.hp - 1;
  return { monster: { ...m, ...moved, hp, alive: hp > 0, flashUntil: now + 300 }, defeated: hp <= 0 };
}
