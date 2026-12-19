/** Overworld layout from DESIGN.md §5. One char per 16px tile; borders are irregular groves, not a wall. */
export const ROWS = [
  "TTTTTTTTT~~TTTTTTTTT",
  "TT**..TT.~~..b.,,.TT",
  "T.FFF....==...SSS.rT",
  "TuFFF.:::::::.SSS,,T",
  "T..fa.:..~~.:..s.,TT",
  "T,.::::..~~.:::::.,T",
  "T,b.,,:.....:..bb.rT",
  "T.VVV.:..@..:..,,..T",
  "T.VVV.::::::::::B.TT",
  "Trivi.,,,..,....,P.T",
  "TT,...b.b.,,.b..,TTT",
  "TTTTTTTTTTTTTTTTTTTT",
] as const;

export const MAP_W = 20;
export const MAP_H = 12;
export const TILE = 16;

export type LocationId = "forge" | "temple" | "tower" | "chest" | "sign";
export interface Point { x: number; y: number }
export interface Location {
  id: LocationId;
  name: string;
  /** Tile rectangle of the clickable area (building plus door, or the single object). */
  rect: { x: number; y: number; w: number; h: number };
  /** Walkable tiles from which facing the place triggers it; used for reachability. */
  approach: Point[];
}

export const LOCATIONS: readonly Location[] = [
  { id: "forge", name: "Forja dos Agentes", rect: { x: 2, y: 2, w: 3, h: 3 }, approach: [{ x: 3, y: 5 }] },
  { id: "temple", name: "Templo da Visão", rect: { x: 2, y: 7, w: 3, h: 3 }, approach: [{ x: 3, y: 10 }] },
  { id: "tower", name: "Torre das Estrelas", rect: { x: 14, y: 2, w: 3, h: 3 }, approach: [{ x: 15, y: 5 }] },
  { id: "chest", name: "Baú do Currículo", rect: { x: 16, y: 8, w: 1, h: 1 }, approach: [{ x: 15, y: 8 }] },
  { id: "sign", name: "Placa de Contato", rect: { x: 17, y: 9, w: 1, h: 1 }, approach: [{ x: 16, y: 9 }] },
];

const OWNER: Record<string, LocationId> = { F: "forge", f: "forge", V: "temple", v: "temple", S: "tower", s: "tower", B: "chest", P: "sign" };
/** "b" is a bush: it blocks until the sword cuts it (see field.ts). */
/** u stump, r mossy rock, a anvil, i torch: solid props. "," tall grass is walkable. */
const BLOCKING = new Set(["T", "~", "F", "V", "S", "B", "P", "b", "u", "r", "a", "i"]);

export const START: Point = (() => {
  for (let y = 0; y < MAP_H; y++) {
    const x = ROWS[y]!.indexOf("@");
    if (x >= 0) return { x, y };
  }
  throw new Error("map has no start tile");
})();

/** Tile char at (x, y); outside the map reads as a tree. */
export function tileAt(x: number, y: number): string {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return "T";
  return ROWS[y]![x]!;
}

export function isBlocked(x: number, y: number): boolean {
  return BLOCKING.has(tileAt(x, y));
}

export function locationAt(x: number, y: number): LocationId | null {
  return OWNER[tileAt(x, y)] ?? null;
}

/** All walkable tiles reachable from `from` (keys "x,y"), by breadth-first search. */
export function reachable(from: Point): Set<string> {
  const seen = new Set<string>([`${from.x},${from.y}`]);
  const queue: Point[] = [from];
  while (queue.length) {
    const p = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const n = { x: p.x + dx, y: p.y + dy };
      const k = `${n.x},${n.y}`;
      if (!seen.has(k) && !isBlocked(n.x, n.y)) { seen.add(k); queue.push(n); }
    }
  }
  return seen;
}
