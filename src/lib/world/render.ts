import { LOCATIONS, MAP_H, MAP_W, TILE, tileAt, type LocationId } from "./map";
import { SPRITES, SPRITE_PALETTE } from "./sprites";
import type { Dir } from "./engine";
import type { GemKind } from "./field";

export const VIEW_W = MAP_W * TILE;
export const VIEW_H = MAP_H * TILE;

type Ctx = CanvasRenderingContext2D;

const C = {
  grass: "#58B048", grassDark: "#3F8E3A", grassLight: "#8CD464", grassTall: "#2F7A30", grassTallLight: "#74C458",
  dirt: "#D6A65C", dirtDark: "#B07C38", dirtLight: "#ECCB8C", dirtEdge: "#7E5224",
  water: "#2FA9D2", waterDeep: "#1F82B8", waterLight: "#86E2F4", foam: "#E4FBFF",
  leafHi: "#9EDC6C", leafLight: "#5DBA48", leaf: "#2F8C38", leafShade: "#1F6A2C", leafEdge: "#123F1C", trunk: "#7A4E2D", trunkShade: "#5A3820",
  bushHi: "#B6EC7A", bushLight: "#7ACC50", bush: "#4FA83A", bushShade: "#327F2C", bushEdge: "#17421A",
  stone: "#9A9A8E", stoneShade: "#7E7E73", stoneLight: "#B8B8AC", roof: "#B5523B", roofShade: "#8E3D2C", roofLight: "#D06A50", eave: "#6E2E21",
  marble: "#E6E1D3", marbleShade: "#B9B3A3", marbleLight: "#F7F4EC", temple: "#4A63B8", templeShade: "#334790", templeLight: "#6E86D6",
  towerRoof: "#3D5BAF", towerRoofShade: "#2A3F80", wood: "#9C6B3E", woodDark: "#6B4423", woodLight: "#C9925A",
  gold: "#F5C542", goldShade: "#C9962A", goldLight: "#FFE58A", ink: "#1C2433", glow: "#F2A541", glowCore: "#FFD27A",
  steel: "#E4ECF4", steelShade: "#9AA8B8", shieldFace: "#C8402E", shieldDark: "#8E2A1E",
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
  ctx.fillRect(x, y, w, h);
}

function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

const isPathChar = (ch: string) => ch === ":" || ch === "f" || ch === "v" || ch === "s";
const isWater = (ch: string) => ch === "~";

function grass(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, C.grass);
  for (let i = 0; i < 7; i++) {
    const gx = Math.floor(hash(tx, ty, i) * 15), gy = Math.floor(hash(tx, ty, i + 9) * 14);
    px(ctx, x + gx, y + gy, 1, 2, C.grassDark);
  }
  for (let i = 0; i < 3; i++) {
    const gx = Math.floor(hash(tx, ty, i + 20) * 15), gy = Math.floor(hash(tx, ty, i + 30) * 15);
    px(ctx, x + gx, y + gy, 1, 1, C.grassLight);
  }
}

function tallGrass(ctx: Ctx, tx: number, ty: number) {
  grass(ctx, tx, ty);
  const x = tx * TILE, y = ty * TILE;
  for (const [ox, oy] of [[3, 4], [10, 3], [6, 10], [12, 11]] as const) {
    px(ctx, x + ox, y + oy, 1, 1, C.grassTallLight);
    px(ctx, x + ox - 1, y + oy + 1, 1, 2, C.grassTall);
    px(ctx, x + ox + 1, y + oy + 1, 1, 2, C.grassTall);
    px(ctx, x + ox, y + oy + 1, 1, 2, C.grassTall);
  }
}

function grassPixel(ctx: Ctx, x: number, y: number) {
  px(ctx, x, y, 1, 1, C.grass);
}

