import { blit, type PaintedRoom } from "./assets";
import { ROOM_W, T, dot, hash, pool, type Ctx } from "./common";
import type { RoomSpec, RoomView } from "./room";

/** What makes each room move and glow. The paintings themselves live in tools/art. */
type P = readonly [number, number];
const along = (pts: readonly P[], k: number): P => {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1])); let d = k * len.reduce((n, l) => n + l, 0);
  for (let i = 0; i < len.length; i++) { const l = len[i]!; if (d <= l || i === len.length - 1) { const q = Math.min(1, d / l), [ax, ay] = pts[i]!, [bx, by] = pts[i + 1]!; return [ax + (bx - ax) * q, ay + (by - ay) * q]; } d -= l; }
  return pts[0]!;
};
const glow = (ctx: Ctx, x: number, y: number, r: number, rgb: string, k: number) => { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = k; ctx.drawImage(pool(r, rgb), Math.round(x - r), Math.round(y - r)); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; };
const beat = (v: RoomView, ms: number, lo = 0.8) => (v.reduced ? 1 : lo + (1 - lo) * (0.5 + 0.5 * Math.sin(v.t / ms)));

const LAMPS: readonly P[] = [[196, 104], [66, 232], [334, 212], [400, 92], [176, 248]];
const forest: RoomSpec = {
  reach: 118,
  marks: { noise: [144, 34] },
  leaves: ["#79ba5c", "#287a55", "#743a80"],
  night: ["rgb(92,84,156)", "rgb(74,100,156)"],
  day: [null, null],
  under(ctx, _k, v, look) {
    if (v.reduced) return;
    for (let i = 0; i < 26; i++) { const y = (hash(i, 41) * 300 + v.t * 0.022) % 300, x = y < 146 ? 288 : y < 216 ? 286 - (y - 146) * 0.62 : 241; if (y > 138 && y < 176) continue; ctx.globalAlpha = 0.7; dot(ctx, x + (hash(i, 42) - 0.5) * 26, y, look ? "#a6e6d4" : i % 3 ? "#8a5fb0" : "#ff5cc0", 2 + (i % 3) * 2, 1); }
    ctx.globalAlpha = 1;
  },
  lights(add, v, look) {
    LAMPS.forEach(([x, y], i) => add(x, y, 40, look ? "130,235,220" : "240,120,220", beat(v, 600 + i * 90)));
    add(144, 84, 70, look ? "130,235,230" : "255,110,200", beat(v, 520, 0.7));
  },
  air(ctx, k, v, look) {
    const t = v.t;
    if (v.night) LAMPS.forEach(([x, y]) => glow(ctx, x, y, 22, look ? "120,235,215" : "255,110,210", 0.3));
    glow(ctx, 144, 82, 40, look ? "110,240,235" : "255,92,192", (look ? 0.3 : 0.24) * beat(v, 480, 0.5));
    if (look) {
      if (!v.night) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.75; ctx.drawImage(k.assets.clearing.shafts, 0, 0); ctx.globalCompositeOperation = "source-over"; }
      for (let i = 0; i < (v.night ? 24 : 14); i++) { const on = v.reduced ? 0.8 : 0.5 + 0.5 * Math.sin(t / 500 + i * 1.9), x = 30 + hash(i, 9) * 420 + (v.reduced ? 0 : Math.sin(t / 1700 + i * 3) * 14), y = 96 + hash(i, 10) * 166; ctx.globalAlpha = on * 0.8; dot(ctx, x, y, v.night ? "#d9ffd0" : "#fff3b8", v.night ? 2 : 1); }
      ctx.globalAlpha = 1;
      return;
    }
    // low mist in two speeds, then the noise itself: strips of the picture that slip out of place
    const x = v.reduced ? 0 : Math.floor(t * 0.009) % ROOM_W; ctx.globalAlpha = 0.6; ctx.drawImage(k.assets.clearing.mist, x, 8); ctx.drawImage(k.assets.clearing.mist, x - ROOM_W, 8); ctx.globalAlpha = 1;
    for (let i = 0; i < 26; i++) { const beatNo = v.reduced ? 1 : Math.floor(t / 130 + i * 0.7), s = hash(i, beatNo); if (s < 0.6) continue; const cx = i % 2 ? 144 : 60 + hash(i, 3) * 380, cy = i % 2 ? 84 : 110 + hash(i, 4) * 150; dot(ctx, cx + (hash(i, beatNo + 1) - 0.5) * 70, cy + (hash(i, beatNo + 2) - 0.5) * 66, i % 3 ? "#ff5cc0" : "#6ff0ec", 2 + Math.floor(s * 4), 2); }
    if (v.reduced) return;
    const spots: P[] = [[144, 84], ...v.creatures.filter((c) => c.alive && c.boss).map((c): P => [c.x * T + 12, c.y * T + 2])];
    spots.forEach(([sx, sy], i) => { const n = Math.floor(t / 110) + i * 7; if (hash(n, 5) < 0.62) return; for (let j = 0; j < 3; j++) { const y = Math.round(sy - 30 + hash(n, j) * 58), l = Math.max(0, Math.round(sx - 34)), d = hash(n, j + 9) > 0.5 ? 5 : -5; ctx.drawImage(ctx.canvas, l, y, 68, 3, l + d, y, 68, 3); } });
  },
};

