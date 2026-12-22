/**
 * Five linked rooms (DESIGN.md §10). One char per 24px tile, 20 x 12 per room.
 * Shared legend: "#" wall (tree, stone or cliff by theme), "." floor, ":" path, "," tall grass (walkable, cuttable),
 * "b" bush (blocks until cut), "~" water or lava, "=" bridge or walkway, "*" flowers, "u" stump, "r" rock, "a" anvil,
 * "m" gear and ruins, "i" torch, "c" campfire, "n" column, "k" sky, "G" gate (blocks until the story opens it), "@" spawn.
 * Place chars: T ancestral tree, U UFU sign, N noise stone, A forge altar, F forge hall, V vision altar, S stars altar, B chest, P contact sign, L library.
 */
export const MAP_W = 20;
export const MAP_H = 12;

export type RoomId = 1 | 2 | 3 | 4 | 5;
export const ROOM_IDS: readonly RoomId[] = [1, 2, 3, 4, 5];
export type Side = "north" | "south" | "east" | "west";
export type LocationId = "tree" | "ufu" | "noise" | "forge" | "temple" | "tower" | "chest" | "sign" | "library";
export interface Point { x: number; y: number }
export interface Location {
  id: LocationId;
  name: string;
  /** Tile rectangle of the clickable area. */
  rect: { x: number; y: number; w: number; h: number };
  /** Walkable tiles from which facing the place triggers it. */
  approach: Point[];
}
export interface MonsterSpawn extends Point { boss?: boolean }
export interface RoomDef {
  id: RoomId;
  name: string;
  rows: readonly string[];
  spawn: Point;
  exits: Partial<Record<Side, RoomId>>;
  locations: readonly Location[];
  monsters: readonly MonsterSpawn[];
  /** The exit side held shut by this room's "G" gate until the story opens it. */
  gate?: Side;
}

const OWNER: Record<string, LocationId> = { T: "tree", U: "ufu", N: "noise", A: "forge", F: "forge", V: "temple", S: "tower", B: "chest", P: "sign", L: "library" };
const SOLID = new Set(["#", "~", "b", "u", "r", "a", "i", "c", "n", "k", "m", ...Object.keys(OWNER)]);

const around = (x: number, y: number): Point[] => [{ x, y: y + 1 }, { x, y: y - 1 }, { x: x - 1, y }, { x: x + 1, y }];
/** Tiles below and beside a place `w` tiles wide whose lowest row is y. */
const beside = (x: number, y: number, w: number): Point[] => [...Array.from({ length: w }, (_, i) => ({ x: x + i, y: y + 1 })), { x: x - 1, y }, { x: x + w, y }];

export const ROOMS: Record<RoomId, RoomDef> = {
  1: {
    id: 1,
    name: "Clareira",
    rows: [
      "####################",
      "####################",
      "####################",
      "#...#...TTT..r..#..#",
      "##......TTT...LLLL##",
      "#.....TTTTTTT.LLLL.#",
      "#...r.........,,,...",
      "#..U......,....,...#",
      "#....mm.c.@......,.#",
      "#.r......,,...,,.b.#",
      "##.b.,,.....uuu...##",
      "####################",
    ],
    spawn: { x: 10, y: 8 },
    exits: { east: 2 },
    locations: [
      { id: "tree", name: "Árvore das Origens", rect: { x: 8, y: 3, w: 3, h: 3 }, approach: [7, 8, 9, 10, 11].map((x) => ({ x, y: 6 })) },
      { id: "ufu", name: "Placa da UFU", rect: { x: 3, y: 7, w: 1, h: 1 }, approach: around(3, 7) },
      { id: "library", name: "Biblioteca do Conhecimento", rect: { x: 14, y: 4, w: 4, h: 2 }, approach: beside(14, 5, 4) },
    ],
    monsters: [],
  },
  2: {
    id: 2,
    name: "Bosque do Ruído",
    rows: [
      "####################",
      "####################",
      "####################",
      "#####NN.###~~###.###",
      "##.b.NN..,.~~..,,.##",
      "#..,,......~~..,,..#",
      "....,.....b==.....G.",
      "#..,......~~...,..b#",
      "#..r.,,..~~..,,..r.#",
      "##..,,,..~~.,,,.b.##",
      "##.b.,...~~..,...###",
      "#########~~#########",
    ],
    spawn: { x: 1, y: 6 },
    exits: { west: 1, east: 3 },
    gate: "east",
    locations: [{ id: "noise", name: "Pedra do Ruído", rect: { x: 5, y: 3, w: 2, h: 2 }, approach: beside(5, 4, 2) }],
    monsters: [{ x: 8, y: 6, boss: true }, { x: 16, y: 6, boss: true }, { x: 3, y: 9 }],
  },
  3: {
    id: 3,
    name: "Forja em Chamas",
    rows: [
      "###############..###",
      "###############GG###",
      "###############..###",
      "#..FFFFFFF..a......#",
      "#i.FFFFFFF.i.....i.#",
      "#..................#",
      "...................#",
      "#~~~.......A...a...#",
      "#~~~~..........~~~~#",
      "#~~~~~~~====~~~~~~~#",
      "##~~~~~~====~~~~~~##",
      "####################",
    ],
    spawn: { x: 1, y: 6 },
    exits: { west: 2, north: 4 },
    gate: "north",
    locations: [{ id: "forge", name: "Altar da Forja", rect: { x: 11, y: 7, w: 1, h: 1 }, approach: around(11, 7) }],
    monsters: [],
  },
  4: {
    id: 4,
    name: "Templo da Visão",
    rows: [
      "#########..#########",
      "#########GG#########",
      "#########..#########",
      "#.n..n...::...n..n.#",
      "#........::........#",
      "#...VV...::...SS...#",
      "#........::........#",
      "#.n...::::::::...n.#",
      "#.....::::::::.....#",
      "#.....::::::::...r.#",
      "##n..r.......n...###",
      "###############..###",
    ],
    spawn: { x: 15, y: 10 },
    exits: { south: 3, north: 5 },
    gate: "north",
    locations: [
      { id: "temple", name: "Altar da Visão", rect: { x: 4, y: 5, w: 2, h: 1 }, approach: beside(4, 5, 2) },
      { id: "tower", name: "Altar das Estrelas", rect: { x: 14, y: 5, w: 2, h: 1 }, approach: beside(14, 5, 2) },
    ],
    monsters: [{ x: 7, y: 9 }],
  },
  5: {
    id: 5,
    name: "Cume do Futuro",
    rows: [
      "kkkkkkkkkkkkkkkkkkkk",
      "kkkkkkkkkkkkkkkkkkkk",
      "kkkkkkkkkkkkkkkkkkkk",
      "kkkkkkkkkkkkkkkkkkkk",
      "kk##mmmm......mm##kk",
      "kk..mmmm..........kk",
      "k...........*......k",
      "k....r...BB......r.k",
      "k.............P....k",
      "kk...r..........*.kk",
      "kkkk.....::....kkkkk",
      "kkkkkkkkk..kkkkkkkkk",
    ],
    spawn: { x: 9, y: 10 },
    exits: { south: 4 },
    locations: [
      { id: "chest", name: "Baú Dourado", rect: { x: 9, y: 7, w: 2, h: 1 }, approach: beside(9, 7, 2) },
      { id: "sign", name: "Placa de Contato", rect: { x: 14, y: 8, w: 1, h: 1 }, approach: around(14, 8) },
    ],
    monsters: [],
  },
};

