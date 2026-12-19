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
  it("hero has two walk frames per direction that differ", () => {
    for (const d of ["down", "up", "right"]) {
      const a = SPRITES[`hero-${d}-0`]!.rows.join("");
      const b = SPRITES[`hero-${d}-1`]!.rows.join("");
      expect(a).not.toBe(b);
    }
  });
});
