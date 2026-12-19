import { MAP_H, MAP_W, TILE, activeRoom, locations, openings, tileAt, type LocationId, type RoomId, type Side } from "./map";
import { SPRITES, SPRITE_PALETTE } from "./sprites";
import { bushes, tallGrass, type DropKind } from "./field";
import type { Dir } from "./engine";

/**
 * Room renderer (DESIGN.md §9). Each room has its own ground, walls, props and atmosphere.
 * Layers, back to front: ground (cached per room) → animated ground → gate → entities sorted by Y
 * → tall layer (canopies, column capitals; cached) → atmosphere → night → markers and exit arrows.
 */
export const VIEW_W = MAP_W * TILE;
export const VIEW_H = MAP_H * TILE;
export const SWING_MS = 200;

type Ctx = CanvasRenderingContext2D;

const C = {
  grass: "#58B048", grassDark: "#3F8E3A", grassDeep: "#33793A", grassLight: "#8CD464", grassTall: "#2F7A30", grassTallLight: "#74C458",
  leafHi: "#A6E070", leafLight: "#5DBA48", leaf: "#2F8C38", leafShade: "#1F6A2C", leafEdge: "#123F1C",
  leaf2Light: "#6CC25A", leaf2: "#3A9A44", leaf2Shade: "#256F30",
  trunk: "#7A4E2D", trunkShade: "#5A3820", trunkLight: "#9C6A40",
  stone: "#A3A194", stoneShade: "#7E7C70", stoneDark: "#5E5C53", stoneLight: "#C6C4B6", moss: "#5E8F3A", mossLight: "#86B552",
  roof: "#7E3424", roofShade: "#5A2419", roofLight: "#A44A33", eave: "#3E1810",
  timber: "#4A2E1A", plaster: "#BFA986", plasterShade: "#9C8664",
  marble: "#E2DCCB", marbleShade: "#B3AC99", marbleLight: "#F6F2E6",
  wood: "#9C6B3E", woodDark: "#6B4423", woodLight: "#C9925A",
  gold: "#F5C542", goldShade: "#C9962A", goldLight: "#FFE58A", ink: "#1C2433", glow: "#F2A541", glowCore: "#FFD27A", ember: "#E2584F",
  steel: "#E4ECF4", steelShade: "#9AA8B8", iron: "#4A4F5C", ironLight: "#7A8090",
  slime: "#4FB8E0", slimeShade: "#2F82B0", slimeLight: "#B8ECFF", bat: "#5A3F7A", batShade: "#3A2852", batWing: "#7A5AA0",
  heart: "#E0524B", heartLight: "#FF9A8F",
  shadow: "rgba(20, 24, 40, 0.28)",
};

/** Per-room palette: the floor, the trail, tall grass and bushes all change with the place. */
interface Theme {
  floor: "grass" | "basalt" | "tiles" | "meadow";
  base: string; dark: string; light: string;
  path: string; pathDark: string; pathLight: string; pathEdge: string;
  tall: string; tallLight: string; tallDeep: string;
  bush: { hi: string; light: string; body: string; shade: string; edge: string };
  rock: { light: string; body: string; shade: string; dark: string };
}

const THEMES: Record<RoomId, Theme> = {
  1: {
    floor: "grass", base: C.grass, dark: C.grassDark, light: C.grassLight,
    path: "#D6A65C", pathDark: "#B07C38", pathLight: "#ECCB8C", pathEdge: "#7E5224",
    tall: C.grassTall, tallLight: C.grassTallLight, tallDeep: C.grassDeep,
    bush: { hi: "#B6EC7A", light: "#7ACC50", body: "#4FA83A", shade: "#327F2C", edge: "#17421A" },
    rock: { light: C.stoneLight, body: C.stone, shade: C.stoneShade, dark: C.stoneDark },
  },
  2: {
    floor: "grass", base: "#2F5E3A", dark: "#244B2E", light: "#4C8450",
    path: "#5C4A33", pathDark: "#433522", pathLight: "#7A6446", pathEdge: "#2A2015",
    tall: "#1E4A2C", tallLight: "#5C9A5E", tallDeep: "#173A22",
    bush: { hi: "#8CC48A", light: "#4E8C55", body: "#2F6A3C", shade: "#1F4D2C", edge: "#0C2416" },
    rock: { light: "#8A9A90", body: "#66766C", shade: "#4C5A52", dark: "#323E38" },
  },
  3: {
    floor: "basalt", base: "#3A2F2B", dark: "#2A2220", light: "#55463F",
    path: "#6B3F2E", pathDark: "#4A2A1F", pathLight: "#8C5A40", pathEdge: "#2A1712",
    tall: "#3A2F2B", tallLight: "#55463F", tallDeep: "#2A2220",
    bush: { hi: "#8C5A40", light: "#6B3F2E", body: "#4A2A1F", shade: "#2A1712", edge: "#120A08" },
    rock: { light: "#6E5C54", body: "#4E403A", shade: "#3A2F2B", dark: "#231A17" },
  },
  4: {
    floor: "tiles", base: "#4E5D7E", dark: "#424F6C", light: "#6A7BA0",
    path: "#CFC6AE", pathDark: "#A99F86", pathLight: "#EDE6D2", pathEdge: "#C6922E",
    tall: "#3E6A5A", tallLight: "#6FA08A", tallDeep: "#2C4E42",
    bush: { hi: "#9CCAB4", light: "#6FA08A", body: "#4A7A66", shade: "#2F5A4A", edge: "#14302A" },
    rock: { light: "#8C9AB8", body: "#6A789A", shade: "#4E5A78", dark: "#36405A" },
  },
  5: {
    floor: "meadow", base: "#A9C77C", dark: "#8DAE63", light: "#D2E6A4",
    path: "#D9CDB4", pathDark: "#B5A88C", pathLight: "#F1E8D4", pathEdge: "#8A7B62",
    tall: "#6E9A4E", tallLight: "#B8D88A", tallDeep: "#5A8040",
    bush: { hi: "#D2E6A4", light: "#A9C77C", body: "#7FA45A", shade: "#5E8040", edge: "#2E4420" },
    rock: { light: "#A898B8", body: "#85769A", shade: "#66587A", dark: "#463C58" },
  },
};

const theme = (): Theme => THEMES[activeRoom().id];

/** Deterministic per-tile noise so textures are stable between frames. */
function hash(x: number, y: number, i: number): number {
  let h = (x * 374761393 + y * 668265263 + i * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function px(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Checkerboard dither: the 16-bit way to blend two tones. */
function dither(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, parity = 0) {
  ctx.fillStyle = color;
  for (let j = 0; j < h; j++) for (let i = (j + parity) % 2; i < w; i += 2) ctx.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1);
}

const isPathChar = (ch: string) => ch === ":" || ch === "G";
const isWall = (ch: string) => ch === "#";
const isSky = (ch: string) => ch === "k";

/* ---------- ground ---------- */

function floor(ctx: Ctx, tx: number, ty: number) {
  const t = theme(), x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, t.base);
  if (t.floor === "tiles") {
    // temple flagstones: two tones in a checker, grout lines, a worn corner
    if ((tx + ty) % 2) px(ctx, x, y, TILE, TILE, t.dark);
    px(ctx, x, y, TILE, 1, "#36405A");
    px(ctx, x, y, 1, TILE, "#36405A");
    px(ctx, x + 1, y + 1, TILE - 1, 1, t.light);
    if (hash(tx, ty, 3) > 0.7) dither(ctx, x + 9, y + 9, 6, 6, "#36405A", 1);
    return;
  }
  if (t.floor === "basalt") {
    // cooled lava rock: dark plates split by cracks
    dither(ctx, x, y, TILE, TILE, t.dark, (tx + ty) % 2);
    for (let i = 0; i < 3; i++) {
      const cx = Math.floor(hash(tx, ty, i) * 12) + 2, cy = Math.floor(hash(tx, ty, i + 5) * 12) + 2;
      px(ctx, x + cx, y + cy, 3, 1, "#1C1513");
      px(ctx, x + cx + 2, y + cy + 1, 2, 1, "#1C1513");
      px(ctx, x + cx, y + cy - 1, 2, 1, t.light);
    }
    return;
  }
  if (hash(tx, ty, 3) > 0.55) dither(ctx, x + Math.floor(hash(tx, ty, 4) * 6), y + Math.floor(hash(tx, ty, 5) * 6), 8, 6, t.dark, tx % 2);
  for (let i = 0; i < 6; i++) {
    const gx = Math.floor(hash(tx, ty, i) * 15), gy = Math.floor(hash(tx, ty, i + 9) * 14);
    px(ctx, x + gx, y + gy, 1, 2, t.dark);
    px(ctx, x + gx, y + gy, 1, 1, t.light);
  }
}

/** Trail: base tone with pebbles, a dark rim and rounded outer corners. */
function path(ctx: Ctx, tx: number, ty: number) {
  const t = theme(), x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, t.path);
  if (t.floor === "tiles") {
    // gold-inlaid processional path
    px(ctx, x, y, TILE, 1, t.pathDark);
    px(ctx, x, y, 1, TILE, t.pathDark);
    px(ctx, x + 1, y + 1, TILE - 2, 1, t.pathLight);
    if ((tx + ty) % 2 === 0) { px(ctx, x + 7, y + 6, 2, 4, t.pathEdge); px(ctx, x + 6, y + 7, 4, 2, t.pathEdge); }
    return;
  }
  dither(ctx, x + 2, y + 2, 12, 12, t.pathDark, (tx + ty) % 2);
  for (let i = 0; i < 6; i++) {
    const gx = Math.floor(hash(tx, ty, i + 40) * 14) + 1, gy = Math.floor(hash(tx, ty, i + 50) * 14) + 1;
    px(ctx, x + gx, y + gy, 2, 1, i % 2 ? t.pathDark : t.pathLight);
  }
  const open = (nx: number, ny: number) => nx >= 0 && ny >= 0 && nx < MAP_W && ny < MAP_H && !isPathChar(tileAt(nx, ny));
  const up = open(tx, ty - 1), down = open(tx, ty + 1), left = open(tx - 1, ty), right = open(tx + 1, ty);
  if (up) { px(ctx, x, y, TILE, 1, t.pathEdge); px(ctx, x, y + 1, TILE, 1, t.pathDark); }
  if (down) { px(ctx, x, y + TILE - 1, TILE, 1, t.pathEdge); px(ctx, x, y + TILE - 2, TILE, 1, t.pathLight); }
  if (left) { px(ctx, x, y, 1, TILE, t.pathEdge); px(ctx, x + 1, y, 1, TILE, t.pathDark); }
  if (right) { px(ctx, x + TILE - 1, y, 1, TILE, t.pathEdge); px(ctx, x + TILE - 2, y, 1, TILE, t.pathDark); }
  const corner = (on: boolean, sx: 1 | -1, sy: 1 | -1) => {
    if (!on) return;
    const ox = sx === 1 ? x : x + TILE - 1, oy = sy === 1 ? y : y + TILE - 1;
    for (const [cx, cy] of [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 1]] as const) px(ctx, ox + cx * sx, oy + cy * sy, 1, 1, t.base);
    for (const [cx, cy] of [[3, 0], [2, 1], [1, 2], [0, 3]] as const) px(ctx, ox + cx * sx, oy + cy * sy, 1, 1, t.pathEdge);
  };
  corner(up && left, 1, 1);
  corner(up && right, -1, 1);
  corner(down && left, 1, -1);
  corner(down && right, -1, -1);
}

