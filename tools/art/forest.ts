/** Bosque do Ruído: an old wood whose picture is breaking up around a cracked standing stone. Look 0 corrupted, look 1 healed. */
import { Atlas, Surface, clamp, fbm, hash, hex, noise, pick, ramp, type RGB } from "./surface";
import { BARK, H, INK, STONE, W, crack, flower, layer, leaves, limb, look, mushroom, rock, shadow, spline, terrain, trail, tuft, PETAL, type Look } from "./kit";

const GRASS = [ramp("#1b1c3c", "#252c50", "#2b4358", "#33605e", "#4c7c69", "#86a583"), ramp("#12424a", "#1a5a50", "#287a55", "#48995a", "#79ba5c", "#bfdd74")];
const DIRT = [ramp("#2e2338", "#45344a", "#5e4a58", "#7a6468", "#97807c", "#b8a294"), ramp("#4a3436", "#6a4c42", "#8c6850", "#ac8663", "#c9a77c", "#e2c99c")];
const LEAF_A = [ramp("#130f2a", "#22183f", "#382558", "#523573", "#75498c", "#a067a4", "#d596bb"), ramp("#0c2a35", "#124047", "#1b5d50", "#2c7f58", "#4fa35d", "#8cc667", "#d3ea90")];
const LEAF_B = [ramp("#0f1730", "#182745", "#213c58", "#2d5566", "#437370", "#69947f", "#a0b894"), ramp("#0d2f3a", "#154a4c", "#1f6853", "#35885a", "#5eab60", "#98cb6d", "#dcee9a")];
const DARK = [ramp("#0a0d22", "#0e142c", "#141d38", "#1c2b46", "#273c53", "#385362", "#527074"), ramp("#08222b", "#0c3034", "#12433d", "#1a5a45", "#29754b", "#46934f", "#7cb45a")];
const WATER = [ramp("#170f30", "#231a4a", "#332a68", "#4a3f86", "#8a5fb0"), ramp("#10394f", "#17566b", "#23798a", "#43a3a5", "#a6e6d4")];
const OLD = [ramp("#1a1424", "#2b2134", "#403146", "#594656", "#776068", "#9b8380"), BARK] as const;
const MAG = hex("#ff5cc0"), CYAN = hex("#6ff0ec");

export const CREEK = spline([[290, 40, 19], [290, 100, 19], [286, 146, 18], [266, 182, 19], [243, 216, 20], [239, 300, 20]]);
const PATHS = [spline([[-10, 156, 13], [70, 160, 12], [150, 150, 12], [220, 158, 12], [270, 157, 12]]), spline([[306, 157, 12], [370, 164, 12], [430, 156, 13], [494, 156, 13]]), spline([[150, 150, 11], [146, 130, 12], [144, 118, 13]])];
const TREES = [[52, 118, 1.15], [215, 96, 0.95], [343, 94, 0.95], [441, 112, 1.1], [14, 262, 1], [462, 252, 1.05]] as const;

