/** The Guardian: a winged forest adventurer. Leaf mantle, crystal circlet, round shield and the Sword of the Aurora. All original. */
import { Surface, hex, type RGB } from "./surface";

export const HERO_W = 26;
export const HERO_H = 42;
/** Headroom above the hair. */
const TOP = 6;
export const PAL: Record<string, RGB> = {
  o: hex("#1c1826"), h: hex("#4a2530"), H: hex("#8a4434"), i: hex("#c9713f"), s: hex("#f4c79c"), S: hex("#c98468"), r: hex("#d9775f"),
  e: hex("#241c2c"), x: hex("#ffffff"), n: hex("#143a44"), N: hex("#24706c"), m: hex("#58b49a"), p: hex("#2f8a56"), P: hex("#6cc45a"), l: hex("#d4ea7c"), y: hex("#cf4a58"), Y: hex("#8a2a48"), u: hex("#ffd977"),
  b: hex("#6e472f"), B: hex("#432a2a"), d: hex("#9f754c"), g: hex("#f7c64f"), G: hex("#9a6a34"), t: hex("#7fe3dc"), T: hex("#d6fff6"), q: hex("#4c4658"), Q: hex("#35304a"), c: hex("#ead9ba"),
};

const FRONT = [
  ".......ooo..oo........", ".....oohiioiiHoo......", "....ohiiiHiiiHHHo.....", "...ohHiHHHiHHHHhho....", "..ohHHHHHHHHHHHHhho...", "..ohHHiHHHHHHiHHhho...",
  "..ohgggggGtTGggggho...", "..ohHhHHhGttGhHHhho...", "..ohHhHHhssHhHHhHho...", "..ohHhssssssssshHho...", "..ohhsexssssexsshho...", "...ohseessssseesho....",
  "...oosrssssssrsoo.....", "....oosssSSsssoogGo...", "...ouuyyssssyyyogTto..", "..ouyyyyyyyyyyYottto..", "..onYYyyyyyyyYYnotto..", ".onNNnYYYYyyynNNogGo..",
  ".onNNNnccynYnNNnobo...", ".onNmNNnccYynNNNobo...", ".onNmNNnccnnNNNNobo...", ".osSNNNBBgBBNNNNSo....", ".ossoNNNccnNNNNoss....", "..oonNNNccnNNNNnoo....", "...onNNnccnnNNNno.....",
];
const BACK = [
  ".......ooo..oo........", ".....oohiioiiHoo......", "....ohiiiHiiiHHHo.....", "...ohHiHHHiHHHHhho....", "..ohHHiHHHHHHHHHhho...", "..oGGGGGGGGGGGGGGBo...",
  "..ohHHHHHiHHHHHHHho...", "..ohHiHHHHHHHiHHHho...", "..ohHHHhHHHHhHHHHho...", "..ohhHHHhHHHhHHHhho...", "..ohhhHHhhHHhHHhhho...", "...ohhhHHhhHHhhhho....",
  "...oohhhhhhhhhhhoo....", "..ogGoouuyyyyyyoo.....", ".otTgouyyyyyyyyYYo....", ".otttoYYyyyyyyYYno....", ".ottonNNNNnNNNNNNno...", "..ogonNmNNNnNNNNNNno...",
  "..onNNNmNNNnNNNnNNo...", "..onNNggggggggggNNo...", "..onNNNbbGGbbNNnNNo...", "..osNNNbbbbbbNNnNso...", "..ossnNBBBBBBNNnnso...", "...oonNNNNNNNNNNnoo...", "....onNNnnnnnnNNno....",
];
const SIDE = [
  "......ooo.oo..........", ".....oiihoiio.........", "....ohiiiHiiHoo.......", "...ohHiHHHHiHHHo......", "..ohHHHHHHHHHHHHo.....", "..ohHHiHHHHHHHHHo.....",
  "..ohggggggggggGtTo....", "..ohHhhHHHhHhHhtto....", "..ohHHHhhHhhsHhsoo....", "..ohhHHHhHhssssHho....", "...ohhHHhsssexsso.....", "...oohhhSsssessso.....",
  "....ooohSrsssssSo.....", "..ogGoooSSsssSSo......", ".otTgouuyySSSyyo......", ".ottoyyyyyyyyyYo......", ".ottoYYyyyyyyYYo......", ".oggonYYYyyYYno.......",
  ".obbonNNNnnNcno.......", ".obdonNmNNnNcYo.......", ".obdonNmNNnNcno.......", ".obBonNNNNnBgBo.......", "..ooonNNSssnNno.......", "....onNNssnNNno.......", "....onNNnnnNNno.......",
];

