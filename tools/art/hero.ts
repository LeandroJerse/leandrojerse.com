/** The Guardian: a young elf on foot. Brown hair, green tunic over a linen shirt, tall boots, round wooden shield and the Sword of the Aurora. All original. */
import { Surface, hex, type RGB } from "./surface";

export const HERO_W = 26;
export const HERO_H = 42;
/** Canvas rows where each part starts. The soles sit on GROUND in every frame: he walks, he never floats. */
const X0 = 2, HEAD = 6, TORSO = 19, HIP = 30;
export const GROUND = 39;
export const PAL: Record<string, RGB> = {
  o: hex("#1c1826"), h: hex("#472a1c"), H: hex("#7a4a2b"), i: hex("#ad7443"), s: hex("#f0c096"), S: hex("#c4855f"), r: hex("#a8574a"),
  e: hex("#241c2c"), x: hex("#ffffff"), n: hex("#235429"), N: hex("#3c8f3f"), m: hex("#74c255"), c: hex("#efe3c6"), C: hex("#bfae8c"),
  b: hex("#6e472f"), B: hex("#432a2a"), d: hex("#a87c4d"), g: hex("#f7c64f"), G: hex("#9a6a34"), T: hex("#d6fff6"), q: hex("#8a7a62"), Q: hex("#5e5145"),
};

/** Rows shared by the front and back of the head. */
const CROWN = [
  "........oooooo........", "......ooiiHiHHoo......", ".....oHiiHHiHHHHo.....", "....oHHiHHHHiHHHho....", "....oHiHHHHHHHHHho....",
];
const FRONT_HEAD = [
  ...CROWN, "....oHHHhHHHhHHHho....", ".oo.oHHhshHhsshHho.oo.", ".osoohshhhsshhhshooso.", "..osshsxessssexshsso..", "...oShssessssesshSo...",
  "....oossssSSssssoo....", ".....oSsssrrsssSo.....", "......ooSssssSoo......",
];
const BACK_HEAD = [
  ...CROWN, "....oHHhHHHHhHHHho....", ".oo.oHhHHHhHHHhHho.oo.", ".osooHHHhHHHhHHhhooso.", "..osshHhHHhHHhHhhsso..", "...oShhHhHHhHhhhhSo...",
  "....oohhHhhHhhhhoo....", ".....oohhhhhhhhoo.....", ".......ooShSSoo.......",
];
const SIDE_HEAD = [
  ".......oooooo.........", ".....ooHiiHHhoo.......", "....oHiiHHiHHHHo......", "...oHiHHHHHiHHHHo.....", "...oHHHHiHHHHHHho.....", "...oHHhHHHHHhHhho.....",
  "...oHHoohHHhsshso.....", "...oHHosohhsshhho.....", "...ohHhosSsssxeso.....", "...ohhhhoSsssseso.....", "....ohhhhSsssssso.....",
  ".....oohSssssrro......", ".......ooSSssssoo.....",
];
const FRONT_BODY = [
  ".......ooSssSoo.......", ".....oommcSscNNoo.....", "....ommdNmccNNNNno....", "...omNnmbdNNNNnnNno...", "...occomNbdNNNnocCo...", "...occomNNbdNNnocCo...",
  "...odbomNNNbdNnobBo...", "...odbobbbggbbBobBo...", "...ossoBBBggBBBosSo...", "....oomNNmNNnNNnoo....", ".....omNNnNNnNNno.....", ".....onnonnnnonno.....",
];
const BACK_BODY = [
  "......ooNmmNNNoo......", ".....oomNNNNNNNoo.....", "....ommNNNNNNdNNno....", "...omNnmNNNNdbnnNno...", "...occomNNNdbNnocCo...", "...occomNNdbNNnocCo...",
  "...odbomNdbNNNnobBo...", "...odbobbbbbbbBobBo...", "...ossoBBBBBBBBosSo...", "....oomNNmNNnNNnoo....", ".....omNNnNNnNNno.....", ".....onnonnnnonno.....",
];
const SIDE_BODY = [
  ".......ooSSsoo........", "......omNNcccNo.......", ".....omNNNNNNcno......", ".....omNNNNNNNno......", ".....omNNNNNNNno......", ".....omNNNNNNNno......",
  ".....omNNNNNNNno......", ".....obbbbbbbgBo......", ".....oBBBBBBBgBo......", "....omNNmNNnNNno......", "....omNNnNNnNNno......", "....onnonnnnonno......",
];

