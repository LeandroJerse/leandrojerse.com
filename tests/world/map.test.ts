import { describe, expect, it } from "vitest";
import { MAP_W, MAP_H, START, LOCATIONS, tileAt, isBlocked, reachable } from "../../src/lib/world/map";

describe("world map", () => {
  it("is 20 x 12", () => { expect(MAP_W).toBe(20); expect(MAP_H).toBe(12); });
  it("is walled by trees on every border", () => {
    for (let x = 0; x < MAP_W; x++) { expect(isBlocked(x, 0)).toBe(true); expect(isBlocked(x, MAP_H - 1)).toBe(true); }
    for (let y = 0; y < MAP_H; y++) { expect(isBlocked(0, y)).toBe(true); expect(isBlocked(MAP_W - 1, y)).toBe(true); }
  });
  it("treats outside the map as blocked", () => expect(isBlocked(-1, 3)).toBe(true));
  it("starts the hero on walkable ground", () => expect(isBlocked(START.x, START.y)).toBe(false));
  it("has the five interactive places", () => {
    expect(LOCATIONS.map((l) => l.id).sort()).toEqual(["chest", "forge", "sign", "temple", "tower"]);
  });
  it("blocks buildings, water, chest and sign but not doors or the bridge", () => {
    expect(tileAt(2, 2)).toBe("F"); expect(isBlocked(2, 2)).toBe(true);
    expect(isBlocked(9, 4)).toBe(true);
    expect(isBlocked(9, 2)).toBe(false);
    expect(isBlocked(3, 4)).toBe(false);
    expect(isBlocked(16, 8)).toBe(true);
  });
  it("every place can be reached from the start", () => {
    const seen = reachable(START);
    for (const l of LOCATIONS) {
      const ok = l.approach.some((p) => seen.has(`${p.x},${p.y}`));
      expect(ok, l.id).toBe(true);
    }
  });
});
