/** Forja: a colossal furnace built inside a crater. Look 0 runs wild and leaks, look 1 runs in time through golden channels. */
import { ROOMS } from "../../src/lib/world/map";
import { Atlas, Surface, bayer, clamp, fbm, hash, hex, noise, pick, ramp, type RGB } from "./surface";
import { FIRE, GOLD, H, INK, W, cell, disc, drum, flame, layer, limb, look, masonry, paving, ring, rock, shadow, spline, tiles, type Look, type P3 } from "./kit";

const BASALT = ramp("#140f16", "#241b22", "#382a2e", "#50393a", "#6d4c46", "#926656");
const PLATE = ramp("#1a171f", "#2f2a33", "#494049", "#675a5c", "#8b7a74", "#b8a390");
const IRON = ramp("#17161f", "#2a2a36", "#434452", "#62636f", "#8d8c90", "#c4bcae");
const COPPER = ramp("#3a1c1c", "#6e3324", "#a4522d", "#d07b3d", "#eeb062", "#ffe0a0");
const BRASS = ramp("#4a2e18", "#80511f", "#b67d2c", "#e2ad45", "#f8d77c", "#fff3c0");
const LAVA = [ramp("#7a1d1a", "#c2371f", "#f06a26", "#ffb03a", "#ffe98a", "#fffbe0"), ramp("#6a241c", "#a83e22", "#d9682a", "#f29a3c", "#fcd070", "#fff4c0")];
const RED = hex("#ff5a3a"), CYAN = hex("#7ff0e4");
const rows = ROOMS[3].rows;
const FURNACE = { x: 156, y: 120 };

const CHANNELS: readonly (readonly P3[])[] = [
  spline([[156, 126, 2], [156, 140, 2], [200, 152, 2], [276, 154, 2], [276, 168, 2]]), spline([[276, 154, 2], [340, 150, 2], [384, 120, 2], [384, 60, 2]]), spline([[156, 140, 2], [90, 150, 2], [60, 168, 2]]), spline([[276, 192, 2], [330, 202, 2], [372, 200, 2]]),
];
function ground(st: Look): Surface {
  const g = new Surface(W, H), rim = tiles(rows, "#", 7, 3), lava = tiles(rows, "~", 13, 9);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    paving(g, x, y, noise(x / 60, y / 40, 4) > 0.55 ? PLATE : BASALT, 21, 5, 2.1);
    const heat = clamp(1 - Math.hypot((x - 156) / 120, (y - 128) / 60)) + clamp(1 - look(lava, x, y) / 26) * 0.75;
    if (heat > 0) g.mul(x, y, [1 + heat * 0.75, 1 + heat * 0.22, 1 - heat * 0.1]);
    if (look(rim, x, y) < 0 && !(y < 74 && x > 20 && x < 460)) { const c = cell(x, y, 17, 21, 0.9); let v = 1.4 + (c.id - 0.5) * 1.6 + (c.lit > 0 ? 0.8 : -0.6) + (noise(x / 4, y / 4, 6) - 0.5); if (c.edge < 1.2) v = 0; if (look(rim, x, y) > -3) v += 1.4; g.set(x, y, pick(BASALT, v)); }
  }
  // crater wall in courses, with the passage north
  masonry(g, 0, 0, W, 66, ramp("#120d14", "#211820", "#33262c", "#4a363a", "#664a48", "#8a6458"), 4, 30, 15, 2.1);
  for (let x = 0; x < W; x++) { const e = 66 + Math.floor(noise(x / 7, 3, 2) * 4); for (let y = 62; y < e; y++) g.set(x, y, pick(BASALT, y < 64 ? 4 : 1)); for (let y = e; y < e + 10; y++) g.mul(x, y, [0.5, 0.5, 0.6]); }
  for (let y = 0; y < 76; y++) for (let x = 358; x < 410; x++) { const step = Math.floor(y / 9), e = x < 361 || x > 406; g.set(x, y, e ? IRON[1]! : pick(PLATE, (y % 9 === 0 ? 4.6 : y % 9 > 6 ? 0.6 : 2.4) - (6 - step) * 0.25 + (noise(x / 5, y / 2, 5) - 0.5))); }
  // channels cut in the floor
