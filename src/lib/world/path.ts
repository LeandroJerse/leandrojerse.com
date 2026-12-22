import { DELTA, type Dir } from "./engine";
import { MAP_H, MAP_W, type Point } from "./map";

const DIRS = Object.keys(DELTA) as Dir[];

/**
 * Steps from `from` to the tile under a finger, or to the closest tile that can be reached
 * when the finger lands on a tree, a rock or water. Empty when the hero is already there.
 */
export function pathTo(from: Point, goal: Point, blocked: (x: number, y: number) => boolean): Dir[] {
  const key = (p: Point) => p.y * MAP_W + p.x;
  const came = new Map<number, { prev: Point; dir: Dir } | null>([[key(from), null]]);
  const queue: Point[] = [from];
  const far = (p: Point) => Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y);
  let best = from;
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    if (far(p) < far(best)) best = p;
    if (far(p) === 0) break;
    for (const dir of DIRS) {
      const n = { x: p.x + DELTA[dir].x, y: p.y + DELTA[dir].y };
      if (n.x < 0 || n.y < 0 || n.x >= MAP_W || n.y >= MAP_H || came.has(key(n)) || blocked(n.x, n.y)) continue;
      came.set(key(n), { prev: p, dir });
      queue.push(n);
    }
  }
  const steps: Dir[] = [];
  for (let at = came.get(key(best)); at; at = came.get(key(at.prev))) steps.unshift(at.dir);
  return steps;
}
