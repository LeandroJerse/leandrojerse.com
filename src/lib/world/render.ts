import { LOCATIONS, MAP_H, MAP_W, TILE, tileAt, type LocationId } from "./map";
import { SPRITES, SPRITE_PALETTE } from "./sprites";
import { BUSHES, TALL_GRASS, type DropKind } from "./field";
import type { Dir } from "./engine";

/**
 * Overworld renderer (DESIGN.md §5–6). Layers, back to front:
 * ground (cached) → animated ground (water, grass, bushes) → entities sorted by Y → tree canopies (cached) → markers → night.
 */
export const VIEW_W = MAP_W * TILE;
export const VIEW_H = MAP_H * TILE;
export const SWING_MS = 200;

type Ctx = CanvasRenderingContext2D;

const C = {
  grass: "#58B048", grassDark: "#3F8E3A", grassDeep: "#33793A", grassLight: "#8CD464", grassTall: "#2F7A30", grassTallLight: "#74C458",
  dirt: "#D6A65C", dirtDark: "#B07C38", dirtLight: "#ECCB8C", dirtEdge: "#7E5224",
  water: "#2FA9D2", waterDeep: "#1F82B8", waterLight: "#86E2F4", foam: "#E4FBFF",
  leafHi: "#A6E070", leafLight: "#5DBA48", leaf: "#2F8C38", leafShade: "#1F6A2C", leafEdge: "#123F1C",
  leaf2Light: "#6CC25A", leaf2: "#3A9A44", leaf2Shade: "#256F30",
  trunk: "#7A4E2D", trunkShade: "#5A3820", trunkLight: "#9C6A40",
  bushHi: "#B6EC7A", bushLight: "#7ACC50", bush: "#4FA83A", bushShade: "#327F2C", bushEdge: "#17421A",
  stone: "#A3A194", stoneShade: "#7E7C70", stoneDark: "#5E5C53", stoneLight: "#C6C4B6", moss: "#5E8F3A", mossLight: "#86B552",
  roof: "#A8452F", roofShade: "#7F3222", roofLight: "#CB6347", eave: "#5C261A",
  timber: "#5A3A22", plaster: "#E3D3B0", plasterShade: "#C2AE86",
  marble: "#E2DCCB", marbleShade: "#B3AC99", marbleLight: "#F6F2E6",
  towerRoof: "#3D5BAF", towerRoofShade: "#2A3F80", towerRoofLight: "#5A7AD0", flag: "#C8402E", flagShade: "#8E2A1E",
  wood: "#9C6B3E", woodDark: "#6B4423", woodLight: "#C9925A",
  gold: "#F5C542", goldShade: "#C9962A", goldLight: "#FFE58A", ink: "#1C2433", glow: "#F2A541", glowCore: "#FFD27A", ember: "#E2584F",
  steel: "#E4ECF4", steelShade: "#9AA8B8", iron: "#4A4F5C", ironLight: "#7A8090", shieldFace: "#C8402E", shieldDark: "#8E2A1E",
  slime: "#4FB8E0", slimeShade: "#2F82B0", slimeLight: "#B8ECFF", bat: "#5A3F7A", batShade: "#3A2852", batWing: "#7A5AA0",
  heart: "#E0524B", heartLight: "#FF9A8F",
  shadow: "rgba(20, 24, 40, 0.28)",
};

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

const isPathChar = (ch: string) => ch === ":" || ch === "f" || ch === "v" || ch === "s";
const isWater = (ch: string) => ch === "~";
const isTree = (ch: string) => ch === "T";

/* ---------- ground ---------- */

function grass(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, C.grass);
  if (hash(tx, ty, 3) > 0.55) dither(ctx, x + Math.floor(hash(tx, ty, 4) * 6), y + Math.floor(hash(tx, ty, 5) * 6), 8, 6, C.grassDark, tx % 2);
  for (let i = 0; i < 6; i++) {
    const gx = Math.floor(hash(tx, ty, i) * 15), gy = Math.floor(hash(tx, ty, i + 9) * 14);
    px(ctx, x + gx, y + gy, 1, 2, C.grassDark);
    px(ctx, x + gx, y + gy, 1, 1, C.grassLight);
  }
}

