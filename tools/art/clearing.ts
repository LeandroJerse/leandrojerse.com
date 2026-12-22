/** Clareira: the painted ground, every object that can hide the hero, the foreground and the small life of the room. 480x288, 24px tiles. */
import { addLibrary } from "./archivist";
import { Atlas, Surface, bayer, clamp, fbm, hash, hex, noise, pick, ramp, type RGB } from "./surface";
import { BARK, DIRT, GOLD, H, INK, PETAL, STONE, W, flame, flower, leaves, limb, look, mushroom, rock, shadow, spline, terrain, trail, tuft, type P3 } from "./kit";

type Stage = 0 | 1;

/* ---------- ramps: shadows lean blue-green, lights lean yellow. [asleep, awake] ---------- */
const GRASS = [ramp("#1f4148", "#2c5650", "#3f6d53", "#5a8457", "#7a9a5f", "#a3b26c"), ramp("#1d5148", "#2a6b4a", "#3d8a4a", "#5ba64c", "#86c04f", "#b9d95e")];
const LEAF_A = [ramp("#132a33", "#1c3d41", "#295647", "#3f7050", "#5f8857", "#88a263", "#b4bd80"), ramp("#0f2f33", "#17473f", "#226346", "#38864a", "#62a94c", "#9fcb55", "#dcec86")];
const LEAF_B = [ramp("#15293a", "#1d3a47", "#275050", "#3a6857", "#55805d", "#7c9b68", "#a7b283"), ramp("#102b38", "#173f49", "#1f5a50", "#2f7a55", "#4f9b58", "#82bb62", "#bfdc86")];
const LEAF_OLD = [ramp("#1a2f36", "#284640", "#3d5e49", "#587751", "#7a8d59", "#a3a366", "#cbbd80"), ramp("#143238", "#1f4f42", "#357045", "#5b9446", "#8fb748", "#cfd45a", "#fff0a0")];
const LEAF_FG = [ramp("#0d1d26", "#12272d", "#193536", "#24473f", "#335b48", "#4a7052", "#68875d"), ramp("#0a2028", "#0e2c32", "#143c3a", "#1d5040", "#2d6a45", "#4a8a4a", "#7aa952")];


/* ---------- terrain ---------- */
const TRAILS = [
  spline([[204, 206, 17], [258, 197, 14], [318, 174, 12], [378, 160, 12], [436, 156, 12], [494, 156, 13]]),
  spline([[204, 206, 17], [210, 178, 11], [226, 148, 9]]),
  spline([[204, 206, 17], [150, 216, 11], [108, 206, 8], [84, 194, 6]]),
];

function trailField(stage: Stage): Float32Array {
  const f = trail(TRAILS);
  if (!stage) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f[y * W + x]! += 5 * noise(x / 17, y / 17, 8);
  return f;
}

/** Tiles where a flower patch would sit under a prop. */
const busy = (x: number, y: number): boolean => (x > 66 && x < 178 && y > 160 && y < 218) || (x > 146 && x < 312 && y < 152) || Math.hypot(x - 204, y - 206) < 24;

