import { describe, expect, it } from "vitest";
import { MAX_LIFE, createLife, damage, heal } from "../../src/lib/world/combat";
import { MONSTER_SPAWNS, createMonsters, hitMonster, moveMonster, type Monster } from "../../src/lib/world/monsters";
import { LOCATIONS, START, isBlocked, tileAt } from "../../src/lib/world/map";
import { createField, slash, pickup, rollGrassDrop } from "../../src/lib/world/field";

describe("hero life", () => {
  it("starts full: three hearts as six halves", () => expect(createLife()).toEqual({ halves: MAX_LIFE, invUntil: 0 }));
  it("a hit takes half a heart and grants one second of invulnerability", () => {
    const l = damage(createLife(), 1000);
    expect(l.halves).toBe(MAX_LIFE - 1);
    expect(damage(l, 1500).halves).toBe(MAX_LIFE - 1);
    expect(damage(l, 2001).halves).toBe(MAX_LIFE - 2);
  });
  it("never drops below zero", () => {
    let l = { halves: 1, invUntil: 0 };
    l = damage(l, 10); l = damage(l, 5000);
    expect(l.halves).toBe(0);
  });
  it("heals one heart, capped at the max", () => {
    expect(heal({ halves: 2, invUntil: 0 }).halves).toBe(4);
    expect(heal({ halves: 5, invUntil: 0 }).halves).toBe(MAX_LIFE);
  });
});

describe("monsters", () => {
  const doors = new Set(LOCATIONS.flatMap((l) => l.approach.map((p) => `${p.x},${p.y}`)));
  it("spawns three or four monsters on free ground away from doors", () => {
    expect(MONSTER_SPAWNS.length).toBeGreaterThanOrEqual(3);
    expect(MONSTER_SPAWNS.length).toBeLessThanOrEqual(4);
    for (const s of MONSTER_SPAWNS) {
      expect(isBlocked(s.x, s.y), `${s.x},${s.y}`).toBe(false);
      expect(doors.has(`${s.x},${s.y}`)).toBe(false);
    }
  });
  it("patrols within two tiles of home and never onto a door, blocked tile or the hero", () => {
    let m: Monster = createMonsters()[0]!;
    const hero = { x: m.home.x + 1, y: m.home.y };
    let seed = 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 400; i++) {
      m = moveMonster(m, rand, hero, new Set()).monster;
      expect(Math.abs(m.x - m.home.x) + Math.abs(m.y - m.home.y)).toBeLessThanOrEqual(2);
      expect(isBlocked(m.x, m.y)).toBe(false);
      expect(doors.has(`${m.x},${m.y}`)).toBe(false);
      expect(m.x === hero.x && m.y === hero.y).toBe(false);
    }
  });
  it("attacks instead of moving onto the hero", () => {
    const m = { ...createMonsters()[0]! };
    const r = moveMonster(m, () => 0, { x: m.x, y: m.y - 1 }, new Set());
    expect(r.attacked).toBe(true);
    expect([r.monster.x, r.monster.y]).toEqual([m.x, m.y]);
  });
  it("a sword hit knocks the monster back, flashes it, and two hits defeat it", () => {
    const m = createMonsters()[0]!;
    const a = hitMonster(m, "right", 500);
    expect(a.monster.hp).toBe(1);
    expect(a.monster.flashUntil).toBeGreaterThan(500);
    expect(a.defeated).toBe(false);
    const free = !isBlocked(m.x + 1, m.y);
    expect(a.monster.x).toBe(free ? m.x + 1 : m.x);
    const b = hitMonster(a.monster, "right", 900);
    expect(b.defeated).toBe(true);
    expect(b.monster.alive).toBe(false);
  });
});

describe("tall grass", () => {
  it("is walkable and can be cut", () => {
    const grass = (() => { for (let y = 0; y < 12; y++) for (let x = 0; x < 20; x++) if (tileAt(x, y) === "," && !isBlocked(x - 1, y)) return { x, y }; return null; })()!;
    expect(isBlocked(grass.x, grass.y)).toBe(false);
    const r = slash(createField(), { x: grass.x - 1, y: grass.y, dir: "right", frame: 0 }, () => 0.7);
    expect(r.cut).toEqual(grass);
    expect(r.drop?.kind).toBe("heart");
  });
  it("drops: mostly nothing, sometimes a heart or a gem", () => {
    expect(rollGrassDrop(0.2)).toBeNull();
    expect(rollGrassDrop(0.7)).toBe("heart");
    expect(rollGrassDrop(0.9)).toBe("green");
    expect(rollGrassDrop(0.99)).toBe("blue");
  });
  it("picking up a heart reports it and adds nothing to the gem total", () => {
    const grass = (() => { for (let y = 0; y < 12; y++) for (let x = 0; x < 20; x++) if (tileAt(x, y) === "," && !isBlocked(x - 1, y)) return { x, y }; return null; })()!;
    const { field } = slash(createField(), { x: grass.x - 1, y: grass.y, dir: "right", frame: 0 }, () => 0.7);
    const p = pickup(field, grass.x, grass.y);
    expect(p.got).toBe("heart");
    expect(p.field.total).toBe(0);
  });
  it("the start tile stays walkable", () => expect(isBlocked(START.x, START.y)).toBe(false));
});

import { HALLUCINATION_ID } from "../../src/lib/world/monsters";
describe("the Hallucination slime (act I)", () => {
  it("guards the forge with more hp and a short patrol", () => {
    const boss = createMonsters().find((m) => m.id === HALLUCINATION_ID)!;
    expect(boss.boss).toBe(true);
    expect(boss.hp).toBe(3);
    let m = boss;
    for (let i = 0; i < 300; i++) m = moveMonster(m, Math.random, { x: 0, y: 0 }, new Set()).monster;
    expect(Math.abs(m.x - boss.home.x) + Math.abs(m.y - boss.home.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(boss.home.x - 3) + Math.abs(boss.home.y - 5)).toBeLessThanOrEqual(4);
  });
});