for (const pass of [0, 1, 2]) for (const c of CHANNELS) for (const [x, y] of c) for (let k = -3; k <= 3; k++) for (let j = -3; j <= 3; j++) {
    const r = Math.hypot(k, j); if (r > [3.6, 2.3, 1.1][pass]! || look(lava, x + k, y + j) < 0) continue;
    g.set(x + k, y + j, pass === 0 ? IRON[k + j < -2 ? 3 : 1]! : pass === 1 ? (st ? GOLD[1]! : BASALT[0]!) : st ? GOLD[2]! : BASALT[1]!);
  }
  if (!st) for (let i = 0; i < 9; i++) { let x = 60 + hash(i, 61) * 360, y = 130 + hash(i, 62) * 34, a = hash(i, 63) * 6; for (let k = 0; k < 22; k++) { if (k % 5 === 0) a += (hash(i, k, 64) - 0.5) * 2; x += Math.cos(a); y += Math.sin(a) * 0.7; g.set(x, y + 1, LAVA[0]![1]!); g.set(x, y, LAVA[0]![k % 4 ? 2 : 4]!); } }
  // shore: dark crust, then a hot lip
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = look(lava, x, y); if (d <= 0) g.set(x, y, LAVA[st]![1]!); else if (d < 2) g.set(x, y, LAVA[st]![3]!); else if (d < 6) g.set(x, y, pick(BASALT, 1 + (d < 4 ? 2 : 0) + noise(x / 3, y / 3) * 1.4)); }
  // walkway of riveted grates down to the lake
  for (let y = 210; y < 266; y++) for (let x = 191; x < 289; x++) { const X = x - 191, Y = y - 210; let v = X % 24 < 2 || Y % 14 < 2 ? 4 : (X + Y) % 4 < 2 ? 1 : 2.6; if (X < 3 || X > 94 || Y > 52) v = Y > 53 || X < 1 || X > 96 ? 0 : 4.6; if (X % 24 === 4 && Y % 14 === 4) v = 5; g.set(x, y, pick(IRON, v)); }
  shadow(g, 156, 122, 88, 9, 0.5); shadow(g, 300, 97, 18, 5); shadow(g, 372, 193, 16, 4); shadow(g, 278, 194, 22, 6); shadow(g, 36, 121, 12, 4); shadow(g, 276, 121, 12, 4); shadow(g, 420, 121, 12, 4);
  return g;
}

/** One frame of the lake: cooling plates drifting over bright seams. */
function lake(st: Look, f: number): Surface {
  const f0 = tiles(rows, "~", 13, 9), R = LAVA[st]!;
  return layer((g) => { for (let y = 160; y < H; y++) for (let x = 0; x < W; x++) {
    if (look(f0, x, y) > 0 || (x > 190 && x < 289 && y < 266)) continue;
    // slow currents: thin bright seams where two flows meet, cooling skin between them
    const p = (f / 4) * Math.PI * 2, u = x / 30 + (fbm(x / 34, y / 24, 31) - 0.5) * 2.6 + Math.sin(p) * 0.09, w = y / 13 + (fbm(x / 26, y / 20, 32) - 0.5) * 3 + Math.cos(p) * 0.12;
    const n = fbm(u, w, 33), seam = Math.abs(n - 0.5), d = -look(f0, x, y);
    let v = seam < 0.018 ? 4.7 : seam < 0.045 ? 3.6 : seam < 0.1 ? 2.7 : 1.9; v += (bayer(x, y) - 0.5) * 0.7 - clamp(d / 40) * 0.2;
    const crust = fbm(x / 17 + Math.sin(p) * 0.05, y / 9, 41); if (crust > (st ? 0.6 : 0.66) && d > 6) v = crust > (st ? 0.63 : 0.69) ? 0.2 + noise(x / 4, y / 3, 8) * 0.9 : 3.4;
    if (d < 2.5) v = 4.4; else if (d < 6) v = Math.max(v, 3);
    g.set(x, y, pick(R, v));
  } });
}

