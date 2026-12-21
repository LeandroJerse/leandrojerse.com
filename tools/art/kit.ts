/** Shared brushes of the world: every room is painted with these, which is what keeps the five of them one place. */
import { Surface, bayer, clamp, fbm, hash, hex, noise, pick, ramp, type RGB } from "./surface";

export const W = 480;
export const H = 288;
export const T = 24;
export type Look = 0 | 1;

export const DIRT = ramp("#5b3a34", "#7d5140", "#a3714d", "#c4935f", "#dcb479", "#eed29b");
export const BARK = ramp("#24191f", "#3b2729", "#573a31", "#7a543c", "#9f754c", "#c69c65");
export const STONE = ramp("#2b3040", "#454d5c", "#667079", "#8d9791", "#b5bba6", "#dcdcc0");
export const GOLD = ramp("#8a5a22", "#e0a53c", "#ffe08a", "#fff8d8");
export const PETAL = ramp("#f7f1e2", "#f2b84a", "#e0627a", "#8fb8f2");
export const FIRE = ramp("#b8383a", "#ea6a35", "#f9ab3f", "#ffe07a", "#fffbe0");
export const INK = hex("#1c1826");

export type P3 = readonly [number, number, number];
export function spline(p: readonly P3[], n = 40): P3[] {
  const out: P3[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const q = (m: 0 | 1 | 2) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t);
      out.push([q(0), q(1), q(2)]);
    }
  }
  return out;
}
export function shadow(g: Surface, cx: number, cy: number, rx: number, ry: number, k = 0.62): void {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const d = (x / rx) ** 2 + (y / ry) ** 2 + (noise((cx + x) / 4, (cy + y) / 3, 31) - 0.5) * 0.45;
    if (d < 0.95) g.mul(cx + x, cy + y, [k * 0.82, k * 0.96, k * 1.16]);
  }
}

/** Leaf mass: overlapping clumps painted top to bottom, so every lit crown sits on the dark underside of the one above. */
export function leaves(g: Surface, cx: number, cy: number, rx: number, ry: number, r: readonly RGB[], seed: number, n: number, size = 9): void {
  const clumps = Array.from({ length: n }, (_, i) => {
    const a = hash(seed, i, 1) * Math.PI * 2, d = Math.sqrt(hash(seed, i, 2));
    return [cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry, size * (0.72 + hash(seed, i, 3) * 0.6)] as const;
  }).sort((a, b) => a[1] - b[1]);
  clumps.forEach(([x0, y0, r0], i) => {
    const gx = (x0 - cx) / rx, gy = (y0 - cy) / ry;
    for (let y = -r0 - 2; y <= r0 + 2; y++) for (let x = -r0 - 2; x <= r0 + 2; x++) {
      const X = Math.round(x0 + x), Y = Math.round(y0 + y), ang = Math.atan2(y, x);
      const d = Math.hypot(x, y * 1.12) / (r0 * (1 + 0.16 * Math.sin(ang * 5 + i) + 0.13 * Math.sin(ang * 9 + i * 2.3)));
      if (d > 1) continue;
      const row = Math.floor(Y / 3), lx = X + (row & 1) * 2;
      let v = 2.55 - gx * 0.8 - gy * 1.45 + ((-x * 0.55 - y * 0.95) / r0) * 1.75 + (hash(Math.floor(lx / 4), row, seed) - 0.5) * 1.25 + ((lx & 3) === 0 && Y % 3 === 0 ? 0.5 : 0);
      if (d > 0.84 && y > 0) v -= 1.1;
      g.set(X, Y, pick(r, v));
    }
  });
}

/** A tapered branch, root or log along a curve, with bark ridges and optional moss on the lit side. */
export function limb(g: Surface, pts: readonly P3[], seed: number, r: readonly RGB[] = BARK, moss: readonly RGB[] | null = null): void {
  const s = spline(pts);
  s.forEach(([x, y, w], i) => {
    const n = s[Math.min(s.length - 1, i + 1)]!, dx = n[0] - x, dy = n[1] - y, l = Math.hypot(dx, dy) || 1, ox = -dy / l, oy = dx / l;
    for (let k = -w; k <= w; k += 0.5) {
      const X = x + ox * k, Y = y + oy * k;
      let v = 2.6 - ((ox * k * 0.8 + oy * k) / w) * 1.6 + (noise(X / 2.2, Y / 9, seed) - 0.5) * 2.4;
      if (Math.abs(k) > w - 0.8) v = 0.4;
      g.set(X, Y, moss && oy * k + ox * k < -w * 0.25 && noise(X / 5, Y / 4, 77) > 0.5 ? pick(moss, clamp(v, 1, 4)) : pick(r, v));
    }
  });
}

