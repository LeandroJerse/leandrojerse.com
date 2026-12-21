import type { Dir } from "../engine";
import { blit, type Sheet } from "./assets";

type Ctx = CanvasRenderingContext2D;
export const SWING_MS = 230;
const WINDUP = 0.26;
export const HURT_MS = 260;
export const CHEER_MS = 1500;

/** Hero as the renderer sees him, in the 24px-per-tile space shared by all rooms. */
export interface HeroView {
  x: number; y: number; dir: Dir; moving: boolean;
  attackAt: number | null; hurtAt: number | null; cheerAt: number | null;
  /** Blinking while he cannot be hurt again. */
  ghost: boolean;
  golden: boolean;
  /** Rooms restored so far (0 to 5): the blade's light grows with it. */
  power: number;
}

/** Ground line used to sort him among trees and grass. */
export const heroFoot = (h: HeroView): number => h.y + 21;

const ANGLE: Record<Dir, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
const dot = (ctx: Ctx, x: number, y: number, c: string, s = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), s, s); };

/** The Dawn Blade: root grip, crescent guard, a crystal at its heart. It shines brighter with every room restored. */
function sword(ctx: Ctx, x: number, y: number, a: number, h: HeroView) {
  const ux = Math.cos(a), uy = Math.sin(a), at = (r: number, s = 0) => [x + ux * r - uy * s, y + uy * r + ux * s] as const;
  const LEN = 25;
  for (let r = 1; r <= LEN; r += 0.5) { const w = r < 7 ? 1.4 : r > LEN - 4 ? (LEN - r) * 0.5 + 0.6 : 2.4; for (const s of [-w, w]) dot(ctx, ...at(r, s), "#1c1826"); }
  dot(ctx, ...at(LEN + 1), "#1c1826");
  for (let r = 1; r <= 5; r++) dot(ctx, ...at(r), r % 2 ? "#6e472f" : "#9f754c", 2);
  for (let r = 7; r < LEN; r += 0.5) { dot(ctx, ...at(r, 1), h.golden ? "#e0a53c" : "#7fb6d8"); dot(ctx, ...at(r, -1), "#ffffff"); dot(ctx, ...at(r), h.golden ? "#ffe9a8" : "#d8f6ff"); }
  for (let s = -5; s <= 5; s += 0.5) { const r = 6.5 + Math.abs(s) * 0.45; dot(ctx, ...at(r - 1, s), "#80511f"); dot(ctx, ...at(r, s), Math.abs(s) > 4 ? "#fff0b0" : "#f7c64f"); }
  const [cx, cy] = at(7); dot(ctx, cx - 1, cy - 1, "#38c5c0", 3); dot(ctx, cx, cy, "#eafffb");
}

function swing(ctx: Ctx, h: HeroView, k: number, reduced: boolean) {
  const x = h.x + 12, y = h.y + 9, from = ANGLE[h.dir] - 1.35, open = Math.max(0, (k - WINDUP) / (1 - WINDUP));
  const a = reduced ? ANGLE[h.dir] : k < WINDUP ? from - 0.35 * (k / WINDUP) : from + 2.7 * (1 - (1 - open) ** 2);
  if (!reduced && k >= WINDUP) for (let i = 0; i < 16; i++) {
    const t = i / 16, b = a - t * Math.min(1.5, a - from);
    ctx.globalAlpha = (1 - t) * 0.8;
    for (let r = 19; r <= 24 + Math.min(4, h.power); r += 2) dot(ctx, x + Math.cos(b) * r, y + Math.sin(b) * r, r === 23 ? "#ffffff" : h.golden || r > 24 ? "#ffd977" : "#9ff2ea", r === 19 ? 1 : 2);
  }
  ctx.globalAlpha = 1;
  sword(ctx, x, y, a, h);
}

export function drawHero(ctx: Ctx, sheet: Sheet, h: HeroView, t: number, reduced: boolean): void {
  ctx.fillStyle = "rgba(16, 30, 44, 0.34)";
  ctx.fillRect(Math.round(h.x) + 5, Math.round(h.y) + 20, 15, 3); ctx.fillRect(Math.round(h.x) + 7, Math.round(h.y) + 19, 11, 5);
  if (h.ghost && !reduced && Math.floor(t / 90) % 2 === 0) ctx.globalAlpha = 0.45;
  const k = h.attackAt === null ? 1 : (t - h.attackAt) / SWING_MS, attacking = k < 1;
  const cheering = h.cheerAt !== null && t >= h.cheerAt && t - h.cheerAt < CHEER_MS;
  const frame = cheering ? "cheer" : attacking ? (k < WINDUP ? "windup" : "swing")
    : h.hurtAt !== null && t - h.hurtAt < HURT_MS ? "hurt"
    : h.moving && !reduced ? `walk${Math.floor(t / 85) % 4}`
    : t % 3900 < 130 && !reduced ? "blink" : t % 1700 > 900 && !reduced ? "breath" : "idle";
  const dir = cheering ? "down" : h.dir;
  // wings beat faster on the move; at rest they fold and open slowly
  const beat = reduced ? 1 : [0, 1, 2, 1][Math.floor(t / (h.moving || cheering ? 60 : 210)) % 4]!;
  const lift = reduced ? 0 : cheering ? -3 - Math.round(Math.sin(t / 160)) : h.moving ? -1 : 0;
  const x = h.x - 1, y = h.y - 18 + lift, wings = () => blit(ctx, sheet, `wings-${dir}-${beat}`, x - 11, y + 2);
  if (attacking && dir === "up") swing(ctx, h, k, reduced);
  if (dir !== "up") wings();
  if (cheering) sword(ctx, h.x + 20, h.y - 5 + lift, -Math.PI / 2, h);
  blit(ctx, sheet, `hero-${dir}-${frame}`, x, y);
  if (dir === "up") { wings(); blit(ctx, sheet, "gear-up", x, y); }
  ctx.globalAlpha = 1;
  if (attacking && dir !== "up") swing(ctx, h, k, reduced);
  if (h.moving && !reduced) for (let i = 0; i < 4; i++) { // a thread of light where he passed
    const q = (t / 420 + i / 4) % 1, back = ANGLE[dir] + Math.PI;
    ctx.globalAlpha = (1 - q) * 0.8; dot(ctx, h.x + 12 + Math.cos(back) * (8 + q * 18) + Math.sin(i * 9 + t / 90) * 3, h.y + 6 + Math.sin(back) * (6 + q * 18) + q * 6, i % 2 ? "#ffe9a8" : "#bdf7ee");
  }
  ctx.globalAlpha = 1;
}
