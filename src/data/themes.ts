export type Theme = "lab" | "editorial" | "crt";
export type TokenName = "bg" | "surface" | "ink" | "muted" | "signal";

/** Palette from DESIGN.md §2 — single source for CSS generation checks and tests. */
export const palette: Record<Theme, Record<TokenName, string>> = {
  lab: {
    bg: "oklch(0.21 0.025 235)",
    surface: "oklch(0.26 0.03 235)",
    ink: "oklch(0.94 0.01 230)",
    muted: "oklch(0.72 0.02 230)",
    signal: "oklch(0.82 0.14 75)",
  },
  editorial: {
    bg: "oklch(0.965 0.008 170)",
    surface: "oklch(0.995 0 0)",
    ink: "oklch(0.24 0.03 250)",
    muted: "oklch(0.47 0.02 250)",
    signal: "oklch(0.52 0.16 35)",
  },
  crt: {
    bg: "oklch(0.17 0.02 160)",
    surface: "oklch(0.21 0.03 160)",
    ink: "oklch(0.88 0.13 150)",
    muted: "oklch(0.70 0.09 150)",
    signal: "oklch(0.85 0.15 85)",
  },
};
