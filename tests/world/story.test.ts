import { describe, expect, it } from "vitest";
import { createStory, objective, reduce, type Story } from "../../src/lib/world/story";

const run = (...events: Parameters<typeof reduce>[1][]): Story => events.reduce(reduce, createStory());

describe("story: A Crônica do Engenheiro", () => {
  it("starts in the prologue asking for the sword", () => {
    expect(createStory().act).toBe(0);
    expect(objective(createStory())).toMatch(/mato alto/);
  });
  it("cutting grass starts act I; defeating the hallucination lights the forge", () => {
    expect(run("cut").act).toBe(1);
    const s = run("cut", "hallucination");
    expect(s.forgeLit).toBe(true);
    expect(objective(run("cut"))).toMatch(/Alucinação/);
  });
  it("continue moves to act II; one place unlocks the epilogue; both earn explorer", () => {
    const a2 = run("cut", "hallucination", "continue");
    expect(a2.act).toBe(2);
    expect(objective(a2)).toMatch(/Templo da Visão ou a Torre/);
    const a3 = reduce(a2, "temple");
    expect(a3.act).toBe(3);
    expect(a3.explorer).toBe(false);
    expect(reduce(a3, "tower").explorer).toBe(true);
    expect(objective(a3)).toMatch(/Baú/);
  });
  it("never locks the visitor: any place works out of order", () => {
    expect(run("forge").forgeLit).toBe(true);
    expect(run("tower").act).toBe(3);
    expect(run("chest").act).toBe(4);
  });
  it("acts never go backwards and restart resets", () => {
    expect(run("chest", "cut").act).toBe(4);
    expect(run("chest", "restart")).toEqual(createStory());
  });
});