export function ground(stage: Stage): Surface {
  const g = new Surface(W, H), G = GRASS[stage]!, field = trailField(stage), at = (x: number, y: number) => look(field, x, y);
  terrain(g, G, DIRT, field);
  // the deep forest behind the clearing
  for (let y = 0; y < 100; y++) for (let x = 0; x < W; x++) {
    const e = 46 + fbm(x / 40, 2, 61) * 34 - 48 * Math.exp(-(((x - 228) / 78) ** 2));
    if (y < e) g.set(x, y, ramp("#0d2630", "#12333a", "#184440")[Math.min(2, Math.floor(fbm(x / 14, y / 10, 62) * 3))]!);
    else if (y < e + 9) g.mul(x, y, [0.55, 0.68, 0.8]);
  }
  const far = BARK.map((c) => [c[0] * 0.55, c[1] * 0.68, c[2] * 0.85] as const);
  for (let i = 0; i < 13; i++) { const x = 12 + i * 38 + hash(i, 71) * 14; if (Math.abs(x - 228) > 56) limb(g, [[x, 10, 4], [x + 2, 40, 4], [x - 1, 62 + hash(i, 72) * 7, 6]], i, far); }
  for (let i = 0; i < 12; i++) { const x = 8 + i * 42 + hash(i, 73) * 12; if (Math.abs(x - 228) > 60) leaves(g, x, 14 + hash(i, 74) * 12, 30, 17, i % 3 ? LEAF_B[stage]! : LEAF_A[stage]!, 100 + i, 17); }
  // contact and cast shadows of everything that stands on the ground
  shadow(g, 240, 134, 80, 17, 0.55);
  for (const [x, y, s] of TREES) shadow(g, x + 8 * s, y, Math.round(30 * s), Math.round(10 * s));
  for (const [x, y, rx, ry] of ROCKS) shadow(g, x + 3, y + Math.round(ry * 0.7), rx + 4, Math.max(2, Math.round(ry * 0.6)));
  shadow(g, 386, 142, 58, 8); shadow(g, 352, 258, 40, 7); shadow(g, 90, 192, 15, 4); shadow(g, 146, 212, 28, 5); shadow(g, 204, 209, 18, 7);
  // an open notebook left by the camp
  for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) g.set(176 + i, 199 + j, i === 5 ? BARK[2]! : (j === 2 || j === 4) && i % 5 > 0 ? hex("#9a8a78") : hex("#f6ead0"));
  if (stage) bloom(g, at, 81, 34, G);
  else for (let i = 0; i < 80; i++) { const x = hash(i, 86) * W, y = 110 + hash(i, 87) * 160; g.set(x, y, DIRT[2]!); g.set(x + 1, y, DIRT[3]!); g.set(x + 1, y + 1, DIRT[1]!); }
  for (const [x, y] of [[132, 238], [290, 146], [40, 214], [414, 236]] as const) { mushroom(g, x, y, 1); mushroom(g, x + 7, y + 4, 2); }
  return g;
}

function bloom(g: Surface, at: (x: number, y: number) => number, seed: number, patches: number, G: readonly RGB[]): void {
  for (let p = 0; p < patches; p++) {
    const cx = 30 + hash(p, seed) * 430, cy = 116 + hash(p, seed + 1) * 150;
    for (let k = 0; k < 5 + hash(p, seed + 2) * 6; k++) {
      const x = Math.round(cx + (hash(p, k, seed + 3) - 0.5) * 34), y = Math.round(cy + (hash(p, k, seed + 4) - 0.5) * 18);
      if (at(x, y) > 5 && !busy(x, y)) flower(g, x, y, PETAL[p % 4]!, G);
    }
  }
}

/** The last stage's extra carpet of flowers, laid over the awake ground. */
export function carpet(): Surface {
  const g = new Surface(W, H), field = trailField(1);
  bloom(g, (x, y) => field[clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)]!, 181, 70, GRASS[1]!);
  return g;
}

/* ---------- objects ---------- */
const TREES = [[36, 116, 1.05], [444, 117, 1.12], [396, 93, 0.8], [108, 93, 0.78]] as const;
const ROCKS = [[322, 88, 13, 9], [336, 95, 7, 5], [108, 157, 10, 7], [60, 230, 14, 10]] as const;

function tree(stage: Stage, [x, y, s]: (typeof TREES)[number], seed: number, r: readonly RGB[]): Surface {
  const g = new Surface(W, H);
  limb(g, [[x, y - 5, 3.4 * s], [x - 6 * s, y - 1, 2.4 * s], [x - 13 * s, y + 1, 1]], seed + 1);
  limb(g, [[x, y - 5, 3.4 * s], [x + 6 * s, y - 1, 2.4 * s], [x + 12 * s, y, 1]], seed + 2);
  limb(g, [[x - 1, y - 40 * s, 4 * s], [x + 1, y - 16 * s, 4.6 * s], [x, y, 6 * s]], seed);
  leaves(g, x, y - 46 * s, 30 * s, 23 * s, r, seed, Math.round(26 * s + 6), 9.5 * s);
  for (let i = 0; i < 9; i++) { const gx = x - 12 * s + hash(seed, i, 7) * 24 * s; for (let j = 0; j < 3 + hash(seed, i, 8) * 3; j++) g.set(gx, y + 2 - j, pick(GRASS[stage]!, 1 + j)); }
  return g;
}