/** Packed-dirt trail: ochre with pebbles, a dark rim and rounded outer corners. */
function path(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, C.dirt);
  for (let i = 0; i < 6; i++) {
    const gx = Math.floor(hash(tx, ty, i + 40) * 14) + 1, gy = Math.floor(hash(tx, ty, i + 50) * 14) + 1;
    px(ctx, x + gx, y + gy, 2, 1, i % 2 ? C.dirtDark : C.dirtLight);
  }
  px(ctx, x + Math.floor(hash(tx, ty, 77) * 12) + 2, y + Math.floor(hash(tx, ty, 78) * 12) + 2, 1, 1, C.dirtEdge);
  const open = (nx: number, ny: number) => !isPathChar(tileAt(nx, ny)) && tileAt(nx, ny) !== "=";
  const up = open(tx, ty - 1), down = open(tx, ty + 1), left = open(tx - 1, ty), right = open(tx + 1, ty);
  if (up) { px(ctx, x, y, TILE, 1, C.dirtEdge); px(ctx, x, y + 1, TILE, 1, C.dirtDark); }
  if (down) { px(ctx, x, y + TILE - 1, TILE, 1, C.dirtEdge); px(ctx, x, y + TILE - 2, TILE, 1, C.dirtLight); }
  if (left) { px(ctx, x, y, 1, TILE, C.dirtEdge); px(ctx, x + 1, y, 1, TILE, C.dirtDark); }
  if (right) { px(ctx, x + TILE - 1, y, 1, TILE, C.dirtEdge); px(ctx, x + TILE - 2, y, 1, TILE, C.dirtDark); }
  // Round each outer corner: grass fills the corner, the rim follows the curve.
  const corner = (on: boolean, sx: 1 | -1, sy: 1 | -1) => {
    if (!on) return;
    const ox = sx === 1 ? x : x + TILE - 1, oy = sy === 1 ? y : y + TILE - 1;
    for (const [cx, cy] of [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 1]] as const) grassPixel(ctx, ox + cx * sx, oy + cy * sy);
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

function tree(ctx: Ctx, tx: number, ty: number) {
  grass(ctx, tx, ty);
  const x = tx * TILE, y = ty * TILE;
  ellipse(ctx, x + 9, y + 14, 7, 2.5, C.shadow);
  px(ctx, x + 6, y + 12, 4, 3, C.trunk);
  px(ctx, x + 8, y + 12, 2, 3, C.trunkShade);
  for (let dy = -7; dy <= 6; dy++) {
    for (let dx = -7; dx <= 7; dx++) {
      const d = dx * dx + dy * dy;
      if (d > 50) continue;
      const tone = d > 38 ? C.leafEdge : dx + dy < -5 ? C.leafLight : dx + dy > 4 ? C.leafShade : C.leaf;
      px(ctx, x + 8 + dx, y + 7 + dy, 1, 1, tone);
    }
  }
  // leaf clusters and a sunlit crown, like a full 16-bit canopy
  for (let i = 0; i < 5; i++) {
    const lx = Math.floor(hash(tx, ty, i + 60) * 9) - 4, ly = Math.floor(hash(tx, ty, i + 70) * 8) - 3;
    px(ctx, x + 8 + lx, y + 7 + ly, 2, 1, C.leafShade);
    px(ctx, x + 8 + lx, y + 6 + ly, 1, 1, C.leafLight);
  }
  px(ctx, x + 4, y + 3, 3, 1, C.leafHi);
  px(ctx, x + 3, y + 4, 2, 1, C.leafHi);
}

function waterTile(ctx: Ctx, tx: number, ty: number, frame: number) {
  const x = tx * TILE, y = ty * TILE;
  px(ctx, x, y, TILE, TILE, C.water);
  px(ctx, x, y + 10, TILE, 6, C.waterDeep);
  for (let i = 0; i < 3; i++) {
    const wx = (Math.floor(hash(tx, ty, i + 80) * 12) + frame * 2) % 13;
    const wy = 2 + i * 5;
    px(ctx, x + wx, y + wy, 3, 1, C.waterLight);
  }
  const land = (nx: number, ny: number) => { const ch = tileAt(nx, ny); return !isWater(ch) && ch !== "=" && !(ny < 0); };
  if (land(tx - 1, ty)) { px(ctx, x, y, 1, TILE, C.waterDeep); for (let i = frame; i < TILE; i += 2) px(ctx, x + 1, y + i, 1, 1, C.foam); }
  if (land(tx + 1, ty)) { px(ctx, x + TILE - 1, y, 1, TILE, C.waterDeep); for (let i = 1 - frame; i < TILE; i += 2) px(ctx, x + TILE - 2, y + i, 1, 1, C.foam); }
  if (land(tx, ty + 1)) { for (let i = frame; i < TILE; i += 2) px(ctx, x + i, y + TILE - 1, 1, 1, C.foam); }
}

