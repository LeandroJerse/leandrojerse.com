import { describe, expect, it } from "vitest";
import { AREAS, stackInventory, toolName } from "../src/data/stack";
import { projects } from "../src/data/projects";

describe("stack inventory", () => {
  const inv = stackInventory(projects);
  it("lists every technology used by any project, once", () => {
    const all = new Set(projects.flatMap((p) => p.stack.map(toolName)));
    expect(inv.map((i) => i.name).sort()).toEqual([...all].sort());
  });
  it("links each item to the projects that use it", () => {
    for (const item of inv) {
      expect(item.usedIn.length).toBeGreaterThan(0);
      for (const u of item.usedIn) expect(projects.find((p) => p.slug === u.slug)?.stack.map(toolName)).toContain(item.name);
    }
  });
  it("keeps React once, with every project that uses any version of it", () => {
    expect(inv.filter((i) => i.name.startsWith("React"))).toHaveLength(1);
    expect(inv.find((i) => i.name === "React")?.usedIn.map((u) => u.slug)).toContain("stylai");
  });
  it("gives every tool outside production exactly one shelf", () => {
    const shelved = Object.values(AREAS).flat() as string[];
    expect(new Set(shelved).size).toBe(shelved.length);
    expect(inv.filter((i) => !i.production).map((i) => i.name).sort()).toEqual([...shelved].sort());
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
