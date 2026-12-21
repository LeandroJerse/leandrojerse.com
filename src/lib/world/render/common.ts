import type { Dir } from "../engine";
import type { DropKind } from "../field";
import { blit, type Sheet } from "./assets";

/** What every room renderer shares: geometry, light pools, particles and markers. */
export const ROOM_W = 480;
export const ROOM_H = 288;
export const WAVE_MS = 1700;
export const T = 24;
export type Ctx = CanvasRenderingContext2D;
export interface Burst { x: number; y: number; at: number; dir: Dir }
export interface Pop { x: number; y: number; at: number; kind: DropKind }

export const hash = (a: number, b: number): number => { let h = (Math.imul(a + 17, 374761393) + Math.imul(b + 5, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const canvas = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!; x.imageSmoothingEnabled = false; return [c, x]; };
export const dot = (ctx: Ctx, x: number, y: number, c: string, w = 1, h = w) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

/** Round pool of light in stepped, dithered bands instead of a smooth gradient. */
const pools = new Map<string, HTMLCanvasElement>();
export function pool(r: number, rgb: string): HTMLCanvasElement {
  const key = `${r}|${rgb}`, hit = pools.get(key);
  if (hit) return hit;
  const [c, x] = canvas(r * 2, r * 2);
  for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) {
    const d = Math.hypot(i - r, (j - r) * 1.3) / r;
    if (d >= 1) continue;
    const k = Math.floor((1 - d) * 7 + (BAYER[(j & 3) * 4 + (i & 3)]! + 0.5) / 16) / 7;
    x.fillStyle = `rgba(${rgb},${(k * k).toFixed(3)})`;
    x.fillRect(i, j, 1, 1);
  }
  pools.set(key, c);
  return c;
}

/** Cut plants fly the way the blade was swung. */
export function bursts(ctx: Ctx, v: { t: number; reduced: boolean; bursts: readonly Burst[] }, colors: readonly [string, string, string]): void {
  if (v.reduced) return;
  const dirs: Record<Dir, readonly [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  for (const b of v.bursts) {
    const age = v.t - b.at; if (age < 0 || age > 620) continue;
    const [dx, dy] = dirs[b.dir];
    for (let i = 0; i < 14; i++) {
      const s = 0.03 + hash(i, 21) * 0.06, spread = (hash(i, 22) - 0.5) * 0.09;
      dot(ctx, b.x * T + 12 + (dx * s + (dx ? 0 : spread)) * age * (1 - age / 1500), b.y * T + 12 + (dy * s + (dx ? spread : 0)) * age * (1 - age / 1500) - age * 0.03 + age * age * 0.00009, colors[i % 3]!, i % 4 ? 2 : 3, i % 2 ? 2 : 1);
    }
  }
}

/** Golden marker over a place that answers. */
export function gem(ctx: Ctx, x: number, y: number, hot: boolean): void {
  const r = hot ? 5 : 4;
  for (let j = -r; j <= r; j++) { const w = r - Math.abs(j); dot(ctx, x - w, y + j, "#1c1826", w * 2 + 1, 1); if (w > 0) dot(ctx, x - w + 1, y + j, j < 0 ? "#ffe08a" : hot ? "#f7c64f" : "#e0a53c", w * 2 - 1, 1); }
}

/** Collected things float up and fade. */
export function pops(ctx: Ctx, items: Sheet, v: { t: number; reduced: boolean; pops: readonly Pop[] }): void {
  for (const p of v.pops) {
    const age = v.t - p.at; if (age < 0 || age > 650) continue;
    const y = p.y * T - (v.reduced ? 10 : age * 0.045);
    ctx.globalAlpha = 1 - age / 650; if (p.kind === "spark") blit(ctx, items, "spark2", p.x * T + 6, y - 6); else blit(ctx, items, "crystal", p.x * T + 7, y - 6); ctx.globalAlpha = 1;
  }
}