function ground(st: Look): Surface {
  const g = new Surface(W, H), G = GRASS[st]!, R = WATER[st]!, path = trail(PATHS), creek = trail([CREEK], 9, 44, 1);
  terrain(g, G, DIRT[st]!, path, 200, 190);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // creek with a lit lip and a dark cut bank
    const d = look(creek, x, y); if (d > 5) continue;
    if (d > 2.5) { if (hash(x, y, 3) > 0.35) g.set(x, y, G[0]!); continue; }
    if (d > 0) { g.set(x, y, d > 1 ? DIRT[st]![3]! : DIRT[st]![0]!); continue; }
    let v = 1.2 + clamp(-d / 16) * 1.3 + (noise(x / 9, y / 2.6, 12) - 0.5) * 2.4; if (d > -3) v = 0.3;
    g.set(x, y, pick(R, v)); if (st === 0 && noise(x / 6, y / 5, 15) > 0.8) g.set(x, y, hash(x, y) > 0.5 ? hex("#8a2f86") : hex("#5a2470"));
  }
  if (st) for (let i = 0; i < 12; i++) { const p = CREEK[20 + i * 16]; if (p) for (let k = -3; k < 4; k++) for (let j = -1; j < 2; j++) if (Math.hypot(k / 3.4, j / 1.6) < 1) g.set(p[0] + (hash(i, 1) - 0.5) * 24 + k, p[1] + j, G[k < 0 ? 4 : 3]!); }
  for (let i = 0; i < 11; i++) { // bridge boards; the sick wood lost some
    const x = 256 + i * 6, lost = st === 0 && (i === 3 || i === 7), top = 142 + Math.round(hash(i, 5) * 3), h = lost ? 11 : 28;
    for (let y = -1; y < h + 1; y++) for (let k = 0; k < 6; k++) g.set(x + k, top + y, k === 5 || y < 0 || y >= h ? INK : pick(OLD[st]!, 3 - (k > 3 ? 1 : 0) + (noise(k, y / 6, i) - 0.5) * 2));
    if (lost) for (let k = 0; k < 5; k++) for (let y = 0; y < 5 - (k % 3); y++) g.set(x + k, top + 28 - y, OLD[st]![2]!);
  }
  const deep = st ? ramp("#0b2832", "#10373c", "#174a43") : ramp("#0b0c22", "#121430", "#1a1f40");
  for (let y = 0; y < 100; y++) for (let x = 0; x < W; x++) {
    const e = 62 + fbm(x / 38, 4, 61) * 26 - 36 * Math.exp(-(((x - 144) / 60) ** 2)) - 26 * Math.exp(-(((x - 290) / 34) ** 2));
    if (y < e) g.set(x, y, deep[Math.min(2, Math.floor(fbm(x / 13, y / 11, 62) * 3))]!); else if (y < e + 9) g.mul(x, y, [0.55, 0.62, 0.8]);
  }
  const far = OLD[st]!.map((c) => [c[0] * 0.55, c[1] * 0.62, c[2] * 0.85] as const);
  for (let i = 0; i < 15; i++) { const x = 8 + i * 33 + hash(i, 71) * 12, b = (hash(i, 75) - 0.5) * 18; if (Math.abs(x - 290) > 20) limb(g, [[x + b, 6, 3], [x - b, 34, 3.4], [x, 62 + hash(i, 72) * 10, 5]], i, far); }
  for (let i = 0; i < 13; i++) { const x = 6 + i * 39 + hash(i, 73) * 10; leaves(g, x, 10 + hash(i, 74) * 12, 30, 15, i % 3 ? LEAF_B[st]! : LEAF_A[st]!, 120 + i, 17); }
  for (const [x, y, s] of TREES) shadow(g, x + 6, y, Math.round(30 * s), Math.round(9 * s));
  shadow(g, 148, 120, 30, 8, 0.55); shadow(g, 86, 212, 16, 5); shadow(g, 424, 212, 16, 5);
  if (st) for (let p = 0; p < 34; p++) { const cx = hash(p, 81) * W, cy = 112 + hash(p, 82) * 160; for (let k = 0; k < 6; k++) { const x = cx + (hash(p, k, 83) - 0.5) * 30, y = cy + (hash(p, k, 84) - 0.5) * 16; if (look(path, x, y) > 5 && look(creek, x, y) > 7) flower(g, Math.round(x), Math.round(y), PETAL[(p * 3) % 4]!, G); } }
  else for (let i = 0; i < 13; i++) { const x = 30 + hash(i, 91) * 420, y = 116 + hash(i, 92) * 150; if (look(creek, x, y) > 14) crack(g, x, y, hash(i, 93) * 6, 12 + hash(i, 94) * 20, i % 3 ? MAG : CYAN, 95 + i, i % 3 ? hex("#7a2a86") : hex("#2a6a86")); }
  // fallen blocks of a lost gate
  rock(g, 334, 130, 8, 5, 21, G); rock(g, 118, 236, 6, 4, 22, G);
  return g;
}