function stump(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 8, y + 13, 6, 2, C.shadow);
  px(ctx, x + 3, y + 6, 10, 7, C.trunk);
  px(ctx, x + 10, y + 6, 3, 7, C.trunkShade);
  px(ctx, x + 3, y + 6, 2, 7, C.trunkLight);
  ellipse(ctx, x + 8, y + 6, 5, 2, C.woodLight);
  ellipse(ctx, x + 8, y + 6, 3, 1, C.wood);
  px(ctx, x + 2, y + 12, 3, 2, C.trunkShade);
  px(ctx, x + 11, y + 12, 3, 2, C.trunkShade);
}

function rock(ctx: Ctx, tx: number, ty: number) {
  const r = theme().rock, x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 9, y + 13, 7, 2, C.shadow);
  for (let dy = -5; dy <= 4; dy++) for (let dx = -6; dx <= 6; dx++) {
    const d = dx * dx * 0.7 + dy * dy * 1.3;
    if (d > 30) continue;
    const tone = d > 22 ? r.dark : dx + dy < -3 ? r.light : dx + dy > 3 ? r.shade : r.body;
    px(ctx, x + 8 + dx, y + 9 + dy, 1, 1, tone);
  }
  if (activeRoom().id <= 2) { dither(ctx, x + 4, y + 4, 7, 3, C.moss, 0); px(ctx, x + 5, y + 4, 3, 1, C.mossLight); }
}

function anvil(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 8, y + 14, 6, 2, C.shadow);
  px(ctx, x + 5, y + 10, 6, 4, C.woodDark);
  px(ctx, x + 2, y + 6, 12, 3, C.iron);
  px(ctx, x + 2, y + 6, 12, 1, C.ironLight);
  px(ctx, x + 1, y + 7, 2, 1, C.iron);
  px(ctx, x + 6, y + 9, 4, 2, C.iron);
}

function torchPole(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 8, y + 14, 4, 1.5, C.shadow);
  px(ctx, x + 7, y + 5, 2, 9, C.woodDark);
  px(ctx, x + 5, y + 4, 6, 2, C.iron);
  px(ctx, x + 5, y + 4, 6, 1, C.ironLight);
}

/** Campfire: a ring of stones around crossed logs; the fire itself is animated. */
function campfire(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 8, y + 11, 8, 4, C.shadow);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = x + 8 + Math.cos(a) * 6 - 1, sy = y + 10 + Math.sin(a) * 3.2 - 1;
    px(ctx, sx, sy, 3, 2, C.stoneShade);
    px(ctx, sx, sy, 2, 1, C.stoneLight);
  }
  px(ctx, x + 3, y + 9, 10, 2, C.trunkShade);
  px(ctx, x + 5, y + 8, 6, 2, C.trunk);
  px(ctx, x + 5, y + 8, 6, 1, C.trunkLight);
}

/** The UFU signpost: the shared sign sprite with a blue university plaque. */
function ufuSign(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 9, y + 14, 5, 2, C.shadow);
  drawSprite(ctx, "sign", x, y);
  px(ctx, x + 4, y + 4, 8, 3, "#24468F");
  px(ctx, x + 5, y + 5, 6, 1, "#F5C542");
}

/** A tall standing stone covered in runes; its static noise is animated. */
function noiseStone(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 8, y + 14, 6, 2, C.shadow);
  px(ctx, x + 3, y - 8, 10, 22, "#4C5A52");
  px(ctx, x + 4, y - 10, 8, 2, "#4C5A52");
  px(ctx, x + 3, y - 8, 2, 22, "#66766C");
  px(ctx, x + 11, y - 8, 2, 22, "#323E38");
  for (let i = 0; i < 4; i++) px(ctx, x + 6, y - 5 + i * 5, 4, 2, "#232D28");
  dither(ctx, x + 3, y + 8, 10, 6, C.moss, 1);
}

/** Stone pedestal shared by the three altars. */
function pedestal(ctx: Ctx, tx: number, ty: number, top: string, side: string) {
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 8, y + 14, 7, 2, C.shadow);
  px(ctx, x + 2, y + 9, 12, 5, side);
  px(ctx, x + 1, y + 13, 14, 2, side);
  px(ctx, x + 2, y + 4, 12, 5, top);
  px(ctx, x + 2, y + 4, 12, 1, "rgba(255,255,255,0.35)");
  px(ctx, x + 2, y + 8, 12, 1, "rgba(0,0,0,0.3)");
}

function forgeAltar(ctx: Ctx, tx: number, ty: number) {
  pedestal(ctx, tx, ty, "#6E5C54", "#3A2F2B");
  const x = tx * TILE, y = ty * TILE;
  // engraved shield rune
  px(ctx, x + 6, y + 3, 4, 1, C.ink);
  px(ctx, x + 5, y + 4, 6, 3, C.ink);
  px(ctx, x + 6, y + 7, 4, 1, C.ink);
  px(ctx, x + 7, y + 8, 2, 1, C.ink);
}

function visionAltar(ctx: Ctx, tx: number, ty: number) {
  pedestal(ctx, tx, ty, C.marble, C.marbleShade);
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 8, y + 6, 4.5, 2.4, C.ink);
  ellipse(ctx, x + 8, y + 6, 3.6, 1.8, C.marbleLight);
  ellipse(ctx, x + 8, y + 6, 1.7, 1.7, "#2FA9D2");
}

function starsAltar(ctx: Ctx, tx: number, ty: number) {
  pedestal(ctx, tx, ty, C.marble, C.marbleShade);
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x + 7, y + 3, 2, 6, C.goldShade);
  px(ctx, x + 5, y + 5, 6, 2, C.goldShade);
  px(ctx, x + 7, y + 5, 2, 2, C.goldLight);
}

/* ---------- walls: a different material in every room ---------- */

function treeGround(ctx: Ctx, tx: number, ty: number) {
  floor(ctx, tx, ty);
  dither(ctx, tx * TILE, ty * TILE, TILE, TILE, activeRoom().id === 2 ? "#173A22" : C.grassDeep, 0);
  if (isWall(tileAt(tx, ty + 1)) || ty + 1 >= MAP_H) return;
  const x = tx * TILE + Math.round((hash(tx, ty, 1) - 0.5) * 3), y = ty * TILE;
  ellipse(ctx, x + 9, y + 14, 8, 2.5, C.shadow);
  px(ctx, x + 6, y + 9, 5, 6, C.trunk);
  px(ctx, x + 9, y + 9, 2, 6, C.trunkShade);
  px(ctx, x + 6, y + 9, 1, 6, C.trunkLight);
}

