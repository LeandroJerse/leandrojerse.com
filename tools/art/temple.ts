/** Templo da Visão: a hall that studied light. Look 0 asleep under dust, look 1 with its mosaic, lenses and star map working. */
import { ROOMS } from "../../src/lib/world/map";
import { Atlas, Surface, bayer, fbm, hash, hex, noise, pick, ramp, type RGB } from "./surface";
import { GOLD, H, INK, W, cell, crack, disc, drum, layer, leaves, limb, look, masonry, ring, rock, shadow, tiles, tuft, type Look } from "./kit";

const MARBLE = [ramp("#1c2140", "#353c62", "#565f85", "#7d86a4", "#a6acbb", "#cfcfcd"), ramp("#272a55", "#454c80", "#7078a6", "#a2a4c0", "#d3cbc6", "#fbf0d8")];
const LAPIS = [ramp("#10142f", "#1a2248", "#273260", "#384678", "#52638f"), ramp("#121a4c", "#1d2f7c", "#2c4da8", "#4a78cc", "#8bb6ea")];
const BRASS = [ramp("#33272a", "#5a4334", "#80623f", "#a5834f", "#c9aa72", "#e8d4a0"), ramp("#4a2e18", "#80511f", "#b67d2c", "#e2ad45", "#f8d77c", "#fff3c0")];
const TURQ = [ramp("#1a3440", "#2b525a", "#467a7a", "#74a29a"), ramp("#125a66", "#1f9a98", "#5fe0cc", "#d0fff0")];
const GREEN = [ramp("#1b3a40", "#28504a", "#3b6a52", "#59845a", "#829f66", "#b0bd7c"), ramp("#1c4a48", "#28664c", "#3c8650", "#62a656", "#93c464", "#cfe588")];
const rows = ROOMS[4].rows, MC = { x: 240, y: 204, rx: 94, ry: 48 };

/** Tesserae: small set stones, some lost while the room sleeps. */
function mosaic(g: Surface, st: Look): void {
  for (let y = -MC.ry - 4; y <= MC.ry + 4; y++) for (let x = -MC.rx - 6; x <= MC.rx + 6; x++) {
    const d = Math.hypot(x / MC.rx, y / MC.ry), X = MC.x + x, Y = MC.y + y; if (d > 1.05) continue;
    const u = Math.floor(X / 3), w = Math.floor(Y / 3), cu = (u * 3 + 1 - MC.x) / MC.rx, cw = (w * 3 + 1 - MC.y) / MC.ry, q = Math.hypot(cu, cw), a = Math.atan2(cw, cu);
    if (!st && fbm(X / 22, Y / 16, 13) > 0.56) continue;
    let R: readonly RGB[], v = 1.6 + hash(u, w, 3) * 1.6;
    if (q > 0.96) R = BRASS[st]!; else if (q > 0.86) { R = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 48) % 2 ? LAPIS[st]! : MARBLE[st]!; v += 1; }
    else if (q > 0.8) R = BRASS[st]!;
    else { // an eye whose rays are also a star map
      const lid = Math.abs(cw) - 0.44 * (1 - (cu / 0.74) ** 2);
      if (Math.abs(lid) < 0.045 && Math.abs(cu) < 0.76) { R = BRASS[st]!; v += 1.2; }
      else if (lid < 0) { const iris = Math.hypot(cu * 1.95, cw); R = iris < 0.14 ? LAPIS[st]! : iris < 0.36 ? TURQ[st]! : iris < 0.42 ? BRASS[st]! : MARBLE[st]!; v = iris < 0.14 ? 0 : iris < 0.36 ? 0.6 + hash(u, w, 4) + (Math.floor(a * 5) % 2 ? 1 : 0) : v + 1.4; }
      else { R = Math.cos(a * 12) > 0.72 && q > 0.5 ? BRASS[st]! : LAPIS[st]!; if (hash(u, w, 5) > 0.94) { R = MARBLE[st]!; v = 5; } }
    }
    const joint = X % 3 === 0 || Y % 3 === 0; g.set(X, Y, pick(R, joint ? Math.max(0, v - 1.3) : v));
  }
}

function slabs(g: Surface, st: Look): void {
  const R = MARBLE[st]!;
  for (let y = 60; y < H; y++) for (let x = 0; x < W; x++) {
    const row = Math.floor(y / 20), off = (row & 1) * 15, col = Math.floor((x + off) / 30), px = (x + off) % 30, py = y % 20;
    let v = 2.5 + (hash(col, row, 5) - 0.5) * 1.1 + (fbm(x / 9, y / 7, 6) - 0.5) * 1.2 + (bayer(x, y) - 0.5) * 0.3 + (st ? 0.2 : -0.15);
    if (px === 0 || py === 0) v = 0.6; else if (px === 1 || py === 1) v += 0.9; else if (px > 27 || py > 17) v -= 0.6;
    const worn = Math.abs(x - 240) < 24 && y < 170; if (worn) v += 0.35;
    g.set(x, y, pick(R, v));
  }
}

