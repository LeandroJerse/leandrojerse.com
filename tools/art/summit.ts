/** Cume do Futuro: a broken observatory on a rock above a sea of cloud. The sky is its own picture, one for day and one for night. */
import { ROOMS } from "../../src/lib/world/map";
import { Atlas, Surface, bayer, clamp, fbm, hash, hex, noise, pick, ramp, type RGB } from "./surface";
import { BARK, GOLD, H, INK, W, cell, disc, flower, layer, leaves, limb, look, paving, ring, rock, shadow, tiles, tuft, PETAL, type Look } from "./kit";

const TURF = [ramp("#2d2f58", "#3b4668", "#4d6275", "#69817e", "#8ea088", "#bcc098"), ramp("#2c4a63", "#3a6a68", "#54906a", "#80b36c", "#b4d27a", "#e8ec9c")];
const CLIFF = [ramp("#1f1b3c", "#343056", "#504a74", "#746c92", "#9c93ac", "#c8bcc2"), ramp("#2b2548", "#4a3f68", "#6f5f86", "#9c87a0", "#cbb0b4", "#f4dcc6")];
const PAVE = [ramp("#2a2a4c", "#444766", "#666a84", "#8b8d9e", "#b1b0b4", "#d3cdc6"), ramp("#4a4268", "#706688", "#988ca2", "#c0b2b8", "#e4d5c8", "#fff4dc")];
const BRASS = ramp("#4a2e18", "#80511f", "#b67d2c", "#e2ad45", "#f8d77c", "#fff3c0");
const BLOSSOM = [ramp("#2a2146", "#443158", "#65466e", "#8b6487", "#b48ba2", "#d6b7bc", "#efdcd4"), ramp("#5a2a58", "#8f3f73", "#c9608c", "#ee8ea6", "#ffb9bd", "#ffdcd0", "#fff6e6")];
const rows = ROOMS[5].rows;

const grad = (stops: readonly RGB[], k: number, x: number, y: number): RGB => { const q = clamp(k) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(q)), f = Math.floor((q - i) * 6 + bayer(x, y)) / 6; return stops[i]!.map((c, n) => c + (stops[i + 1]![n]! - c) * clamp(f)) as unknown as RGB; };
/** A cumulus bank: lit lumps over a flat shaded base. */
function bank(g: Surface, cx: number, cy: number, rx: number, ry: number, R: readonly RGB[], seed: number): void {
  const n = Math.round(rx / 5) + 4;
  const lumps = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n * 2 - 1; return [cx + u * rx + (hash(seed, i) - 0.5) * 9, cy - (1 - u * u) * ry * (0.35 + hash(seed, i, 2) * 0.65), ry * (0.42 + (1 - u * u) * 0.5) + 2] as const; }).sort((a, b) => a[1] - b[1]);
  for (const [x0, y0, r] of lumps) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y) / (r * (1 + 0.07 * Math.sin(Math.atan2(y, x) * 7 + seed))); if (d > 1 || y0 + y > cy + 3 + noise((x0 + x) / 6, seed) * 4) continue; g.set(x0 + x, y0 + y, pick(R, 2.7 - (x * 0.35 + y) / r * 1.7 - (y0 + y - cy + ry) / ry * 0.5 + (bayer(Math.round(x0 + x) & 511, Math.round(y0 + y) & 511) - 0.5) * 0.8)); }
}
const CLOUD = { day: ramp("#8a8fd0", "#b4a8dc", "#e0bfdc", "#ffdcd2", "#fff1de", "#ffffff"), night: ramp("#1c1c50", "#2b2a6c", "#433a8a", "#6550a2", "#9273b8", "#c9a6d0") };