/** Packed-dirt trail: ochre with pebbles, a dark rim and rounded outer corners. */
function path(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, C.dirt);
  dither(ctx, x + 2, y + 2, 12, 12, "rgba(176,124,56,0.35)", (tx + ty) % 2);
  for (let i = 0; i < 6; i++) {
    const gx = Math.floor(hash(tx, ty, i + 40) * 14) + 1, gy = Math.floor(hash(tx, ty, i + 50) * 14) + 1;
    px(ctx, x + gx, y + gy, 2, 1, i % 2 ? C.dirtDark : C.dirtLight);
  }
  const open = (nx: number, ny: number) => !isPathChar(tileAt(nx, ny)) && tileAt(nx, ny) !== "=";
  const up = open(tx, ty - 1), down = open(tx, ty + 1), left = open(tx - 1, ty), right = open(tx + 1, ty);
  if (up) { px(ctx, x, y, TILE, 1, C.dirtEdge); px(ctx, x, y + 1, TILE, 1, C.dirtDark); }
  if (down) { px(ctx, x, y + TILE - 1, TILE, 1, C.dirtEdge); px(ctx, x, y + TILE - 2, TILE, 1, C.dirtLight); }
  if (left) { px(ctx, x, y, 1, TILE, C.dirtEdge); px(ctx, x + 1, y, 1, TILE, C.dirtDark); }
  if (right) { px(ctx, x + TILE - 1, y, 1, TILE, C.dirtEdge); px(ctx, x + TILE - 2, y, 1, TILE, C.dirtDark); }
  const corner = (on: boolean, sx: 1 | -1, sy: 1 | -1) => {
    if (!on) return;
    const ox = sx === 1 ? x : x + TILE - 1, oy = sy === 1 ? y : y + TILE - 1;
    for (const [cx, cy] of [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 1]] as const) px(ctx, ox + cx * sx, oy + cy * sy, 1, 1, C.grass);
    for (const [cx, cy] of [[3, 0], [2, 1], [1, 2], [0, 3]] as const) px(ctx, ox + cx * sx, oy + cy * sy, 1, 1, C.dirtEdge);
  };
  corner(up && left, 1, 1);
  corner(up && right, -1, 1);
  corner(down && left, 1, -1);
  corner(down && right, -1, -1);
}

function bridge(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, C.wood);
  for (let i = 0; i < TILE; i += 4) { px(ctx, x + i, y + 2, 1, 12, C.woodDark); px(ctx, x + i + 1, y + 2, 1, 12, C.woodLight); }
  px(ctx, x, y, TILE, 2, C.woodDark);
  px(ctx, x, y, TILE, 1, C.woodLight);
  px(ctx, x, y + 14, TILE, 2, C.woodDark);
  px(ctx, x, y + 13, TILE, 1, C.shadow);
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
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 9, y + 13, 7, 2, C.shadow);
  for (let dy = -5; dy <= 4; dy++) for (let dx = -6; dx <= 6; dx++) {
    const d = dx * dx * 0.7 + dy * dy * 1.3;
    if (d > 30) continue;
    const tone = d > 22 ? C.stoneDark : dx + dy < -3 ? C.stoneLight : dx + dy > 3 ? C.stoneShade : C.stone;
    px(ctx, x + 8 + dx, y + 9 + dy, 1, 1, tone);
  }
  dither(ctx, x + 4, y + 4, 7, 3, C.moss, 0);
  px(ctx, x + 5, y + 4, 3, 1, C.mossLight);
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