function ancestral(stage: Stage): Surface {
  const g = new Surface(W, H), moss = GRASS[stage]!, L = LEAF_OLD[stage]!;
  const roots: P3[][] = [[[228, 112, 11], [198, 124, 7], [168, 128, 4], [148, 137, 1.5]], [[228, 112, 11], [264, 122, 7], [298, 126, 4], [320, 135, 1.5]], [[222, 116, 9], [208, 134, 5], [190, 143, 1.5]], [[238, 116, 9], [252, 135, 5], [270, 143, 1.5]]];
  for (const r of roots) limb(g, r, 41, BARK, moss);
  limb(g, [[224, 20, 17], [221, 52, 18], [227, 84, 19], [229, 118, 25]], 42, BARK, moss);
  limb(g, [[218, 40, 10], [190, 24, 7], [160, 18, 4]], 43, BARK, moss);
  limb(g, [[232, 38, 10], [264, 22, 7], [298, 20, 4]], 44, BARK, moss);
  for (let y = -13; y <= 13; y++) for (let x = -8; x <= 8; x++) { const d = (x / 8) ** 2 + (y / 13) ** 2; if (d < 1) g.set(229 + x, 98 + y, d > 0.72 ? BARK[0]! : hex(stage ? "#4a2c1c" : "#170f18")); }
  leaves(g, 228, 14, 112, 27, L, 301, stage ? 74 : 48, 12);
  leaves(g, 156, 26, 36, 17, L, 302, stage ? 18 : 10); leaves(g, 302, 26, 38, 17, L, 303, stage ? 18 : 10);
  if (!stage) { limb(g, [[212, 50, 2], [208, 80, 1.6], [216, 112, 1.4]], 9, LEAF_B[0]!); limb(g, [[240, 44, 2], [248, 78, 1.6], [242, 118, 1.2]], 9, LEAF_B[0]!); }
  return g;
}

/** Light inside the hollow and the runes on the bark: drawn on their own so they can pulse. */
function glow(): Surface {
  const g = new Surface(W, H);
  for (let y = -10; y <= 10; y++) for (let x = -6; x <= 6; x++) { const d = (x / 6) ** 2 + (y / 10) ** 2; if (d < 1) g.set(229 + x, 98 + y, GOLD[Math.min(3, Math.floor((1 - d) * 3.4 + bayer(x + 8, y + 16) * 0.7))]!); }
  return g;
}
const GLYPHS = [["..x..", ".x.x.", "x...x", "..x..", "..x..", "..x.."], ["x...x", ".x.x.", "..x..", "..x..", ".x.x.", "....."], [".xxx.", "x...x", "x.x.x", "x...x", ".xxx.", "....."], ["x....", "x.x..", "xx.x.", "x...x", "x....", "x...."]];
/** Four carved signs, two on each side of the hollow, with a darker cut under the light. */
function runes(color: RGB): Surface {
  const g = new Surface(W, H);
  ([[217, 64], [215, 80], [238, 62], [241, 80]] as const).forEach(([x, y], i) => GLYPHS[i]!.forEach((r, j) => [...r].forEach((c, k) => { if (c === "x") { g.set(x + k, y + j + 1, BARK[0]!); } })));
  ([[217, 64], [215, 80], [238, 62], [241, 80]] as const).forEach(([x, y], i) => GLYPHS[i]!.forEach((r, j) => [...r].forEach((c, k) => { if (c === "x") g.set(x + k, y + j, color); })));
  return g;
}