function twisted(st: Look, [x, y, s]: (typeof TREES)[number], seed: number): Surface {
  return layer((g) => {
    const b = seed % 2 ? 1 : -1, B = OLD[st]!, L = seed % 3 ? LEAF_A[st]! : LEAF_B[st]!;
    for (const [dx, dy, w] of [[-22, 2, 1], [-12, 4, 1.2], [14, 4, 1.2], [25, 1, 1]] as const) limb(g, [[x, y - 9 * s, 5 * s], [x + dx * 0.55 * s, y - 3, 3 * s], [x + dx * s, y + dy, w]], seed + dx, B);
    limb(g, [[x + b * 8 * s, y - 70 * s, 3 * s], [x - b * 7 * s, y - 50 * s, 5 * s], [x + b * 7 * s, y - 26 * s, 6 * s], [x, y - 3, 9 * s]], seed, B, st ? GRASS[1]! : null);
    limb(g, [[x - b * 4 * s, y - 46 * s, 4 * s], [x - b * 20 * s, y - 56 * s, 3 * s], [x - b * 31 * s, y - 52 * s, 1.2]], seed + 1, B);
    limb(g, [[x + b * 5 * s, y - 34 * s, 4 * s], [x + b * 20 * s, y - 44 * s, 2.6 * s], [x + b * 33 * s, y - 60 * s, 1.2]], seed + 2, B);
    disk(g, x + b * 4 * s, y - 27 * s, 3, 4, st ? hex("#2a1a1c") : hex("#ff5cc0"), st ? hex("#1c1016") : hex("#4a1740"));
    leaves(g, x + b * 4 * s, y - 76 * s, 24 * s, 13 * s, L, seed + 300, Math.round(15 * s), 9 * s);
    leaves(g, x - b * 30 * s, y - 58 * s, 15 * s, 8 * s, L, seed + 301, 8, 7.5 * s);
    leaves(g, x + b * 33 * s, y - 64 * s, 15 * s, 9 * s, L, seed + 302, 8, 7.5 * s);
    for (let i = 0; i < 10; i++) { const X = x + (hash(seed, i, 5) - 0.5) * 84 * s, Y = y - (62 + hash(seed, i, 8) * 8) * s, n = 9 + hash(seed, i, 6) * 17; for (let k = 0; k < n; k++) if (g.alpha(X, Y - 2) > 0) { const sx = X + Math.sin(k / 4 + i) * 1.3; g.set(sx, Y + k, pick(L, 3 - k / n * 2)); if (k % 3 === 1) g.set(sx + (k % 2 ? 1 : -1), Y + k, L[3]!); } }
  });
}
function disk(g: Surface, cx: number, cy: number, rx: number, ry: number, c: RGB, e: RGB): void { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = Math.hypot(x / rx, y / ry); if (d <= 1) g.set(cx + x, cy + y, d > 0.65 ? e : c); } }