type View = "down" | "up" | "right";
const VIEW: Record<View, readonly string[]> = { down: FRONT, up: BACK, right: SIDE };
export const FRAMES = ["idle", "breath", "blink", "walk0", "walk1", "walk2", "walk3", "windup", "swing", "hurt", "cheer"] as const;
export type FrameName = (typeof FRAMES)[number];

function legs(g: Surface, view: View, f: FrameName, y: number): void {
  const P = (c: string): RGB => PAL[c]!;
  const leg = (x: number, lift: number, front: boolean) => {
    g.rect(x, y - lift, 3, 3, P(front ? "q" : "Q")); g.rect(x - 1, y - lift, 1, 3, P("o")); g.rect(x + 3, y - lift, 1, 3, P("o"));
    g.rect(x - 1, y + 3 - lift, 5, 3, P("o")); g.rect(x, y + 2 - lift, 3, 3, P("b")); g.rect(x, y + 4 - lift, 3, 1, P("B")); g.set(x, y + 2 - lift, P("d"));
  };
  if (view === "right") {
    const s = f === "walk0" ? [3, -3, 0, 1] : f === "walk1" ? [1, -1, 1, 0] : f === "walk2" ? [-3, 3, 1, 0] : f === "walk3" ? [-1, 1, 0, 1] : f === "windup" || f === "swing" ? [3, -2, 0, 0] : [1, -1, 0, 0];
    leg(8 + s[1]!, s[3]!, false); leg(8 + s[0]!, s[2]!, true);
  } else {
    const l = f === "walk0" ? 2 : f === "walk1" ? 1 : 0, r = f === "walk2" ? 2 : f === "walk3" ? 1 : 0, wide = f === "windup" || f === "swing" || f === "cheer" ? 1 : 0;
    leg(6 - wide, l, true); leg(11 + wide, r, true);
  }
}