const PIPES: readonly (readonly P[])[] = [[[156, 126], [156, 140], [200, 152], [276, 154]], [[276, 154], [340, 150], [384, 120], [384, 60]], [[156, 140], [90, 150], [60, 168]]];
const BRAZIERS: readonly P[] = [[36, 100], [276, 100], [420, 100]];
const forge: RoomSpec = {
  reach: 640,
  marks: { forge: [276, 130] },
  leaves: ["#ffb03a", "#f06a26", "#50393a"],
  night: ["rgb(120,84,112)", "rgb(96,82,126)"],
  day: ["rgb(196,168,176)", null],
  under(ctx, k, v, look) {
    blit(ctx, k.a, `lake${v.reduced ? 0 : Math.floor(v.t / 260) % 4}@${look}!`);
    // jammed gears twitch in place; restored ones share one clock
    const turn = (n: number) => (v.reduced ? 0 : look ? Math.floor(v.t / 110) % 6 : hash(Math.floor(v.t / 170), n) > 0.6 ? 1 : 0);
    blit(ctx, k.a, `gearC${turn(1)}!`, 312, 7); blit(ctx, k.a, `gearB${5 - turn(2)}!`, 252, 4); blit(ctx, k.a, `gearA${turn(3)}!`, 412, 2);
    if (look) PIPES.forEach((p, n) => { for (let i = 0; i < 5; i++) { const [x, y] = along(p, v.reduced ? i / 5 : (v.t / 1700 + i / 5 + n * 0.1) % 1); dot(ctx, x - 1, y - 1, "#ffffff", 3); } });
  },
  things(ctx, k, v, look) {
    const c = v.reduced ? 0 : look ? (v.t % 1300) / 1300 : 0, drop = c < 0.62 ? -20 + Math.sin(c * 5) * 2 : c < 0.7 ? -20 + ((c - 0.62) / 0.08) * 26 : 6 - ((c - 0.7) / 0.3) * 26, jam = !look && !v.reduced && Math.floor(v.t / 60) % 5 === 0 ? 1 : 0;
    return [
      { foot: 96, draw: () => { blit(ctx, k.a, "hammer!", 288 + jam, drop); if (c > 0.69 && c < 0.84) for (let i = 0; i < 10; i++) { const q = (c - 0.69) / 0.15; dot(ctx, 303 + (hash(i, 1) - 0.5) * 56 * q, 77 - hash(i, 2) * 20 * q + q * q * 16, i % 2 ? "#ffe98a" : "#ffb03a", i % 3 ? 1 : 2); } } },
      ...BRAZIERS.map(([x, y], i) => ({ foot: 120, draw: () => blit(ctx, k.a, `fire${v.reduced ? 0 : (Math.floor(v.t / 95) + i * 2) % 6}!`, x - 12, y - 31) })),
    ];
  },
  lights(add, v, look, lx, k) {
    const f = v.reduced ? 1 : 0.92 + 0.08 * Math.sin(v.t / 90) * Math.sin(v.t / 37);
    lx.globalAlpha = 1; blit(lx, k.a, `lake0@${look}!`);
    add(156, 108, 120, "255,150,80", f); for (const [x, y] of BRAZIERS) add(x, y - 12, 58, "255,180,96", f * 0.9);
    for (const x of [70, 140, 330, 410]) add(x, 226, 92, "255,130,60", 0.75);
    add(276, 156, 60, look ? "140,240,225" : "255,110,80", 0.8);
  },
  air(ctx, _k, v, look) {
    const t = v.t, hot = look ? 0.6 : 1;
    glow(ctx, 156, 100, 70, "255,130,50", 0.3 * hot * beat(v, 210, 0.75)); for (const [x, y] of BRAZIERS) glow(ctx, x, y - 14, 30, "255,150,60", 0.28); glow(ctx, 276, 156, 26, look ? "110,240,225" : "255,80,50", 0.42 * beat(v, 360, 0.6));
    if (v.reduced) return;
    for (let i = 0; i < (look ? 18 : 40); i++) { const k = (t / (2100 + hash(i, 1) * 2400) + hash(i, 2)) % 1, lake = i % 3 !== 0, x = lake ? (hash(i, 3) < 0.5 ? 34 + hash(i, 4) * 150 : 296 + hash(i, 4) * 150) : 140 + hash(i, 4) * 34, y = (lake ? 236 : 104) - k * (70 + hash(i, 5) * 60); ctx.globalAlpha = 1 - k; dot(ctx, x + Math.sin(k * 8 + i) * 7, y, k < 0.4 ? "#ffe98a" : k < 0.7 ? "#ffb03a" : "#c2371f", i % 5 ? 1 : 2); }
    for (const [sx, n] of [[110, 6], [200, 6]] as const) for (let i = 0; i < (look ? 3 : n); i++) { const k = (t / 3000 + i / n) % 1, s = 5 + Math.floor(k * 9); ctx.globalAlpha = (1 - k) * (look ? 0.2 : 0.42); dot(ctx, sx - s / 2 + Math.sin(k * 5 + i) * 6 + k * 16, 16 - k * 30 + 8, look ? "#b8a8a4" : "#4a3a40", s, s - 2); }
    if (!look) for (const [x, y, d] of [[222, 98, 1], [64, 72, -1], [250, 60, 1]] as const) if (Math.floor(t / 700 + x) % 3) for (let i = 0; i < 9; i++) { const k = (t / 420 + i / 9) % 1; ctx.globalAlpha = (1 - k) * 0.6; dot(ctx, x + d * k * 26, y - k * 12 + (hash(i, 7) - 0.5) * 9 * k, "#e8dcd0", 2 + Math.floor(k * 4)); }
    ctx.globalAlpha = 1;
  },
};