function flowers(ctx: Ctx, tx: number, ty: number, frame: number) {
  const x = tx * TILE, y = ty * TILE;
  const spots = [[4, 5, "#FFFFFF"], [11, 10, "#E0524B"]] as const;
  for (const [fx, fy, petal] of spots) {
    const sway = frame;
    px(ctx, x + fx, y + fy + 2, 1, 3, C.grassTall);
    px(ctx, x + fx - 1 + sway, y + fy, 3, 1, petal);
    px(ctx, x + fx + sway, y + fy - 1, 1, 3, petal);
    px(ctx, x + fx + sway, y + fy, 1, 1, C.gold);
  }
}

/** Bounding box (in px) of a building's tiles, found from the map chars. */
function buildingBox(ch: string): { x: number; y: number; w: number; h: number } {
  let x0 = MAP_W, y0 = MAP_H, x1 = -1, y1 = -1;
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (tileAt(x, y) === ch) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return { x: x0 * TILE, y: y0 * TILE, w: (x1 - x0 + 1) * TILE, h: (y1 - y0 + 1) * TILE };
}

function bricks(ctx: Ctx, x: number, y: number, w: number, h: number) {
  px(ctx, x, y, w, h, C.stone);
  for (let row = 0; row * 4 < h; row++) {
    px(ctx, x, y + row * 4 + 3, w, 1, C.stoneShade);
    for (let col = (row % 2) * 4; col < w; col += 8) px(ctx, x + col, y + row * 4, 1, 3, C.stoneShade);
  }
  px(ctx, x, y, w, 1, C.stoneLight);
  px(ctx, x, y, 1, h, C.stoneLight);
}

function forge(ctx: Ctx) {
  const b = buildingBox("F");
  px(ctx, b.x + 3, b.y + 4, b.w, b.h, C.shadow);
  // chimney rises above the roof
  bricks(ctx, b.x + b.w - 11, b.y - 6, 7, 12);
  // roof: 3 shades plus shingle lines
  px(ctx, b.x, b.y, b.w, 15, C.roof);
  for (let r = 3; r < 15; r += 3) for (let c = (r % 2) * 3; c < b.w; c += 6) px(ctx, b.x + c, b.y + r, 4, 1, C.roofShade);
  px(ctx, b.x, b.y, b.w, 2, C.roofLight);
  px(ctx, b.x, b.y + 13, b.w, 2, C.eave);
  bricks(ctx, b.x + 2, b.y + 15, b.w - 4, b.h - 15);
  // glowing forge window
  px(ctx, b.x + 6, b.y + 19, 9, 6, C.woodDark);
  px(ctx, b.x + 7, b.y + 20, 7, 4, C.glow);
  px(ctx, b.x + 9, b.y + 21, 3, 2, C.glowCore);
  // door with arch
  const dx = b.x + b.w / 2 - 5;
  px(ctx, dx, b.y + 20, 10, 12, C.woodDark);
  px(ctx, dx + 1, b.y + 21, 8, 11, "#3A2A20");
  px(ctx, dx + 7, b.y + 26, 1, 2, C.gold);
  // anvil sign on the wall
  px(ctx, b.x + b.w - 15, b.y + 21, 9, 2, C.ink);
  px(ctx, b.x + b.w - 13, b.y + 23, 5, 3, C.ink);
}

function temple(ctx: Ctx) {
  const b = buildingBox("V");
  px(ctx, b.x + 3, b.y + 4, b.w, b.h, C.shadow);
  // stepped pediment roof
  for (let i = 0; i < 7; i++) px(ctx, b.x + 10 - i * 2 + 2, b.y + i * 2, b.w - 24 + i * 4, 2, i < 2 ? C.templeLight : C.temple);
  px(ctx, b.x, b.y + 13, b.w, 2, C.templeShade);
  // lens emblem
  ellipse(ctx, b.x + b.w / 2, b.y + 7, 4, 4, C.gold);
  ellipse(ctx, b.x + b.w / 2, b.y + 7, 2, 2, C.water);
  px(ctx, b.x + b.w / 2 - 1, b.y + 6, 1, 1, C.foam);
  // base, interior and columns
  px(ctx, b.x + 1, b.y + 15, b.w - 2, b.h - 15, "#5E5A52");
  for (const cx of [3, 13, 29, 39]) {
    px(ctx, b.x + cx, b.y + 15, 6, b.h - 17, C.marble);
    px(ctx, b.x + cx, b.y + 15, 2, b.h - 17, C.marbleLight);
    px(ctx, b.x + cx + 5, b.y + 15, 1, b.h - 17, C.marbleShade);
  }
  px(ctx, b.x, b.y + b.h - 2, b.w, 2, C.marbleShade);
  px(ctx, b.x, b.y + 15, b.w, 1, C.marbleLight);
}

