import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { contrastRatio } from "../src/lib/contrast";
import { palette, type Theme } from "../src/data/themes";

const themes = Object.keys(palette) as Theme[];

describe("palette contrast (WCAG)", () => {
  it.each(themes)("%s: ink on bg and surface >= 7", (t) => {
    expect(contrastRatio(palette[t].ink, palette[t].bg)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(palette[t].ink, palette[t].surface)).toBeGreaterThanOrEqual(7);
  });
  it.each(themes)("%s: muted and signal on bg and surface >= 4.5", (t) => {
    for (const bg of [palette[t].bg, palette[t].surface]) {
      expect(contrastRatio(palette[t].muted, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette[t].signal, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("black on white is 21", () => {
    expect(contrastRatio("oklch(0 0 0)", "oklch(1 0 0)")).toBeCloseTo(21, 0);
  });
  it("global.css declares exactly the palette values", () => {
    const css = readFileSync("src/styles/global.css", "utf8");
    for (const t of themes) for (const v of Object.values(palette[t])) expect(css).toContain(v);
  });
});