type View = "down" | "up" | "right";
const HEADS: Record<View, readonly string[]> = { down: FRONT_HEAD, up: BACK_HEAD, right: SIDE_HEAD };
const BODIES: Record<View, readonly string[]> = { down: FRONT_BODY, up: BACK_BODY, right: SIDE_BODY };
export const FRAMES = ["idle", "breath", "blink", "walk0", "walk1", "walk2", "walk3", "windup", "swing", "hurt", "cheer"] as const;
export type FrameName = (typeof FRAMES)[number];
const P = (c: string): RGB => PAL[c]!;

/** Trousers and tall boots. A lifted foot bends the leg; the other one always stands on GROUND. */
function legs(g: Surface, view: View, f: FrameName, x0: number): void {
  const leg = (x: number, lift: number, near: boolean) => {
    const boot = GROUND - 5 - lift, toe = view === "right" ? 1 : 0;
    g.rect(x - 1, HIP, 5, boot - HIP, P("o")); g.rect(x, HIP, 3, boot - HIP, P(near ? "q" : "Q"));
    g.rect(x - 1, boot, 5, 6, P("o")); g.rect(x + 3, boot + 3, 1 + toe, 3, P("o"));
    g.rect(x, boot, 3, 5, P(near ? "b" : "B")); g.rect(x, boot, 3, 1, P(near ? "d" : "b"));
    if (toe) g.rect(x + 3, boot + 3, 1, 2, P(near ? "b" : "B"));
    g.rect(x, boot + 4, 3 + toe, 1, P("B")); if (near) g.set(x, boot + 2, P("d"));
  };
  if (view === "right") {
    const [near, far, nearLift, farLift] = f === "walk0" ? [3, -3, 0, 1] : f === "walk1" ? [1, -1, 0, 2] : f === "walk2" ? [-3, 3, 1, 0] : f === "walk3" ? [-1, 1, 2, 0] : f === "windup" || f === "swing" ? [3, -2, 0, 0] : [1, -1, 0, 0];
    leg(x0 + 8 + far!, farLift!, false); leg(x0 + 8 + near!, nearLift!, true);
  } else {
    const l = f === "walk0" ? 2 : f === "walk1" ? 1 : 0, r = f === "walk2" ? 2 : f === "walk3" ? 1 : 0, wide = f === "windup" || f === "swing" || f === "cheer" ? 1 : 0;
    leg(x0 + 6 - wide, l, true); leg(x0 + 13 + wide, r, true);
  }
}

/** Round shield of oak with a bronze rim and a pale leaf. `sx` narrows it when seen from the side. */
function shield(g: Surface, cx: number, cy: number, sx = 1, inside = false): void {
  const r = 5;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x / sx, y);
    if (d > r + 0.4) continue;
    g.set(cx + x, cy + y, P(d > r - 0.6 ? "o" : d > r - 1.7 ? (x + y < 0 ? "g" : "G") : inside ? "B" : x + y < 0 ? "d" : "b"));
  }
  if (inside) return;
  if (sx < 1) { g.rect(cx, cy - 1, 1, 3, P("c")); return; }
  g.rect(cx, cy - 2, 1, 5, P("c")); g.rect(cx - 1, cy - 1, 1, 2, P("c")); g.rect(cx + 1, cy - 1, 1, 2, P("C"));
}

/** Crescent guard, bound grip and a lit pommel, over the shoulder. d: which way it leans. */
function hilt(g: Surface, x: number, y: number, d: 1 | -1): void {
  for (let i = 0; i < 5; i++) g.rect(x - i * d - 1, y - i - 1, 3, 3, P("o"));
  for (let i = 0; i < 4; i++) g.set(x - i * d, y - i, P(i % 2 ? "d" : "b"));
  g.set(x - 4 * d, y - 4, P("T")); g.set(x + 2 * d, y - 1, P("g")); g.set(x + d, y, P("g")); g.set(x, y + 1, P("g")); g.set(x - d, y + 2, P("G"));
}
/** The scabbard across his back, from the sword shoulder to the opposite hip. */
function scabbard(g: Surface, x0: number, y0: number): void {
  for (let i = 0; i < 9; i++) g.rect(x0 + 14 - i, y0 + 2 + i, 3, 2, P("o"));
  for (let i = 0; i < 8; i++) g.rect(x0 + 14 - i, y0 + 3 + i, 2, 1, P(i === 0 || i === 7 ? "g" : i % 2 ? "b" : "d"));
}