/** Round broadleaf canopy that spills over its tile (Clareira). */
function canopy(ctx: Ctx, tx: number, ty: number) {
  const alt = hash(tx, ty, 7) > 0.5;
  const r = 9 + Math.floor(hash(tx, ty, 8) * 3);
  const cx = tx * TILE + 8 + Math.round((hash(tx, ty, 1) - 0.5) * 4);
  const cy = ty * TILE + 4 + Math.round((hash(tx, ty, 2) - 0.5) * 3);
  const light = alt ? C.leaf2Light : C.leafLight, body = alt ? C.leaf2 : C.leaf, shade = alt ? C.leaf2Shade : C.leafShade;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const d = Math.min(dx * dx + dy * dy, (dx + 4) * (dx + 4) + (dy - 2) * (dy - 2) + 6, (dx - 4) * (dx - 4) + (dy - 1) * (dy - 1) + 6);
    if (d > r * r) continue;
    const edge = d > (r - 1.5) * (r - 1.5);
    let tone = edge ? C.leafEdge : dx + dy < -r * 0.6 ? light : dx + dy > r * 0.4 ? shade : body;
    if (!edge && (dx + dy) % 5 === 0 && dy > 0) tone = shade;
    px(ctx, cx + dx, cy + dy, 1, 1, tone);
  }
  for (let i = 0; i < 6; i++) {
    const lx = Math.floor(hash(tx, ty, i + 60) * (r * 1.2)) - r * 0.6, ly = Math.floor(hash(tx, ty, i + 70) * r) - r * 0.4;
    px(ctx, cx + lx, cy + ly, 3, 1, shade);
    px(ctx, cx + lx, cy + ly - 1, 2, 1, light);
  }
  px(ctx, cx - r * 0.5, cy - r * 0.55, 3, 1, C.leafHi);
}

/** Dark conifer in tiers (Bosque do Ruído): narrow, tall and close together. */
function pine(ctx: Ctx, tx: number, ty: number) {
  const cx = tx * TILE + 8 + Math.round((hash(tx, ty, 1) - 0.5) * 4);
  const top = ty * TILE - 12 + Math.round(hash(tx, ty, 2) * 4);
  const tones = hash(tx, ty, 7) > 0.5
    ? { edge: "#08180F", shade: "#143A26", body: "#1F4D33", light: "#2F6A45", hi: "#4C8A5E" }
    : { edge: "#0A1A12", shade: "#18402C", body: "#24563A", light: "#367450", hi: "#5A9A6A" };
  for (let tier = 0; tier < 4; tier++) {
    const ty0 = top + tier * 6;
    for (let r = 0; r < 8; r++) {
      const hw = Math.round(1 + (2.5 + tier * 1.8) * (r / 7));
      for (let dx = -hw; dx <= hw; dx++) {
        const edge = dx === -hw || dx === hw || r === 7;
        const tone = edge ? tones.edge : dx < -hw / 3 ? tones.light : dx > hw / 3 ? tones.shade : tones.body;
        px(ctx, cx + dx, ty0 + r, 1, 1, tone);
      }
    }
    px(ctx, cx - 1, ty0 + 2, 1, 2, tones.hi);
  }
}

/** Volcanic rock wall (Forja): lit top edge, dark face, glowing cracks that turn gold once the forge is calm. */
function basaltWall(ctx: Ctx, tx: number, ty: number, calm: boolean) {
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, "#231A17");
  dither(ctx, x, y, TILE, TILE, "#2E2420", (tx + ty) % 2);
  const above = tileAt(tx, ty - 1), below = ty + 1 < MAP_H ? tileAt(tx, ty + 1) : "#";
  if (!isWall(above) && ty > 0) { px(ctx, x, y, TILE, 3, "#4A3A33"); px(ctx, x, y, TILE, 1, "#6E5C54"); }
  if (!isWall(below)) {
    px(ctx, x, y + 10, TILE, 6, "#1A1311");
    px(ctx, x, y + 15, TILE, 1, "#0E0A09");
  }
  if (hash(tx, ty, 11) > 0.45) {
    const cx = x + 3 + Math.floor(hash(tx, ty, 12) * 9), cy = y + 3 + Math.floor(hash(tx, ty, 13) * 8);
    const glow = calm ? C.gold : "#C8402E";
    px(ctx, cx, cy, 1, 3, glow);
    px(ctx, cx + 1, cy + 2, 2, 1, glow);
    px(ctx, cx - 1, cy - 1, 1, 1, calm ? C.goldLight : C.ember);
  }
}

/** Blue temple masonry with a gold band where the wall meets the floor. */
function templeWall(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, "#2E3A56");
  for (let row = 0; row < 4; row++) {
    px(ctx, x, y + row * 4 + 3, TILE, 1, "#1E2740");
    const off = (row + tx) % 2 ? 4 : 0;
    for (let c = off; c < TILE; c += 8) px(ctx, x + c, y + row * 4, 1, 3, "#1E2740");
    px(ctx, x + off + 1, y + row * 4, 5, 1, "#46557A");
  }
  const below = ty + 1 < MAP_H ? tileAt(tx, ty + 1) : "#";
  if (!isWall(below)) { px(ctx, x, y + 12, TILE, 2, C.goldShade); px(ctx, x, y + 12, TILE, 1, C.gold); px(ctx, x, y + 14, TILE, 2, "#1A2236"); }
}

/** Mountain cliff (Cume): lilac rock with a sunlit ledge against the sky. */
function cliff(ctx: Ctx, tx: number, ty: number) {
  const r = THEMES[5].rock, x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, r.body);
  dither(ctx, x, y + 6, TILE, 10, r.shade, (tx + ty) % 2);
  if (isSky(tileAt(tx, ty - 1)) || ty === 0) { px(ctx, x, y, TILE, 3, r.light); px(ctx, x, y, TILE, 1, "#E6D8F0"); }
  const below = ty + 1 < MAP_H ? tileAt(tx, ty + 1) : "#";
  if (!isWall(below) && below !== "r") { px(ctx, x, y + 13, TILE, 3, r.dark); }
  px(ctx, x + 4 + Math.floor(hash(tx, ty, 3) * 6), y + 5, 1, 5, r.dark);
}

/** Column base (the capital is drawn on the tall layer so the hero passes behind it). */
function columnBase(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 9, y + 14, 6, 2, "rgba(10,14,30,0.35)");
  px(ctx, x + 4, y, 8, 14, C.marble);
  px(ctx, x + 4, y, 2, 14, C.marbleLight);
  px(ctx, x + 10, y, 2, 14, "#9AA6C4");
  px(ctx, x + 7, y + 2, 1, 10, C.marbleShade);
  px(ctx, x + 3, y + 12, 10, 3, C.marbleShade);
  px(ctx, x + 3, y + 12, 10, 1, C.marbleLight);
}

function columnTop(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x + 4, y - 8, 8, 8, C.marble);
  px(ctx, x + 4, y - 8, 2, 8, C.marbleLight);
  px(ctx, x + 10, y - 8, 2, 8, "#9AA6C4");
  px(ctx, x + 2, y - 11, 12, 3, C.marbleLight);
  px(ctx, x + 2, y - 9, 12, 1, C.marbleShade);
  px(ctx, x + 3, y - 12, 10, 1, C.goldShade);
}

/** Dawn sky over the summit: gradient, rising sun and a far mountain range. */
function sky(ctx: Ctx) {
  let bottom = 0;
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) if (isSky(tileAt(tx, ty))) bottom = Math.max(bottom, (ty + 1) * TILE);
  if (!bottom) return;
  const g = ctx.createLinearGradient(0, 0, 0, bottom);
  g.addColorStop(0, "#2B2350");
  g.addColorStop(0.45, "#6B3F7A");
  g.addColorStop(0.75, "#E07A5F");
  g.addColorStop(1, "#F5C27A");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, bottom);
  const sun = ctx.createRadialGradient(160, bottom - 10, 0, 160, bottom - 10, 40);
  sun.addColorStop(0, "rgba(255,229,138,0.9)");
  sun.addColorStop(0.3, "rgba(255,210,122,0.6)");
  sun.addColorStop(1, "rgba(255,210,122,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(110, bottom - 60, 100, 60);
  ellipse(ctx, 160, bottom - 6, 13, 13, "#FFE58A");
  // two far ranges, lighter behind
  for (const [tone, amp, base, seed] of [["#8A5A8A", 10, bottom - 8, 1], ["#5B4A7A", 7, bottom - 2, 2]] as const) {
    ctx.fillStyle = tone;
    for (let x = 0; x < VIEW_W; x++) {
      const h = Math.abs(Math.sin(x / 23 + seed) * amp) + Math.abs(Math.sin(x / 9 + seed * 3) * amp * 0.35);
      ctx.fillRect(x, base - h, 1, bottom - (base - h));
    }
  }
}

/* ---------- forge hall ---------- */

function buildingBox(ch: string): { x: number; y: number; w: number; h: number } | null {
  let x0 = MAP_W, y0 = MAP_H, x1 = -1, y1 = -1;
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (tileAt(x, y) === ch) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  if (x1 < 0) return null;
  return { x: x0 * TILE, y: y0 * TILE, w: (x1 - x0 + 1) * TILE, h: (y1 - y0 + 1) * TILE };
}

function stoneWall(ctx: Ctx, x: number, y: number, w: number, h: number) {
  px(ctx, x, y, w, h, "#5E5048");
  for (let row = 0; row * 5 < h; row++) {
    px(ctx, x, y + row * 5 + 4, w, 1, "#3A2F2B");
    for (let col = (row % 2) * 4 + 2; col < w; col += 8) {
      px(ctx, x + col, y + row * 5, 1, 4, "#3A2F2B");
      px(ctx, x + col + 1, y + row * 5, Math.min(5, w - col - 1), 1, "#7A6A60");
    }
  }
}