function waterTile(ctx: Ctx, tx: number, ty: number, frame: number) {
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, C.water);
  dither(ctx, x, y + 9, TILE, 3, C.waterDeep, frame);
  px(ctx, x, y + 12, TILE, 4, C.waterDeep);
  for (let i = 0; i < 3; i++) {
    const wx = (Math.floor(hash(tx, ty, i + 80) * 12) + frame * 2) % 13;
    px(ctx, x + wx, y + 2 + i * 5, 3, 1, C.waterLight);
  }
  const land = (nx: number, ny: number) => { const ch = tileAt(nx, ny); return !isWater(ch) && ch !== "=" && ny >= 0; };
  if (land(tx - 1, ty)) { px(ctx, x, y, 1, TILE, C.waterDeep); for (let i = frame; i < TILE; i += 2) px(ctx, x + 1, y + i, 1, 1, C.foam); }
  if (land(tx + 1, ty)) { px(ctx, x + TILE - 1, y, 1, TILE, C.waterDeep); for (let i = 1 - frame; i < TILE; i += 2) px(ctx, x + TILE - 2, y + i, 1, 1, C.foam); }
  if (land(tx, ty + 1)) for (let i = frame; i < TILE; i += 2) px(ctx, x + i, y + TILE - 1, 1, 1, C.foam);
}

function flowers(ctx: Ctx, tx: number, ty: number, frame: number) {
  const x = tx * TILE, y = ty * TILE;
  for (const [fx, fy, petal] of [[4, 5, "#FFFFFF"], [11, 10, "#E0524B"], [9, 3, "#F5C542"]] as const) {
    px(ctx, x + fx, y + fy + 2, 1, 3, C.grassTall);
    px(ctx, x + fx - 1 + frame, y + fy, 3, 1, petal);
    px(ctx, x + fx + frame, y + fy - 1, 1, 3, petal);
    px(ctx, x + fx + frame, y + fy, 1, 1, C.gold);
  }
}

/* ---------- trees: trunks on the ground layer, canopies on top ---------- */

function treeGround(ctx: Ctx, tx: number, ty: number) {
  grass(ctx, tx, ty);
  dither(ctx, tx * TILE, ty * TILE, TILE, TILE, C.grassDeep, 0);
  if (isTree(tileAt(tx, ty + 1))) return;
  const x = tx * TILE + Math.round((hash(tx, ty, 1) - 0.5) * 3), y = ty * TILE;
  ellipse(ctx, x + 9, y + 14, 8, 2.5, C.shadow);
  px(ctx, x + 6, y + 9, 5, 6, C.trunk);
  px(ctx, x + 9, y + 9, 2, 6, C.trunkShade);
  px(ctx, x + 6, y + 9, 1, 6, C.trunkLight);
  px(ctx, x + 4, y + 14, 3, 1, C.trunkShade);
  px(ctx, x + 10, y + 14, 3, 1, C.trunkShade);
}

/** Full 16-bit canopy that spills over its tile: rim, body, shade, sun-lit lobes and leaf clusters. */
function canopy(ctx: Ctx, tx: number, ty: number) {
  const alt = hash(tx, ty, 7) > 0.5;
  const r = 9 + Math.floor(hash(tx, ty, 8) * 3);
  const cx = tx * TILE + 8 + Math.round((hash(tx, ty, 1) - 0.5) * 4);
  const cy = ty * TILE + 4 + Math.round((hash(tx, ty, 2) - 0.5) * 3);
  const light = alt ? C.leaf2Light : C.leafLight, body = alt ? C.leaf2 : C.leaf, shade = alt ? C.leaf2Shade : C.leafShade;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    // lumpy outline from three overlapping lobes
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
  px(ctx, cx - r * 0.6, cy - r * 0.4, 2, 1, C.leafHi);
}

/* ---------- buildings ---------- */

function buildingBox(ch: string): { x: number; y: number; w: number; h: number } {
  let x0 = MAP_W, y0 = MAP_H, x1 = -1, y1 = -1;
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (tileAt(x, y) === ch) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return { x: x0 * TILE, y: y0 * TILE, w: (x1 - x0 + 1) * TILE, h: (y1 - y0 + 1) * TILE };
}

function stoneWall(ctx: Ctx, x: number, y: number, w: number, h: number, mossy = false) {
  px(ctx, x, y, w, h, C.stone);
  for (let row = 0; row * 5 < h; row++) {
    px(ctx, x, y + row * 5 + 4, w, 1, C.stoneShade);
    for (let col = (row % 2) * 4 + 2; col < w; col += 8) {
      px(ctx, x + col, y + row * 5, 1, 4, C.stoneShade);
      px(ctx, x + col + 1, y + row * 5, Math.min(5, w - col - 1), 1, C.stoneLight);
    }
  }
  if (mossy) for (let i = 0; i < 4; i++) dither(ctx, x + Math.floor(hash(i, w, 9) * Math.max(1, w - 6)), y + h - 6 + Math.floor(hash(i, h, 3) * 3), 6, 4, C.moss, i % 2);
}

