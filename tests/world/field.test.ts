import { describe, expect, it } from "vitest";
import { BUSHES, GEM_VALUE, createField, blockedIn, slash, pickup, rollDrop } from "../../src/lib/world/field";
import { step } from "../../src/lib/world/engine";
import { reachable, START, LOCATIONS } from "../../src/lib/world/map";

const bush = BUSHES[0]!;

describe("field: bushes, sword and gems", () => {
  it("scatters at least six bushes on the map", () => expect(BUSHES.length).toBeGreaterThanOrEqual(6));
  it("bushes block walking until they are cut", () => {
    const f = createField();
    expect(blockedIn(f)(bush.x, bush.y)).toBe(true);
    const cut = slash(f, { x: bush.x - 1, y: bush.y, dir: "right", frame: 0 }, () => 0.99);
    expect(blockedIn(cut.field)(bush.x, bush.y)).toBe(false);
  });
  it("the hero walks onto a cut bush tile", () => {
    const hero = { x: bush.x - 1, y: bush.y, dir: "right" as const, frame: 0 as const };
    const { field } = slash(createField(), hero, () => 0.1);
    expect(step(hero, "right", blockedIn(createField())).x).toBe(hero.x);
    expect(step(hero, "right", blockedIn(field)).x).toBe(bush.x);
  });
  it("slashing reports the cut bush and its drop", () => {
    const r = slash(createField(), { x: bush.x - 1, y: bush.y, dir: "right", frame: 0 }, () => 0.5);
    expect(r.cut).toEqual({ x: bush.x, y: bush.y });
    expect(r.drop).toEqual({ x: bush.x, y: bush.y, kind: "green" });
    expect(r.field.gems).toHaveLength(1);
  });
  it("slashing air or a cut bush changes nothing", () => {
    const f = createField();
    const air = slash(f, { x: START.x, y: START.y, dir: "down", frame: 0 }, () => 0.5);
    expect(air.cut).toBeNull();
    expect(air.field).toBe(f);
    const once = slash(f, { x: bush.x - 1, y: bush.y, dir: "right", frame: 0 }, () => 0.99).field;
    expect(slash(once, { x: bush.x - 1, y: bush.y, dir: "right", frame: 0 }, () => 0.5).cut).toBeNull();
  });
  it("rolls drops: none, green, blue, red", () => {
    expect(rollDrop(0.1)).toBeNull();
    expect(rollDrop(0.5)).toBe("green");
    expect(rollDrop(0.85)).toBe("blue");
    expect(rollDrop(0.97)).toBe("red");
  });
  it("gem values are 1, 5 and 20", () => expect(GEM_VALUE).toEqual({ green: 1, blue: 5, red: 20 }));
  it("walking over a gem collects it and adds its value", () => {
    const { field } = slash(createField(), { x: bush.x - 1, y: bush.y, dir: "right", frame: 0 }, () => 0.97);
    const p = pickup(field, bush.x, bush.y);
    expect(p.got).toBe("red");
    expect(p.field.total).toBe(20);
    expect(p.field.gems).toHaveLength(0);
    expect(pickup(p.field, bush.x, bush.y).got).toBeNull();
  });
  it("bushes never cut off a place from the start", () => {
    const seen = reachable(START);
    for (const l of LOCATIONS) expect(l.approach.some((p) => seen.has(`${p.x},${p.y}`)), l.id).toBe(true);
  });
});