/** Smithy against the north cliff: soot-dark stone, timber frame, iron-red roof, chimney and a furnace mouth. */
function forgeHall(ctx: Ctx) {
  const b = buildingBox("F");
  if (!b) return;
  px(ctx, b.x + 4, b.y + 6, b.w, b.h, C.shadow);
  stoneWall(ctx, b.x + b.w - 13, b.y - 10, 8, 16);
  px(ctx, b.x + 1, b.y + 12, b.w - 2, 9, C.plaster);
  dither(ctx, b.x + 1, b.y + 18, b.w - 2, 3, C.plasterShade, 0);
  for (const bx of [1, 15, 31, b.w - 3]) px(ctx, b.x + bx, b.y + 12, 2, 9, C.timber);
  px(ctx, b.x + 1, b.y + 20, b.w - 2, 2, C.timber);
  px(ctx, b.x - 2, b.y - 2, b.w + 4, 14, C.roof);
  for (let r = 1; r < 13; r += 3) for (let c = (r % 2) * 3; c < b.w + 4; c += 6) { px(ctx, b.x - 2 + c, b.y - 2 + r, 4, 1, C.roofShade); px(ctx, b.x - 2 + c, b.y - 1 + r, 3, 1, C.roofLight); }
  px(ctx, b.x - 2, b.y + 11, b.w + 4, 2, C.eave);
  stoneWall(ctx, b.x + 1, b.y + 22, b.w - 2, b.h - 22);
  px(ctx, b.x + 4, b.y + 25, 11, 7, "#231A17");
  px(ctx, b.x + 5, b.y + 26, 9, 6, "#140C09");
  const dx = b.x + b.w / 2 + 3;
  px(ctx, dx, b.y + 26, 10, b.h - 26, C.woodDark);
  px(ctx, dx + 1, b.y + 27, 8, b.h - 27, "#2A1A0E");
  px(ctx, dx + 7, b.y + 36, 1, 2, C.gold);
}

/** Static ground layer of the active room. `calm` re-colors the forge cracks. */
export function drawBase(ctx: Ctx, opts: { calm: boolean }) {
  const id = activeRoom().id;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  sky(ctx);
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) {
    const ch = tileAt(tx, ty);
    if (isSky(ch)) continue;
    if (isWall(ch)) {
      if (id === 1 || id === 2) treeGround(ctx, tx, ty);
      else if (id === 3) basaltWall(ctx, tx, ty, opts.calm);
      else if (id === 4) templeWall(ctx, tx, ty);
      else cliff(ctx, tx, ty);
      continue;
    }
    if (isPathChar(ch)) path(ctx, tx, ty);
    else floor(ctx, tx, ty);
    if (ch === "u") stump(ctx, tx, ty);
    else if (ch === "r") rock(ctx, tx, ty);
    else if (ch === "a") anvil(ctx, tx, ty);
    else if (ch === "i") torchPole(ctx, tx, ty);
    else if (ch === "c") campfire(ctx, tx, ty);
    else if (ch === "n") columnBase(ctx, tx, ty);
    else if (ch === "U") ufuSign(ctx, tx, ty);
    else if (ch === "N") noiseStone(ctx, tx, ty);
    else if (ch === "A") forgeAltar(ctx, tx, ty);
    else if (ch === "V") visionAltar(ctx, tx, ty);
    else if (ch === "S") starsAltar(ctx, tx, ty);
    else if (ch === "P") { ellipse(ctx, tx * TILE + 9, ty * TILE + 14, 5, 2, C.shadow); drawSprite(ctx, "sign", tx * TILE, ty * TILE); }
  }
  forgeHall(ctx);
}

/** Tall layer of the active room: canopies and column capitals, drawn over entities. */
export function drawOver(ctx: Ctx) {
  const id = activeRoom().id;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const walls: [number, number][] = [];
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) {
    const ch = tileAt(tx, ty);
    if (isWall(ch)) walls.push([tx, ty]);
    else if (ch === "n") columnTop(ctx, tx, ty);
  }
  if (id === 1) {
    for (const [tx, ty] of walls) ellipse(ctx, tx * TILE + 9, ty * TILE + 10, 10, 6, "rgba(18,40,20,0.22)");
    for (const [tx, ty] of walls) canopy(ctx, tx, ty);
  } else if (id === 2) {
    for (const [tx, ty] of walls) pine(ctx, tx, ty);
  }
}

/* ---------- sprites and entities ---------- */

const spriteCache = new Map<string, HTMLCanvasElement>();