const temple: RoomSpec = {
  reach: 176,
  marks: { temple: [120, 58], tower: [360, 54] },
  leaves: ["#93c464", "#3c8650", "#28664c"],
  night: ["rgb(84,92,150)", "rgb(82,96,168)"],
  day: ["rgb(206,212,232)", null],
  things(ctx, k, v, look) { return [{ foot: 148, draw: () => blit(ctx, k.a, `rings${look && !v.reduced ? Math.floor(v.t / 170) % 6 : 1}@${look}!`) }]; },
  lights(add, v, look) {
    if (!look) { add(240, 40, 60, "120,150,230", 0.5); return; }
    add(120, 92, 74, "120,240,220", beat(v, 700)); add(360, 88, 74, "255,214,130", beat(v, 760)); add(240, 204, 120, "255,226,170", 0.75); for (const x of [52, 188, 292, 428]) add(x, 34, 40, "130,170,255", 0.7);
  },
  air(ctx, k, v, look) {
    const t = v.t;
    if (!v.night) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = look ? 0.7 : 0.4; ctx.drawImage(k.assets.clearing.shafts, 0, 0); ctx.globalCompositeOperation = "source-over"; }
    for (let i = 0; i < 30; i++) { ctx.globalAlpha = 0.3 + (v.reduced ? 0 : 0.3 * Math.sin(t / 800 + i)); dot(ctx, (hash(i, 11) * 480 + (v.reduced ? 0 : t * 0.004 * (1 + (i % 3)))) % 480, 70 + hash(i, 12) * 190, look ? "#ffe9a8" : "#c8d0e8"); }
    ctx.globalAlpha = 1;
    if (!look) return;
    // each altar sends its own beam to the mosaic
    for (const [id, x, y, c] of [["temple", 120, 92, "#8ff0dc"], ["tower", 360, 88, "#ffe08a"]] as const) {
      if (!v.done.has(id)) continue;
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 60; i++) { const q = i / 60, w = 3 + q * 13; ctx.globalAlpha = (0.2 - q * 0.1) * beat(v, 900, 0.7); dot(ctx, x + (240 - x) * q - w / 2, y + (204 - y) * q, c, w, 3); }
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      glow(ctx, x, y, 34, id === "temple" ? "110,240,215" : "255,210,110", 0.34 * beat(v, 640, 0.6));
    }
    if (v.done.has("tower")) { // a slow sky projected over the room
      const S: readonly P[] = [[206, 96], [226, 118], [252, 104], [274, 122], [262, 146]]; ctx.globalAlpha = 0.45;
      S.slice(1).forEach(([x, y], i) => { const [a, b] = S[i]!, n = Math.floor(Math.hypot(x - a, y - b) / 4); for (let j = 1; j < n; j++) dot(ctx, a + ((x - a) * j) / n, b + ((y - b) * j) / n, "#cfe0ff"); });
      S.forEach(([x, y], i) => { ctx.globalAlpha = beat(v, 420 + i * 60, 0.5); dot(ctx, x - 1, y - 1, "#fff8d8", 3); dot(ctx, x - 3, y, "#ffe08a", 7, 1); dot(ctx, x, y - 3, "#ffe08a", 1, 7); }); ctx.globalAlpha = 1;
    }
    if (v.done.has("temple")) { // the lens frames whatever lives in its field of view
      const box = (x: number, y: number, w: number, h: number) => { for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]] as const) { dot(ctx, sx > 0 ? px : px - 5, py, "#5fe0cc", 6, 1); dot(ctx, px, sy > 0 ? py : py - 5, "#5fe0cc", 1, 6); } };
      const seen = (x: number, y: number) => Math.hypot(x - 120, y - 150) < 170;
      if (seen(v.hero.x + 12, v.hero.y + 8)) box(v.hero.x - 6, v.hero.y - 20, 36, 44);
      for (const c of v.creatures) if (c.alive && seen(c.x * T + 12, c.y * T)) box(c.x * T - 10, c.y * T - 18, 44, 36);
    }
  },
};