/** Linen sleeve, leather bracer and hand, from shoulder to hand (top-left corners of a 3px brush). */
function arm(g: Surface, x1: number, y1: number, x2: number, y2: number): void {
  const n = Math.max(1, Math.abs(x2 - x1), Math.abs(y2 - y1));
  const at = (k: number) => [Math.round(x1 + ((x2 - x1) * k) / n), Math.round(y1 + ((y2 - y1) * k) / n)] as const;
  for (let k = 0; k <= n; k++) { const [x, y] = at(k); g.rect(x - 1, y - 1, 5, 5, P("o")); }
  for (let k = 0; k <= n; k++) {
    const [x, y] = at(k), q = k / n, tone = q > 0.85 ? "sS" : q > 0.5 ? "db" : q > 0.2 ? "cC" : "Nn";
    g.rect(x, y, 3, 3, P(tone[0]!)); g.rect(x + 2, y, 1, 3, P(tone[1]!));
  }
}

export function paintHero(view: View, f: FrameName): Surface {
  const g = new Surface(HERO_W, HERO_H);
  const armed = f === "windup" || f === "swing" || f === "cheer";
  const x0 = X0 + (f === "hurt" ? -1 : f === "swing" && view === "right" ? 1 : 0);
  const bob = f === "walk1" || f === "walk3" ? -1 : 0, dip = f === "breath" || f === "hurt" ? 1 : 0;
  const sway = f === "walk0" ? 1 : f === "walk2" ? -1 : 0, ty = TORSO + bob, hy = HEAD + bob + dip;

  if (view === "up") shield(g, x0 + 4, ty + 7 - sway, 1, true); // on the far side of his arm
  legs(g, view, f, x0);
  if (view === "right" && !armed) hilt(g, x0 + 4, ty + 1, 1);

  // the sword arm is redrawn on its own when he strikes, so its resting version is left out
  BODIES[view].forEach((r, j) => [...r].forEach((c, i) => {
    if (c === ".") return;
    const left = view !== "right" && j >= 3 && i <= 5, right = view !== "right" && j >= 3 && i >= 16;
    if (armed && (view === "down" ? left : right)) return;
    g.set(x0 + i, ty + j + (left ? sway : right ? -sway : 0), P(c));
  }));
  if (view === "up") scabbard(g, x0, ty);

  HEADS[view].forEach((r, j) => [...r].forEach((c, i) => { if (c !== ".") g.set(x0 + i, hy + j, P(c)); }));
  if (view !== "up" && (f === "blink" || f === "hurt" || f === "cheer")) {
    const lid = f === "cheer" ? 8 : 9;
    [...HEADS[view][8]!].forEach((c, i) => { if (c === "x" || c === "e") for (const j of [8, 9]) g.set(x0 + i, hy + j, P(j === lid ? "e" : "s")); });
  }

  if (view === "down") {
    if (!armed) hilt(g, x0 + 3, ty + 1, 1);
    shield(g, x0 + 17, ty + 7 - sway);
    if (f === "windup") arm(g, x0 + 3, ty + 3, x0 + 8, ty + 6);
    if (f === "swing") arm(g, x0 + 3, ty + 3, x0 + 8, ty + 8);
    if (f === "cheer") arm(g, x0 + 3, ty + 2, x0, HEAD + 4);
  } else if (view === "up") {
    if (!armed) hilt(g, x0 + 18, ty + 1, -1);
    if (f === "windup") arm(g, x0 + 15, ty + 3, x0 + 18, ty - 2);
    if (f === "swing" || f === "cheer") arm(g, x0 + 15, ty + 3, x0 + 17, ty - 8);
  } else {
    shield(g, x0 + 16, ty + 6, 0.55);
    if (f === "windup") arm(g, x0 + 8, ty + 3, x0 + 4, ty + 6);
    else if (f === "swing") arm(g, x0 + 8, ty + 3, x0 + 12, ty + 6);
    else if (f === "cheer") arm(g, x0 + 8, ty + 3, x0 + 12, ty - 5);
    else arm(g, x0 + 8, ty + 3, x0 + 8 - sway * 3, ty + 8 - Math.abs(sway));
  }
  return g;
}

/** left is the right view mirrored. */
export function heroFrames(): { name: string; s: Surface }[] {
  const out: { name: string; s: Surface }[] = [];
  for (const f of FRAMES) for (const v of ["down", "up", "right"] as const) {
    const s = paintHero(v, f);
    out.push({ name: `hero-${v}-${f}`, s });
    if (v === "right") { const l = new Surface(HERO_W, HERO_H); l.blit(s, 0, 0, true); out.push({ name: `hero-left-${f}`, s: l }); }
  }
  return out;
}