/* ---------- the active room ---------- */

let active: RoomDef = ROOMS[1];
let openGates: ReadonlySet<RoomId> = new Set();

export function setActiveRoom(id: RoomId): void { active = ROOMS[id]; }
export function activeRoom(): RoomDef { return active; }
/** Rooms whose gate ("G") is open; the story decides (story.ts gatesOpen). */
export function setOpenGates(ids: Iterable<RoomId>): void { openGates = new Set(ids); }
export function gateOpen(id: RoomId = active.id): boolean { return openGates.has(id); }

/** Tile char at (x, y) in the active room; outside reads as a wall. */
export function tileAt(x: number, y: number): string {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return "#";
  return active.rows[y]![x]!;
}

export function isBlocked(x: number, y: number): boolean {
  const ch = tileAt(x, y);
  if (ch === "G") return !gateOpen();
  return SOLID.has(ch);
}

export function locations(): readonly Location[] { return active.locations; }

export function locationAt(x: number, y: number): LocationId | null {
  return OWNER[tileAt(x, y)] ?? null;
}

/** Exit sides of the active room still held shut by a closed gate. */
export function lockedSides(): Side[] {
  return active.gate && !gateOpen() ? [active.gate] : [];
}

/** Room that holds a place. */
export function roomOf(id: LocationId): RoomId {
  return ROOM_IDS.find((r) => ROOMS[r].locations.some((l) => l.id === id)) ?? 1;
}

/** Spawn of the active room (also where a defeated hero wakes up). */
export function spawn(): Point { return active.spawn; }

/** All tiles reachable from `from` (keys "x,y"), by breadth-first search. */
export function reachable(from: Point, blocked: (x: number, y: number) => boolean = isBlocked): Set<string> {
  const seen = new Set<string>([`${from.x},${from.y}`]);
  const queue: Point[] = [from];
  while (queue.length) {
    const p = queue.shift()!;
    for (const n of around(p.x, p.y)) {
      const k = `${n.x},${n.y}`;
      if (n.x < 0 || n.y < 0 || n.x >= MAP_W || n.y >= MAP_H) continue;
      if (!seen.has(k) && !blocked(n.x, n.y)) { seen.add(k); queue.push(n); }
    }
  }
  return seen;
}

/* ---------- exits ---------- */

const OUT: Record<Side, (p: Point) => boolean> = {
  north: (p) => p.y < 0,
  south: (p) => p.y >= MAP_H,
  west: (p) => p.x < 0,
  east: (p) => p.x >= MAP_W,
};

/** Stepping from inside to `to`, outside the room: the side left through, if that side is an exit. */
export function exitThrough(to: Point): Side | null {
  for (const side of Object.keys(OUT) as Side[]) if (OUT[side](to) && active.exits[side]) return side;
  return null;
}

/** Where the hero appears in the next room after leaving through `side` from `from`. */
export function entryPoint(side: Side, from: Point): Point {
  if (side === "east") return { x: 0, y: from.y };
  if (side === "west") return { x: MAP_W - 1, y: from.y };
  if (side === "north") return { x: from.x, y: MAP_H - 1 };
  return { x: from.x, y: 0 };
}

export const OPPOSITE: Record<Side, Side> = { north: "south", south: "north", east: "west", west: "east" };

/** Border tiles of the active room that open toward `side`. */
export function openings(side: Side): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < (side === "north" || side === "south" ? MAP_W : MAP_H); i++) {
    const p = side === "north" ? { x: i, y: 0 } : side === "south" ? { x: i, y: MAP_H - 1 } : side === "west" ? { x: 0, y: i } : { x: MAP_W - 1, y: i };
    if (!SOLID.has(tileAt(p.x, p.y))) out.push(p);
  }
  return out;
}