/** One star per room; the same figure hangs over the Clareira once the journey ends. */
const STARS: readonly P[] = [[222, 50], [254, 16], [292, 42], [330, 10], [372, 34]];
const summit: RoomSpec = {
  reach: 640,
  marks: { chest: [240, 148], sign: [348, 168] },
  leaves: ["#e8ec9c", "#80b36c", "#54906a"],
  night: ["rgb(108,110,176)", "rgb(116,122,190)"],
  day: [null, null],
  hidden: (cell, v) => cell === "chest" && v.chestAt !== null,
  things(ctx, k, v) { return v.chestAt === null ? [] : [{ foot: 192, draw: () => blit(ctx, k.a, v.t >= v.chestAt! ? "chest-open!" : "chest") }]; },
  lights(add, v, look) { add(240, 178, look ? 110 : 44, "255,220,140", beat(v, 700)); if (look) { add(128, 126, 60, "255,200,120"); add(208, 34, 40, "140,240,230"); } add(348, 186, 30, "255,214,150", 0.6); },
  air(ctx, _k, v, look) {
    const t = v.t;
    if (!v.reduced) for (let i = 0; i < 16; i++) { const k = (t / (5200 + i * 330) + hash(i, 3)) % 1; ctx.globalAlpha = Math.min(1, (1 - k) * 4); dot(ctx, 400 - k * 340 + Math.sin(k * 12 + i) * 12, 60 + hash(i, 4) * 30 + k * (90 + hash(i, 5) * 90), look ? "#ffb9bd" : "#b48ba2", Math.floor(t / 170 + i) % 2 ? 2 : 1, 1); }
    ctx.globalAlpha = 1;
    if (!look) { glow(ctx, 240, 176, 34, "255,214,120", 0.3 * beat(v, 500, 0.4)); STARS.forEach(([x, y], i) => { if (i % 2 === 0) { ctx.globalAlpha = v.night ? 0.8 : 0.4; dot(ctx, x - 1, y - 1, "#ffffff", 2); } }); ctx.globalAlpha = 1; return; }
    const age = v.chestAt === null || v.reduced ? 1e6 : t - v.chestAt;
    ctx.globalCompositeOperation = "lighter"; const pillar = Math.max(0.12, 0.5 - age / 9000);
    for (let i = 0; i < 6; i++) { ctx.globalAlpha = pillar * (0.24 + i * 0.05) * beat(v, 520, 0.7); const w = 34 - i * 5; dot(ctx, 240 - w / 2, 0, "#ffe08a", w, 168); }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    if (!v.reduced) for (let i = 0; i < 18; i++) { const k = (t / 2600 + i / 18) % 1; ctx.globalAlpha = 1 - k; dot(ctx, 240 + Math.sin(i * 7 + k * 6) * (10 + k * 26), 168 - k * 130, i % 2 ? "#ffe08a" : "#ffffff", i % 3 ? 1 : 2); }
    // the stars join one by one, then the figure stays
    const drawn = Math.min(1, Math.max(0, (age - 1200) / 2600)) * (STARS.length - 1);
    STARS.slice(1).forEach(([x, y], i) => { const q = Math.min(1, drawn - i); if (q <= 0) return; const [a, b] = STARS[i]!, n = Math.floor(Math.hypot(x - a, y - b) / 3); for (let j = 1; j < n * q; j++) { ctx.globalAlpha = 0.85; dot(ctx, a + ((x - a) * j) / n, b + ((y - b) * j) / n, v.night ? "#cfe0ff" : "#fff8d8"); } });
    STARS.forEach(([x, y], i) => { if (drawn < i - 0.01) return; ctx.globalAlpha = 1; const s = beat(v, 420 + i * 70, 0) > 0.4 ? 5 : 4; dot(ctx, x - s, y, "#ffe08a", s * 2 + 1, 1); dot(ctx, x, y - s, "#ffe08a", 1, s * 2 + 1); dot(ctx, x - 2, y - 1, "#fff3c0", 5, 3); dot(ctx, x - 1, y - 2, "#ffffff", 3, 5); });
    ctx.globalAlpha = 1;
  },
};

export const SPECS: Record<PaintedRoom, RoomSpec> = { 2: forest, 3: forge, 4: temple, 5: summit };