function sky(night: boolean): Surface {
  const g = new Surface(W, H), S = night ? ramp("#070a26", "#101542", "#231f62", "#46307e", "#7c4a94", "#c4769c") : ramp("#2f62c0", "#4f8ad8", "#86b6ea", "#c2d3ee", "#ffd9c8", "#ffeeb8");
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g.set(x, y, grad(S, y / 112, x, y));
  if (night) { for (let i = 0; i < 190; i++) { const x = hash(i, 1) * W, y = hash(i, 2) ** 1.5 * 100, b = hash(i, 3); g.set(x, y, b > 0.8 ? hex("#ffffff") : b > 0.4 ? hex("#b9c4ff") : hex("#7a80c8")); }
    for (let i = 0; i < 1500; i++) { const u = hash(i, 5), x = u * W, y = 72 - u * 66 + (hash(i, 6) + hash(i, 7) - 1) * 26; if (y > 0) g.set(x, y, pick(ramp("#2f2d78", "#4c47a0", "#8f86d6"), hash(i, 8) * 2.2)); }
    disc(g, 408, 26, 13, 13, (d, x, y) => d > 0.94 ? hex("#c9b8e8") : pick(ramp("#b8a2d8", "#e6d8f0", "#fff8e8"), 1.7 - (x + y) / 14 - (Math.hypot(x - 3, y + 2) < 4 || Math.hypot(x + 5, y - 5) < 2.6 ? 1 : 0)));
  } else disc(g, 300, 48, 44, 44, (d) => d < 0.38 ? hex("#fffbe4") : null);
  if (!night) for (let y = 0; y < 110; y++) for (let x = 238; x < 364; x++) { const d = Math.hypot(x - 300, y - 48), k = Math.floor((1 - d / 60) * 4 + bayer(x, y)) / 4; if (d > 17 && k > 0) g.set(x, y, hex("#fff0b0"), k * 0.4); }
  const far = night ? [ramp("#352c72", "#4c3d8c", "#8a6cb8"), ramp("#251f5c", "#372e76", "#6a56a8"), ramp("#171544", "#24205a", "#46408a")] : [ramp("#9aa6dc", "#bcbfe6", "#ffe6da"), ramp("#6f82c8", "#92a0d8", "#ffeede"), ramp("#4c5fa8", "#6b7ec0", "#e8e4f0")];
  far.forEach((R, n) => { for (let x = 0; x < W; x++) { // three ranges, sun side lit, snow on the crests
    const ridge = (q: number) => { let h = 0, a = 1, f = 1 / (74 - n * 12); for (let o = 0; o < 4; o++) { h += (1 - Math.abs(noise(q * f, n * 9 + o, 50 + n) * 2 - 1)) * a; a *= 0.48; f *= 2.1; } return 92 + n * 13 - h * (31 - n * 6) + (n === 1 ? 8 : 0); };
    const top = ridge(x);
    for (let y = Math.floor(top); y < 150; y++) { const k = y - top, u = x + k * 0.6, slope = ridge(u + 2) - ridge(u - 2), lit = slope + (noise(x / 3, y / 4, n) - 0.5) * 4 < 0; let c = lit ? R[1]! : R[0]!; if (k < 4 + noise(x / 4, n, 5) * 9 - n * 2 && (lit || k < 3)) c = R[2]!; g.set(x, y, c); }
  } for (let i = 0; i < 9; i++) bank(g, i * 62 + hash(i, n) * 40 - 20, 112 + n * 14 + hash(i, n, 2) * 8, 42 + hash(i, n, 3) * 26, 9 + n * 2, CLOUD[night ? "night" : "day"], n * 20 + i); });
  for (let r = 0; r < 9; r++) for (let i = 0; i < 8; i++) bank(g, i * 72 + (r % 2) * 36 - 14 + hash(i, r) * 26, 154 + r * 17, 46 + r * 3 + hash(i, r, 2) * 22, 13 + r * 1.3, CLOUD[night ? "night" : "day"], 90 + r * 9 + i);
  return g;
}

