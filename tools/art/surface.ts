/** Pixel painting kit for the world's authored art: surfaces, noise, hue-shifted ramps and PNG output. Offline only, never shipped. */
import { crc32, deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

export type RGB = readonly [number, number, number];
export const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
export const ramp = (...colors: string[]): RGB[] => colors.map(hex);
export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
export const pick = (r: readonly RGB[], i: number): RGB => r[clamp(Math.round(i), 0, r.length - 1)]!;

export function hash(x: number, y: number, s = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 1911520717);
  return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
}
export function noise(x: number, y: number, s = 0): number {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v;
}
export const fbm = (x: number, y: number, s = 0): number => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number): number => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;

export class Surface {
  readonly data: Float32Array;
  constructor(readonly w: number, readonly h: number) { this.data = new Float32Array(w * h * 4); }
  set(x: number, y: number, c: RGB, a = 1): void {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.data, under = d[i + 3]! * (1 - a), out = a + under;
    if (out <= 0) return;
    for (let k = 0; k < 3; k++) d[i + k] = (c[k]! * a + d[i + k]! * under) / out;
    d[i + 3] = out;
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, a = 1): void { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a); }
  mul(x: number, y: number, m: RGB): void {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    for (let k = 0; k < 3; k++) this.data[i + k] = this.data[i + k]! * m[k]!;
  }
  alpha(x: number, y: number): number { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.data[(y * this.w + x) * 4 + 3]!; }
  /** Character map: one char per pixel, "." is empty. */
  chars(rows: readonly string[], palette: Readonly<Record<string, RGB>>, x0 = 0, y0 = 0): void {
    rows.forEach((r, j) => [...r].forEach((c, i) => {
      if (c === "." || c === " ") return;
      const color = palette[c];
      if (!color) throw new Error(`unknown pixel "${c}" at ${i},${j}`);
      this.set(x0 + i, y0 + j, color);
    }));
  }
  blit(src: Surface, dx: number, dy: number, flip = false): void {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const i = (y * src.w + x) * 4, a = src.data[i + 3]!;
      if (a > 0) this.set(dx + (flip ? src.w - 1 - x : x), dy + y, [src.data[i]!, src.data[i + 1]!, src.data[i + 2]!], a);
    }
  }
  bounds(): { x: number; y: number; w: number; h: number } {
    let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.alpha(x, y) > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return x1 < 0 ? { x: 0, y: 0, w: 1, h: 1 } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
}

/** Write a PNG, indexed when the picture has at most 256 colors. */
export function savePng(s: Surface, file: string): void {
  const n = s.w * s.h, colors = new Map<number, number>(), idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.round(clamp(s.data[i * 4 + 3]!) * 255);
    const c = a === 0 ? 0 : (((clamp(s.data[i * 4]!, 0, 255) & 255) << 24) | ((clamp(s.data[i * 4 + 1]!, 0, 255) & 255) << 16) | ((clamp(s.data[i * 4 + 2]!, 0, 255) & 255) << 8) | a) >>> 0;
    if (!colors.has(c)) colors.set(c, colors.size);
    idx[i] = c;
  }
  const chunk = (type: string, data: Buffer): Buffer => {
    const body = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const indexed = colors.size <= 256, bpp = indexed ? 1 : 4, raw = Buffer.alloc((s.w * bpp + 1) * s.h);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const c = idx[y * s.w + x]!, o = y * (s.w * bpp + 1) + 1 + x * bpp;
    if (indexed) raw[o] = colors.get(c)!; else raw.writeUInt32BE(c, o);
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(s.w, 0); head.writeUInt32BE(s.h, 4); head[8] = 8; head[9] = indexed ? 3 : 6;
  const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head)];
  if (indexed) {
    const keys = [...colors.keys()];
    parts.push(chunk("PLTE", Buffer.from(keys.flatMap((c) => [c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255]))), chunk("tRNS", Buffer.from(keys.map((c) => c & 255))));
  }
  parts.push(chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)));
  writeFileSync(file, Buffer.concat(parts));
}

export interface Cell { x: number; y: number; w: number; h: number; /** Where the crop sits in the room (or sprite cell). */ ox: number; oy: number; /** Ground line used for depth sorting. */ foot: number }

/** Crops named surfaces and packs them into one sheet, tallest first. */
export class Atlas {
  private items: { name: string; s: Surface; b: ReturnType<Surface["bounds"]>; foot: number }[] = [];
  add(name: string, s: Surface, foot = 0, keepCell = false): void { this.items.push({ name, s, b: keepCell ? { x: 0, y: 0, w: s.w, h: s.h } : s.bounds(), foot }); }
  pack(width = 512): { sheet: Surface; cells: Record<string, Cell> } {
    const cells: Record<string, Cell> = {};
    let x = 0, y = 0, row = 0;
    const order = [...this.items].sort((a, b) => b.b.h - a.b.h || a.name.localeCompare(b.name));
    for (const it of order) {
      if (x + it.b.w > width) { x = 0; y += row + 1; row = 0; }
      cells[it.name] = { x, y, w: it.b.w, h: it.b.h, ox: it.b.x, oy: it.b.y, foot: it.foot };
      x += it.b.w + 1; row = Math.max(row, it.b.h);
    }
    const sheet = new Surface(width, y + row);
    for (const it of order) {
      const c = cells[it.name]!;
      for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) {
        const k = ((j + c.oy) * it.s.w + i + c.ox) * 4, a = it.s.data[k + 3]!;
        if (a > 0) sheet.set(c.x + i, c.y + j, [it.s.data[k]!, it.s.data[k + 1]!, it.s.data[k + 2]!], a);
      }
    }
    return { sheet, cells };
  }
}