/** Workshop: stone base, timber-framed upper floor, red shingle roof, stone chimney, furnace mouth. */
function forge(ctx: Ctx) {
  const b = buildingBox("F");
  px(ctx, b.x + 4, b.y + 6, b.w, b.h, C.shadow);
  stoneWall(ctx, b.x + b.w - 13, b.y - 10, 8, 16);
  px(ctx, b.x + 1, b.y + 12, b.w - 2, 9, C.plaster);
  dither(ctx, b.x + 1, b.y + 18, b.w - 2, 3, C.plasterShade, 0);
  for (const bx of [1, 15, 31, b.w - 3]) px(ctx, b.x + bx, b.y + 12, 2, 9, C.timber);
  for (let i = 0; i < 9; i++) { px(ctx, b.x + 3 + i, b.y + 12 + i, 2, 1, C.timber); px(ctx, b.x + 29 - i, b.y + 12 + i, 2, 1, C.timber); }
  px(ctx, b.x + 1, b.y + 20, b.w - 2, 2, C.timber);
  px(ctx, b.x - 2, b.y - 2, b.w + 4, 14, C.roof);
  for (let r = 1; r < 13; r += 3) for (let c = (r % 2) * 3; c < b.w + 4; c += 6) { px(ctx, b.x - 2 + c, b.y - 2 + r, 4, 1, C.roofShade); px(ctx, b.x - 2 + c, b.y - 1 + r, 3, 1, C.roofLight); }
  px(ctx, b.x - 2, b.y - 2, b.w + 4, 1, C.roofLight);
  px(ctx, b.x - 2, b.y + 11, b.w + 4, 2, C.eave);
  stoneWall(ctx, b.x + 1, b.y + 22, b.w - 2, b.h - 22, true);
  // furnace mouth (its fire is animated in the frame)
  px(ctx, b.x + 4, b.y + 25, 11, 7, C.stoneDark);
  px(ctx, b.x + 5, b.y + 26, 9, 6, "#2A1610");
  const dx = b.x + b.w / 2 - 5;
  px(ctx, dx, b.y + 24, 10, b.h - 24, C.woodDark);
  px(ctx, dx + 1, b.y + 25, 8, b.h - 25, "#3A2414");
  px(ctx, dx + 4, b.y + 25, 1, b.h - 25, C.woodDark);
  px(ctx, dx + 7, b.y + 34, 1, 2, C.gold);
  // hanging sign with an anvil
  px(ctx, b.x + b.w - 14, b.y + 24, 10, 7, C.woodLight);
  px(ctx, b.x + b.w - 13, b.y + 26, 8, 2, C.iron);
  px(ctx, b.x + b.w - 11, b.y + 28, 4, 2, C.iron);
}

