import { describe, expect, it } from "vitest";
import { stackInventory } from "../src/data/stack";
import { projects } from "../src/data/projects";

describe("stack inventory", () => {
  const inv = stackInventory(projects);
  it("lists every technology used by any project, once", () => {
    const all = new Set(projects.flatMap((p) => p.stack));
    expect(inv.map((i) => i.name).sort()).toEqual([...all].sort());
  });
  it("links each item to the projects that use it", () => {
    for (const item of inv) {
      expect(item.usedIn.length).toBeGreaterThan(0);
      for (const u of item.usedIn) expect(projects.find((p) => p.slug === u.slug)?.stack).toContain(item.name);
    }
  });
  it("flags items used in production", () => {
    expect(inv.find((i) => i.name === "Agno")?.production).toBe(true);
    expect(inv.find((i) => i.name === "YOLO11s")?.production).toBe(false);
  });
  it("puts the most used items first", () => {
    for (let i = 1; i < inv.length; i++) expect(inv[i - 1]!.usedIn.length).toBeGreaterThanOrEqual(inv[i]!.usedIn.length);
    expect(inv[0]!.name).toBe("Python");
  });
});
