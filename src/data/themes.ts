export type Theme = "day" | "night";
export type TokenName = "bg" | "surface" | "ink" | "muted" | "signal" | "crimson" | "dialog" | "dialogInk" | "gold";

/**
 * Tapestry palette (DESIGN.md §2). Day: woven linen and sepia ink. Night: temple stone by torchlight.
 * "signal" is the accent (moss by day, gold thread by night). Single source for tests and global.css.
 */
export const palette: Record<Theme, Record<TokenName, string>> = {
  day: {
    bg: "#EAE0C8",
    surface: "#F3ECDA",
    ink: "#241B15",
    muted: "#5A4636",
    signal: "#2E563B",
    crimson: "#8C2727",
    dialog: "#2B1E16",
    dialogInk: "#F2E8D5",
    gold: "#C6922E",
  },
  night: {
    bg: "#181512",
    surface: "#221D18",
    ink: "#F2E8D5",
    muted: "#C4B49A",
    signal: "#E5B54F",
    crimson: "#E8826F",
    dialog: "#120F0C",
    dialogInk: "#F2E8D5",
    gold: "#E5B54F",
  },
};