function tower(ctx: Ctx) {
  const b = buildingBox("S");
  const x = b.x + 8, w = b.w - 16, top = b.y - 10;
  px(ctx, x + 3, b.y + 6, w, b.h - 4, C.shadow);
  bricks(ctx, x, top + 8, w, b.y + b.h - top - 8);
  // cone roof
  for (let i = 0; i < 10; i++) {
    const rw = 2 + i * 3.6;
    px(ctx, Math.round(x + w / 2 - rw / 2), top - 10 + i * 2, Math.round(rw), 2, C.towerRoof);
    px(ctx, Math.round(x + w / 2), top - 10 + i * 2, Math.round(rw / 2), 2, C.towerRoofShade);
  }
  px(ctx, x - 2, top + 9, w + 4, 2, C.towerRoofShade);
  // lit windows
  for (const wy of [top + 14, top + 24]) { px(ctx, x + w / 2 - 2, wy, 4, 5, C.woodDark); px(ctx, x + w / 2 - 1, wy + 1, 2, 3, C.glowCore); }
  px(ctx, x + w / 2 - 4, b.y + b.h - 11, 8, 11, C.woodDark);
  px(ctx, x + w / 2 - 3, b.y + b.h - 10, 6, 10, "#3A2A20");
}

/** Static world: tiles, trees, buildings, sign. Drawn once; animated bits go on top each frame. */
export function drawBase(ctx: Ctx) {
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) {
    const ch = tileAt(tx, ty);
    if (ch === "T") tree(ctx, tx, ty);
    else if (ch === ",") tallGrass(ctx, tx, ty);
    else if (isPathChar(ch)) path(ctx, tx, ty);
    else if (ch === "=") bridge(ctx, tx, ty);
    else if (!isWater(ch)) grass(ctx, tx, ty);
  }
  forge(ctx);
  temple(ctx);
  tower(ctx);
  const sign = LOCATIONS.find((l) => l.id === "sign")!;
  ellipse(ctx, sign.rect.x * TILE + 9, sign.rect.y * TILE + 14, 5, 2, C.shadow);
  drawSprite(ctx, "sign", sign.rect.x * TILE, sign.rect.y * TILE);
}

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

export interface FrameState {
  t: number;
  hero: { x: number; y: number; dir: Dir; frame: 0 | 1; moving: boolean };
  chestOpen: boolean;
  /** ms timestamp of the chest opening, for the "item get" rise. */
  chestOpenedAt: number | null;
  highlight: LocationId | null;
  night: boolean;
  reduced: boolean;
  /** Uncut bushes, in tile coords. */
  bushes: readonly { x: number; y: number }[];
  /** Cut bushes, drawn as stubble. */
  stubble: readonly { x: number; y: number }[];
  gems: readonly { x: number; y: number; kind: GemKind }[];
  /** Leaf bursts from cut bushes (tile coords, ms timestamp). */
  leaves: readonly { x: number; y: number; at: number }[];
  /** "+N" pops over collected gems (tile coords, ms timestamp). */
  pops: readonly { x: number; y: number; at: number; text: string }[];
  /** Sword swing in progress. */
  attack: { at: number; dir: Dir } | null;
}

export const SWING_MS = 200;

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

const GEM_TONES: Record<GemKind, [string, string, string]> = {
  green: ["#C4F8A8", "#3CC24A", "#1E7A2C"],
  blue: ["#CDEBFF", "#3A7CEB", "#1F4AA8"],
  red: ["#FFC8C0", "#E23B36", "#9A1E1E"],
};
const GEM_ROWS = ["..o..", ".oLo.", "oLMMo", "oMMDo", "oMMDo", ".oDo.", "..o.."];

function gemAt(ctx: Ctx, cx: number, top: number, kind: GemKind) {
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
    px(ctx, Math.round(lx), Math.round(ly), 2, 1, i % 2 ? C.bushLight : C.bushShade);
    if (i % 3 === 0) px(ctx, Math.round(lx) + 1, Math.round(ly) - 1, 1, 1, C.bushHi);
  }
}

