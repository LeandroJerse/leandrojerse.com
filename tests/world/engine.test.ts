import { describe, expect, it } from "vitest";
import { createHero, step, facing, interactTarget } from "../../src/lib/world/engine";
import { START } from "../../src/lib/world/map";

describe("hero engine", () => {
  it("starts at the map start facing down", () => {
    const h = createHero();
    expect([h.x, h.y, h.dir]).toEqual([START.x, START.y, "down"]);
  });
  it("moves one tile on free ground", () => {
    const h = step(createHero(), "left");
    expect([h.x, h.y, h.dir]).toEqual([START.x - 1, START.y, "left"]);
  });
  it("turns but does not move into a blocked tile", () => {
    const h = step({ x: 1, y: 1, dir: "down", frame: 0 }, "up");
    expect([h.x, h.y, h.dir]).toEqual([1, 1, "up"]);
  });
  it("alternates the walk frame on each move", () => {
    const a = step(createHero(), "left");
    const b = step(a, "left");
    expect(a.frame).not.toBe(b.frame);
  });
  it("faces the tile in front", () => expect(facing({ x: 5, y: 5, dir: "right", frame: 0 })).toEqual({ x: 6, y: 5 }));
  it("interacts with a place only when facing it", () => {
    expect(interactTarget({ x: 3, y: 5, dir: "up", frame: 0 })).toBe("forge");
    expect(interactTarget({ x: 3, y: 5, dir: "down", frame: 0 })).toBeNull();
    expect(interactTarget({ x: 15, y: 8, dir: "right", frame: 0 })).toBe("chest");
    expect(interactTarget({ x: 16, y: 9, dir: "right", frame: 0 })).toBe("sign");
  });
});