function spriteCanvas(name: string, flip: boolean): HTMLCanvasElement {
  const key = `${name}${flip ? ":f" : ""}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;
  const s = SPRITES[name]!;
  const cv = document.createElement("canvas");
  cv.width = s.w; cv.height = s.h;
  const c = cv.getContext("2d")!;
  s.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === ".") return;
    c.fillStyle = SPRITE_PALETTE[ch]!;
    c.fillRect(flip ? s.w - 1 - x : x, y, 1, 1);
  }));
  spriteCache.set(key, cv);
  return cv;
}

function drawSprite(ctx: Ctx, name: string, x: number, y: number, flip = false) {
  ctx.drawImage(spriteCanvas(name, flip), Math.round(x), Math.round(y));
}

export interface MonsterView { id: number; x: number; y: number; alive: boolean; flash: boolean; boss: boolean }

export interface FrameState {
  /** Act state the room shows: calmed forge, lit altars, open gate, locked exits. */
  calm: boolean;
  altars: { temple: boolean; tower: boolean };
  gateOpen: boolean;
  locked: readonly Side[];
  t: number;
  hero: { x: number; y: number; dir: Dir; frame: 0 | 1; moving: boolean; blink: boolean };
  chestOpen: boolean;
  chestOpenedAt: number | null;
  highlight: LocationId | null;
  night: boolean;
  reduced: boolean;
  /** Keys "x,y" of cut bushes and tall grass. */
  cut: ReadonlySet<string>;
  gems: readonly { x: number; y: number; kind: DropKind }[];
  leaves: readonly { x: number; y: number; at: number }[];
  pops: readonly { x: number; y: number; at: number; text: string }[];
  /** Smoke puffs where monsters were defeated (tile coords). */
  puffs: readonly { x: number; y: number; at: number }[];
  /** Monsters in pixel coords. */
  monsters: readonly MonsterView[];
  attack: { at: number; dir: Dir } | null;
  /** When the 5-gem secret was found: gold rain, then a gold sword for good. */
  secretAt: number | null;
  /** Victory pose (chest opened, secret found): sword raised for a moment. */
  winAt: number | null;
  /** Epilogue ready: the chest pulses. */
  chestGlow: boolean;
}

function bushAt(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 8, y + 14, 7, 2, C.shadow);
  for (let dy = -6; dy <= 5; dy++) for (let dx = -7; dx <= 7; dx++) {
    const d = dx * dx * 0.8 + dy * dy * 1.2;
    if (d > 44) continue;
    const tone = d > 34 ? theme().bush.edge : dx + dy < -5 ? theme().bush.light : dx + dy > 3 ? theme().bush.shade : theme().bush.body;
    px(ctx, x + 8 + dx, y + 8 + dy, 1, 1, tone);
  }
  for (const [lx, ly] of [[-3, -2], [2, -3], [-1, 2], [3, 1]] as const) {
    px(ctx, x + 8 + lx, y + 8 + ly, 2, 1, theme().bush.shade);
    px(ctx, x + 8 + lx, y + 7 + ly, 1, 1, theme().bush.hi);
  }
}

function stubbleAt(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  for (const [sx, sy] of [[4, 10], [7, 11], [10, 10], [12, 12], [6, 13]] as const) {
    px(ctx, x + sx, y + sy, 1, 2, theme().bush.shade);
    px(ctx, x + sx, y + sy - 1, 1, 1, theme().bush.light);
  }
}

/** Tall grass: two-tone blades that sway with a per-tile phase. */
function tallGrassAt(ctx: Ctx, tx: number, ty: number, t: number, reduced: boolean) {
  const x = tx * TILE, y = ty * TILE;
  const phase = reduced ? 0 : Math.round(Math.sin(t / 420 + tx * 0.9 + ty * 1.7));
  for (let i = 0; i < 7; i++) {
    const bx = x + 1 + i * 2 + Math.floor(hash(tx, ty, i + 90) * 2);
    const h = 7 + Math.floor(hash(tx, ty, i + 95) * 5);
    const base = y + 15;
    px(ctx, bx, base - h + 3, 1, h - 3, theme().tall);
    px(ctx, bx + phase, base - h, 1, 3, i % 2 ? theme().tallLight : theme().light);
  }
  px(ctx, x + 1, y + 14, 14, 2, theme().tallDeep);
}

const GEM_TONES: Record<"green" | "blue" | "red", [string, string, string]> = {
  green: ["#C4F8A8", "#3CC24A", "#1E7A2C"],
  blue: ["#CDEBFF", "#3A7CEB", "#1F4AA8"],
  red: ["#FFC8C0", "#E23B36", "#9A1E1E"],
};
const GEM_ROWS = ["..o..", ".oLo.", "oLMMo", "oMMDo", "oMMDo", ".oDo.", "..o.."];
const HEART_ROWS = [".oo.oo.", "oHMoMMo", "oMMMMMo", ".oMMMo.", "..oMo..", "...o..."];

function dropAt(ctx: Ctx, cx: number, top: number, kind: DropKind) {
  if (kind === "heart") {
    const tone: Record<string, string> = { o: C.ink, H: C.heartLight, M: C.heart };
    HEART_ROWS.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== ".") px(ctx, cx - 3 + x, top + 1 + y, 1, 1, tone[ch]!); }));
    return;
  }
  const [l, m, d] = GEM_TONES[kind];
  const tone: Record<string, string> = { o: C.ink, L: l, M: m, D: d };
  GEM_ROWS.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== ".") px(ctx, cx - 2 + x, top + y, 1, 1, tone[ch]!); }));
}

function leafBurst(ctx: Ctx, tx: number, ty: number, age: number) {
  if (age > 520) return;
  const cx = tx * TILE + 8, cy = ty * TILE + 8;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    const sp = 0.028 + (i % 3) * 0.008;
    const lx = cx + Math.cos(a) * age * sp;
    const ly = cy + Math.sin(a) * age * sp * 0.7 - age * 0.012 + age * age * 0.00005;
    px(ctx, lx, ly, 2, 1, i % 2 ? theme().bush.light : theme().bush.shade);
    if (i % 3 === 0) px(ctx, lx + 1, ly - 1, 1, 1, theme().bush.hi);
  }
}

function puff(ctx: Ctx, tx: number, ty: number, age: number) {
  if (age > 480) return;
  const k = age / 480;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const r = 2 + k * 9;
    ellipse(ctx, tx * TILE + 8 + Math.cos(a) * r, ty * TILE + 8 + Math.sin(a) * r * 0.7 - k * 4, 3.5 * (1 - k) + 1, 3 * (1 - k) + 1, `rgba(236,232,222,${0.9 - k * 0.8})`);
  }
}

/** Day: a bouncing slime. Night: a flapping bat. White when just hit. */
function monster(ctx: Ctx, m: MonsterView, t: number, night: boolean, reduced: boolean) {
  const f = reduced ? 0 : Math.floor((t + m.id * 170) / 220) % 2;
  const x = m.x, y = m.y;
  if (night && !m.boss) {
    const hover = reduced ? 0 : Math.round(Math.sin(t / 180 + m.id) * 2);
    ellipse(ctx, x + 8, y + 14, 4, 1.4, C.shadow);
    const body = m.flash ? "#FFFFFF" : C.bat, wing = m.flash ? "#FFFFFF" : f ? C.batWing : C.batShade;
    const wy = y + 5 + hover;
    if (f) { px(ctx, x + 1, wy - 2, 5, 2, wing); px(ctx, x + 10, wy - 2, 5, 2, wing); px(ctx, x + 3, wy, 3, 2, wing); px(ctx, x + 10, wy, 3, 2, wing); }
    else { px(ctx, x + 1, wy + 1, 5, 2, wing); px(ctx, x + 10, wy + 1, 5, 2, wing); px(ctx, x, wy + 3, 3, 1, wing); px(ctx, x + 13, wy + 3, 3, 1, wing); }
    px(ctx, x + 5, wy - 1, 6, 6, body);
    px(ctx, x + 5, wy - 2, 1, 1, body);
    px(ctx, x + 10, wy - 2, 1, 1, body);
    px(ctx, x + 6, wy + 1, 1, 1, C.glowCore);
    px(ctx, x + 9, wy + 1, 1, 1, C.glowCore);
    return;
  }
  ellipse(ctx, x + 8, y + 14, 6, 1.6, C.shadow);
  const w = 12 + f * 2, h = 9 - f, left = x + 8 - w / 2, top = y + 14 - h;
  const body = m.flash ? "#FFFFFF" : m.boss ? "#C8402E" : C.slime, shade = m.flash ? "#FFFFFF" : m.boss ? "#7E2219" : C.slimeShade;
  for (let j = 0; j < h; j++) {
    const inset = j < 3 ? 3 - j : 0;
    px(ctx, left + inset, top + j, w - inset * 2, 1, j > h - 3 ? shade : body);
  }
  px(ctx, left + 2, top + 2, 2, 2, m.boss ? "#FFB8A8" : C.slimeLight);
  if (m.boss) { px(ctx, left + 3, top - 2, 1, 2, C.gold); px(ctx, left + w / 2 - 1, top - 3, 2, 3, C.gold); px(ctx, left + w - 4, top - 2, 1, 2, C.gold); }
  px(ctx, left + 4, top + 4, 2, 2, C.ink);
  px(ctx, left + w - 6, top + 4, 2, 2, C.ink);
}

const SWING_BASE: Record<Dir, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };

/** Sword arc: blade sweeps 150 degrees clockwise around the hero, with a fading trail. */
function swordSwing(ctx: Ctx, hx: number, hy: number, dir: Dir, k: number, golden = false) {
  const cx = hx + 8, cy = hy + 9;
  const from = SWING_BASE[dir] - (Math.PI * 5) / 12;
  const span = (Math.PI * 5) / 6;
  const now = from + span * k;
  for (let j = 0; j < 14; j++) {
    const a = from + (span * k * j) / 14;
    for (const r of [11, 12, 13]) px(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1, golden ? (r === 13 ? "rgba(255,229,138,0.9)" : "rgba(245,197,66,0.55)") : r === 13 ? "rgba(255,255,255,0.75)" : "rgba(220,240,255,0.45)");
  }
  for (let r = 4; r <= 14; r++) px(ctx, cx + Math.cos(now) * r, cy + Math.sin(now) * r, 1, 1, golden ? (r > 12 ? C.goldShade : C.goldLight) : r > 12 ? C.steelShade : C.steel);
  px(ctx, cx + Math.cos(now) * 3 - 1, cy + Math.sin(now) * 3 - 1, 3, 3, "#8A5A2B");
  px(ctx, cx + Math.cos(now) * 3, cy + Math.sin(now) * 3, 1, 1, "#D9A05B");
}

/** Round wooden shield with an iron rim and the site's gold diamond. */
function shield(ctx: Ctx, x: number, y: number) {
  const ROWS = [".ooooo.", "oiwwwio", "owwgwwo", "owgggwo", "owwgwwo", "oiwwwio", ".ooooo."];
  const tone: Record<string, string> = { o: C.ink, i: C.ironLight, w: C.wood, g: C.gold };
  ROWS.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== ".") px(ctx, x + i, y + j, 1, 1, tone[ch]!); }));
}

/** Where the shield sits for each facing, relative to the sprite's top-left, and whether it is drawn behind the body. */
const SHIELD_AT: Record<Dir, { x: number; y: number; behind: boolean }> = {
  down: { x: 10, y: 13, behind: false },
  up: { x: 5, y: 12, behind: false },
  right: { x: 3, y: 12, behind: false },
  left: { x: 9, y: 12, behind: true },
};

function drawHero(ctx: Ctx, s: FrameState) {
  const { x: hx, y: hy } = s.hero;
  ellipse(ctx, hx + 8, hy + 15, 5, 1.6, C.shadow);
  if (s.hero.blink && Math.floor(s.t / 80) % 2 === 0) return;
  const swing = s.attack ? Math.min(1, (s.t - s.attack.at) / SWING_MS) : 1;
  const swinging = s.attack !== null && swing < 1;
  const frame = swinging ? "atk" : s.hero.moving ? (s.hero.frame === 0 ? "1" : "2") : "0";
  const top = hy - 9;
  if (s.winAt !== null && s.t - s.winAt < 1400) {
    drawSprite(ctx, "hero-down-win", hx, top);
    shield(ctx, hx + 1, top + 13);
    const bx = hx + 12, gold = s.secretAt !== null;
    px(ctx, bx - 1, top - 9, 4, 16, C.ink);
    px(ctx, bx, top - 8, 2, 14, gold ? C.goldLight : C.steel);
    px(ctx, bx + 1, top - 8, 1, 14, gold ? C.gold : C.steelShade);
    px(ctx, bx - 2, top + 5, 6, 2, "#8A5A2B");
    px(ctx, bx - 1, top + 5, 4, 1, "#D9A05B");
    const tw = s.reduced ? 1 : Math.floor((s.t - s.winAt) / 120) % 2;
    px(ctx, bx + 1, top - 13 - tw, 1, 3 + tw * 2, C.goldLight);
    px(ctx, bx - tw, top - 12, 3 + tw * 2, 1, C.goldLight);
    return;
  }
  const sh = SHIELD_AT[s.hero.dir];
  if (swinging && s.hero.dir === "up") swordSwing(ctx, hx, hy, "up", s.reduced ? 0.5 : swing, s.secretAt !== null);
  if (sh.behind) shield(ctx, hx + sh.x, top + sh.y);
  drawSprite(ctx, `hero-${s.hero.dir}-${frame}`, hx, top);
  if (!sh.behind) shield(ctx, hx + sh.x, top + sh.y);
  if (swinging && s.hero.dir !== "up") swordSwing(ctx, hx, hy, s.hero.dir, s.reduced ? 0.5 : swing, s.secretAt !== null);
}

function marker(ctx: Ctx, cx: number, top: number, bob: number, hot: boolean) {
  const y = top - 13 + bob;
  px(ctx, cx - 5, y, 11, 10, hot ? C.gold : C.ink);
  px(ctx, cx - 4, y + 1, 9, 8, "#FFFFFF");
  px(ctx, cx - 1, y + 3, 1, 3, C.ink);
  px(ctx, cx, y + 2, 1, 4, C.ink);
  px(ctx, cx - 1, y + 7, 2, 1, C.ink);
  px(ctx, cx - 1, y + 10, 3, 1, hot ? C.gold : C.ink);
  px(ctx, cx, y + 11, 1, 1, hot ? C.gold : C.ink);
}

function markerAnchor(id: LocationId): { cx: number; top: number } {
  const l = locations().find((v) => v.id === id)!;
  const cx = (l.rect.x + l.rect.w / 2) * TILE;
  const lift = id === "noise" ? 9 : id === "forge" || id === "temple" || id === "tower" ? 5 : 0;
  return { cx, top: l.rect.y * TILE - lift };
}

/* ---------- animated ground ---------- */

function waterTile(ctx: Ctx, tx: number, ty: number, frame: number) {
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, "#2FA9D2");
  dither(ctx, x, y + 9, TILE, 3, "#1F82B8", frame);
  px(ctx, x, y + 12, TILE, 4, "#1F82B8");
  for (let i = 0; i < 3; i++) {
    const wx = (Math.floor(hash(tx, ty, i + 80) * 12) + frame * 2) % 13;
    px(ctx, x + wx, y + 2 + i * 5, 3, 1, "#86E2F4");
  }
}

/** Lava: bright and bubbling while the forge rages, slow molten gold once it is calm. */
function lavaTile(ctx: Ctx, tx: number, ty: number, t: number, calm: boolean, reduced: boolean) {
  const x = tx * TILE, y = ty * TILE;
  const [base, mid, hot, crust] = calm ? ["#C9962A", "#E8B84A", "#FFE58A", "#8A6420"] : ["#C8402E", "#E2584F", "#FFD27A", "#5A1A10"];
  px(ctx, x, y, TILE, TILE, base);
  const f = reduced ? 0 : Math.floor(t / (calm ? 700 : 260)) % 4;
  dither(ctx, x, y, TILE, TILE, mid, (tx + ty + f) % 2);
  for (let i = 0; i < 3; i++) {
    const bx = (Math.floor(hash(tx, ty, i + 20) * 12) + f * 3) % 13, by = Math.floor(hash(tx, ty, i + 30) * 12) + 1;
    px(ctx, x + bx, y + by, 3, 2, hot);
  }
  const land = (nx: number, ny: number) => tileAt(nx, ny) !== "~";
  if (land(tx, ty - 1)) px(ctx, x, y, TILE, 2, crust);
  if (land(tx - 1, ty)) px(ctx, x, y, 2, TILE, crust);
  if (land(tx + 1, ty)) px(ctx, x + TILE - 2, y, 2, TILE, crust);
  if (land(tx, ty + 1)) px(ctx, x, y + TILE - 2, TILE, 2, crust);
}

function flowers(ctx: Ctx, tx: number, ty: number, frame: number) {
  const x = tx * TILE, y = ty * TILE;
  for (const [fx, fy, petal] of [[4, 5, "#FFFFFF"], [11, 10, "#E0524B"], [9, 3, "#F5C542"]] as const) {
    px(ctx, x + fx, y + fy + 2, 1, 3, theme().tall);
    px(ctx, x + fx - 1 + frame, y + fy, 3, 1, petal);
    px(ctx, x + fx + frame, y + fy - 1, 1, 3, petal);
    px(ctx, x + fx + frame, y + fy, 1, 1, C.gold);
  }
}

function flame(ctx: Ctx, x: number, y: number, t: number, reduced: boolean, seed: number, gold = false) {
  const f = reduced ? 0 : Math.floor((t + seed * 97) / 120) % 3;
  px(ctx, x - 2, y - 2 - f, 4, 4 + f, gold ? C.goldShade : C.ember);
  px(ctx, x - 1, y - 4 - f, 2, 4, gold ? C.gold : C.glow);
  px(ctx, x - 1, y - 1, 2, 2, gold ? C.goldLight : C.glowCore);
}

/** Static noise flickering over the standing stone: the "ruído" of the forest. */
function noiseGlitch(ctx: Ctx, tx: number, ty: number, t: number, reduced: boolean, cleared: boolean) {
  if (cleared) {
    px(ctx, tx * TILE + 6, ty * TILE - 5, 4, 12, "rgba(150,230,200,0.35)");
    return;
  }
  const f = reduced ? 0 : Math.floor(t / 110);
  for (let i = 0; i < 7; i++) {
    const gx = tx * TILE + 3 + Math.floor(hash(f, i, 1) * 9), gy = ty * TILE - 8 + Math.floor(hash(f, i, 2) * 20);
    px(ctx, gx, gy, 1 + Math.floor(hash(f, i, 3) * 3), 1, i % 2 ? "rgba(255,80,200,0.75)" : "rgba(80,230,255,0.75)");
  }
}

/** Soft pulsing halo, used for lit altars and the chest. */
function halo(ctx: Ctx, cx: number, cy: number, r: number, rgb: string, a: number) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}

/* ---------- gates: bramble, portcullis, sealed door ---------- */

function drawGate(ctx: Ctx, s: FrameState) {
  const b = buildingBox("G");
  if (!b) return;
  const id = activeRoom().id;
  const pulse = s.reduced ? 0.5 : 0.5 + 0.5 * Math.sin(s.t / 300);
  if (id === 2) {
    if (s.gateOpen) {
      for (const [dx, dy] of [[2, 12], [9, 13], [12, 10]] as const) { px(ctx, b.x + dx, b.y + dy, 3, 1, "#4A2F4F"); px(ctx, b.x + dx + 1, b.y + dy - 1, 1, 1, "#6B3F6E"); }
      return;
    }
    // thorny bramble wall with a violet "noise" glow
    halo(ctx, b.x + 8, b.y + 8, 14, "190,90,220", 0.18 + pulse * 0.2);
    for (let j = 0; j < 16; j += 3) for (let i = 0; i < 16; i += 2) {
      const k = hash(i, j, 41);
      px(ctx, b.x + i, b.y + j + Math.round(Math.sin(i * 0.9 + j) * 1.5), 2, 2, k > 0.5 ? "#4A2F4F" : "#2E1C32");
      if (k > 0.75) px(ctx, b.x + i + 1, b.y + j - 1, 1, 1, "#E0C0F0");
    }
    px(ctx, b.x, b.y - 4, 16, 4, "#2E1C32");
    return;
  }
  if (id === 3) {
    if (s.gateOpen) {
      // raised portcullis: only the spikes peek from the lintel
      px(ctx, b.x, b.y - 2, b.w, 3, C.iron);
      for (let i = 1; i < b.w; i += 4) px(ctx, b.x + i, b.y + 1, 2, 2, C.ironLight);
      return;
    }
    px(ctx, b.x, b.y, b.w, b.h, "rgba(10,6,5,0.75)");
    for (let i = 1; i < b.w; i += 4) { px(ctx, b.x + i, b.y - 2, 2, b.h + 2, C.iron); px(ctx, b.x + i, b.y - 2, 1, b.h + 2, C.ironLight); }
    for (let j = 2; j < b.h; j += 5) px(ctx, b.x, b.y + j, b.w, 1, C.iron);
    for (let i = 0; i < 3; i++) px(ctx, b.x + 6 + i * 8, b.y + 3, 3, 3, `rgba(226,88,79,${0.5 + pulse * 0.5})`);
    return;
  }
  if (id === 4) {
    if (s.gateOpen) {
      // the seal slid away: marble stairs climb north
      for (let i = 0; i < 4; i++) {
        px(ctx, b.x, b.y + i * 4, b.w, 4, i % 2 ? C.marbleShade : C.marble);
        px(ctx, b.x, b.y + i * 4, b.w, 1, C.marbleLight);
      }
      px(ctx, b.x - 1, b.y, 1, b.h, C.goldShade);
      px(ctx, b.x + b.w, b.y, 1, b.h, C.goldShade);
      return;
    }
    px(ctx, b.x, b.y, b.w, b.h, "#3A4660");
    px(ctx, b.x, b.y, b.w, 1, "#6A7BA0");
    px(ctx, b.x + b.w / 2, b.y, 1, b.h, "#1E2740");
    ellipse(ctx, b.x + b.w / 2, b.y + 8, 7, 3.5, C.goldShade);
    ellipse(ctx, b.x + b.w / 2, b.y + 8, 5.5, 2.5, `rgba(255,229,138,${0.6 + pulse * 0.4})`);
    ellipse(ctx, b.x + b.w / 2, b.y + 8, 2, 2, "#24468F");
  }
}

/* ---------- atmosphere: what makes each room feel like a different place ---------- */

function butterflies(ctx: Ctx, t: number) {
  for (let i = 0; i < 3; i++) {
    const bx = 60 + i * 90 + Math.sin(t / 900 + i * 2) * 30, by = 50 + i * 40 + Math.sin(t / 500 + i) * 12;
    const flap = Math.floor(t / 140 + i) % 2;
    const c = ["#FFFFFF", "#F5C542", "#86E2F4"][i]!;
    px(ctx, bx - 2, by - (flap ? 1 : 0), 2, flap ? 2 : 1, c);
    px(ctx, bx + 1, by - (flap ? 1 : 0), 2, flap ? 2 : 1, c);
    px(ctx, bx, by, 1, 2, C.ink);
  }
}

function fog(ctx: Ctx, t: number, reduced: boolean) {
  ctx.fillStyle = "rgba(8,22,18,0.22)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (let band = 0; band < 3; band++) {
    const drift = reduced ? 0 : (t * (0.006 + band * 0.003) * (band % 2 ? 1 : -1));
    const y = 34 + band * 56 + (reduced ? 0 : Math.sin(t / 2600 + band) * 5);
    for (let i = 0; i < 5; i++) {
      const x = ((i * 90 + band * 40 + drift) % (VIEW_W + 120) + VIEW_W + 120) % (VIEW_W + 120) - 60;
      ellipse(ctx, x, y, 52, 9, "rgba(214,232,224,0.13)");
    }
  }
}

function sparks(ctx: Ctx, t: number, calm: boolean, reduced: boolean) {
  if (!calm) {
    const heat = reduced ? 0.08 : 0.06 + 0.04 * Math.sin(t / 400);
    ctx.fillStyle = `rgba(200,60,30,${heat})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  } else {
    ctx.fillStyle = "rgba(245,197,66,0.07)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (reduced) return;
  const n = calm ? 10 : 22;
  for (let i = 0; i < n; i++) {
    const speed = 0.02 + hash(i, 4, 9) * 0.03;
    const x = hash(i, 1, 9) * VIEW_W + Math.sin(t / 300 + i) * 3;
    const y = VIEW_H - ((t * speed + hash(i, 2, 9) * VIEW_H) % VIEW_H);
    px(ctx, x, y, 1, i % 3 ? 1 : 2, calm ? (i % 2 ? C.goldLight : C.gold) : i % 2 ? C.glowCore : C.ember);
  }
}