function furnace(st: Look): Surface {
  return layer((g) => {
    const { x: cx, y: by } = FURNACE;
    drum(g, cx - 46, 0, 40, 11, 13, IRON, 3); drum(g, cx + 44, 0, 44, 9, 11, IRON, 4);
    for (const [x, y] of [[cx - 46, 14], [cx + 44, 18]] as const) for (let k = -13; k <= 13; k++) for (let j = 0; j < 4; j++) g.set(x + k, y + j, pick(BRASS, 4 - j - k / 9));
    limb(g, [[cx + 66, 72, 5], [cx + 92, 62, 5], [cx + 94, 34, 5], [cx + 94, -4, 5]], 8, COPPER); limb(g, [[cx - 66, 78, 5], [cx - 90, 70, 5], [cx - 92, 40, 5], [cx - 92, -4, 5]], 9, COPPER); limb(g, [[cx + 60, 96, 3], [cx + 84, 100, 3], [cx + 88, 121, 3]], 10, COPPER);
    for (let y = 24; y <= by; y++) { // iron belly
      const hw = y < 60 ? 72 * Math.sqrt(Math.max(0, 1 - ((60 - y) / 38) ** 2)) : 72 + (y - 60) * 0.06;
      for (let x = -hw; x <= hw; x++) { const k = x / Math.max(1, hw); let v = 3.5 - Math.abs(k + 0.35) * 2.5 + (k > 0.86 ? 0.8 : 0) - (y < 60 ? 0 : (y - 60) / 70) + (noise((cx + x) / 5, y / 4, 6) - 0.5) * 0.9; if (Math.abs(x) > hw - 1.5) v = 0; g.set(cx + x, y, pick(IRON, v)); }
    }
    for (const y of [57, 104]) for (let x = -73; x <= 73; x++) for (let j = 0; j < 6; j++) { const rivet = (x + 73) % 12 > 3 && (x + 73) % 12 < 7 && j > 1 && j < 5; g.set(cx + x, y + j, pick(BRASS, (rivet ? 4.6 : 3) - Math.abs(x / 73 + 0.35) * 1.8 - (j === 5 ? 2 : j === 0 ? -1 : 0))); }
    for (let s = -1; s <= 1; s += 2) for (let y = 34; y < 57; y++) { const x = s * 34 * Math.sqrt(1 - ((57 - y) / 40) ** 2) / 0.9; g.set(cx + x, y, IRON[0]!); g.set(cx + x + 1, y, IRON[4]!); }
    const arch = (r: number, f: (x: number, y: number) => RGB) => { for (let y = 66; y <= by; y++) for (let x = -r; x <= r; x++) { const top = y < 66 + r ? Math.hypot(x, y - 66 - r) <= r : true; if (top) g.set(cx + x, y, f(x, y)); } };
    arch(32, (x, y) => pick(BRASS, 3.4 - x / 20 - (y - 66) / 40 + (Math.floor(Math.atan2(y - 98, x) * 4) % 2 ? 0.7 : -0.4))); arch(26, () => INK);
    arch(24, (x, y) => { const h = (y - 66) / 54, v = h * 4.6 - Math.abs(x) / 15 + (noise(x / 4, y / 5, 3) - 0.5) * 2; return pick(st ? [INK, LAVA[1]![0]!, LAVA[1]![1]!, LAVA[1]![2]!, LAVA[1]![3]!] : [LAVA[0]![0]!, LAVA[0]![1]!, LAVA[0]![2]!, LAVA[0]![3]!, LAVA[0]![4]!], v); });
    for (let x = -20; x <= 20; x += 8) for (let y = 76 + Math.abs(x) * 0.5; y < by; y++) { g.set(cx + x, y, IRON[0]!); g.set(cx + x + 1, y, IRON[2]!); }
    // an eye-like dial over the mouth: pressure
    disc(g, cx, 46, 13, 13, (d) => d > 0.86 ? BRASS[1]! : d > 0.7 ? BRASS[4]! : d > 0.62 ? INK : hex("#efe2c4"));
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.8 + i * 0.175); g.set(cx + Math.cos(a) * 7, 46 + Math.sin(a) * 7, i > 5 ? RED : INK); }
    const na = st ? -Math.PI / 2 : 0.35; for (let i = 0; i < 7; i++) g.set(cx + Math.cos(na) * i, 46 + Math.sin(na) * i, st ? hex("#1f7a74") : RED); g.rect(cx - 1, 45, 2, 2, INK);
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 4; i++) { const y = 70 + i * 8, X = cx + s * 50; g.rect(X - 7, y, 14, 4, INK); g.rect(X - 6, y + 1, 12, 2, st ? hex("#e08a34") : (i % 2 ? LAVA[0]![4]! : LAVA[0]![2]!)); }
  });
}