function sign(stage: Stage): Surface {
  const g = new Surface(W, H), x = 84, y = 172;
  for (let j = 0; j < 20; j++) for (let i = 0; i < 4; i++) g.set(x + i, y + j, BARK[i === 0 ? 4 : i === 3 ? 1 : 3]!);
  for (let j = 0; j < 15; j++) for (let i = 0; i < 31; i++) {
    if ((j < 2 || j > 12) && hash(i, j, 8) > 0.75) continue;
    g.set(x - 14 + i, y - 11 + j, i === 0 || i === 30 ? BARK[1]! : noise(i / 6, j, 3) > 0.72 ? BARK[3]! : BARK[j < 2 ? 5 : j > 12 ? 1 : j === 6 ? 2 : 4]!);
  }
  for (let j = 0; j < 8; j++) for (let i = 0; i < 19; i++) g.set(x - 8 + i, y - 7 + j, hex(j === 0 ? "#5a8bd0" : "#2c4f96"));
  ["x.x.xxx.x.x", "x.x.x...x.x", "x.x.xx..x.x", "xxx.x...xxx"].forEach((r, j) => [...r].forEach((c, i) => { if (c === "x") g.set(x - 4 + i, y - 5 + j, hex(stage ? "#ffe08a" : "#c4b483")); }));
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3 + (i % 3); j++) g.set(x - 5 + i * 2, y + 20 - j, pick(GRASS[stage]!, 1 + j));
  return g;
}

function camp(): Surface {
  const g = new Surface(W, H), c = ramp("#4a2a3a", "#8c3b3b", "#c65d45", "#e8a070"), cream = ramp("#8a7a68", "#c4b594", "#e8dcb8", "#fff4d4");
  for (let j = 0; j < 9; j++) for (let i = 0; i < 27; i++) {
    if ((j === 0 || j === 8) && (i === 0 || i === 26)) continue;
    const v = i % 9 === 7 ? 0 : 2 - (j > 6 ? 1 : 0) + (j < 2 ? 1 : 0);
    g.set(142 + i, 203 + j, i < 5 ? cream[j < 2 ? 3 : 2]! : c[v]!);
  }
  const bag: Record<string, RGB> = { o: hex("#241a22"), d: hex("#4e4229"), m: hex("#776537"), l: hex("#9c874a"), h: hex("#c2ab66"), s: hex("#6e472f"), S: hex("#9f754c"), b: hex("#f0c45a"), r: c[1]!, R: c[2]!, L: c[3]! };
  // a leaning rucksack: rolled blanket on top, flap with two straps, front pocket
  g.chars([
    "...oooooooooo....",
    "..oLRRRrRRRrro...",
    ".oLRRRRrRRRRrro..",
    ".orrrrrrrrrrrro..",
    "..ohSllllllSlo...",
    ".ohlSllllllSlmo..",
    ".ollSllllllSmmoo.",
    "ohllSllllllSmmmdo",
    "ollmbmmmmmmbmmmdo",
    "oddddddddddddddso",
    "ohoooooooooomddso",
    "olohllllllmommddo",
    "olollllllmmommdo.",
    "olommmbbmmmommdo.",
    "omommmmmmmdommdo.",
    "omoddddddddoddo..",
    ".oooooooooooooo..",
  ], bag, 120, 194);
  return g;
}

function log(stage: Stage): Surface {
  const g = new Surface(W, H), G = GRASS[stage]!;
  limb(g, [[319, 251, 7], [352, 253, 8], [383, 247, 7]], 51, BARK, G);
  limb(g, [[362, 247, 3], [368, 239, 2.4], [374, 234, 1.4]], 52);
  for (let y = -7; y <= 7; y++) for (let x = -4; x <= 4; x++) { const d = (x / 4.5) ** 2 + (y / 7.5) ** 2; if (d < 1) g.set(319 + x, 251 + y, d > 0.7 ? BARK[1]! : BARK[Math.floor(Math.sqrt(d) * 7) % 2 ? 5 : 4]!); }
  mushroom(g, 336, 247, 1); mushroom(g, 347, 248, 2);
  return g;
}