/** The mantle ends in leaf points. */
function hem(g: Surface, view: View, x0: number, y0: number): void {
  const P = (c: string): RGB => PAL[c]!, xs = view === "right" ? [6, 9, 12] : view === "up" ? [5, 8, 11, 14] : [5, 8, 11, 14];
  xs.forEach((x, i) => {
    g.rect(x0 + x - 1, y0 + 23, 4, 4, P("o"));
    g.rect(x0 + x, y0 + 22, 3, 3, P(i % 2 ? "p" : "P")); g.set(x0 + x + 1, y0 + 25, P(i % 2 ? "P" : "l")); g.set(x0 + x, y0 + 22, P("l"));
  });
}
/** Shield on the arm, sword over the shoulder. */
function gear(g: Surface, view: View, f: FrameName, x0: number, y0: number): void {
  const P = (c: string): RGB => PAL[c]!, armed = f === "windup" || f === "swing" || f === "cheer";
  if (view === "down") {
    if (!armed) hilt(g, x0 + 1, y0 + 13, 1);
    buckler(g, x0 + 16, y0 + 20, 4);
  } else if (view === "right") { if (!armed) hilt(g, x0 + 3, y0 + 12, 1); }
  else g.rect(x0 + 9, y0 + 18, 2, 2, P("g"));
}
function buckler(g: Surface, cx: number, cy: number, r: number): void {
  const P = (c: string): RGB => PAL[c]!;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d > r + 0.4) continue; g.set(cx + x, cy + y, P(d > r - 0.6 ? "o" : d > r - 1.7 ? (x + y < 0 ? "u" : "g") : x + y < 0 ? "m" : "N")); }
  g.set(cx, cy - 1, P("T")); g.set(cx - 1, cy, P("t")); g.set(cx, cy, P("x")); g.set(cx + 1, cy, P("t")); g.set(cx, cy + 1, P("t"));
}
/** Crescent guard, bound grip and a lit pommel. */
function hilt(g: Surface, x: number, y: number, d: 1 | -1): void {
  const P = (c: string): RGB => PAL[c]!;
  for (let i = 0; i < 5; i++) { g.rect(x - i * d - 1, y - i - 1, 3, 3, P("o")); }
  for (let i = 0; i < 4; i++) g.set(x - i * d, y - i, P(i % 2 ? "d" : "b"));
  g.set(x - 4 * d, y - 4, P("T")); g.set(x + 2 * d, y - 1, P("g")); g.set(x + d, y, P("u")); g.set(x, y + 1, P("g")); g.set(x - d, y + 2, P("g"));
}
/** What hangs on the back, over the wings: the sheathed sword and the shield. */
export function paintBackGear(): Surface {
  const g = new Surface(HERO_W, HERO_H), P = (c: string): RGB => PAL[c]!;
  for (let i = 0; i < 15; i++) g.rect(6 + i * 0.7, 23 + i, 4, 3, P("o"));
  for (let i = 0; i < 14; i++) { g.rect(7 + i * 0.7, 24 + i, 2, 1, P(i % 5 === 1 ? "g" : i % 2 ? "b" : "B")); }
  hilt(g, 7, 22, 1); buckler(g, 13, 29, 5);
  return g;
}
/** Pointed ears. */
function ears(g: Surface, view: View, x0: number, y0: number): void {
  const P = (c: string): RGB => PAL[c]!;
  const ear = (x: number, d: 1 | -1) => { for (let k = 0; k < 4; k++) { g.rect(x0 + x + d * k, y0 + 10 - k, 1, 4 - Math.floor(k / 2), P("o")); if (k < 3) g.rect(x0 + x + d * k, y0 + 11 - k, 1, Math.max(1, 2 - (k >> 1)), P(k ? "s" : "S")); } };
  if (view === "right") ear(5, -1); else { ear(2, -1); ear(17, 1); }
}

const WING = { o: hex("#5a6fc0"), a: hex("#8fd8f0"), b: hex("#b9b4ff"), c: hex("#f3c8ff"), v: hex("#ffffff") };
/** Glass wings, drawn apart from the body so they can beat on their own. f: 0 open, 1 half, 2 folded. */
export function paintWings(view: View, f: 0 | 1 | 2): Surface {
  const g = new Surface(48, 40), beat = [1, 0.78, 0.5][f]!;
  const wing = (rootX: number, rootY: number, ang: number, len: number, wide: number, side: number) => {
    for (let y = 0; y < 40; y++) for (let x = 0; x < 48; x++) {
      const dx = (x - rootX) * side / beat, dy = y - rootY, u = (dx * Math.cos(ang) + dy * Math.sin(ang)) / len, w = (-dx * Math.sin(ang) + dy * Math.cos(ang)) / wide;
      if (u < 0 || u > 1) continue;
      const half = Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.06)) ** 0.75, k = Math.abs(w) / half;
      if (k > 1) continue;
      const vein = Math.abs(w) < 0.07 || Math.abs(Math.abs(w) - u * 0.42) < 0.05;
      if (k > 0.8 || u > 0.95) g.set(x, y, WING.o, 0.95); else g.set(x, y, vein ? WING.v : u > 0.62 ? WING.c : w < 0 ? WING.a : WING.b, vein ? 0.85 : 0.68);
    }
  };
  for (const s of view === "right" ? [-1] : [-1, 1]) {
    const x = view === "right" ? 21 : 24 + s * 3;
    wing(x, 24, 0.5, 11, 4.6, s); wing(x, 23, -0.66, 19, 6.6, s);
  }
  return g;
}

