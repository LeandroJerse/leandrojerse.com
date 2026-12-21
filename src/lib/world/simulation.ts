import type { Point } from "./map";
import { moveMonster, type Monster } from "./monsters";

const key = (p: Point) => `${p.x},${p.y}`;

/** Tiles held by living creatures, except `skip`. */
export function occupiedBy(list: readonly Monster[], skip?: number): Set<string> {
  return new Set(list.filter((m) => m.alive && m.id !== skip).map(key));
}

/**
 * One patrol tick for a whole room. Creatures move one after the other and each sees where the
 * previous ones ended up, so two can never step onto the same tile.
 */
export function tickMonsters(list: readonly Monster[], rand: () => number, hero: Point, blocked: Iterable<string> = []): { list: Monster[]; attacks: Monster[] } {
  const next = [...list];
  const attacks: Monster[] = [];
  next.forEach((m, i) => {
    if (!m.alive) return;
    const occ = occupiedBy(next, m.id);
    for (const b of blocked) occ.add(b);
    const r = moveMonster(m, rand, hero, occ);
    next[i] = r.monster;
    if (r.attacked) attacks.push(r.monster);
  });
  return { list: next, attacks };
}
