import { Atlas, Surface, bayer, hash, hex, noise, pick, ramp, type RGB } from "./surface";
import { BARK, GOLD, INK, disc, layer, limb, ring } from "./kit";

/** The Archivist: a clockwork owl of teal plumage and brass, and the hollow stump it keeps as a library. */
const BR = ramp("#3a2218", "#6e4224", "#a56a30", "#d79a45", "#f4cc78", "#fff1c0"), FE = ramp("#1d2c44", "#2c4a63", "#3f7080", "#63989a", "#a0c8b4", "#e2efd2"), CR = ramp("#1a6a78", "#33b5b4", "#8ff0e0", "#f2fffa");
export const POSES = ["repouso", "piscada", "consulta", "evidencia", "duvida"] as const;
type Pose = (typeof POSES)[number];
export function owl(p: Pose): Surface {
  const g = new Surface(64, 76), cx = 32, tilt = p === "duvida" ? 3 : 0, read = p === "consulta", open = p === "evidencia";
  // folded or open wings: overlapping feather plates
  for (const s of [-1, 1]) for (let r = 0; r < 5; r++) for (let k = 0; k < 4 - (r >> 1); k++) { const a = open ? -0.5 + r * 0.32 : 1.25 + r * 0.05, d = open ? 12 + k * 4.4 : 9 + r * 3.4, X = cx + s * (open ? 8 + Math.cos(a) * d : 13 + k * 1.6 - r * 0.8), Y = open ? 40 + Math.sin(a) * d : 34 + r * 5 + k * 1.4; for (let y = -4; y <= 4; y++) for (let x = -3; x <= 3; x++) if ((x / 3.2) ** 2 + (y / 4.4) ** 2 <= 1) g.set(X + x, Y + y, (x / 3.2) ** 2 + (y / 4.4) ** 2 > 0.68 ? FE[0]! : pick(FE, 3.4 - (x * s + y) / 3.4 - r * 0.25)); }
  // body: brass shell with a glass heart
  for (let y = 26; y < 64; y++) { const w = 14 * Math.sqrt(Math.max(0, 1 - ((y - 45) / 20) ** 2)); for (let x = -w; x <= w; x++) { const e = Math.abs(x) > w - 1; let v = 3.6 - (x / 14) * 1.7 - (y - 36) / 18 + (noise(x / 4, y / 4, 3) - 0.5) * 0.7; const scale = (Math.floor((y - 26) / 5) % 2 ? x + 3 : x) % 6; if (y > 34 && (y - 26) % 5 === 4 - Math.min(2, Math.abs(Math.round(scale)) % 3)) v -= 1.2; g.set(cx + x, y, e ? INK : pick(BR, v)); } }
  disc(g, cx, 47, 7, 7, (d, x, y) => d > 0.9 ? INK : d > 0.72 ? pick(BR, 4 - (x + y) / 6) : pick(open ? [CR[1]!, CR[2]!, CR[3]!, CR[3]!] : CR, 1.4 - (x + y) / 5 + (bayer(x + 9, y + 9) - 0.5)));
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + (read ? 0.4 : 0); g.rect(cx + Math.round(Math.cos(a) * 4), 47 + Math.round(Math.sin(a) * 4), 1, 1, INK); }
  // head
  const hy = 22 + (read ? 3 : 0), hx = cx + tilt;
  for (let y = -13; y <= 11; y++) { const w = 17 * Math.sqrt(Math.max(0, 1 - (y / 13.5) ** 2)); for (let x = -w; x <= w; x++) g.set(hx + x, hy + y + Math.round((x * tilt) / 16), Math.abs(x) > w - 1 ? INK : pick(FE, 3.2 - x / 11 - y / 9 + (hash(Math.floor((x + 40) / 3), Math.floor((y + 40 + (Math.floor((x + 40) / 3) % 2) * 2) / 4), 4) - 0.5) * 1.6)); }
  for (const s of [-1, 1]) limb(g, [[hx + s * 9, hy - 9 + s * tilt * 0.5, 4], [hx + s * 14, hy - 15 + s * tilt * 0.6, 2.4], [hx + s * 16, hy - 20 + s * tilt * 0.6, 0.8]], 5, FE);
  limb(g, [[hx - 8, hy - 9, 1.6], [hx, hy - 6, 2], [hx + 8, hy - 9 + tilt * 0.4, 1.6]], 3, BR);
  for (const s of [-1, 1]) { const ex = hx + s * 7, ey = hy + 1 + Math.round((s * 7 * tilt) / 16), r = p === "duvida" && s > 0 ? 6 : 7;
    disc(g, ex, ey, r, r, (d, x, y) => d > 0.92 ? INK : d > 0.66 ? pick(BR, 4 - (x + y) / 5) : p === "piscada" ? (y === 1 ? INK : BR[2]!) : d > 0.58 ? INK : pick(open ? GOLD : CR, 2.4 - d * 2.4 - y / 7));
    if (p !== "piscada") { const lx = 0, ly = read ? 2 : 0; g.rect(ex - 1 + lx, ey - 1 + ly, 3, 3, INK); g.set(ex - 1 + lx, ey - 1 + ly, [255, 255, 255]); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05; g.set(ex + Math.cos(a) * r * 0.82, ey + Math.sin(a) * r * 0.82, BR[1]!); } }
  for (let j = 0; j < 6; j++) for (let i = -2 + (j >> 1); i <= 2 - (j >> 1); i++) g.set(hx + i, hy + 5 + j, j === 0 ? BR[5]! : pick(GOLD, 2.4 - i / 2 - j / 4));
  // the ledger
  const by = read ? 57 : 63, half = read || open ? 17 : 11;
  if (read || open) { for (const s of [-1, 1]) for (let x = 0; x < half; x++) for (let y = 0; y < 11; y++) { const Y = by - 3 + y + Math.round(Math.abs(x - 8) / 5) - 1; g.set(cx + s * x, Y, y === 10 || x === half - 1 ? hex("#7a2338") : y === 9 ? BR[3]! : x === 0 ? BR[2]! : (y % 3 === 1 && x > 2 && x < half - 4 && hash(x, y, s) > 0.25) ? (open && s > 0 && y === 4 ? GOLD[2]! : hex("#a58a70")) : hex(s < 0 ? "#efe0c0" : "#fff4d8")); } if (open) for (let i = 0; i < 16; i++) { const a = -Math.PI * hash(i, 1), d = 8 + hash(i, 2) * 16; g.set(cx + Math.cos(a) * d * 1.2, by - 4 + Math.sin(a) * d, i % 3 ? GOLD[2]! : GOLD[3]!); } }
  else for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) g.rect(cx + s * 6 + i, 63, 1, 3, i % 2 ? BR[1]! : BR[4]!);
  // wind-up key
  if (!open) { ring(g, cx + 21, 45, 3, 3, 0, 1.4, BR); g.rect(cx + 14, 45, 4, 1, BR[3]!); }
  return g;
}
const COV = [ramp("#3a1828", "#7a2338", "#b04a4a", "#e08a6a"), ramp("#152a4a", "#274c80", "#4a80b4", "#9cc4dc"), ramp("#1c3a30", "#2f6a4c", "#5aa068", "#a8d08a"), ramp("#4a2e18", "#9a6428", "#d09a40", "#f4d488")];
/** Where the 120px wide stump sits in the Clareira; its ground line is y = 143. */
const AT = { x: 324, y: 54 };
function stump(): Surface {
  const g = new Surface(120, 90);
  for (let y = 40; y < 89; y++) { const w = 38 + (y > 73 ? (y - 73) * 0.9 : 0) + noise(y / 8, 2) * 4; for (let x = -w; x <= w; x++) { let v = 3 - x / 24 + Math.sin(x / 3 + noise(y / 12, x / 9, 3) * 5) * 0.8; if (Math.abs(x) > w - 1.4) v = 0; g.set(60 + x, y, pick(BARK, v)); } }
  for (let x = -39; x <= 39; x++) for (let y = -7; y <= 7; y++) { const d = Math.hypot(x / 39, y / 7); if (d <= 1) g.set(60 + x, 41 + y, d > 0.93 ? INK : pick(BARK, 3.6 + Math.sin(d * 22) * 0.9)); }
  for (let y = 52; y < 83; y++) for (let x = -27; x <= 27; x++) if (y > 66 || Math.hypot(x / 27, (y - 66) / 14) < 1) g.set(60 + x, y, Math.abs(x) > 25 ? pick(BR, 3) : INK);
  for (const [y0, n] of [[66, 0], [81, 1]] as const) { let x = -23; for (let k = 0; x < 20; k++) { const w = 3 + Math.floor(hash(k, n) * 3), h = 8 + Math.floor(hash(k, n, 2) * 4), R = COV[Math.floor(hash(k, n, 3) * 4)]!; if (hash(k, n, 4) > 0.16) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.set(60 + x + i, y0 - 1 - j, i === w - 1 ? R[0]! : j === h - 3 || j === 2 ? GOLD[1]! : pick(R as RGB[], 2.2 - i)); x += w; } for (let i = -25; i <= 25; i++) { g.set(60 + i, y0, BARK[4]!); g.set(60 + i, y0 + 1, BARK[1]!); } }
  for (const [x, y, w, k] of [[14, 87, 20, 0], [16, 82, 16, 1], [13, 77, 18, 3], [92, 87, 18, 2], [94, 82, 14, 0]] as const) for (let j = 0; j < 5; j++) for (let i = 0; i < w; i++) g.set(x + i, y - j, i === 0 || i === w - 1 || j === 0 ? INK : j === 2 || j === 3 ? hex("#f0e2c4") : COV[k]![2]!);
  limb(g, [[96, 60, 2.4], [106, 48, 1.8], [108, 40, 1]], 4, BARK); ring(g, 108, 45, 3, 3, 0, 1, BR); g.rect(104, 48, 9, 11, INK); g.rect(105, 49, 7, 9, hex("#ffd977")); g.rect(107, 51, 3, 5, hex("#fff8d8"));
  return g;
}

export function addLibrary(a: Atlas): void {
  a.add("library", layer((g) => g.blit(stump(), AT.x, AT.y)), 143);
  for (const p of ["repouso", "piscada"] as const) a.add(`owl-${p}`, layer((g) => g.blit(owl(p), AT.x + 28, AT.y - 24)), 143);
}

/** The five poses side by side, for the page. */
export function owlSheet(): Surface {
  const s = new Surface(64 * POSES.length, 76);
  POSES.forEach((p, i) => s.blit(owl(p), i * 64, 0));
  return s;
}