function ground(st: Look): Surface {
  const g = new Surface(W, H), R = MARBLE[st]!, rim = tiles(rows, "#", 5, 3);
  slabs(g, st); mosaic(g, st);
  for (let i = 0; i < 16; i++) crack(g, 40 + hash(i, 1) * 400, 100 + hash(i, 2) * 150, hash(i, 3) * 6, 10 + hash(i, 4) * 16, R[1]!, i + 9);
  // life came in through the broken roof
  for (const [cx, cy, r] of [[56, 236, 34], [424, 238, 38], [88, 88, 22], [396, 90, 22], [330, 250, 18]] as const) for (let y = -r; y < r; y++) for (let x = -r * 1.5; x < r * 1.5; x++) { const d = Math.hypot(x / (r * 1.5), y / r) + (fbm((cx + x) / 9, (cy + y) / 8, 23) - 0.5) * 1.5; if (d < 0.5) g.set(cx + x, cy + y, pick(GREEN[st]!, 1.4 + fbm((cx + x) / 6, (cy + y) / 5, 24) * 2.6)); else if (d < 0.56) g.mul(cx + x, cy + y, [0.6, 0.66, 0.78]); }
  // the far wall, its niches full of painted sky
  masonry(g, 0, 0, W, 70, st ? ramp("#23264e", "#3b4274", "#5d6696", "#8a8fb2", "#b9b6c0", "#e6dccb") : ramp("#171a36", "#282e52", "#3f476e", "#5d678a", "#828aa2", "#a9aeb6"), 7, 34, 14, 2);
  for (let x = 0; x < W; x++) { for (let y = 0; y < 5; y++) { g.set(x, 60 + y, pick(BRASS[st]!, y === 0 ? 4.4 : y === 4 ? 0.4 : (x % 16 < 8 ? 3 : 2))); g.set(x, 66 + y, pick(R, y === 4 ? 0.4 : 4 - y)); } for (let y = 71; y < 80; y++) g.mul(x, y, [0.56, 0.58, 0.72]); }
  for (const cx of [52, 120, 188, 292, 360, 428]) {
    const main = cx === 120 || cx === 360;
    for (let y = main ? 4 : 12; y < 58; y++) for (let x = -20; x <= 20; x++) {
      const top = main ? 4 : 12, r = main ? 20 : 14; if (Math.abs(x) > r || (y < top + r && Math.hypot(x, y - top - r) > r)) continue;
      const edge = Math.abs(x) > r - 2.2 || (y < top + r && Math.hypot(x, y - top - r) > r - 2.2);
      g.set(cx + x, y, edge ? pick(BRASS[st]!, 3.4 - x / 14) : pick(LAPIS[st]!, 0.7 + (y / 58) * 1.9 + (bayer(x + 40, y) - 0.5)));
    }
    const stars = Array.from({ length: main ? 7 : 4 }, (_, i) => [cx + (hash(i, cx) - 0.5) * (main ? 28 : 18), 16 + hash(i, cx, 2) * 36] as const).sort((p, q) => p[1] - q[1]);
    if (st) stars.slice(1).forEach(([x, y], i) => { const [a, b] = stars[i]!, n = Math.hypot(x - a, y - b); for (let k = 0; k < n; k += 2) g.set(a + ((x - a) * k) / n, b + ((y - b) * k) / n, GOLD[1]!); });
    stars.forEach(([x, y]) => { g.set(x, y, st ? GOLD[3]! : LAPIS[0]![4]!); if (st) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) g.set(x + i, y + j, GOLD[2]!); });
  }
  // the grand stair
  for (let y = 0; y < 82; y++) for (let x = 212; x < 268; x++) { const rail = x < 217 || x > 262, s = y % 9; g.set(x, y, rail ? pick(BRASS[st]!, x === 212 || x === 267 ? 0 : 3.6 - (x % 5) * 0.4) : pick(R, (s === 0 ? 5 : s === 1 ? 4.2 : s > 6 ? 0.8 : 2.8) - (82 - y) / 70 + (noise(x / 5, y, 8) - 0.5))); }
  for (let y = 72; y < H; y++) for (let x = 0; x < W; x++) if (look(rim, x, y) < 0) { const c = cell(x, y, 20, 41, 1); let v = 1.3 + (c.id - 0.5) + (c.lit > 0 ? 0.7 : -0.5); if (c.edge < 1.2) v = 0; if (look(rim, x, y) > -3) v += 1.8; g.set(x, y, pick(R, v)); }
  for (const [x, y] of COLUMNS) shadow(g, x + 5, y, 19, 6, 0.55);
  shadow(g, 120, 146, 36, 7, 0.55); shadow(g, 360, 146, 36, 7, 0.55);
  return g;
}