function hearth(): Surface {
  const g = new Surface(W, H), fx = 204, fy = 206;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2, x = fx + Math.cos(a) * 12, y = fy + 2 + Math.sin(a) * 6, r = 3 + (i % 2);
    for (let j = -r + 1; j < r; j++) for (let k = -r; k <= r; k++) if ((k / r) ** 2 + (j / (r - 0.4)) ** 2 < 1.05) g.set(x + k, y + j, STONE[j < 0 ? 4 : k > 1 ? 1 : i % 3 ? 3 : 2]!);
  }
  limb(g, [[fx - 8, fy + 4, 2.4], [fx + 7, fy - 2, 2]], 61); limb(g, [[fx + 8, fy + 4, 2.4], [fx - 7, fy - 2, 2]], 62);
  return g;
}

function bush(stage: Stage): Surface {
  const g = new Surface(40, 36);
  leaves(g, 20, 20, 9, 6, LEAF_A[stage]!, 501, 11, 6.5);
  for (const [x, y] of [[15, 17], [23, 14], [27, 21], [18, 24]] as const) { g.set(x, y, hex("#e0627a")); g.set(x, y - 1, hex("#ffd0c8")); }
  return g;
}

function foreground(stage: Stage): Surface {
  const g = new Surface(W, H), r = LEAF_FG[stage]!;
  for (const [x, y, rx, ry, seed, n, s] of [[-6, 268, 48, 26, 401, 24, 12], [482, 272, 50, 22, 402, 22, 12], [120, 297, 60, 9, 403, 16, 9], [300, 298, 74, 9, 404, 18, 9], [-14, 24, 40, 40, 405, 20, 12], [488, 20, 34, 34, 406, 18, 12]] as const) leaves(g, x, y, rx, ry, r, seed, n, s);
  return g;
}

/** Sun shafts as white with stepped, dithered alpha; the renderer tints and breathes them. */
export function shafts(): Surface {
  const g = new Surface(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let k = 0;
    for (const [x0, w] of [[92, 26], [168, 15], [286, 30], [356, 14]] as const) k = Math.max(k, clamp(1 - Math.abs(x - x0 - (y - 20) * 0.46) / (w * (0.6 + y / 300))) * clamp(1.25 - y / 265) * clamp(y / 50));
    k = Math.floor(k * 4 + bayer(x, y) * 0.8) / 4;
    if (k > 0) g.set(x, y, hex("#ffe9a0"), k * 0.24);
  }
  return g;
}

/** Low mist, tileable along x so it can drift forever. */
export function mist(): Surface {
  const g = new Surface(W, H);
  for (let y = 60; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, at = (px: number) => fbm(px / 70, y / 16, 95), m = at(x) * (1 - u) + at(x - W) * u;
    const k = Math.floor(clamp((m * 1.7 - 0.74) * clamp((y - 60) / 90)) * 4 + bayer(x, y) * 0.7) / 4;
    if (k > 0) g.set(x, y, hex("#bcd6d6"), k * 0.3);
  }
  return g;
}