export function rock(g: Surface, cx: number, cy: number, rx: number, ry: number, seed: number, grass: readonly RGB[], stone: readonly RGB[] = STONE): void {
  for (let y = -ry; y <= ry * 0.75; y++) for (let x = -rx; x <= rx; x++) {
    const q = Math.round(Math.atan2(y, x) * 1.6 + hash(seed, 3)) / 1.6, d = Math.hypot(x / rx, y / ry) / (1 + 0.1 * Math.sin(q * 3 + seed));
    if (d > 1) continue;
    let v = (y / ry < -0.25 - (x / rx) * 0.35 ? 4 : x / rx > 0.3 ? 1 : 2.6) + (noise((cx + x) / 3, (cy + y) / 2.4, seed) - 0.5) * 1.6;
    if (d > 0.88 && y >= 0) v = 0.3;
    g.set(cx + x, cy + y, y < -ry * 0.2 && noise((cx + x) / 4, (cy + y) / 3, seed + 5) > 0.52 ? pick(grass, clamp(v, 1, 5)) : pick(stone, v));
  }
  for (let k = -rx; k < rx; k += 2) if (hash(seed, k) > 0.35) { g.set(cx + k, cy + ry * 0.72, grass[2]!); g.set(cx + k, cy + ry * 0.72 - 1, grass[3]!); }
}

export const CAP: Record<string, RGB> = { o: hex("#4a1f2c"), r: hex("#a83a3c"), R: hex("#d8604a"), l: hex("#f29a6c"), w: hex("#fff0d0"), s: hex("#e6cfa8"), d: hex("#a58a72") };
export const MUSHROOM = {
  1: ["..ooo..", ".oRlRo.", "oRwRRro", "orrrrro", ".odsdo.", "..osd..", "..osd.."],
  2: ["...ooooo...", "..oRllRro..", ".oRlwRRRro.", "oRRRRRwRrro", "oRwRRRRRrro", "orrrrrrrrro", ".ooodssdoo.", "...osswd...", "...ossdd...", "...osssd...", "....oooo..."],
};
/** Feet at (x, y). */
export function mushroom(g: Surface, x: number, y: number, s: 1 | 2): void {
  const rows = MUSHROOM[s];
  g.chars(rows, CAP, x - (rows[0]!.length >> 1), y - rows.length + 1);
}

export function flower(g: Surface, x: number, y: number, petal: RGB, grass: readonly RGB[]): void {
  g.set(x, y + 2, grass[1]!); g.set(x, y + 3, grass[1]!); g.set(x + 1, y + 3, grass[2]!);
  g.set(x - 1, y, petal); g.set(x + 1, y, petal); g.set(x, y - 1, petal); g.set(x, y + 1, petal); g.set(x, y, hex("#ffe79a"));
}


/** Distance to a set of trails, roughened: negative on the trail. */
export function trail(paths: readonly (readonly P3[])[], rough = 15, seed = 5, sx = 1.25): Float32Array {
  const f = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let m = 99;
    for (const t of paths) for (let i = 0; i < t.length; i += 2) { const p = t[i]!; m = Math.min(m, Math.hypot(x - p[0], (y - p[1]) * sx) - p[2]); }
    f[y * W + x] = m + (fbm(x / 13, y / 11, seed) - 0.5) * rough + (noise(x / 3, y / 3, seed + 1) - 0.5) * 3.5;
  }
  return f;
}
/** Signed distance to the tiles holding one of `chars`: negative inside. Follows the real collision map, with a natural edge. */
export function tiles(rows: readonly string[], chars: string, rough = 0, seed = 1): Float32Array {
  const f = new Float32Array(W * H), at = (x: number, y: number) => chars.includes(rows[clamp(y, 0, 11)]![clamp(x, 0, 19)]!);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T), inside = at(tx, ty); let m = 40;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (at(tx + i, ty + j) !== inside) {
      const X = (tx + i) * T, Y = (ty + j) * T; m = Math.min(m, Math.hypot(Math.max(X - x, 0, x - X - T + 1), Math.max(Y - y, 0, y - Y - T + 1)));
    }
    f[y * W + x] = (inside ? -m : m) + (rough ? (fbm(x / 14, y / 12, seed) - 0.5) * rough * 2 : 0);
  }
  return f;
}
export const look = (f: Float32Array, x: number, y: number): number => f[clamp(y | 0, 0, H - 1) * W + clamp(x | 0, 0, W - 1)]!;