function lightBeams(ctx: Ctx, t: number, reduced: boolean) {
  for (let i = 0; i < 3; i++) {
    const a = reduced ? 0.07 : 0.05 + 0.035 * (0.5 + 0.5 * Math.sin(t / 1300 + i * 2));
    const x0 = 40 + i * 110;
    ctx.fillStyle = `rgba(255,240,200,${a})`;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + 22, 0);
    ctx.lineTo(x0 + 62, VIEW_H);
    ctx.lineTo(x0 + 30, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }
  if (reduced) return;
  for (let i = 0; i < 12; i++) {
    const x = (hash(i, 7, 3) * VIEW_W + t * 0.004 * (i % 2 ? 1 : -1) + VIEW_W) % VIEW_W;
    const y = (hash(i, 8, 3) * VIEW_H + Math.sin(t / 900 + i) * 6 + VIEW_H) % VIEW_H;
    px(ctx, x, y, 1, 1, "rgba(255,240,200,0.6)");
  }
}

function summitSky(ctx: Ctx, t: number, reduced: boolean) {
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(hash(i, 3, 5) * VIEW_W), y = Math.floor(hash(i, 4, 5) * 34);
    const on = reduced ? true : (Math.floor(t / 400) + i) % 5 !== 0;
    if (on) px(ctx, x, y, 1, 1, i % 4 ? "rgba(255,255,255,0.85)" : C.goldLight);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, 48);
  ctx.clip();
  for (let i = 0; i < 4; i++) {
    const x = ((i * 95 + (reduced ? 0 : t * 0.005)) % (VIEW_W + 80)) - 40, y = 30 + (i % 2) * 9;
    ellipse(ctx, x, y, 22, 4, "rgba(255,220,230,0.35)");
    ellipse(ctx, x + 10, y - 2, 12, 3, "rgba(255,235,240,0.4)");
  }
  ctx.restore();
  if (reduced) return;
  for (let i = 0; i < 10; i++) {
    const x = hash(i, 5, 6) * VIEW_W + Math.sin(t / 700 + i) * 4;
    const y = VIEW_H - ((t * (0.01 + hash(i, 6, 6) * 0.012) + hash(i, 7, 6) * 120) % 120);
    px(ctx, x, y, 1, 1, "rgba(255,229,138,0.8)");
  }
}

