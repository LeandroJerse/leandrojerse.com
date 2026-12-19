import { parse, wcagContrast } from "culori";

/** WCAG 2.x contrast ratio between two CSS colors (any culori-parsable string, e.g. oklch()). */
export function contrastRatio(fg: string, bg: string): number {
  const a = parse(fg);
  const b = parse(bg);
  if (!a || !b) throw new Error(`Unparsable color: ${!a ? fg : bg}`);
  return wcagContrast(a, b);
}