export function paintHero(view: View, f: FrameName): Surface {
  const g = new Surface(HERO_W, HERO_H);
  const src = VIEW[view].map((r) => r.padEnd(22, "."));
  const bob = f === "walk1" || f === "walk3" ? -1 : 0;
  const x0 = 2 + (f === "hurt" ? -1 : f === "swing" && view === "right" ? 2 : 0), y0 = 4 + TOP;
  legs(g, view, f, y0 + 24);
  const torso = src.slice(13), head = src.slice(0, 13);
  const swing = f === "walk0" ? 1 : f === "walk2" ? -1 : 0;
  // torso first, arms sway one pixel in opposition to the legs
  torso.forEach((r, j) => [...r].forEach((c, i) => {
    if (c === ".") return;
    const left = i <= 3 && j >= 5, right = i >= 15 && j >= 5;
    const dy = view === "right" ? 0 : left ? swing : right ? -swing : 0;
    if (dy && !(dy < 0 && j > 9)) g.set(x0 + i, y0 + 13 + j + bob, PAL[c]!); // keeps the sleeve joined to the coat
    g.set(x0 + i, y0 + 13 + j + bob + dy, PAL[c]!);
  }));
  const dip = f === "breath" ? 1 : f === "hurt" ? 1 : 0;
  head.forEach((r, j) => [...r].forEach((c, i) => {
    if (c === ".") return;
    let k = c;
    if (view !== "up" && (f === "blink" || f === "hurt" || f === "cheer") && (c === "e" || (c === "x" && j > 8))) k = f === "cheer" ? (j === 10 ? "e" : "s") : j === 11 ? "e" : "s";
    g.set(x0 + i, y0 + j + bob + dip, PAL[k]!);
  }));
  const P = (c: string): RGB => PAL[c]!;
  /** A sleeve from the shoulder to a hand, drawn over the coat. */
  const arm = (x1: number, y1: number, x2: number, y2: number) => {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    const at = (k: number) => [Math.round(x0 + x1 + ((x2 - x1) * k) / n), Math.round(y0 + y1 + ((y2 - y1) * k) / n)] as const;
    for (let k = 0; k <= n; k++) { const [x, y] = at(k); g.rect(x - 1, y - 1, 5, 5, P("o")); }
    for (let k = 0; k <= n; k++) { const [x, y] = at(k); g.rect(x, y, 3, 3, P(k >= n - 1 ? "s" : "N")); if (k < n - 1) g.set(x + 2, y + 2, P("n")); }
  };
  if (view === "down") {
    if (f === "cheer") arm(15, 18, 18, 8);
    if (f === "windup") arm(15, 18, 18, 13);
    if (f === "swing") arm(14, 18, 6, 23);
  } else if (view === "up") {
    if (f === "windup") arm(15, 17, 18, 13);
    if (f === "swing") arm(15, 17, 16, 9);
  } else if (f === "windup") arm(8, 17, 3, 20);
  hem(g, view, x0, y0 + bob);
  gear(g, view, f, x0, y0 + bob);
  ears(g, view, x0, y0 + bob + dip);
  if (f === "swing" && view === "right") { g.rect(x0 + 13, y0 + 16, 5, 4, PAL["o"]!); g.rect(x0 + 12, y0 + 17, 4, 2, PAL["N"]!); g.rect(x0 + 16, y0 + 17, 2, 2, PAL["s"]!); }
  return g;
}

/** left is the right view mirrored; the lantern pack stays on the back either way. */
export function heroFrames(): { name: string; s: Surface }[] {
  const out: { name: string; s: Surface }[] = [];
  for (const f of FRAMES) for (const v of ["down", "up", "right"] as const) {
    const s = paintHero(v, f);
    out.push({ name: `hero-${v}-${f}`, s });
    if (v === "right") { const l = new Surface(HERO_W, HERO_H); l.blit(s, 0, 0, true); out.push({ name: `hero-left-${f}`, s: l }); }
  }
  out.push({ name: "gear-up", s: paintBackGear() });
  for (const v of ["down", "up", "right"] as const) for (const f of [0, 1, 2] as const) {
    const s = paintWings(v, f); out.push({ name: `wings-${v}-${f}`, s });
    if (v === "right") { const l = new Surface(48, 40); l.blit(s, 0, 0, true); out.push({ name: `wings-left-${f}`, s: l }); }
  }
  return out;
}