function plateau(st: Look): Surface {
  const g = new Surface(W, H), edge = tiles(rows, "k", 9, 4), G = TURF[st]!, C = CLIFF[st]!, P = PAVE[st]!;
  // rock face under the southern rim: strata, then ragged teeth that fade into the cloud
  for (let x = 0; x < W; x++) { let rim = -1; for (let y = H - 1; y > 90; y--) if (look(edge, x, y) > 0) { rim = y; break; }
    if (rim < 0) continue; const depth = 26 + noise(x / 9, 2, 7) * 22 + noise(x / 3, 3, 7) * 7;
    for (let k = 0; k < depth; k++) { const c = cell(x, rim + k, 13, 81, 0.7); let v = 3 - k / 13 + (c.id - 0.5) * 1.5 + (c.lit > 0 ? 0.7 : -0.6); if (c.edge < 1.1) v -= 1.6; if (k < 2) v = 5; g.set(x, rim + k, pick(C, v)); } }
  const ringD = (x: number, y: number) => Math.hypot((x - 240) / 96, (y - 186) / 50);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = look(edge, x, y); if (d <= 0) continue;
    const q = fbm(x / 30, y / 22, 1) * 0.7 + fbm(x / 8, y / 6, 2) * 0.3 + clamp(1 - Math.hypot((x - 250) / 230, (y - 190) / 100)) * 0.4;
    g.set(x, y, d < 2 ? C[5]! : d < 4.5 ? C[3]! : pick(G, q * 4.6 + (bayer(x, y) - 0.5) * 0.4));
    const road = Math.abs(x - 240 - Math.sin(y / 14) * 3) < 19 && y > 200, r = ringD(x, y) + (fbm(x / 9, y / 8, 17) - 0.5) * 0.09;
    if (r < 1 || road) paving(g, x, y, P, 17, 9, 2.9);
  }
  // rings of inscription around the chest: dark while asleep, gold once awake
  for (let a = 0; a < Math.PI * 2; a += 0.006) for (const [k, w] of [[0.94, 2], [0.7, 2], [0.42, 2]] as const) for (let j = 0; j < w; j++) g.set(240 + Math.cos(a) * 96 * k, 186 + Math.sin(a) * 50 * k + j, st ? (j ? GOLD[1]! : GOLD[2]!) : P[1]!);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, x = 240 + Math.cos(a) * 96 * 0.82, y = 186 + Math.sin(a) * 50 * 0.82; for (let j = -2; j <= 2; j++) for (let k = -1; k <= 1; k++) if (hash(i * 7 + k, j, 3) > 0.45) g.set(x + k, y + j, st ? GOLD[2]! : P[1]!); }
  const five = Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; return [240 + Math.cos(a) * 66, 186 + Math.sin(a) * 34] as const; });
  five.forEach(([x, y]) => disc(g, Math.round(x), Math.round(y), 5, 3, (d) => d > 0.7 ? P[0]! : st ? GOLD[3]! : P[2]!));
  for (let i = 0; i < 900; i++) { const x = hash(i, 21) * W, y = 100 + hash(i, 22) * 170; if (look(edge, x, y) < 7 || ringD(x, y) < 1.06 || (Math.abs(x - 240) < 24 && y > 200) || fbm(x / 26, y / 24, 23) < 0.47) continue; const h = 3 + hash(i, 24) * 3; for (let j = 0; j < h; j++) g.set(x + j * 0.7, y - j, G[Math.min(5, 1 + j)]!); }
  if (st) for (let p = 0; p < 26; p++) for (let k = 0; k < 6; k++) { const x = Math.round(60 + hash(p, 31) * 360 + (hash(p, k, 32) - 0.5) * 30), y = Math.round(124 + hash(p, 33) * 120 + (hash(p, k, 34) - 0.5) * 14); if (look(edge, x, y) > 8 && ringD(x, y) > 1.1 && !(Math.abs(x - 240) < 26 && y > 200)) flower(g, x, y, PETAL[(p + 2) % 4]!, G); }
  shadow(g, 150, 142, 62, 10, 0.55); shadow(g, 368, 119, 32, 7); shadow(g, 243, 190, 26, 6, 0.55); shadow(g, 348, 214, 12, 4); shadow(g, 135, 190, 15, 5); shadow(g, 424, 190, 14, 5); shadow(g, 135, 238, 13, 4);
  return g;
}