const COLUMNS = [[60, 95], [132, 95], [348, 95], [420, 95], [60, 191], [420, 191], [60, 262], [324, 262]] as const;
/** Height left standing: ruin is not evenly spread. */
const TALL = [70, 30, 28, 72, 78, 40, 26, 58];
function column(st: Look, i: number): Surface {
  const [x, y] = COLUMNS[i]!, h = TALL[i]!, R = MARBLE[st]!, whole = h > 60;
  return layer((g) => {
    drum(g, x, y - h + (whole ? 8 : 0), y - 6, 9, 10, R, i + 3, 5);
    if (whole) { for (let j = 0; j < 9; j++) { const w = 15 - (j > 5 ? (j - 5) * 1.6 : 0); for (let k = -w; k <= w; k++) g.set(x + k, y - h + j, pick(j === 3 ? BRASS[st]! : R, Math.abs(k) > w - 1 ? 0.4 : (j === 0 ? 5 : 3.6) - k / 9 - (j > 5 ? 1 : 0))); } }
    else for (let k = -11; k <= 11; k++) { const cut = 3 + noise((x + k) / 3, i, 4) * 9; for (let j = -2; j < cut; j++) { const p = ((y - h + j) * W + x + k) * 4; if (y - h + j >= 0) g.data[p + 3] = 0; } }
    for (let j = 0; j < 7; j++) for (let k = -14; k <= 14; k++) g.set(x + k, y - 6 + j, pick(j === 1 ? BRASS[st]! : R, Math.abs(k) > 13 || j === 6 ? 0.3 : 3.8 - j * 0.4 - k / 11));
    if (i % 3 !== 1) for (let v = 0; v < 3; v++) { let X = x - 8 + v * 7; for (let j = 0; j < h * (0.35 + hash(i, v) * 0.5); j++) { X += Math.sin(j / 5 + v + i) * 0.4; const Y = y - h + 9 + j; g.set(X, Y, GREEN[st]![2]!); if (j % 3 === 0) { g.set(X - 1, Y, GREEN[st]![3]!); g.set(X + 1, Y + 1, GREEN[st]![4]!); } } }
  });
}

function pedestal(g: Surface, st: Look, cx: number): void {
  const R = MARBLE[st]!;
  [[31, 0, 6], [26, 6, 6], [17, 12, 13]].forEach(([w, dy, h], n) => { for (let j = 0; j < h!; j++) for (let k = -w!; k <= w!; k++) g.set(cx + k, 146 - dy! - j, pick(R, Math.abs(k) === w || j === 0 ? 0.4 : j === h! - 1 ? 5 : 3 - k / 18 + (n === 2 && Math.abs(k) % 6 === 3 ? -1 : 0))); });
  for (let k = -20; k <= 20; k++) for (let j = 0; j < 4; j++) g.set(cx + k, 121 - j, pick(BRASS[st]!, Math.abs(k) === 20 || j === 0 ? 0.6 : 2 + j - k / 16));
}
/** Altar of Vision: a great lens between two prisms. */
const vision = (st: Look): Surface => layer((g) => {
  pedestal(g, st, 120); const R = BRASS[st]!, y = 92;
  limb(g, [[106, 118, 2.4], [98, 106, 2.4], [100, 96, 2]], 3, R); limb(g, [[134, 118, 2.4], [142, 106, 2.4], [140, 96, 2]], 4, R);
  disc(g, 120, y, 22, 22, (d, a, b) => d > 0.95 ? INK : d > 0.78 ? pick(R, 3 - (a + b) / 16 + (Math.floor(Math.atan2(b, a) * 5) % 2 ? 0.6 : 0)) : d > 0.74 ? INK : pick(TURQ[st]!, 1.2 - (a + b) / 13 + (Math.abs(a + b + 8) < 3 ? 2 : 0) + (d < 0.25 ? -0.8 : 0) + (bayer(a + 40, b + 40) - 0.5) * 0.7));
  for (const s of [-1, 1]) for (let j = 0; j < 17; j++) { const w = j * 0.42; for (let k = -w; k <= w; k++) g.set(120 + s * 25 + k, 104 + j, k < -w + 1 || k > w - 1 || j === 16 ? INK : pick(st ? [hex("#7fe3dc"), hex("#f3b6e8"), hex("#ffe9a0"), hex("#ffffff")] : MARBLE[0]!.slice(1), (k + w) / (w + 0.1) * 1.6 + (j < 5 ? 1 : 0))); }
});
/** Altar of the Stars: an armillary sphere; its rings turn when awake. */
const stars = (st: Look): Surface => layer((g) => { pedestal(g, st, 360); drum(g, 360, 108, 119, 2, 4, BRASS[st]!, 5); });
const rings = (st: Look, f: number): Surface => layer((g) => {
  const R = BRASS[st]!, y = 88, p = (f / 6) * Math.PI;
  ring(g, 360, y, 23, 7, -0.42, 2, R, Math.PI, Math.PI * 2); ring(g, 360, y, 19, Math.max(1.5, Math.abs(Math.cos(p)) * 19), 1.2, 2, R, Math.PI, Math.PI * 2);
  disc(g, 360, y, 7, 7, (d, a, b) => d > 0.88 ? INK : pick(st ? [hex("#b4632a"), ...GOLD.slice(1)] : LAPIS[0]!, 2.2 - (a + b) / 5));
  ring(g, 360, y, 19, Math.max(1.5, Math.abs(Math.cos(p)) * 19), 1.2, 2, R, 0, Math.PI); ring(g, 360, y, 23, 7, -0.42, 2, R, 0, Math.PI); ring(g, 360, y, 24, 24, 0, 2, R);
  const a = p * 2; disc(g, Math.round(360 + Math.cos(a) * 23), Math.round(y - 9 * Math.cos(a) + Math.sin(a) * 6), 3, 3, (d) => d > 0.8 ? INK : TURQ[st]![2]!);
});
const grille = (): Surface => layer((g) => { const R = BRASS[1]!; for (let y = 2; y < 50; y++) for (let x = 216; x < 264; x++) { const d = Math.hypot(x - 239.5, y - 26); if (x < 219 || x > 260 || y < 5 || y > 46 || (x - 216) % 8 < 2 || Math.abs(d - 13) < 1.6) g.set(x, y, pick(R, 3.4 - (x - 216) / 24 + (y % 9 === 0 ? 1 : 0))); if (d < 12) g.set(x, y, d < 3 ? INK : d < 6 ? TURQ[1]![2]! : d > 10.6 ? INK : LAPIS[1]![2]!); } });

