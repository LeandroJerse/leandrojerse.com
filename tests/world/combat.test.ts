import { beforeEach, describe, expect, it } from "vitest";
import { MAX_LIFE, createLife, damage, heal } from "../../src/lib/world/combat";
import { createMonsters, hitMonster, moveMonster, walkable, type Monster } from "../../src/lib/world/monsters";
import { MAP_H, MAP_W, ROOMS, ROOM_IDS, isBlocked, locations, setActiveRoom, setOpenGates } from "../../src/lib/world/map";

describe("hero life", () => {
  it("starts full: three hearts as six halves", () => expect(createLife()).toEqual({ halves: MAX_LIFE, invUntil: 0 }));
  it("a hit takes half a heart and grants one second of invulnerability", () => {
    const l = damage(createLife(), 1000);
    expect(l.halves).toBe(MAX_LIFE - 1);
    expect(damage(l, 1500).halves).toBe(MAX_LIFE - 1);
    expect(damage(l, 2001).halves).toBe(MAX_LIFE - 2);
  });
  it("never drops below zero and heals one heart up to the max", () => {
    expect(damage(damage({ halves: 1, invUntil: 0 }, 10), 5000).halves).toBe(0);
    expect(heal({ halves: 2, invUntil: 0 }).halves).toBe(4);
    expect(heal({ halves: 5, invUntil: 0 }).halves).toBe(MAX_LIFE);
  });
});

describe("monsters", () => {
  beforeEach(() => { setOpenGates([]); setActiveRoom(2); });
  it("the Bosque holds two Hallucination slimes and a patrol slime", () => {
    const list = createMonsters(2);
    expect(list.filter((m) => m.boss)).toHaveLength(2);
    expect(list.filter((m) => !m.boss).length).toBeGreaterThanOrEqual(1);
    expect(createMonsters(1)).toEqual([]);
  });
  it("every spawn is free floor, away from doors and room edges", () => {
    for (const r of ROOM_IDS) {
      setActiveRoom(r);
      for (const m of createMonsters(r)) expect(walkable(m.x, m.y), `room ${r} ${m.x},${m.y}`).toBe(true);
    }
  });
  it("patrols near home and never onto a door, a wall, an edge or the hero", () => {
    let m: Monster = createMonsters(2).find((v) => !v.boss)!;
    const hero = { x: m.home.x + 1, y: m.home.y };
    const doors = new Set(locations().flatMap((l) => l.approach.map((p) => `${p.x},${p.y}`)));
    let seed = 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 400; i++) {
      m = moveMonster(m, rand, hero, new Set()).monster;
      expect(Math.abs(m.x - m.home.x) + Math.abs(m.y - m.home.y)).toBeLessThanOrEqual(2);
      expect(isBlocked(m.x, m.y)).toBe(false);
      expect(doors.has(`${m.x},${m.y}`)).toBe(false);
      expect(m.x > 0 && m.y > 0 && m.x < MAP_W - 1 && m.y < MAP_H - 1).toBe(true);
      expect(m.x === hero.x && m.y === hero.y).toBe(false);
    }
  });
  it("attacks instead of moving onto the hero", () => {
    const m = createMonsters(2)[0]!;
    const r = moveMonster(m, () => 0, { x: m.x, y: m.y - 1 }, new Set());
    expect(r.attacked).toBe(true);
    expect([r.monster.x, r.monster.y]).toEqual([m.x, m.y]);
  });
  it("two sword hits defeat a slime, with knockback and a flash", () => {
    const m = createMonsters(2)[0]!;
    const a = hitMonster(m, "right", 500);
    expect([a.monster.hp, a.defeated]).toEqual([1, false]);
    expect(a.monster.flashUntil).toBeGreaterThan(500);
    const b = hitMonster(a.monster, "right", 900);
    expect([b.defeated, b.monster.alive]).toEqual([true, false]);
  });
  it("monster spawns match the room data", () => {
    expect(createMonsters(4).map((m) => [m.x, m.y])).toEqual(ROOMS[4].monsters.map((m) => [m.x, m.y]));
  });
});