/** Ruined temple: pediment with an eye, four fluted columns, mossy cracked plinth, stairs. */
function temple(ctx: Ctx) {
  const b = buildingBox("V");
  px(ctx, b.x + 4, b.y + 6, b.w, b.h - 4, C.shadow);
  for (let i = 0; i < 8; i++) {
    const inset = 18 - i * 2.4;
    px(ctx, b.x + inset, b.y - 4 + i * 2, b.w - inset * 2, 2, i < 2 ? C.marbleLight : C.marble);
  }
  px(ctx, b.x - 1, b.y + 12, b.w + 2, 3, C.marbleShade);
  px(ctx, b.x - 1, b.y + 12, b.w + 2, 1, C.marbleLight);
  ellipse(ctx, b.x + b.w / 2, b.y + 6, 6, 3, C.ink);
  ellipse(ctx, b.x + b.w / 2, b.y + 6, 5, 2.2, C.marbleLight);
  ellipse(ctx, b.x + b.w / 2, b.y + 6, 2.2, 2.2, C.water);
  px(ctx, b.x + b.w / 2 - 1, b.y + 5, 2, 2, C.ink);
  px(ctx, b.x + b.w / 2 + 1, b.y + 4, 1, 1, C.foam);
  px(ctx, b.x + 2, b.y + 15, b.w - 4, b.h - 19, "#3E3A33");
  dither(ctx, b.x + 2, b.y + 15, b.w - 4, 4, "#2A2722", 0);
  for (const cx of [3, 14, 28, 39]) {
    px(ctx, b.x + cx, b.y + 15, 6, b.h - 19, C.marble);
    px(ctx, b.x + cx, b.y + 15, 2, b.h - 19, C.marbleLight);
    px(ctx, b.x + cx + 5, b.y + 15, 1, b.h - 19, C.marbleShade);
    px(ctx, b.x + cx - 1, b.y + 15, 8, 2, C.marbleShade);
    for (let f = 4; f < b.h - 19; f += 6) px(ctx, b.x + cx + 3, b.y + 15 + f, 1, 3, C.marbleShade);
  }
  px(ctx, b.x, b.y + b.h - 4, b.w, 4, C.marbleShade);
  px(ctx, b.x, b.y + b.h - 4, b.w, 1, C.marbleLight);
  dither(ctx, b.x + 1, b.y + b.h - 6, 9, 4, C.moss, 0);
  dither(ctx, b.x + b.w - 11, b.y + 12, 8, 4, C.moss, 1);
  px(ctx, b.x + 20, b.y + 16, 1, 5, "#2A2722");
  px(ctx, b.x + 21, b.y + 20, 1, 4, "#2A2722");
  const d = LOCATIONS.find((l) => l.id === "temple")!;
  const sx = (d.rect.x + 1) * TILE, sy = (d.rect.y + 2) * TILE;
  for (let i = 0; i < 4; i++) {
    px(ctx, sx - 2 + i, sy + i * 4, TILE + 4 - i * 2, 4, i % 2 ? C.marbleShade : C.marble);
    px(ctx, sx - 2 + i, sy + i * 4, TILE + 4 - i * 2, 1, C.marbleLight);
  }
}

/** Tall stone tower with battlements and a cone roof; flag and star are animated in the frame. */
function tower(ctx: Ctx) {
  const b = buildingBox("S");
  const x = b.x + 9, w = b.w - 18, top = b.y - 6;
  px(ctx, x + 4, b.y + 8, w, b.h - 6, C.shadow);
  stoneWall(ctx, x, top + 8, w, b.y + b.h - top - 8, true);
  px(ctx, x + w - 4, top + 8, 4, b.y + b.h - top - 8, "rgba(40,36,30,0.25)");
  px(ctx, x - 3, top + 6, w + 6, 4, C.stoneShade);
  for (let i = 0; i < w + 6; i += 4) px(ctx, x - 3 + i, top + 4, 2, 2, C.stone);
  for (let i = 0; i < 12; i++) {
    const rw = 2 + i * 3.4;
    const rx = Math.round(x + w / 2 - rw / 2);
    px(ctx, rx, top - 18 + i * 2, Math.round(rw), 2, C.towerRoof);
    px(ctx, Math.round(x + w / 2), top - 18 + i * 2, Math.round(rw / 2), 2, C.towerRoofShade);
    px(ctx, rx, top - 18 + i * 2, 1, 2, C.towerRoofLight);
  }
  for (const wy of [top + 12, top + 24]) { px(ctx, x + w / 2 - 2, wy, 4, 6, C.woodDark); px(ctx, x + w / 2 - 1, wy + 1, 2, 4, C.glowCore); }
  px(ctx, x + w / 2 - 5, b.y + b.h - 13, 10, 13, C.stoneDark);
  px(ctx, x + w / 2 - 4, b.y + b.h - 12, 8, 12, "#3A2414");
  px(ctx, x + w / 2 - 4, b.y + b.h - 12, 8, 2, C.woodDark);
}

