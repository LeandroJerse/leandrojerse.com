import { describe, expect, it } from "vitest";
import { SPRITES, SPRITE_PALETTE } from "../../src/lib/world/sprites";

describe("sprites", () => {
  it.each(Object.entries(SPRITES))("%s rows all have the declared width and known colors", (_name, s) => {
    expect(s.rows.length).toBe(s.h);
    for (const row of s.rows) {
      expect(row.length).toBe(s.w);
      for (const ch of row) expect(ch === "." || ch in SPRITE_PALETTE, `char ${ch}`).toBe(true);
    }
  });
  const DIRS = ["down", "up", "right", "left"] as const;
  it("hero is 16x24 with stand, two walk frames and an attack pose in all four directions", () => {
    for (const d of DIRS) {
      const frames = ["0", "1", "2", "atk"].map((f) => SPRITES[`hero-${d}-${f}`]);
      for (const f of frames) expect(f && [f.w, f.h]).toEqual([16, 24]);
      expect(new Set(frames.map((f) => f!.rows.join(""))).size).toBe(4);
    }
  });
  it("left is authored, not a plain mirror of right", () => {
    const right = SPRITES["hero-right-0"]!.rows.map((r) => [...r].reverse().join("")).join("");
    expect(SPRITES["hero-left-0"]!.rows.join("")).not.toBe(right);
  });
  it("hero has a victory pose and chibi proportions with white in the eyes", () => {
    const win = SPRITES["hero-down-win"];
    expect(win && [win.w, win.h]).toEqual([16, 24]);
    const rows = SPRITES["hero-down-0"]!.rows;
    const headRows = rows.slice(0, 12).filter((r) => r.includes("x")).length;
    expect(headRows).toBeGreaterThan(0); // eye highlight lives in the head (top half)
    expect(rows.slice(12).some((r) => r.includes("x"))).toBe(false);
  });
  it("hero has a dark outline around its silhouette", () => {
    const rows = SPRITES["hero-down-0"]!.rows;
    const firstSolid = rows.find((r) => r.replace(/\./g, "").length > 0)!;
    expect(firstSolid.replace(/\./g, "")).toMatch(/^o+$/);
  });
});