/** The observatory: half a dome, and the brass telescope that still points at the future. */
const observatory = (st: Look): Surface => layer((g) => {
  const C = PAVE[st]!, x0 = 146, by = 141;
  for (let y = 84; y <= by; y++) for (let x = -50; x <= 50; x++) { const broken = x > 22 ? 84 + (x - 22) * 1.4 + noise(x / 4, 3) * 9 : 84; if (y < broken) continue; const k = x / 50, row = Math.floor((y - 84) / 11), px = (x + 50 + (row & 1) * 9) % 18, py = (y - 84) % 11; let v = 3.4 - Math.abs(k + 0.4) * 2.2 + (hash(Math.floor((x + 50 + (row & 1) * 9) / 18), row, 4) - 0.5) * 1.1 + (noise(x / 4, y / 4, 6) - 0.5); if (px === 0 || py === 0) v -= 1.7; if (Math.abs(x) > 48.5) v = 0; g.set(x0 + x, y, noise(x / 6, y / 6, 13) > 0.7 ? pick(TURF[st]!, v) : pick(C, v)); }
  for (let y = 30; y < 86; y++) for (let x = -50; x <= 50; x++) { const d = Math.hypot(x / 50, (y - 86) / 56); if (d > 1) continue; const slit = x > 2 + (86 - y) * 0.1 && x < 22 + (86 - y) * 0.25, gone = x > 14 && y < 74 + noise(x / 5, y / 6, 8) * 12 - (x - 14) * 0.1; if (slit || gone) { if (d < 0.93 && y > 58) g.set(x0 + x, y, hex("#1b1838")); continue; } const rib = Math.abs((x / Math.max(6, Math.sqrt(1 - ((y - 86) / 56) ** 2) * 50)) * 5 % 1) < 0.12; g.set(x0 + x, y, d > 0.97 ? INK : pick(rib ? BRASS : CLIFF[st]!, 3.6 - (x / 50 + 0.4) * 2 - (y - 30) / 40 + (rib ? 0.4 : 0) + (bayer(x + 60, y) - 0.5) * 0.6)); }
  for (let x = -53; x <= 24; x++) for (let j = 0; j < 5; j++) g.set(x0 + x, 82 + j, pick(BRASS, j === 0 ? 5 : j === 4 ? 0.3 : 3 - x / 40));
  // telescope
  const T0 = [150, 90], T1 = [206, 34]; const n = 78;
  for (let i = 0; i <= n; i++) { const k = i / n, w = k < 0.34 ? 6 : k < 0.68 ? 8 : 10, x = T0[0]! + (T1[0]! - T0[0]!) * k, y = T0[1]! + (T1[1]! - T0[1]!) * k; const band = [0, 0.33, 0.67, 0.97].some((q) => Math.abs(k - q) < 0.022); for (let j = -w; j <= w; j += 0.5) g.set(x + j * 0.7, y + j * 0.7, Math.abs(j) > w - 1 ? INK : pick(band ? GOLD : BRASS, band ? 2 - j / w : 2.7 - (j / w) * 2)); }
  disc(g, 208, 32, 8, 8, (d, x, y) => Math.abs(x + y) > 7 ? null : d > 0.9 ? INK : pick(st ? ramp("#3aa9b8", "#8ff0e4", "#ffffff") : ramp("#2a3058", "#48528a", "#8a96c0"), 1 - (x - y) / 7));
  limb(g, [[176, 72, 3], [176, 96, 3], [180, 118, 4]], 5, BRASS); ring(g, 176, 74, 12, 12, 0, 3, BRASS);
  // doorway
  for (let y = 106; y <= by; y++) for (let x = -11; x <= 11; x++) if (y > 117 || Math.hypot(x, y - 117) < 11.5) g.set(x0 - 18 + x, y, Math.abs(x) > 9 || Math.hypot(x, Math.min(0, y - 117)) > 9.6 ? pick(BRASS, 3) : st ? grad(ramp("#7a4a2a", "#e0a53c", "#ffe6a0"), (y - 106) / 40, x + 40, y) : hex("#17142e"));
});