export function temple(): { grounds: Record<string, Surface>; atlas: Atlas } {
  const a = new Atlas();
  for (const st of [0, 1] as const) {
    COLUMNS.forEach(([, y], i) => a.add(`column${i}@${st}`, column(st, i), y));
    a.add(`vision@${st}`, vision(st), 147); a.add(`stars@${st}`, stars(st), 147); for (let f = 0; f < 6; f++) a.add(`rings${f}@${st}!`, rings(st, f));
    a.add(`rubble@${st}`, layer((g) => { rock(g, 418, 226, 13, 9, 61, GREEN[st]!, MARBLE[st]!); rock(g, 401, 232, 6, 4, 62, GREEN[st]!, MARBLE[st]!); }), 234);
    a.add(`rubbleB@${st}`, layer((g) => { rock(g, 134, 250, 12, 9, 63, GREEN[st]!, MARBLE[st]!); }), 258);
    for (const [n, x, y] of [["fernA", 44, 230], ["fernB", 440, 262], ["fernC", 92, 262], ["fernD", 396, 104]] as const) a.add(`${n}@${st}`, layer((g) => { g.blit(tuft(GREEN[st]!, 3, -1), x - 15, y - 22); g.blit(tuft(GREEN[st]!, 4, 1), x - 6, y - 20); }), y);
    a.add(`over@${st}`, layer((g) => {
      const D = MARBLE[st]!.map((c) => [c[0] * 0.5, c[1] * 0.52, c[2] * 0.66] as const);
      for (const [x, w, d] of [[-2, 46, 1], [482, 50, -1]] as const) for (let y = 0; y < 34; y++) for (let k = 0; k < w - y * 1.2 + noise(y / 4, w) * 9; k++) { const c = cell(k, y, 13, w, 1); g.set(x + k * d, y, pick(D, c.edge < 1 ? 0 : 2 + c.id + (c.lit > 0 ? 0.6 : -0.6))); }
      const L = GREEN[st]!.map((c) => [c[0] * 0.62, c[1] * 0.7, c[2] * 0.8] as const); leaves(g, 8, 32, 30, 10, L, 71, 13, 8); leaves(g, 470, 32, 32, 10, L, 72, 13, 8); leaves(g, -4, 290, 40, 14, L, 73, 13, 10); leaves(g, 484, 290, 40, 14, L, 74, 13, 10);
      for (const [x, n] of [[20, 40], [36, 26], [446, 34], [462, 50]] as const) for (let k = 0; k < n; k++) { g.set(x + Math.sin(k / 6) * 2, 34 + k, L[2]!); if (k % 3 === 0) g.set(x + Math.sin(k / 6) * 2 + (k % 2 ? 1 : -1), 34 + k, L[4]!); }
    }), 999);
  }
  a.add("gate", grille(), 50);
  return { grounds: { "temple-ground-0": ground(0), "temple-ground-1": ground(1) }, atlas: a };
}