const TEETH = 12;
export function gear(r: number, f: number, R: readonly RGB[]): Surface {
  const s = r * 2 + 9, g = new Surface(s, s), c = r + 4, ph = (f / 6) * ((Math.PI * 2) / TEETH);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const X = x - c, Y = y - c, d = Math.hypot(X, Y), a = Math.atan2(Y, X) - ph, edge = Math.cos(a * TEETH) > -0.1 ? r + 3 : r - 1;
    if (d > edge) continue;
    let v = 2.7 - (X * 0.6 + Y) / r * 1.3 + (noise(x / 3, y / 3, r) - 0.5) * 0.8;
    if (d > edge - 1.3) v = 0; else if (d > r * 0.7 && d < r * 0.76) v = 0.7;
    if (d > r * 0.32 && d < r * 0.68) { const hole = Math.cos(a * 4 + (f / 6) * ((Math.PI * 2) / TEETH) * 4 - (f / 6) * 0) ; if (hole > -0.35) continue; }
    if (d < r * 0.14) v = 0; else if (d < r * 0.26) v += 1;
    g.set(x, y, pick(R, v));
  }
  return g;
}

/** The control altar: a crystal held by three brass rings. */
function altar(st: Look): Surface {
  return layer((g) => {
    const x = 276, y = 192;
    for (let j = 0; j < 7; j++) for (let i = -19 + (j < 3 ? 2 : 0); i <= 19 - (j < 3 ? 2 : 0); i++) g.set(x + i, y - j, pick(PLATE, j === 6 || j === 2 ? 4.4 : Math.abs(i) > 17 ? 0 : 2.4 - i / 16));
    drum(g, x, y - 20, y - 6, 11, 14, IRON, 7); for (let i = -13; i <= 13; i++) for (let j = 0; j < 3; j++) g.set(x + i, y - 22 + j, pick(BRASS, 4.2 - j * 1.3 - i / 11));
    [-6, 0, 6].forEach((k, i) => { g.rect(x + k - 1, y - 15, 3, 5, INK); g.rect(x + k, y - 14, 1, 3, st ? CYAN : i === 1 ? RED : LAVA[0]![3]!); });
    ring(g, x, y - 36, 13, 12, 0, 2, BRASS); ring(g, x, y - 36, 13, 4, 0.5, 2, BRASS, 0, Math.PI);
    const C = st ? ramp("#2a8f8c", "#5fd8cc", "#c8fff4", "#ffffff") : ramp("#8c1f24", "#e0452f", "#ff9a5a", "#fff0c8");
    for (let j = -9; j <= 9; j++) { const w = j < 0 ? (9 + j) * 0.62 : (9 - j) * 0.62; for (let i = -w; i <= w; i++) g.set(x + i, y - 36 + j, pick(C, (i < -1 ? 2.6 : i < 2 ? 1.6 : 0.5) - j / 12)); g.set(x - w, y - 36 + j, INK); g.set(x + w, y - 36 + j, INK); }
    ring(g, x, y - 36, 13, 4, -0.5, 2, BRASS, 0, Math.PI);
  });
}

