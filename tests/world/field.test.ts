import { beforeEach, describe, expect, it } from "vitest";
import { GEM_VALUE, bushes, tallGrass, createField, blockedIn, slash, pickup, rollDrop, rollGrassDrop } from "../../src/lib/world/field";
import { step } from "../../src/lib/world/engine";
import { isBlocked, setActiveRoom, tileAt } from "../../src/lib/world/map";

const freeLeft = (p: { x: number; y: number }) => !isBlocked(p.x - 1, p.y) && tileAt(p.x - 1, p.y) !== "b";

describe("field: bushes, grass, sword and gems", () => {
  beforeEach(() => setActiveRoom(2));
  it("each room keeps its own bushes and tall grass", () => {
    expect(bushes().length).toBeGreaterThanOrEqual(6);
    expect(tallGrass().length).toBeGreaterThan(40);
    setActiveRoom(4);
    expect(bushes()).toEqual([]);
  });
  it("a bush blocks until it is cut, then the hero walks through", () => {
    const b = bushes().find(freeLeft)!;
    const hero = { x: b.x - 1, y: b.y, dir: "right" as const, frame: 0 as const };
    const f = createField();
    expect(blockedIn(f)(b.x, b.y)).toBe(true);
    const cut = slash(f, hero, () => 0.99);
    expect(cut.cut).toEqual({ x: b.x, y: b.y });
    expect(step(hero, "right", blockedIn(cut.field)).x).toBe(b.x);
  });
  it("slashing air or a cut bush changes nothing", () => {
    const b = bushes().find(freeLeft)!;
    const hero = { x: b.x - 1, y: b.y, dir: "right" as const, frame: 0 as const };
    const once = slash(createField(), hero, () => 0.99).field;
    expect(slash(once, hero, () => 0.5).cut).toBeNull();
    setActiveRoom(1);
    const air = slash(createField(), { x: 9, y: 7, dir: "down", frame: 0 }, () => 0.5);
    expect(air.cut).toBeNull();
  });
  it("rolls drops: none, green, blue, red; grass sometimes drops a heart", () => {
    expect([rollDrop(0.1), rollDrop(0.5), rollDrop(0.85), rollDrop(0.97)]).toEqual([null, "green", "blue", "red"]);
    expect([rollGrassDrop(0.2), rollGrassDrop(0.7), rollGrassDrop(0.9), rollGrassDrop(0.99)]).toEqual([null, "heart", "green", "blue"]);
  });
  it("gem values are 1, 5 and 20; walking over a gem collects it once", () => {
    expect(GEM_VALUE).toEqual({ green: 1, blue: 5, red: 20 });
    const b = bushes().find(freeLeft)!;
    const { field } = slash(createField(), { x: b.x - 1, y: b.y, dir: "right", frame: 0 }, () => 0.97);
    const p = pickup(field, b.x, b.y);
    expect([p.got, p.field.total]).toEqual(["red", 20]);
    expect(pickup(p.field, b.x, b.y).got).toBeNull();
  });
});
