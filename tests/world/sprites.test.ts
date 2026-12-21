import { describe, expect, it } from "vitest";
import forest from "../../src/assets/world/forest.json";
import forge from "../../src/assets/world/forge.json";
import temple from "../../src/assets/world/temple.json";
import summit from "../../src/assets/world/summit.json";
import creatures from "../../src/assets/world/creatures.json";
import hero from "../../src/assets/world/hero.json";
import clearing from "../../src/assets/world/clearing.json";
import { heroFrames } from "../../tools/art/hero";

describe("painted atlases", () => {
  it("has every hero frame the renderer asks for, in four directions", () => {
    for (const d of ["down", "up", "left", "right"]) for (const f of ["idle", "breath", "blink", "walk0", "walk1", "walk2", "walk3", "windup", "swing", "hurt", "cheer"]) expect(hero).toHaveProperty([`hero-${d}-${f}`]);
  });
  it("is up to date with the painter (run `bun run art` after changing tools/art)", () => {
    expect(heroFrames().map((f) => f.name).sort()).toEqual(Object.keys(hero).sort());
  });
  it("paints every object of the Clareira asleep and awake", () => {
    for (const n of ["origin", "tree0", "tree1", "tree2", "tree3", "rockA", "rockB", "rockC", "sign", "log", "fg", "bush"]) for (const s of [0, 1]) expect(clearing).toHaveProperty([`${n}@${s}`]);
  });
  it("keeps the wingless elf grounded in all 44 poses", () => {
    expect(Object.keys(hero)).toHaveLength(44);
    for (const { s } of heroFrames()) {
      const row = 26 * 4;
      const opaque = (value: number, i: number) => i % 4 === 3 && value > 0;
      expect(s.data.subarray(39 * row, 40 * row).some(opaque)).toBe(true);
      expect(s.data.subarray(40 * row).some(opaque)).toBe(false);
    }
  });
  it.each([["forest", forest, ["stone", "tree0", "bush", "over"]], ["forge", forge, ["furnace", "altar", "lake0"]], ["temple", temple, ["vision", "stars", "rings0", "over"]], ["summit", summit, ["dome", "blossom"]]] as const)("paints the landmarks of the %s as found and restored", (_n, cells, names) => {
    const keys = Object.keys(cells).map((k) => k.replace(/!$/, ""));
    for (const n of names) for (const look of [0, 1]) expect(keys).toContain(`${n}@${look}`);
  });
  it("draws a gate for each gated room and four frames per creature", () => {
    for (const cells of [forest, forge, temple]) expect(cells).toHaveProperty(["gate"]);
    for (const c of ["boss", "stray", "moth", "wisp"]) for (const f of [0, 1, 2, 3]) expect(creatures).toHaveProperty([`${c}${f}`]);
  });
});