const SWING_BASE: Record<Dir, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };

/** Sword arc: blade sweeps 150 degrees clockwise around the hero, with a fading trail. */
function swordSwing(ctx: Ctx, hx: number, hy: number, dir: Dir, k: number) {
  const cx = hx + 8, cy = hy + 9;
  const from = SWING_BASE[dir] - (Math.PI * 5) / 12;
  const span = (Math.PI * 5) / 6;
  const now = from + span * k;
  // trail
  for (let j = 0; j < 14; j++) {
    const a = from + (span * k * j) / 14;
    for (const r of [11, 12, 13]) px(ctx, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1, r === 13 ? "rgba(255,255,255,0.75)" : "rgba(220,240,255,0.45)");
  }
  // blade and hilt
  for (let r = 4; r <= 14; r++) px(ctx, Math.round(cx + Math.cos(now) * r), Math.round(cy + Math.sin(now) * r), 1, 1, r > 12 ? C.steelShade : C.steel);
  px(ctx, Math.round(cx + Math.cos(now) * 3) - 1, Math.round(cy + Math.sin(now) * 3) - 1, 3, 3, C.goldShade);
}

/** Small kite shield: on the left arm facing down, in front facing sideways, on the back facing up. */
function shield(ctx: Ctx, hx: number, hy: number, dir: Dir) {
  const pos: Record<Dir, [number, number]> = { down: [1, 8], up: [6, 8], right: [11, 8], left: [1, 8] };
  const [ox, oy] = pos[dir];
  const x = hx + ox, y = hy + oy;
  px(ctx, x, y, 5, 5, C.ink);
  px(ctx, x + 1, y + 5, 3, 1, C.ink);
  px(ctx, x + 1, y + 1, 3, 4, C.shieldFace);
  px(ctx, x + 3, y + 1, 1, 4, C.shieldDark);
  px(ctx, x + 1, y + 1, 3, 1, C.goldLight);
  px(ctx, x + 2, y + 2, 1, 2, C.gold);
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
  const cx = (l.rect.x + l.rect.w / 2) * TILE;
  const top = id === "tower" ? l.rect.y * TILE - 22 : id === "forge" ? l.rect.y * TILE - 6 : l.rect.y * TILE;
  return { cx, top };
}