/* ---------- small life and items ---------- */
const FUR: Record<string, RGB> = { o: INK, f: hex("#a8795a"), F: hex("#d6a981"), w: hex("#fff0dc"), e: hex("#241c2c"), p: hex("#e0807a") };
const RABBIT = [
  ["...........oo...", "..........oFFo..", "..........ofpo..", "...ooooo..ofpoo.", "..offfffoofffffo", ".offFfffffffefFo", "owofffffffffffpo", "owwfffffffooooo.", ".oofffoofffo....", "..owwo..owwo....", "...oo....oo....."],
  ["............oo..", "...........oFFo.", "...oooooo..ofpo.", "..offffffoofffoo", ".offFffffffffefo", "owoffffffffffFpo", "owwfffffffffooo.", ".oofffoooofffo..", ".owwoo....oowwo.", "..oo........oo..", "................"],
  ["..........oo....", ".........oFFo...", ".........ofpo...", ".........ofpoo..", "....ooo.offfffo.", "...offfoofffefFo", "..offFffffffffpo", ".owofffffffoooo.", ".owwffffffffo...", "..oofffoofffo...", "....ooo..ooo...."],
];
const butterfly = (c: RGB, f: 0 | 1): Surface => {
  const g = new Surface(9, 7);
  const rows = f ? ["cc...cc", "ccc.ccc", ".cckcc.", "..ckc..", "...k..."] : [".c...c.", ".cc.cc.", "..ckc..", "..ckc..", "...k..."];
  g.chars(rows, { c, k: INK }, 1, 1);
  return g;
};
/** Sparks: warm motes of light with four rays that turn. */
const spark = (f: number): Surface => {
  const g = new Surface(13, 13), c = GOLD;
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
    const d = Math.hypot(x, y), ray = f % 2 ? Math.abs(x) === Math.abs(y) && d < 5 : (x === 0 || y === 0) && d < (f === 2 ? 6.5 : 5.5);
    if (d < 1.6) g.set(6 + x, 6 + y, c[3]!); else if (d < 2.9) g.set(6 + x, 6 + y, c[2]!); else if (ray) g.set(6 + x, 6 + y, c[1]!);
  }
  return g;
};
const crystal = (): Surface => { const g = new Surface(11, 15); g.chars(["....o....", "...oTo...", "..oTtto..", ".oTtttmo.", ".oTttmmo.", ".oTttmmo.", ".otttmmo.", "..ottmo..", "...omo...", "....o...."], { o: INK, T: hex("#d6fff6"), t: hex("#7fe3dc"), m: hex("#3a9fae") }, 1, 2); return g; };
const lantern = (): Surface => { const g = new Surface(11, 24); for (let j = 0; j < 9; j++) g.set(5, j, BARK[2]!); g.chars([".ooooo.", "oGgggGo", "ogtTtgo", "ogTTTgo", "ogtTtgo", "oGgggGo", ".ooooo."], { o: INK, G: GOLD[0]!, g: GOLD[1]!, t: hex("#ffd27a"), T: hex("#fff8d8") }, 2, 9); return g; };

export function clearingAtlas(): Atlas {
  const a = new Atlas();
  for (const st of [0, 1] as const) {
    a.add(`origin@${st}`, ancestral(st), 143);
    TREES.forEach((t, i) => a.add(`tree${i}@${st}`, tree(st, t, 201 + i, i < 2 ? LEAF_A[st]! : LEAF_B[st]!), t[1] + 2));
    a.add(`rockA@${st}`, (() => { const g = new Surface(W, H); rock(g, ...ROCKS[0], 3, GRASS[st]!); rock(g, ...ROCKS[1], 4, GRASS[st]!); return g; })(), 97);
    a.add(`rockB@${st}`, (() => { const g = new Surface(W, H); rock(g, ...ROCKS[2], 5, GRASS[st]!); return g; })(), 162);
    a.add(`rockC@${st}`, (() => { const g = new Surface(W, H); rock(g, ...ROCKS[3], 6, GRASS[st]!); return g; })(), 238);
    a.add(`sign@${st}`, sign(st), 191);
    a.add(`log@${st}`, log(st), 259);
    a.add(`fg@${st}`, foreground(st), 999);
    a.add(`bush@${st}`, bush(st), 0, true);
    for (let v = 0; v < 3; v++) for (let b = -2; b <= 2; b++) a.add(`tuft${v}@${st}-${b + 2}`, tuft(GRASS[st]!, v + 11, b), 0, true);
  }
  addLibrary(a);
  a.add("camp", camp(), 212); a.add("hearth", hearth(), 213);
  a.add("glow", glow()); a.add("runes", runes(GOLD[3]!)); a.add("runes-dim", runes(BARK[1]!));
  for (let f = 0; f < 6; f++) a.add(`fire${f}`, flame(f), 0, true);
  RABBIT.forEach((r, i) => { const g = new Surface(18, 13); g.chars(r, FUR, 1, 1); a.add(`rabbit${i}`, g, 0, true); });
  PETAL.forEach((c, i) => { a.add(`fly${i}-0`, butterfly(c, 0), 0, true); a.add(`fly${i}-1`, butterfly(c, 1), 0, true); });
  for (let f = 0; f < 4; f++) a.add(`spark${f}`, spark(f), 0, true);
  a.add("crystal", crystal(), 0, true); a.add("lantern", lantern(), 0, true);
  return a;
}