const anvil = (cx: number, y: number): Surface => layer((g) => {
  for (let j = 0; j < 9; j++) { const w = j > 6 ? 11 : j > 3 ? 7 : 9; for (let i = -w; i <= w; i++) g.set(cx + i, y - j, pick(j < 4 ? [INK, ...COPPER.slice(0, 4)] : IRON, Math.abs(i) >= w ? 0 : 2.6 - i / 6)); }
  for (let j = 0; j < 7; j++) for (let i = -15 + j; i <= 12; i++) g.set(cx + i, y - 9 - 6 + j, pick(IRON, j === 0 ? 5 : j === 6 ? 0.4 : 3 - i / 9));
  g.rect(cx - 3, y - 17, 9, 2, LAVA[0]![3]!); g.rect(cx - 2, y - 17, 6, 1, LAVA[0]![5]!);
});
const brazier = (x: number, y: number): Surface => layer((g) => {
  drum(g, x, y - 13, y, 2.5, 3, IRON, 2); for (let i = -7; i <= 7; i++) g.set(x + i, y, IRON[Math.abs(i) > 5 ? 0 : 2]!);
  for (let j = 0; j < 7; j++) { const w = 9 - Math.max(0, j - 3) * 1.8; for (let i = -w; i <= w; i++) g.set(x + i, y - 20 + j, pick(BRASS, Math.abs(i) > w - 1 ? 0 : j === 0 ? 4.6 : 3 - i / 5 - j * 0.3)); }
});

/** Bronze door with a gear for a lock. */
const door = (): Surface => layer((g) => {
  for (let y = 0; y < 50; y++) for (let x = 0; x < 48; x++) { const half = x < 24 ? x : 47 - x; let v = 2.6 - (half < 2 ? 2.4 : 0) + (y % 16 < 3 ? 1.3 : 0) - (y % 16 === 3 ? 1.6 : 0) + (noise(x / 4, y / 6, 4) - 0.5) - y / 60; if (x === 23 || x === 24 || y > 47) v = 0; if (y % 16 === 1 && x % 8 === 4) v = 5; g.set(360 + x, y, pick(COPPER, v)); }
  const w = gear(13, 0, BRASS); g.blit(w, 384 - 17, 26 - 17); disc(g, 384, 26, 5, 5, (d) => d > 0.7 ? INK : RED);
});

export function forge(): { grounds: Record<string, Surface>; atlas: Atlas } {
  const a = new Atlas();
  for (const st of [0, 1] as const) { a.add(`furnace@${st}`, furnace(st), 121); a.add(`altar@${st}`, altar(st), 191); for (let f = 0; f < 4; f++) a.add(`lake${f}@${st}!`, lake(st, f)); }
  a.add("anvilA", anvil(300, 95), 95); a.add("anvilB", anvil(372, 191), 191);
  ([[36, 119], [276, 119], [420, 119]] as const).forEach(([x, y], i) => a.add(`brazier${i}`, brazier(x, y), y));
  a.add("gate", door(), 50);
  a.add("hammer!", (() => { const g = new Surface(26, 74); drum(g, 13, 0, 58, 3, 3, IRON, 4); for (let y = 0; y < 16; y++) for (let x = 0; x < 26; x++) g.set(x, 56 + y, pick(y < 4 ? BRASS : IRON, x < 1 || x > 24 || y > 14 ? 0 : 3.6 - x / 10 - (y === 4 ? 2 : 0))); return g; })(), 0, true);
  for (let f = 0; f < 6; f++) { a.add(`gearA${f}!`, gear(24, f, BRASS), 0, true); a.add(`gearB${f}!`, gear(15, f, COPPER), 0, true); a.add(`gearC${f}!`, gear(19, f, IRON), 0, true); a.add(`fire${f}!`, flame(f, FIRE), 0, true); }
  a.add("over", layer((g) => {
    for (const [x, n] of [[20, 9], [258, 5], [452, 8], [342, 4]] as const) { for (let i = 0; i < n; i++) ring(g, x + (i % 2 ? 0 : 0), i * 8 + 3, i % 2 ? 1.6 : 3.4, 5, 0, 1.4, IRON); limb(g, [[x, n * 8, 1.6], [x + 4, n * 8 + 6, 1.6], [x - 2, n * 8 + 9, 1.2]], x, IRON); }
    rock(g, -2, 284, 34, 20, 71, BASALT, BASALT); rock(g, 482, 284, 36, 22, 72, BASALT, BASALT); rock(g, 118, 292, 40, 12, 73, BASALT, BASALT); rock(g, 356, 292, 44, 13, 74, BASALT, BASALT);
    limb(g, [[-6, 212, 5], [10, 214, 5], [14, 236, 5], [12, 292, 5]], 75, COPPER); 
  }), 999);
  return { grounds: { "forge-ground-0": ground(0), "forge-ground-1": ground(1) }, atlas: a };
}
