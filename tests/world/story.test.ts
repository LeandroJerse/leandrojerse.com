import { describe, expect, it } from "vitest";
import { SLIMES_TO_CLEAR, createStory, gatesOpen, objective, reduce, type Story, type StoryEvent } from "../../src/lib/world/story";

const run = (...events: StoryEvent[]): Story => events.reduce(reduce, createStory());
const enter = (room: 1 | 2 | 3 | 4 | 5): StoryEvent => ({ type: "enter", room });

describe("story: A Crônica do Engenheiro em cinco salas", () => {
  it("starts in the Clareira with every gate shut", () => {
    const s = createStory();
    expect([s.room, s.visited]).toEqual([1, [1]]);
    expect(gatesOpen(s)).toEqual([]);
    expect(objective(s)).toMatch(/leste/);
  });
  it("Bosque: the gate opens only after both Hallucination slimes fall", () => {
    expect(SLIMES_TO_CLEAR).toBe(2);
    const one = run(enter(2), { type: "slime" });
    expect(gatesOpen(one)).not.toContain(2);
    expect(objective(one)).toMatch(/1\/2/);
    const two = reduce(one, { type: "slime" });
    expect(gatesOpen(two)).toContain(2);
    expect(reduce(two, { type: "slime" }).slain).toBe(2);
  });
  it("Forja: the altar calms the flames and opens the north portal", () => {
    const s = run(enter(3));
    expect(gatesOpen(s)).not.toContain(3);
    const lit = reduce(s, { type: "forge" });
    expect(lit.forgeLit).toBe(true);
    expect(gatesOpen(lit)).toContain(3);
    expect(objective(lit)).toMatch(/Templo/);
  });
  it("Templo: either altar unlocks the stairs; both make an explorer", () => {
    const t = run(enter(4), { type: "temple" });
    expect(gatesOpen(t)).toContain(4);
    expect(t.explorer).toBe(false);
    expect(reduce(t, { type: "tower" }).explorer).toBe(true);
    expect(gatesOpen(run(enter(4), { type: "tower" }))).toContain(4);
  });
  it("never locks the visitor: reaching a room opens the gate behind it", () => {
    const jumped = run(enter(5));
    expect(gatesOpen(jumped)).toEqual([4]);
    expect(gatesOpen(run(enter(3)))).toEqual([2]);
  });
  it("Cume: opening the chest ends the chronicle; restart resets everything", () => {
    const end = run(enter(5), { type: "chest" });
    expect(end.chestOpen).toBe(true);
    expect(objective(end)).toMatch(/concluída/);
    expect(reduce(end, { type: "restart" })).toEqual(createStory());
  });
  it("visits are recorded once, in room order", () => {
    expect(run(enter(3), enter(2), enter(3)).visited).toEqual([1, 2, 3]);
  });
});