/** One frame on top of the cached base layer. */
export function drawFrame(ctx: Ctx, base: HTMLCanvasElement, s: FrameState) {
  ctx.drawImage(base, 0, 0);
  const slow = s.reduced ? 0 : Math.floor(s.t / 500) % 2;
  for (let ty = 0; ty < MAP_H; ty++) for (let tx = 0; tx < MAP_W; tx++) {
    const ch = tileAt(tx, ty);
    if (isWater(ch)) waterTile(ctx, tx, ty, slow);
    else if (ch === "*") { grass(ctx, tx, ty); flowers(ctx, tx, ty, slow); }
  }

  for (const b of s.stubble) stubbleAt(ctx, b.x, b.y);
  for (const b of s.bushes) bushAt(ctx, b.x, b.y);
  s.gems.forEach((g, i) => {
    const bob = s.reduced ? 0 : Math.round(Math.sin(s.t / 260 + i) * 1);
    ellipse(ctx, g.x * TILE + 8, g.y * TILE + 13, 3, 1, C.shadow);
    gemAt(ctx, g.x * TILE + 8, g.y * TILE + 4 + bob, g.kind);
  });
  if (!s.reduced) for (const l of s.leaves) leafBurst(ctx, l.x, l.y, s.t - l.at);

  // forge smoke, 3 frames
  const f = buildingBox("F");
  const sf = s.reduced ? 0 : Math.floor(s.t / 260) % 3;
  for (let i = 0; i < 3; i++) {
    const k = (i + sf) % 3;
    ellipse(ctx, f.x + f.w - 7 + k, f.y - 9 - k * 4, 2 + k * 0.6, 2 + k * 0.6, k === 2 ? "rgba(230,230,222,0.55)" : "rgba(210,210,200,0.8)");
  }
  // tower star, 2 frames
  const tb = buildingBox("S");
  const sx = tb.x + tb.w / 2, sy = tb.y - 24;
  const twinkle = s.reduced ? 0 : Math.floor(s.t / 420) % 2;
  px(ctx, sx - 1, sy - 3 - twinkle, 2, 7 + twinkle * 2, C.gold);
  px(ctx, sx - 3 - twinkle, sy - 1, 6 + twinkle * 2, 2, C.gold);
  px(ctx, sx - 1, sy - 1, 2, 2, C.goldLight);

  // chest
  const chest = LOCATIONS.find((l) => l.id === "chest")!;
  const cx = chest.rect.x * TILE, cy = chest.rect.y * TILE;
  ellipse(ctx, cx + 8, cy + 14, 7, 2, C.shadow);
  drawSprite(ctx, s.chestOpen ? "chest-open" : "chest", cx, cy);
  if (s.chestOpenedAt !== null) {
    const age = s.t - s.chestOpenedAt;
    if (age < 1400) {
      const rise = s.reduced ? 10 : Math.min(12, age / 50);
      px(ctx, cx + 4, cy - 2 - rise, 8, 10, C.marbleLight);
      px(ctx, cx + 4, cy - 2 - rise, 8, 1, C.goldShade);
      px(ctx, cx + 4, cy + 7 - rise, 8, 1, C.goldShade);
      for (let l = 0; l < 3; l++) px(ctx, cx + 6, cy + 1 + l * 2 - rise, 4, 1, C.ink);
    }
  }

  // hero with a soft drop shadow
  const hx = s.hero.x, hy = s.hero.y;
  ellipse(ctx, hx + 8, hy + 15, 5, 1.6, C.shadow);
  const facing = s.hero.dir === "left" ? "right" : s.hero.dir;
  const frame = s.hero.moving ? s.hero.frame : 0;
  const swing = s.attack ? Math.min(1, (s.t - s.attack.at) / SWING_MS) : 1;
  const swinging = s.attack !== null && swing < 1;
  if (s.hero.dir === "up") shield(ctx, hx, hy - 1, "up");
  if (swinging && s.hero.dir === "up") swordSwing(ctx, hx, hy, "up", s.reduced ? 0.5 : swing);
  drawSprite(ctx, `hero-${facing}-${frame}`, hx, hy - 1, s.hero.dir === "left");
  if (s.hero.dir !== "up") shield(ctx, hx, hy - 1, s.hero.dir);
  if (swinging && s.hero.dir !== "up") swordSwing(ctx, hx, hy, s.hero.dir, s.reduced ? 0.5 : swing);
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

  // Night veil goes under the markers so the "!" stays readable.
  if (s.night) drawNight(ctx, s, hx, hy);

  // "!" markers over the interactive places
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

let nightCanvas: HTMLCanvasElement | null = null;

function drawNight(ctx: Ctx, s: FrameState, hx: number, hy: number) {
  nightCanvas ??= Object.assign(document.createElement("canvas"), { width: VIEW_W, height: VIEW_H });
  const n = nightCanvas.getContext("2d")!;
  n.globalCompositeOperation = "source-over";
  n.clearRect(0, 0, VIEW_W, VIEW_H);
  n.fillStyle = "rgba(14, 18, 40, 0.58)";
  n.fillRect(0, 0, VIEW_W, VIEW_H);
  n.globalCompositeOperation = "destination-out";
  const f = buildingBox("F"), tb = buildingBox("S"), tp = buildingBox("V");
  const chest = LOCATIONS.find((l) => l.id === "chest")!;
  const lights: [number, number, number][] = [
    [hx + 8, hy + 8, 34], [f.x + 11, f.y + 22, 26], [tb.x + tb.w / 2, tb.y - 6, 30],
    [tp.x + tp.w / 2, tp.y + 8, 22], [chest.rect.x * TILE + 8, chest.rect.y * TILE + 8, s.chestOpen ? 26 : 14],
  ];
  for (const [x, y, r] of lights) {
    const g = n.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(0,0,0,0.95)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    n.fillStyle = g;
    n.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.drawImage(nightCanvas, 0, 0);
  // warm glow on lit windows
  ctx.globalCompositeOperation = "lighter";
  const warm = ctx.createRadialGradient(f.x + 11, f.y + 22, 0, f.x + 11, f.y + 22, 14);
  warm.addColorStop(0, "rgba(242,165,65,0.45)");
  warm.addColorStop(1, "rgba(242,165,65,0)");
  ctx.fillStyle = warm;
  ctx.fillRect(f.x - 3, f.y + 8, 28, 28);
  ctx.globalCompositeOperation = "source-over";
}