/** The Stone of Noise: whole slices of it have slipped out of the picture. */
function monolith(st: Look): Surface {
  return layer((g) => {
    const S = st ? STONE : ramp("#1f1c34", "#343054", "#4d4872", "#6d678f", "#9690ad", "#c9c2d2");
    for (let y = 0; y < 78; y++) {
      const top = 46 + 0, half = 12 + (y / 78) * 9 + (noise(y / 6, 1, 7) - 0.5) * 3, band = Math.floor(y / 6), slip = st === 0 && hash(band, 17) > 0.6 ? (hash(band, 18) > 0.5 ? 4 : -4) : 0;
      for (let x = -half; x <= half; x++) {
        if (y < 9 && x < -half + (9 - y) * 2.1) continue;
        const X = 144 + x + slip, ridge = -3 + Math.sin(y / 13) * 3; let v = (x < ridge ? 3.3 : 1.7) + (noise(x / 4, y / 5, 9) - 0.5) * 1.7 - y / 90;
        if (Math.abs(x) > half - 1.2) v = 0; else if (Math.abs(x - ridge) < 1) v += 1.2;
        g.set(X, top + y, st && y > 4 && noise(x / 5, y / 6, 19) > 0.62 && x < 6 ? pick(GRASS[1]!, clamp(v, 1, 4)) : pick(S, v));
      }
      if (slip) for (let k = 0; k < 4; k++) { g.set(144 - slip + (slip > 0 ? -half - k + 3 : half + k - 3), top + y, slip > 0 ? MAG : CYAN, 0.85 - k * 0.18); }
    }
    const rune = st ? CYAN : MAG, rows = ["..x..", ".x.x.", "x.x.x", ".x.x.", "..x..", ".....", "xxxxx", "x...x", "x.x.x", "x...x", "xxxxx", ".....", ".x.x.", "x.x.x", ".x.x."];
    rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === "x") { const slip = st === 0 && j % 4 === 2 ? 3 : 0; g.rect(138 + i * 2 + slip, 66 + j * 2, 2, 2, st ? (j + i) % 3 ? rune : hex("#e6fffb") : (j * 3 + i) % 4 ? rune : hex("#ffd0ee")); } }));
    if (!st) { crack(g, 150, 48, 1.7, 64, MAG, 3, hex("#5a1d5c")); crack(g, 133, 80, 1.3, 30, CYAN, 8); }
    for (let i = 0; i < 16; i++) for (let j = 0; j < 3 + hash(i, 6) * 4; j++) g.set(122 + i * 3, 126 - j, pick(GRASS[st]!, 1 + j));
  });
}

/** Thorns that hold the way east; and the small bramble on the bridge. */
function thorns(w: number, h: number, seed: number, n: number): Surface {
  const g = new Surface(w, h), V = ramp("#140c22", "#2c1740", "#4b2560", "#743a80", "#a85ca0");
  for (let i = 0; i < n; i++) {
    const x = 6 + hash(seed, i) * (w - 12), a = (hash(seed, i, 2) - 0.5) * (w < 44 ? 12 : 26), top = 4 + hash(seed, i, 3) * h * 0.35;
    limb(g, [[x, h - 3, 2.6], [x + a, h * 0.62, 2.2], [x - a * 0.7, h * 0.36, 1.7], [clamp(x + a * 0.6, 3, w - 3), top, 0.8]], seed + i, V);
  }
  for (let i = 0; i < n * 7; i++) { const x = 3 + hash(seed, i, 7) * (w - 6), y = 5 + hash(seed, i, 8) * (h - 10); if (g.alpha(x, y) && !g.alpha(x + 2, y)) { g.set(x + 1, y, V[3]!); g.set(x + 2, y - 1, V[4]!); g.set(x + 3, y - 2, MAG); } else if (g.alpha(x, y) && !g.alpha(x - 2, y)) { g.set(x - 1, y, V[3]!); g.set(x - 2, y - 1, V[4]!); g.set(x - 3, y - 2, MAG); } }
  return g;
}

function pillar(st: Look, x: number, y: number, h: number, seed: number): Surface {
  return layer((g) => {
    for (let j = 0; j < h; j++) for (let i = -8; i <= 8; i++) { if (j < 7 && noise(i / 3, seed, 3) * 12 > j + 3) continue; const row = Math.floor(j / 11); let v = 3 - i / 5 + (hash(row, seed) - 0.5) + (noise((x + i) / 3, j / 4, seed) - 0.5) * 1.5; if (j % 11 === 0 || Math.abs(i) === 8) v = 0.3; else if (j % 11 === 1) v += 1; g.set(x + i, y - h + j, noise(i / 4, j / 5, seed + 2) > 0.66 ? pick(GRASS[st]!, clamp(v, 1, 4)) : pick(STONE, v)); }
    for (let i = -11; i <= 11; i++) for (let j = 0; j < 5; j++) g.set(x + i, y - 4 + j, pick(STONE, Math.abs(i) === 11 || j === 4 ? 0 : 3 - j * 0.6 - i / 8));
  });
}

