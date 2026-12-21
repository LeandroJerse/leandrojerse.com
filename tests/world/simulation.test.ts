import { beforeEach, describe, expect, it, vi } from "vitest";
import { occupiedBy, tickMonsters } from "../../src/lib/world/simulation";
import { createMonsters, hitMonster, type Monster } from "../../src/lib/world/monsters";
import { createSchedule } from "../../src/lib/world/schedule";
import { setActiveRoom, setOpenGates } from "../../src/lib/world/map";

describe("room simulation", () => {
  beforeEach(() => { setOpenGates([]); setActiveRoom(4); });
  const at = (id: number, x: number, y: number): Monster => ({ ...createMonsters(4)[0]!, id, x, y, home: { x, y } });

  it("two creatures never end a tick on the same tile", () => {
    // room 4, row 9: (3,9) steps right and (5,9) steps left, both toward (4,9)
    const rolls = [0.7, 0.5];
    const { list } = tickMonsters([at(0, 3, 9), at(1, 5, 9)], () => rolls.shift() ?? 0.99, { x: 15, y: 10 });
    expect(new Set(list.map((m) => `${m.x},${m.y}`)).size).toBe(2);
    expect([list[0]!.x, list[1]!.x]).toEqual([4, 5]);
  });
  it("stays apart over a long run", () => {
    let list = [at(0, 3, 9), at(1, 4, 9), at(2, 5, 9)];
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 1500; i++) {
      list = tickMonsters(list, rand, { x: 15, y: 10 }).list;
      expect(occupiedBy(list).size).toBe(3);
    }
  });
  it("knockback stops at an occupied tile", () => {
    const a = at(0, 3, 9), b = at(1, 4, 9);
    expect(hitMonster(a, "right", 0, occupiedBy([a, b], a.id)).monster.x).toBe(3);
    expect(hitMonster(a, "right", 0).monster.x).toBe(4);
  });
  it("reports an attack without entering the hero's tile", () => {
    const r = tickMonsters([at(0, 3, 9)], () => 0.7, { x: 4, y: 9 });
    expect([r.attacks.length, r.list[0]!.x]).toEqual([1, 3]);
  });
});

describe("schedule", () => {
  it("clear cancels everything still pending", () => {
    vi.useFakeTimers();
    const s = createSchedule();
    const fn = vi.fn();
    s.after(10, fn); s.after(50, fn);
    vi.advanceTimersByTime(20);
    s.clear();
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
