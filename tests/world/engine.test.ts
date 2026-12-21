import { beforeEach, describe, expect, it } from "vitest";
import { createHero, step, facing, interactTarget } from "../../src/lib/world/engine";
import { ROOMS, setActiveRoom } from "../../src/lib/world/map";

describe("hero engine", () => {
  beforeEach(() => setActiveRoom(1));
  it("starts at the room spawn facing down", () => {
    const h = createHero();
    expect([h.x, h.y, h.dir]).toEqual([ROOMS[1].spawn.x, ROOMS[1].spawn.y, "down"]);
  });
  it("moves one tile on free ground", () => {
    const h = step(createHero(), "left");
    expect([h.x, h.y, h.dir]).toEqual([ROOMS[1].spawn.x - 1, ROOMS[1].spawn.y, "left"]);
  });
  it("turns but does not move into a wall", () => {
    const h = step({ x: 1, y: 5, dir: "down", frame: 0 }, "left");
    expect([h.x, h.y, h.dir]).toEqual([1, 5, "left"]);
  });
  it("alternates the walk frame on each move", () => {
    const a = step(createHero(), "right");
    expect(a.frame).not.toBe(step(a, "right").frame);
  });
  it("faces the tile in front", () => expect(facing({ x: 5, y: 5, dir: "right", frame: 0 })).toEqual({ x: 6, y: 5 }));
  it("interacts with a place only when facing it", () => {
    expect(interactTarget({ x: 4, y: 7, dir: "left", frame: 0 })).toBe("ufu");
    expect(interactTarget({ x: 4, y: 7, dir: "right", frame: 0 })).toBeNull();
    expect(interactTarget({ x: 9, y: 6, dir: "up", frame: 0 })).toBe("tree");
    setActiveRoom(5);
    expect(interactTarget({ x: 9, y: 8, dir: "up", frame: 0 })).toBe("chest");
  });
});