/** Meadow and worn earth, with grass strokes gathered in drifts. */
export function terrain(g: Surface, G: readonly RGB[], D: readonly RGB[], field: Float32Array, lx = 245, ly = 190): void {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = look(field, x, y), lit = 1 - clamp(Math.hypot((x - lx) / 250, (y - ly) / 140));
    const q = fbm(x / 34, y / 26, 1) * 0.62 + fbm(x / 8, y / 6, 2) * 0.22 + lit * 0.42;
    let c = G[clamp(Math.floor(q * 4.7 + 0.1 + (bayer(x, y) - 0.5) * 0.22), 0, 4)]!;
    if (d < 0) {
      const v = fbm(x / 16, y / 7, 9) * 0.7 + noise(x / 3, y / 2, 10) * 0.25 + clamp(-d / 16) * 0.3;
      c = D[clamp(Math.floor(v * 5.4), 1, 5)]!;
      if (d > -2.2) c = D[1]!; else if (d > -4 && noise(x / 2, y / 2, 3) > 0.4) c = D[2]!;
    } else if (d < 2.4) c = G[0]!;
    else if (d < 4.6 && hash(x, y, 4) > 0.35) c = G[1]!;
    g.set(x, y, c);
  }
  for (let i = 0; i < 1500; i++) {
    const x = hash(i, 1) * W, y = hash(i, 2) * H;
    if (look(field, x, y) < 4 || fbm(x / 30, y / 30, 21) < 0.46) continue;
    const h = (2 + hash(i, 3) * 3) | 0, bright = hash(i, 4) > 0.5;
    for (let k = 0; k < 3; k++) { const l = h - (k === 1 ? 0 : 1); for (let j = 0; j < l; j++) g.set(x + k * 2 + (j > 1 ? k - 1 : 0), y - j, G[j === l - 1 ? (bright ? 5 : 4) : j ? 3 : 1]!); }
  }
  for (let i = 0; i < 260; i++) {
    const x = hash(i, 11) * W, y = hash(i, 12) * H;
    if (look(field, x, y) > -3) continue;
    if (hash(i, 13) < 0.6) { g.set(x, y, D[1]!); g.set(x + 1, y, D[1]!); g.set(x, y - 1, D[5]!); } else for (let k = 0; k < 4; k++) g.set(x + k, y, D[2]!);
  }
}

