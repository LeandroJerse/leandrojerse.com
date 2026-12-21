import { beforeEach, describe, expect, it } from "vitest";
import { bushes, tallGrass, createField, blockedIn, slash, pickup, rollDrop, rollGrassDrop } from "../../src/lib/world/field";
import { step } from "../../src/lib/world/engine";
import { isBlocked, setActiveRoom, tileAt } from "../../src/lib/world/map";

const freeLeft = (p: { x: number; y: number }) => !isBlocked(p.x - 1, p.y) && tileAt(p.x - 1, p.y) !== "b";

describe("field: plants and sparks", () => {
  beforeEach(() => setActiveRoom(2));
  it("each room keeps its own plants", () => {
    expect(bushes().length).toBeGreaterThanOrEqual(5);
    expect(tallGrass().length).toBeGreaterThanOrEqual(20);
    setActiveRoom(4);
    expect(bushes()).toEqual([]);
  });
  it("a bush blocks until it is cut, then the hero walks through", () => {
    const b = bushes().find(freeLeft)!;
    const hero = { x: b.x - 1, y: b.y, dir: "right" as const, frame: 0 as const };
    const f = createField();
    expect(blockedIn(f)(b.x, b.y)).toBe(true);
    const cut = slash(f, hero, () => 0);
    expect(cut.cut).toEqual({ x: b.x, y: b.y });
    expect(step(hero, "right", blockedIn(cut.field)).x).toBe(b.x);
    expect(slash(cut.field, hero, () => 0.5).cut).toBeNull();
  });
  it("rolls drops from bushes and grass", () => {
    expect([rollDrop(0.1), rollDrop(0.5)]).toEqual([null, "spark"]);
    expect([rollGrassDrop(0.2), rollGrassDrop(0.7), rollGrassDrop(0.9)]).toEqual([null, "crystal", "spark"]);
  });
  it("the counter is the number of sparks: each adds one, once; crystals add none", () => {
    const b = bushes().find(freeLeft)!;
    const { field } = slash(createField(), { x: b.x - 1, y: b.y, dir: "right", frame: 0 }, () => 0.9);
    const p = pickup(field, b.x, b.y);
    expect([p.got, p.field.sparks]).toEqual(["spark", 1]);
    expect(pickup(p.field, b.x, b.y).got).toBeNull();
    expect(pickup({ ...createField(), drops: [{ x: 1, y: 1, kind: "crystal" }] }, 1, 1).field.sparks).toBe(0);
  });
});
