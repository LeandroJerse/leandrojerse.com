import { describe, expect, it } from "vitest";
import { DELTA } from "../../src/lib/world/engine";
import { pathTo } from "../../src/lib/world/path";

const free = () => false;
const walk = (from: { x: number; y: number }, dirs: ReturnType<typeof pathTo>) =>
  dirs.reduce((p, d) => ({ x: p.x + DELTA[d].x, y: p.y + DELTA[d].y }), from);

describe("tap to walk", () => {
  it("takes a shortest route on open ground", () => {
    const route = pathTo({ x: 2, y: 2 }, { x: 5, y: 4 }, free);
    expect(route).toHaveLength(5);
    expect(walk({ x: 2, y: 2 }, route)).toEqual({ x: 5, y: 4 });
  });
  it("goes around walls and never through them", () => {
    const wall = (x: number, y: number) => x === 4 && y !== 11;
    let p = { x: 2, y: 5 };
    for (const d of pathTo(p, { x: 6, y: 5 }, wall)) { p = { x: p.x + DELTA[d].x, y: p.y + DELTA[d].y }; expect(wall(p.x, p.y)).toBe(false); }
    expect(p).toEqual({ x: 6, y: 5 });
  });
  it("stops beside a solid target and stays put when already closest", () => {
    const rock = (x: number, y: number) => x === 5 && y === 5;
    const end = walk({ x: 1, y: 5 }, pathTo({ x: 1, y: 5 }, { x: 5, y: 5 }, rock));
    expect(end).toEqual({ x: 4, y: 5 });
    expect(pathTo({ x: 4, y: 5 }, { x: 5, y: 5 }, rock)).toEqual([]);
  });
});