/** Nearest irregular cell: its id, how far the pixel is from the joint, and which side of the cell it is on. */
export function cell(x: number, y: number, size: number, seed: number, squash = 1.25): { id: number; edge: number; lit: number } {
  const u = x / size, v = (y * squash) / size, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, id = 0, lit = 0;
  for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
    const cx = i + p + 0.15 + hash(i + p, j + q, seed) * 0.7, cy = j + q + 0.15 + hash(i + p, j + q, seed + 1) * 0.7, d = Math.hypot(u - cx, v - cy);
    if (d < a) { b = a; a = d; id = hash(i + p, j + q, seed + 2); lit = cx - u + (cy - v) * 1.3; } else if (d < b) b = d;
  }
  return { id, edge: (b - a) * size, lit };
}
/** Bevelled, irregular paving. */
export function paving(g: Surface, x: number, y: number, R: readonly RGB[], size: number, seed: number, mid = 2.2): void {
  const c = cell(x, y, size, seed);
  let v = mid + (c.id - 0.5) * 1.5 + (noise(x / 5, y / 4, seed + 7) - 0.5) * 1.1 + (bayer(x, y) - 0.5) * 0.35;
  if (c.edge < 1.3) v = 0; else if (c.edge < 3.2) v += c.lit > 0 ? 1.1 : -0.9;
  g.set(x, y, pick(R, v));
}
/** Coursed stone wall with bevelled blocks, chips and stains. */
export function masonry(g: Surface, x0: number, y0: number, w: number, h: number, R: readonly RGB[], seed: number, bw = 26, bh = 12, mid = 2.3): void {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const row = Math.floor(y / bh), off = (row & 1) * (bw / 2) + hash(row, seed) * 7, col = Math.floor((x0 + x + off) / bw), px = (x0 + x + off) - col * bw, py = y - row * bh;
    let v = mid + (hash(col, row, seed) - 0.5) * 1.5 + (noise((x0 + x) / 4, y / 3, seed) - 0.5) * 1.3;
    if (py === 0 || px < 1) v = 0; else if (py === 1 || px < 2) v += 1; else if (py >= bh - 2 || px > bw - 2) v -= 1;
    if (hash(col, row, seed + 3) > 0.86 && noise((x0 + x) / 5, y / 4, seed + 4) > 0.55) v -= 1.6;
    g.set(x0 + x, y0 + y, pick(R, v));
  }
}
/** Turned stone or metal: light from the upper left, reflected light on the far edge. */
export function drum(g: Surface, cx: number, y0: number, y1: number, r0: number, r1: number, R: readonly RGB[], seed: number, flute = 0): void {
  for (let y = y0; y <= y1; y++) { const r = r0 + ((r1 - r0) * (y - y0)) / Math.max(1, y1 - y0);
    for (let x = -Math.floor(r); x <= r; x++) {
      const k = x / r; let v = 3.6 - Math.abs(k + 0.38) * 2.7 + (k > 0.8 ? 0.7 : 0) + (noise((cx + x) / 3, y / 5, seed) - 0.5) * 0.9;
      if (flute && Math.abs(Math.asin(clamp(k, -1, 1)) * flute % 1) < 0.28) v -= 1;
      if (Math.abs(x) > r - 1) v = 0.3;
      g.set(cx + x, y, pick(R, v));
    } }
}
export function disc(g: Surface, cx: number, cy: number, rx: number, ry: number, f: (d: number, x: number, y: number) => RGB | null): void {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = Math.hypot(x / rx, y / ry); if (d <= 1) { const c = f(d, x, y); if (c) g.set(cx + x, cy + y, c); } }
}
/** Elliptic ring, tilted, lit from above. */
export function ring(g: Surface, cx: number, cy: number, rx: number, ry: number, tilt: number, w: number, R: readonly RGB[], from = 0, to = Math.PI * 2): void {
  for (let a = from; a < to; a += 0.012) for (let k = 0; k < w; k++) {
    const x = Math.cos(a) * (rx - k), y = Math.sin(a) * (ry - k * (ry / rx)), X = x * Math.cos(tilt) - y * Math.sin(tilt), Y = x * Math.sin(tilt) + y * Math.cos(tilt);
    g.set(cx + X, cy + Y, pick(R, 2.6 - (Y / Math.max(rx, ry)) * 1.8 - k * 0.9 - (X / rx) * 0.8));
  }
}
/** Jagged fracture line. */
export function crack(g: Surface, x: number, y: number, a: number, len: number, c: RGB, seed: number, glow?: RGB): void {
  let ang = a;
  for (let i = 0; i < len; i++) {
    if (i % 5 === 0) ang = a + (hash(i, seed) - 0.5) * 1.9;
    x += Math.cos(ang); y += Math.sin(ang) * 0.8;
    if (glow) { g.set(x + 1, y, glow, 0.5); g.set(x - 1, y, glow, 0.35); }
    g.set(x, y, c); if (i === Math.floor(len / 2) && len > 14) crack(g, x, y, a + (hash(seed, 9) > 0.5 ? 0.9 : -0.9), len / 2, c, seed + 1, glow);
  }
}
/** Tall grass clump bent by b, in any grass ramp. */
export function tuft(G: readonly RGB[], variant: number, b: number): Surface {
  const g = new Surface(30, 24);
  for (let i = 0; i < 13; i++) {
    const x = 8 + hash(variant, i, 1) * 14, y = 22 - hash(variant, i, 2) * 5, h = 8 + hash(variant, i, 3) * 8;
    for (let j = 0; j < h; j++) g.set(x + b * (j / h) ** 2 * 3.4 + (hash(variant, i, 4) - 0.5) * j * 0.35, y - j, pick(G, Math.floor((j / h) * 5.2)));
  }
  return g;
}
/** Hand-timed flame, six shapes. */
export function flame(f: number, R: readonly RGB[] = FIRE): Surface {
  const g = new Surface(24, 40), h = [20, 23, 21, 25, 22, 19][f]!;
  for (let y = 0; y < h; y++) {
    const w = 6.8 * Math.sin(Math.min(1, (1 - y / h) * 1.35) * (Math.PI / 2)) * (1 - y / (h * 1.32)), sway = Math.sin(y / 3.2 + f * 1.05) * y * 0.13;
    for (let x = -w; x <= w; x++) g.set(12 + x + sway, 34 - y, R[Math.floor(clamp((1 - Math.abs(x) / w) * (1 - y / (h * 1.2)) * 5.4 + (noise(x / 2, y / 3 + f * 2.7, 5) - 0.5), 0, 4))]!);
  }
  return g;
}
export const layer = (paint: (g: Surface) => void): Surface => { const g = new Surface(W, H); paint(g); return g; };