/* ---------- exits ---------- */

const ARROW: Record<Side, readonly string[]> = {
  east: ["oo...", "ogo..", "oggo.", "ogggo", "oggo.", "ogo..", "oo..."],
  west: ["...oo", "..ogo", ".oggo", "ogggo", ".oggo", "..ogo", "...oo"],
  north: ["...o...", "..ogo..", ".oggo..", "oggggo.", "ooooooo"].map((r) => r.slice(0, 7)),
  south: ["ooooooo", "oggggo.", ".oggo..", "..ogo..", "...o..."],
};

/** Pulsing gold chevrons on every exit (grey with a padlock while a gate keeps it shut). */
function exitArrows(ctx: Ctx, s: FrameState) {
  const room = activeRoom();
  for (const side of Object.keys(room.exits) as Side[]) {
    const tiles = openings(side);
    if (!tiles.length) continue;
    const locked = s.locked.includes(side);
    const mid = tiles[Math.floor(tiles.length / 2)]!;
    const first = tiles[0]!, last = tiles[tiles.length - 1]!;
    const bob = s.reduced || locked ? 0 : Math.round((0.5 + 0.5 * Math.sin(s.t / 220)) * 2);
    const a = locked ? 0.15 : s.reduced ? 0.3 : 0.2 + 0.2 * (0.5 + 0.5 * Math.sin(s.t / 300));
    ctx.fillStyle = locked ? `rgba(160,160,170,${a})` : `rgba(255,229,138,${a})`;
    if (side === "east") ctx.fillRect(VIEW_W - 3, first.y * TILE, 3, (last.y - first.y + 1) * TILE);
    if (side === "west") ctx.fillRect(0, first.y * TILE, 3, (last.y - first.y + 1) * TILE);
    if (side === "north") ctx.fillRect(first.x * TILE, 0, (last.x - first.x + 1) * TILE, 3);
    if (side === "south") ctx.fillRect(first.x * TILE, VIEW_H - 3, (last.x - first.x + 1) * TILE, 3);
    const rows = ARROW[side];
    const w = rows[0]!.length, h = rows.length;
    const span = (last.x - first.x + 1) * TILE;
    let ax = 0, ay = 0;
    if (side === "east") { ax = VIEW_W - w - 3 + bob; ay = mid.y * TILE + 8 - Math.floor(h / 2); }
    if (side === "west") { ax = 3 - bob; ay = mid.y * TILE + 8 - Math.floor(h / 2); }
    if (side === "north") { ax = first.x * TILE + span / 2 - Math.floor(w / 2); ay = 3 - bob; }
    if (side === "south") { ax = first.x * TILE + span / 2 - Math.floor(w / 2); ay = VIEW_H - h - 3 + bob; }
    const fill = locked ? "#A9A9B4" : C.gold;
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== ".") px(ctx, ax + i, ay + j, 1, 1, ch === "o" ? C.ink : fill); }));
    if (locked) {
      const lx = ax + Math.floor(w / 2) - 2, ly = ay + (side === "south" ? -8 : h + 2);
      px(ctx, lx, ly + 2, 5, 4, C.ink);
      px(ctx, lx + 1, ly + 3, 3, 2, "#A9A9B4");
      px(ctx, lx + 1, ly, 1, 2, C.ink);
      px(ctx, lx + 3, ly, 1, 2, C.ink);
      px(ctx, lx + 2, ly - 1, 1, 1, C.ink);
    }
  }
}

