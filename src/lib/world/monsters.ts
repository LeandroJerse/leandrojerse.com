import { MAP_H, MAP_W, ROOMS, isBlocked, locationAt, locations, tileAt, type Point, type RoomId } from "./map";
import { DELTA, type Dir } from "./engine";

/** Light patrol combat (DESIGN.md §9): slimes by day, bats by night, same rules. */
export interface Monster {
  id: number;
  x: number;
  y: number;
  home: Point;
  hp: number;
  alive: boolean;
  dir: Dir;
  flashUntil: number;
  /** A Hallucination slime: guards the Bosque do Ruído, tougher, never respawns. */
  boss?: boolean;
}

export const PATROL_RADIUS = 2;
const HP = 2;

/** The monsters of a room, from its spawn list. Ids are unique per room. */
export function createMonsters(room: RoomId): Monster[] {
  return ROOMS[room].monsters.map((p, id) => ({
    id, x: p.x, y: p.y, home: { x: p.x, y: p.y }, hp: HP, alive: true, dir: "down", flashUntil: 0, ...(p.boss ? { boss: true } : {}),
  }));
}

/** Tiles a monster may stand on: free floor that is not a door, a gate, a bridge or a room edge (exits stay clear). */
export function walkable(x: number, y: number): boolean {
  if (x <= 0 || y <= 0 || x >= MAP_W - 1 || y >= MAP_H - 1) return false;
  const doors = locations().some((l) => l.approach.some((p) => p.x === x && p.y === y));
  const ch = tileAt(x, y);
  return !isBlocked(x, y) && !doors && locationAt(x, y) === null && ch !== "=" && ch !== "G";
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

/** Sword hit from a hero facing `dir`: knockback one tile when free of walls and other creatures, flash, two hits defeat. */
export function hitMonster(m: Monster, dir: Dir, now: number, occupied: ReadonlySet<string> = new Set()): { monster: Monster; defeated: boolean } {
  const n = { x: m.x + DELTA[dir].x, y: m.y + DELTA[dir].y };
  const moved = walkable(n.x, n.y) && !occupied.has(`${n.x},${n.y}`) ? n : { x: m.x, y: m.y };
  const hp = m.hp - 1;
  return { monster: { ...m, ...moved, hp, alive: hp > 0, flashUntil: now + 300 }, defeated: hp <= 0 };
}