/** Mushrooms that give their own light. */
function lamp(st: Look, x: number, y: number, seed: number): Surface {
  return layer((g) => {
    const c = st ? ramp("#1b6a70", "#35a9a2", "#8ff0dc", "#f0fff8") : ramp("#5a1d6a", "#a13aa0", "#f07ad0", "#ffe3f6");
    for (let i = 0; i < 4; i++) {
      const X = x + (i - 1.5) * 8 + hash(seed, i) * 3, Y = y - hash(seed, i, 2) * 4, h = 7 + hash(seed, i, 3) * 9, w = 3 + hash(seed, i, 4) * 3;
      for (let j = 0; j < h; j++) { g.set(X, Y - j, hex("#cfd8d0")); g.set(X + 1, Y - j, hex("#8a96a0")); }
      for (let j = 0; j <= w; j++) for (let k = -w; k <= w; k++) if (Math.hypot(k / w, j / w) <= 1) g.set(X + k, Y - h - j + 1, j === 0 ? c[0]! : c[clamp(Math.round(1 + j / 2 - k / 5), 1, 3)]!);
    }
  });
}

export function forest(): { grounds: Record<string, Surface>; atlas: Atlas } {
  const a = new Atlas();
  for (const st of [0, 1] as const) {
    TREES.forEach((t, i) => a.add(`tree${i}@${st}`, twisted(st, t, 11 + i), t[1] + 3));
    a.add(`stone@${st}`, monolith(st), 124); a.add(`pillarA@${st}`, pillar(st, 462, 142, 46, 3), 141); a.add(`pillarB@${st}`, pillar(st, 456, 186, 27, 5), 185);
    a.add(`rockA@${st}`, layer((g) => rock(g, 84, 205, 12, 8, 31, GRASS[st]!)), 212); a.add(`rockB@${st}`, layer((g) => rock(g, 420, 205, 12, 8, 32, GRASS[st]!)), 212);
    ([[196, 118], [66, 246], [334, 226], [400, 106], [176, 262]] as const).forEach(([x, y], i) => a.add(`lamp${i}@${st}`, lamp(st, x, y, i), y));
    a.add(`log@${st}`, layer((g) => { limb(g, [[96, 262, 6], [128, 264, 7], [166, 258, 6]], 51, OLD[st]!, GRASS[st]!); mushroom(g, 118, 257, 1); mushroom(g, 128, 257, 2); }), 270);
    for (let v = 0; v < 3; v++) for (let b = -2; b <= 2; b++) a.add(`tuft${v}@${st}-${b + 2}`, tuft(GRASS[st]!, v + 21, b), 0, true);
    a.add(`over@${st}`, layer((g) => { const r = DARK[st]!; for (const [x, y, rx, ry, seed, n, s] of [[-8, 288, 60, 18, 401, 20, 12], [488, 290, 60, 20, 402, 20, 12], [130, 302, 70, 9, 403, 16, 9], [350, 302, 80, 9, 404, 18, 9], [-10, 14, 46, 32, 405, 18, 12], [492, 12, 44, 32, 406, 18, 12]] as const) leaves(g, x, y, rx, ry, r, seed, n, s); }), 999);
  }
  a.add("bush@0", thorns(40, 36, 9, 11), 0, true); a.add("bush@1", (() => { const g = new Surface(40, 36); leaves(g, 20, 20, 13, 9, LEAF_A[1]!, 9, 10, 7); return g; })(), 0, true);
  a.add("gate", (() => { const g = new Surface(W, H); g.blit(thorns(46, 74, 14, 15), 433, 104); return g; })(), 176);
  return { grounds: { "forest-ground-0": ground(0), "forest-ground-1": ground(1) }, atlas: a };
}