/** One frame of the active room. */
export function drawFrame(ctx: Ctx, base: HTMLCanvasElement, over: HTMLCanvasElement, s: FrameState) {
  const id = activeRoom().id;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.drawImage(base, 0, 0);
  const slow = s.reduced ? 0 : Math.floor(s.t / 500) % 2;
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) {
    const ch = tileAt(tx, ty);
    if (ch === "~") { if (id === 3) lavaTile(ctx, tx, ty, s.t, s.calm, s.reduced); else waterTile(ctx, tx, ty, slow); }
    else if (ch === "*") flowers(ctx, tx, ty, slow);
    else if (ch === "N") noiseGlitch(ctx, tx, ty, s.t, s.reduced, s.gateOpen);
  }
  for (const g of tallGrass()) {
    if (s.cut.has(`${g.x},${g.y}`)) stubbleAt(ctx, g.x, g.y);
    else tallGrassAt(ctx, g.x, g.y, s.t, s.reduced);
  }
  for (const b of bushes()) {
    if (s.cut.has(`${b.x},${b.y}`)) stubbleAt(ctx, b.x, b.y);
    else bushAt(ctx, b.x, b.y);
  }
  drawGate(ctx, s);
  s.gems.forEach((g, i) => {
    const bob = s.reduced ? 0 : Math.round(Math.sin(s.t / 260 + i));
    ellipse(ctx, g.x * TILE + 8, g.y * TILE + 13, 3, 1, C.shadow);
    dropAt(ctx, g.x * TILE + 8, g.y * TILE + 4 + bob, g.kind);
  });
  if (!s.reduced) for (const l of s.leaves) leafBurst(ctx, l.x, l.y, s.t - l.at);

  // fires, furnace and altar glows
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) {
    const ch = tileAt(tx, ty);
    if (ch === "i") flame(ctx, tx * TILE + 8, ty * TILE + 3, s.t, s.reduced, tx, id === 3 && s.calm);
    else if (ch === "c") {
      const f = s.reduced ? 0 : Math.floor(s.t / 110) % 3;
      px(ctx, tx * TILE + 5, ty * TILE + 3 - f, 6, 6 + f, C.ember);
      px(ctx, tx * TILE + 6, ty * TILE + 1 - f, 4, 6, C.glow);
      px(ctx, tx * TILE + 7, ty * TILE + 4, 2, 3, C.glowCore);
      if (!s.reduced) for (let k = 0; k < 3; k++) {
        const age = (s.t / 30 + k * 12) % 36;
        ellipse(ctx, tx * TILE + 8 + Math.sin(age / 6 + k) * 2, ty * TILE - age * 0.6, 1.5 + age / 18, 1.5 + age / 18, `rgba(220,220,210,${0.5 - age / 80})`);
      }
    } else if (ch === "A" && s.calm) halo(ctx, tx * TILE + 8, ty * TILE + 6, 18, "255,229,138", s.reduced ? 0.45 : 0.3 + 0.2 * Math.sin(s.t / 260));
    else if (ch === "V" && s.altars.temple) halo(ctx, tx * TILE + 8, ty * TILE + 6, 16, "134,226,244", 0.45);
    else if (ch === "S" && s.altars.tower) halo(ctx, tx * TILE + 8, ty * TILE + 6, 16, "255,229,138", 0.45);
  }
  const hall = buildingBox("F");
  if (hall) {
    const sf = s.reduced ? 0 : Math.floor(s.t / 260) % 3;
    for (let i = 0; i < 3; i++) {
      const k = (i + sf) % 3;
      ellipse(ctx, hall.x + hall.w - 9 + k, hall.y - 14 - k * 5, 2.2 + k * 0.7, 2.2 + k * 0.7, k === 2 ? "rgba(120,110,105,0.5)" : "rgba(90,80,76,0.8)");
    }
    const flick = s.reduced ? 0 : Math.floor(s.t / 140) % 2;
    px(ctx, hall.x + 6, hall.y + 28, 7, 4, s.calm ? C.goldShade : C.ember);
    px(ctx, hall.x + 7, hall.y + 29 - flick, 5, 3, s.calm ? C.gold : C.glow);
    px(ctx, hall.x + 8, hall.y + 30, 3, 2, s.calm ? C.goldLight : C.glowCore);
  }
  const chest = locations().find((l) => l.id === "chest");
  if (chest) {
    const cx = chest.rect.x * TILE, cy = chest.rect.y * TILE;
    // golden pedestal under the chest
    px(ctx, cx - 2, cy + 11, 20, 4, C.goldShade);
    px(ctx, cx - 2, cy + 11, 20, 1, C.goldLight);
    if (s.chestGlow) halo(ctx, cx + 8, cy + 8, 20, "255,229,138", s.reduced ? 0.45 : 0.3 + 0.25 * (0.5 + 0.5 * Math.sin(s.t / 220)));
    drawSprite(ctx, s.chestOpen ? "chest-open" : "chest", cx, cy);
    if (s.chestOpenedAt !== null && s.t - s.chestOpenedAt < 1400) {
      const rise = s.reduced ? 10 : Math.min(12, (s.t - s.chestOpenedAt) / 50);
      px(ctx, cx + 4, cy - 2 - rise, 8, 10, C.marbleLight);
      px(ctx, cx + 4, cy - 2 - rise, 8, 1, C.goldShade);
      px(ctx, cx + 4, cy + 7 - rise, 8, 1, C.goldShade);
      for (let l = 0; l < 3; l++) px(ctx, cx + 6, cy + 1 + l * 2 - rise, 4, 1, C.ink);
    }
  }

  // entities sorted by Y: whoever is lower on screen is in front
  const ents: { y: number; draw: () => void }[] = [{ y: s.hero.y, draw: () => drawHero(ctx, s) }];
  for (const m of s.monsters) if (m.alive) ents.push({ y: m.y, draw: () => monster(ctx, m, s.t, s.night, s.reduced) });
  ents.sort((a, b) => a.y - b.y).forEach((e) => e.draw());
  if (!s.reduced) for (const p of s.puffs) puff(ctx, p.x, p.y, s.t - p.at);

  ctx.drawImage(over, 0, 0);

  if (id === 1 && !s.reduced && !s.night) butterflies(ctx, s.t);
  else if (id === 2) fog(ctx, s.t, s.reduced);
  else if (id === 3) sparks(ctx, s.t, s.calm, s.reduced);
  else if (id === 4) lightBeams(ctx, s.t, s.reduced);
  else if (id === 5) summitSky(ctx, s.t, s.reduced);

  for (const p of s.pops) {
    const age = s.t - p.at;
    if (age > 700) continue;
    const rise = s.reduced ? 6 : Math.min(10, age / 40);
    ctx.font = "8px monospace";
    ctx.fillStyle = C.ink;
    ctx.fillText(p.text, p.x * TILE + 4, p.y * TILE - rise + 1);
    ctx.fillStyle = C.goldLight;
    ctx.fillText(p.text, p.x * TILE + 3, p.y * TILE - rise);
  }

  if (s.secretAt !== null && !s.reduced) goldRain(ctx, s.t - s.secretAt);
  if (s.night) drawNight(ctx, s);

  locations().forEach((l, i) => {
    const a = markerAnchor(l.id);
    const bob = s.reduced ? 0 : Math.round(Math.sin(s.t / 380 + i * 1.3) * 1.5);
    marker(ctx, a.cx, a.top, bob, s.highlight === l.id);
    if (s.highlight === l.id) {
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.lineDashOffset = s.reduced ? 0 : -Math.floor(s.t / 120);
      ctx.strokeRect(l.rect.x * TILE - 1.5, l.rect.y * TILE - 1.5, l.rect.w * TILE + 3, l.rect.h * TILE + 3);
      ctx.setLineDash([]);
    }
  });
  exitArrows(ctx, s);
}

/** Easter egg: golden diamonds fall over the whole room for three seconds. */
function goldRain(ctx: Ctx, age: number) {
  if (age > 3000) return;
  for (let i = 0; i < 40; i++) {
    const x = (hash(i, 1, 7) * VIEW_W + Math.sin(age / 300 + i) * 6) | 0;
    const y = ((hash(i, 2, 7) * -VIEW_H) + age * (0.06 + hash(i, 3, 7) * 0.05)) | 0;
    if (y < -4 || y > VIEW_H) continue;
    const c = i % 3 === 0 ? C.goldLight : C.gold;
    px(ctx, x, y - 1, 1, 1, c); px(ctx, x - 1, y, 3, 1, c); px(ctx, x, y + 1, 1, 1, c);
  }
}

let nightCanvas: HTMLCanvasElement | null = null;

/** Night: darkness with light cut out around the hero and every fire, lava pool, altar and the chest. */
function drawNight(ctx: Ctx, s: FrameState) {
  nightCanvas ??= Object.assign(document.createElement("canvas"), { width: VIEW_W, height: VIEW_H });
  const n = nightCanvas.getContext("2d")!;
  n.globalCompositeOperation = "source-over";
  n.clearRect(0, 0, VIEW_W, VIEW_H);
  n.fillStyle = "rgba(14, 16, 34, 0.6)";
  n.fillRect(0, 0, VIEW_W, VIEW_H);
  n.globalCompositeOperation = "destination-out";
  const lights: [number, number, number][] = [[s.hero.x + 8, s.hero.y + 8, 34]];
  const warm: [number, number, number][] = [];
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) {
    const ch = tileAt(tx, ty), cx = tx * TILE + 8, cy = ty * TILE + 6;
    if (ch === "i") { lights.push([cx, ty * TILE + 2, 22]); warm.push([cx, ty * TILE + 2, 12]); }
    else if (ch === "c") { lights.push([cx, cy, 32]); warm.push([cx, cy, 16]); }
    else if (ch === "~" && activeRoom().id === 3) lights.push([cx, cy + 2, 14]);
    else if (ch === "A" || ch === "V" || ch === "S" || ch === "N") lights.push([cx, cy, 18]);
    else if (ch === "B") lights.push([cx, cy, s.chestOpen ? 26 : 16]);
    else if (ch === "k") lights.push([cx, cy, 14]);
  }
  const hall = buildingBox("F");
  if (hall) { lights.push([hall.x + 10, hall.y + 30, 28]); warm.push([hall.x + 10, hall.y + 30, 16]); }
  for (const [x, y, r] of lights) {
    const g = n.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(0,0,0,0.95)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    n.fillStyle = g;
    n.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.drawImage(nightCanvas, 0, 0);
  ctx.globalCompositeOperation = "lighter";
  for (const [x, y, r] of warm) {
    const w = ctx.createRadialGradient(x, y, 0, x, y, r);
    w.addColorStop(0, "rgba(242,165,65,0.45)");
    w.addColorStop(1, "rgba(242,165,65,0)");
    ctx.fillStyle = w;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = "source-over";
}
