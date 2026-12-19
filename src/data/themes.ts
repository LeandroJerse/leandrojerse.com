export type Theme = "day" | "night";
export type TokenName = "bg" | "surface" | "ink" | "muted" | "signal" | "dialog" | "dialogInk" | "gold";

/** Palette from DESIGN.md §2 ("signal" is the accent). Single source for tests and global.css. */
export const palette: Record<Theme, Record<TokenName, string>> = {
  day: {
    bg: "#EEE6D2",
    surface: "#FBF7EC",
    ink: "#1C2433",
    muted: "#4E5568",
    signal: "#2D6B34",
    dialog: "#1F3C8F",
    dialogInk: "#FFFFFF",
    gold: "#F5C542",
  },
  night: {
    bg: "#12172A",
    surface: "#1D2340",
    ink: "#ECE6D6",
    muted: "#A9AEC2",
    signal: "#F2A541",
    dialog: "#22398A",
    dialogInk: "#FFFFFF",
    gold: "#F5C542",
  },
};