/** Static ground layer: everything that never changes and sits below entities. */
export function drawBase(ctx: Ctx) {
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) {
    const ch = tileAt(tx, ty);
    if (isTree(ch)) treeGround(ctx, tx, ty);
    else if (isPathChar(ch)) path(ctx, tx, ty);
    else if (ch === "=") bridge(ctx, tx, ty);
    else if (!isWater(ch)) grass(ctx, tx, ty);
    if (ch === "u") stump(ctx, tx, ty);
    else if (ch === "r") rock(ctx, tx, ty);
    else if (ch === "a") anvil(ctx, tx, ty);
    else if (ch === "i") torchPole(ctx, tx, ty);
  }
  forge(ctx);
  temple(ctx);
  const sign = LOCATIONS.find((l) => l.id === "sign")!;
  ellipse(ctx, sign.rect.x * TILE + 9, sign.rect.y * TILE + 14, 5, 2, C.shadow);
  drawSprite(ctx, "sign", sign.rect.x * TILE, sign.rect.y * TILE);
}

/** Static top layer: tree canopies, drawn over entities so the hero passes behind them. */
export function drawOver(ctx: Ctx) {
  const trees: [number, number][] = [];
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) if (isTree(tileAt(tx, ty))) trees.push([tx, ty]);
  for (const [tx, ty] of trees) ellipse(ctx, tx * TILE + 9, ty * TILE + 10, 10, 6, "rgba(18,40,20,0.22)");
  for (const [tx, ty] of trees) canopy(ctx, tx, ty);
  tower(ctx); // tall enough to rise over the northern grove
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
  /** Act I done: the forge burns brighter. */
  forgeLit: boolean;
  /** Epilogue ready: the chest pulses. */
  chestGlow: boolean;
}

function bushAt(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 8, y + 14, 7, 2, C.shadow);
  for (let dy = -6; dy <= 5; dy++) for (let dx = -7; dx <= 7; dx++) {
    const d = dx * dx * 0.8 + dy * dy * 1.2;
    if (d > 44) continue;
    const tone = d > 34 ? C.bushEdge : dx + dy < -5 ? C.bushLight : dx + dy > 3 ? C.bushShade : C.bush;
    px(ctx, x + 8 + dx, y + 8 + dy, 1, 1, tone);
  }
  for (const [lx, ly] of [[-3, -2], [2, -3], [-1, 2], [3, 1]] as const) {
    px(ctx, x + 8 + lx, y + 8 + ly, 2, 1, C.bushShade);
    px(ctx, x + 8 + lx, y + 7 + ly, 1, 1, C.bushHi);
  }
}

function stubbleAt(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  for (const [sx, sy] of [[4, 10], [7, 11], [10, 10], [12, 12], [6, 13]] as const) {
    px(ctx, x + sx, y + sy, 1, 2, C.bushShade);
    px(ctx, x + sx, y + sy - 1, 1, 1, C.bushLight);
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
    px(ctx, bx, base - h + 3, 1, h - 3, C.grassTall);
    px(ctx, bx + phase, base - h, 1, 3, i % 2 ? C.grassTallLight : C.grassLight);
  }
  px(ctx, x + 1, y + 14, 14, 2, C.grassDeep);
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
    px(ctx, lx, ly, 2, 1, i % 2 ? C.bushLight : C.bushShade);
    if (i % 3 === 0) px(ctx, lx + 1, ly - 1, 1, 1, C.bushHi);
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
  const l = LOCATIONS.find((v) => v.id === id)!;
  const cx = (l.rect.x + l.rect.w / 2) * TILE + (id === "tower" ? -22 : 0);
  const top = id === "tower" ? l.rect.y * TILE + 14 : id === "forge" ? l.rect.y * TILE - 10 : id === "temple" ? l.rect.y * TILE - 5 : l.rect.y * TILE;
  return { cx, top };
}

function flame(ctx: Ctx, x: number, y: number, t: number, reduced: boolean, seed: number) {
  const f = reduced ? 0 : Math.floor((t + seed * 97) / 120) % 3;
  px(ctx, x - 2, y - 2 - f, 4, 4 + f, C.ember);
  px(ctx, x - 1, y - 4 - f, 2, 4, C.glow);
  px(ctx, x - 1, y - 1, 2, 2, C.glowCore);
}

