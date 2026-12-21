import { beforeEach, describe, expect, it, vi } from "vitest";
import { BOSS_IDS, SLIMES_TO_CLEAR, STORY_KEY, createStory, gatesOpen, isExplorer, journeyDone, loadStory, objective, parseStory, reduce, restoration, saveStory, solved, type Story, type StoryEvent } from "../../src/lib/world/story";

const run = (...events: StoryEvent[]): Story => events.reduce(reduce, createStory());
const enter = (room: 1 | 2 | 3 | 4 | 5): StoryEvent => ({ type: "enter", room });
const [first, second] = BOSS_IDS as [number, number];

describe("story: five rooms", () => {
  it("starts in a sleeping Clareira with every gate shut", () => {
    const s = createStory();
    expect([s.room, s.visited, restoration(s, 1)]).toEqual([1, [1], 0]);
    expect(gatesOpen(s)).toEqual([]);
  });
  it("Clareira: the tree wakes it, the end of the journey makes it bloom", () => {
    const awake = run({ type: "discover" });
    expect([solved(awake, 1), restoration(awake, 1)]).toEqual([true, 1]);
    expect(restoration(reduce(awake, { type: "chest" }), 1)).toBe(2);
  });
  it("Bosque: each guardian heals part of it; the gate needs both", () => {
    expect(SLIMES_TO_CLEAR).toBe(2);
    const one = run(enter(2), { type: "slime", id: second });
    expect([gatesOpen(one).includes(2), restoration(one, 2)]).toEqual([false, 1]);
    expect(objective(one)).toMatch(/1\/2/);
    expect(reduce(one, { type: "slime", id: second })).toBe(one);
    const two = reduce(one, { type: "slime", id: first });
    expect([gatesOpen(two).includes(2), restoration(two, 2)]).toEqual([true, 2]);
  });
  it("Forja and Templo open their gates by deed", () => {
    expect(gatesOpen(run(enter(3), { type: "forge" }))).toContain(3);
    const t = run(enter(4), { type: "temple" });
    expect([gatesOpen(t).includes(4), isExplorer(t), restoration(t, 4)]).toEqual([true, false, 1]);
    expect(isExplorer(reduce(t, { type: "tower" }))).toBe(true);
  });
  it("jumping with the room map opens the way but solves nothing", () => {
    const s = run(enter(5));
    expect(gatesOpen(s)).toEqual([4]);
    for (const r of [1, 2, 3, 4, 5] as const) expect([solved(s, r), restoration(s, r)]).toEqual([false, 0]);
    expect(journeyDone(s)).toBe(false);
  });
  it("never demands a deed to open a passage that is already open", () => {
    for (const [here, next] of [[2, 3], [3, 4], [4, 5]] as const) {
      const text = objective(run(enter(next), enter(here)));
      expect(text, `room ${here}`).toMatch(/já está abert/);
      expect(text, `room ${here}`).not.toMatch(/para abrir|destrancar/);
    }
  });
  it("restart resets everything", () => {
    expect(run({ type: "discover" }, { type: "slime", id: first }, { type: "forge" }, enter(5), { type: "chest" }, { type: "restart" })).toEqual(createStory());
  });
});

describe("story: saved progress", () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) });
  });
  it("remembers which guardian fell, not how many", () => {
    saveStory(run(enter(2), { type: "slime", id: second }));
    expect(loadStory().slain).toEqual([second]);
  });
  it("migrates a v2 save", () => {
    localStorage.setItem("lj-story-v2", JSON.stringify({ room: 3, visited: [1, 2, 3], cut: true, slain: 2, forgeLit: true, altars: { temple: true, tower: false }, explorer: false, chestOpen: false }));
    const s = loadStory();
    expect([s.room, s.slain, s.forgeLit, s.altars.temple, s.discovered]).toEqual([3, [...BOSS_IDS], true, true, false]);
    saveStory(s);
    expect([localStorage.getItem("lj-story-v2"), localStorage.getItem(STORY_KEY) !== null]).toEqual([null, true]);
  });
  it.each([null, 7, "x", [], {}, { room: 9, visited: "no", slain: ["a", 99], altars: 3, chestOpen: "yes" }])("survives a broken save: %j", (raw) => {
    expect(parseStory(raw)).toEqual(createStory());
  });
  it("survives unreadable JSON", () => {
    localStorage.setItem(STORY_KEY, "{oops");
    expect(loadStory()).toEqual(createStory());
  });
});