const blossom = (st: Look): Surface => layer((g) => { limb(g, [[366, 118, 7], [358, 98, 5], [372, 78, 4], [394, 62, 2]], 3, BARK); limb(g, [[362, 92, 4], [346, 80, 3], [336, 72, 1.4]], 4, BARK); limb(g, [[364, 116, 5], [380, 119, 2], [388, 120, 1]], 6, BARK); limb(g, [[362, 116, 5], [350, 119, 2], [342, 120, 1]], 7, BARK); leaves(g, 388, 58, 31, 14, BLOSSOM[st]!, 31, 20, 9); leaves(g, 350, 68, 21, 10, BLOSSOM[st]!, 32, 11, 8); leaves(g, 414, 68, 15, 7, BLOSSOM[st]!, 33, 7, 7); });
function chest(open: boolean): Surface {
  return layer((g) => {
    const x = 240, y = 191, WOOD = ramp("#331d22", "#5c3428", "#8a5030", "#b57440", "#dca05a");
    const box = (y0: number, h: number, bow: number) => { for (let j = 0; j < h; j++) { const w = 21 - (bow && j < 4 ? (4 - j) * 1.4 : 0); for (let i = -w; i <= w; i++) { const strap = Math.abs(Math.abs(i) - 13) < 2.4 || Math.abs(i) > w - 2 || j < 2 || j > h - 3; g.set(x + i, y0 + j, Math.abs(i) > w - 0.8 || j === h - 1 ? INK : pick(strap ? BRASS : WOOD, (strap ? 3.2 : 2.6) - i / 17 - j / h * 1.2 + (strap ? 0 : (noise(i / 9, j, 3) - 0.5) * 2) + (j === 0 ? 1.4 : 0))); } } };
    if (open) { box(y - 41, 13, 1); for (let j = 0; j < 9; j++) for (let i = -19; i <= 19; i++) g.set(x + i, y - 28 + j, pick(GOLD, 3.4 - Math.abs(i) / 9 - (8 - j) * 0.12)); box(y - 19, 19, 0); for (let i = 0; i < 22; i++) g.set(x - 16 + hash(i, 1) * 32, y - 22 + hash(i, 2) * 4, GOLD[3]!); }
    else { box(y - 31, 14, 1); box(y - 18, 18, 0); disc(g, x, y - 17, 6, 6, (d, i, j) => d > 0.85 ? INK : d > 0.5 ? pick(BRASS, 4 - (i + j) / 6) : hex("#5fe0cc")); g.set(x - 1, y - 18, hex("#ffffff")); }
  });
}
const post = (): Surface => layer((g) => { const x = 348, y = 213; for (let j = 0; j < 22; j++) for (let i = 0; i < 4; i++) g.set(x - 2 + i, y - j, BARK[i === 0 ? 4 : i === 3 ? 1 : 3]!); for (let j = 0; j < 17; j++) for (let i = -16; i <= 16; i++) if (!((j < 2 || j > 14) && Math.abs(i) > 14)) g.set(x + i, y - 35 + j, pick(BARK, Math.abs(i) === 16 || j === 16 ? 0.5 : j === 0 ? 5 : 3.7 + (noise(i / 6, j, 3) - 0.5) * 1.6)); for (let j = 0; j < 9; j++) for (let i = -8; i <= 8; i++) g.set(x + i, y - 31 + j, j === 0 || j === 8 || Math.abs(i) === 8 || Math.abs(Math.abs(i) - (8 - j * 1.5)) < 0.8 ? hex("#7a3b36") : hex("#fff0d4")); });
const menhir = (st: Look, x: number, y: number, h: number, seed: number): Surface => layer((g) => { for (let j = 0; j < h; j++) { const w = 7 + (j / h) * 4 + noise(j / 5, seed) * 2; for (let i = -w; i <= w; i++) { if (j < 5 && i > w - (5 - j) * 2) continue; g.set(x + i, y - h + j, pick(PAVE[st]!, Math.abs(i) > w - 1 ? 0.2 : (i < -1 ? 3.6 : 1.8) + (noise(i / 3, j / 4, seed) - 0.5) * 1.6)); } } for (let j = 0; j < 4; j++) for (const [i, k] of [[0, 0], [-1, 1], [1, 1], [0, 2]] as const) g.set(x + i - 1, y - h + 10 + j * 6 + k, st ? GOLD[2]! : PAVE[0]![0]!); });

export function summit(): { grounds: Record<string, Surface>; atlas: Atlas } {
  const a = new Atlas();
  for (const st of [0, 1] as const) {
    a.add(`dome@${st}`, observatory(st), 142); a.add(`blossom@${st}`, blossom(st), 119); a.add(`stoneA@${st}`, menhir(st, 62, 116, 38, 2), 116); a.add(`stoneB@${st}`, menhir(st, 420, 116, 31, 3), 116);
    a.add(`rockA@${st}`, layer((g) => rock(g, 132, 183, 12, 9, 91, TURF[st]!, st ? CLIFF[1] : CLIFF[0])), 190); a.add(`rockB@${st}`, layer((g) => rock(g, 420, 183, 12, 9, 92, TURF[st]!, CLIFF[st])), 190); a.add(`rockC@${st}`, layer((g) => rock(g, 132, 231, 11, 8, 93, TURF[st]!, CLIFF[st])), 238);
    for (const [n, x, y] of [["grassA", 76, 160], ["grassB", 400, 152], ["grassC", 376, 238], ["grassD", 92, 214], ["grassE", 196, 118]] as const) a.add(`${n}@${st}`, layer((g) => { g.blit(tuft(TURF[st]!.slice(1), 3, 1), x - 15, y - 22); g.blit(tuft(TURF[st]!.slice(1), 4, 1), x - 5, y - 20); }), y);
  }
  a.add("post", post(), 214); a.add("chest", chest(false), 192); a.add("chest-open!", chest(true), 192);
  for (const t of ["day", "night"] as const) for (let i = 0; i < 3; i++) { const g = new Surface(150, 44); bank(g, 75, 34, 58 - i * 9, 17 - i * 2, CLOUD[t], 200 + i); a.add(`cloud${i}-${t}!`, g); }
  return { grounds: { "summit-sky-day": sky(false), "summit-sky-night": sky(true), "summit-ground-0": plateau(0), "summit-ground-1": plateau(1) }, atlas: a };
}