/** One frame: cached ground, live props and entities, cached canopies, markers, night. */
export function drawFrame(ctx: Ctx, base: HTMLCanvasElement, over: HTMLCanvasElement, s: FrameState) {
  ctx.drawImage(base, 0, 0);
  const slow = s.reduced ? 0 : Math.floor(s.t / 500) % 2;
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) {
    const ch = tileAt(tx, ty);
    if (isWater(ch)) waterTile(ctx, tx, ty, slow);
    else if (ch === "*") flowers(ctx, tx, ty, slow);
  }
  for (const g of TALL_GRASS) {
    if (s.cut.has(`${g.x},${g.y}`)) stubbleAt(ctx, g.x, g.y);
    else tallGrassAt(ctx, g.x, g.y, s.t, s.reduced);
  }
  for (const b of BUSHES) {
    if (s.cut.has(`${b.x},${b.y}`)) stubbleAt(ctx, b.x, b.y);
    else bushAt(ctx, b.x, b.y);
  }
  s.gems.forEach((g, i) => {
    const bob = s.reduced ? 0 : Math.round(Math.sin(s.t / 260 + i));
    ellipse(ctx, g.x * TILE + 8, g.y * TILE + 13, 3, 1, C.shadow);
    dropAt(ctx, g.x * TILE + 8, g.y * TILE + 4 + bob, g.kind);
  });
  if (!s.reduced) for (const l of s.leaves) leafBurst(ctx, l.x, l.y, s.t - l.at);

  // forge: chimney smoke and a flickering furnace
  const f = buildingBox("F");
  const sf = s.reduced ? 0 : Math.floor(s.t / 260) % 3;
  for (let i = 0; i < 3; i++) {
    const k = (i + sf) % 3;
    ellipse(ctx, f.x + f.w - 9 + k, f.y - 14 - k * 5, 2.2 + k * 0.7, 2.2 + k * 0.7, k === 2 ? "rgba(230,230,222,0.5)" : "rgba(210,210,200,0.8)");
  }
  const flick = s.reduced ? 0 : Math.floor(s.t / 140) % 2;
  if (s.forgeLit) {
    const pulse = s.reduced ? 0.4 : 0.3 + 0.15 * Math.sin(s.t / 260);
    const g = ctx.createRadialGradient(f.x + 10, f.y + 30, 0, f.x + 10, f.y + 30, 34);
    g.addColorStop(0, `rgba(242,165,65,${pulse + 0.2})`);
    g.addColorStop(1, "rgba(242,165,65,0)");
    ctx.fillStyle = g;
    ctx.fillRect(f.x - 24, f.y - 4, 68, 68);
  }
  px(ctx, f.x + 6, f.y + 28, 7, 4, C.ember);
  px(ctx, f.x + 7, f.y + 29 - flick, 5, 3, C.glow);
  px(ctx, f.x + 8, f.y + 30, 3, 2, C.glowCore);
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) if (tileAt(tx, ty) === "i") flame(ctx, tx * TILE + 8, ty * TILE + 3, s.t, s.reduced, tx);
  const chest = LOCATIONS.find((l) => l.id === "chest")!;
  const cx = chest.rect.x * TILE, cy = chest.rect.y * TILE;
  ellipse(ctx, cx + 8, cy + 14, 7, 2, C.shadow);
  if (s.chestGlow) {
    const a = s.reduced ? 0.45 : 0.3 + 0.25 * (0.5 + 0.5 * Math.sin(s.t / 220));
    const g = ctx.createRadialGradient(cx + 8, cy + 8, 0, cx + 8, cy + 8, 18);
    g.addColorStop(0, `rgba(255,229,138,${a})`);
    g.addColorStop(1, "rgba(255,229,138,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - 10, cy - 10, 36, 36);
  }
  drawSprite(ctx, s.chestOpen ? "chest-open" : "chest", cx, cy);
  if (s.chestOpenedAt !== null && s.t - s.chestOpenedAt < 1400) {
    const rise = s.reduced ? 10 : Math.min(12, (s.t - s.chestOpenedAt) / 50);
    px(ctx, cx + 4, cy - 2 - rise, 8, 10, C.marbleLight);
    px(ctx, cx + 4, cy - 2 - rise, 8, 1, C.goldShade);
    px(ctx, cx + 4, cy + 7 - rise, 8, 1, C.goldShade);
    for (let l = 0; l < 3; l++) px(ctx, cx + 6, cy + 1 + l * 2 - rise, 4, 1, C.ink);
  }

  // entities sorted by Y: whoever is lower on screen is in front
  const ents: { y: number; draw: () => void }[] = [{ y: s.hero.y, draw: () => drawHero(ctx, s) }];
  for (const m of s.monsters) if (m.alive) ents.push({ y: m.y, draw: () => monster(ctx, m, s.t, s.night, s.reduced) });
  ents.sort((a, b) => a.y - b.y).forEach((e) => e.draw());
  if (!s.reduced) for (const p of s.puffs) puff(ctx, p.x, p.y, s.t - p.at);

  ctx.drawImage(over, 0, 0);
  // tower: waving flag and twinkling star
  const tb = buildingBox("S");
  const pole = tb.x + tb.w / 2, ptop = tb.y - 34;
  px(ctx, pole, ptop, 1, 14, C.woodDark);
  for (let i = 0; i < 9; i++) {
    const wave = s.reduced ? 0 : Math.round(Math.sin(s.t / 160 - i * 0.7) * 1.2);
    px(ctx, pole + 1 + i, ptop + 1 + wave, 1, 5, i > 6 ? C.flagShade : C.flag);
  }
  const twinkle = s.reduced ? 0 : Math.floor(s.t / 420) % 2;
  const sx = pole + 14, sy = tb.y - 12;
  px(ctx, sx - 1, sy - 2 - twinkle, 2, 5 + twinkle * 2, C.gold);
  px(ctx, sx - 2 - twinkle, sy, 5 + twinkle * 2, 2, C.gold);
  px(ctx, sx - 1, sy, 2, 2, C.goldLight);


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

  LOCATIONS.forEach((l, i) => {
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
}

/** Easter egg: golden diamonds fall over the whole map for three seconds. */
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

function drawNight(ctx: Ctx, s: FrameState) {
  nightCanvas ??= Object.assign(document.createElement("canvas"), { width: VIEW_W, height: VIEW_H });
  const n = nightCanvas.getContext("2d")!;
  n.globalCompositeOperation = "source-over";
  n.clearRect(0, 0, VIEW_W, VIEW_H);
  n.fillStyle = "rgba(14, 16, 34, 0.6)";
  n.fillRect(0, 0, VIEW_W, VIEW_H);
  n.globalCompositeOperation = "destination-out";
  const f = buildingBox("F"), tb = buildingBox("S"), tp = buildingBox("V");
  const chest = LOCATIONS.find((l) => l.id === "chest")!;
  const lights: [number, number, number][] = [
    [s.hero.x + 8, s.hero.y + 8, 34], [f.x + 10, f.y + 30, 28], [tb.x + tb.w / 2, tb.y - 10, 30],
    [tp.x + tp.w / 2, tp.y + 6, 20], [chest.rect.x * TILE + 8, chest.rect.y * TILE + 8, s.chestOpen ? 26 : 14],
  ];
  const torches: [number, number][] = [];
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) if (tileAt(tx, ty) === "i") torches.push([tx * TILE + 8, ty * TILE + 2]);
  for (const [x, y] of torches) lights.push([x, y, 22]);
  for (const [x, y, r] of lights) {
    const g = n.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(0,0,0,0.95)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    n.fillStyle = g;
    n.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.drawImage(nightCanvas, 0, 0);
  ctx.globalCompositeOperation = "lighter";
  const glows: [number, number, number][] = [[f.x + 10, f.y + 30, 16], ...torches.map(([x, y]) => [x, y, 12] as [number, number, number])];
  for (const [x, y, r] of glows) {
    const warm = ctx.createRadialGradient(x, y, 0, x, y, r);
    warm.addColorStop(0, "rgba(242,165,65,0.45)");
    warm.addColorStop(1, "rgba(242,165,65,0)");
    ctx.fillStyle = warm;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = "source-over";
}
