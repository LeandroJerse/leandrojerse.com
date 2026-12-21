import { bushes, tallGrass, type Drop } from "../field";
import { locations, openings, type LocationId, type RoomId, type Side } from "../map";
import { blit, type Assets, type RoomSheet } from "./assets";
import { ROOM_H, ROOM_W, T, WAVE_MS, bursts, canvas, dot, gem, hash, pool, pops, type Burst, type Ctx, type Pop } from "./common";
import { drawHero, heroFoot, type HeroView } from "./hero";

/**
 * Shared renderer of the four rooms beyond the Clareira. Every room is painted twice, as found (look 0) and restored (look 1);
 * deeds open ragged regions of look 1 inside look 0, so the place heals where something was done.
 */
export type Look = 0 | 1;
export interface Deed { x: number; y: number; /** When it happened, or null when it was already done on arrival. */ at: number | null }
export interface CreatureView { id: number; x: number; y: number; boss: boolean; alive: boolean; flash: boolean; homeX: number; homeY: number }
export interface RoomView {
  t: number; night: boolean; reduced: boolean;
  deeds: readonly Deed[];
  /** The whole room is restored; the last deed is where the final wave starts. */
  whole: boolean;
  hero: HeroView;
  cut: ReadonlySet<string>;
  drops: readonly Drop[];
  bursts: readonly Burst[];
  pops: readonly Pop[];
  puffs: readonly { x: number; y: number; at: number }[];
  creatures: readonly CreatureView[];
  highlight: LocationId | null;
  done: ReadonlySet<LocationId>;
  gateOpen: boolean; gateAt: number | null;
  locked: readonly Side[];
  chestAt: number | null;
}
export interface Thing { foot: number; draw: () => void }
export type AddLight = (x: number, y: number, r: number, rgb: string, k?: number) => void;
export interface Kit { a: RoomSheet; assets: Assets }
export interface RoomSpec {
  /** Radius healed by one deed while others are missing. */
  reach: number;
  marks: Partial<Record<LocationId, readonly [number, number]>>;
  leaves: readonly [string, string, string];
  /** Ambient light by look; null leaves the painting as it is. */
  night: readonly [string, string];
  day: readonly [string | null, string | null];
  hidden?: (cell: string, v: RoomView) => boolean;
  /** Right over the ground: lakes, currents, inscriptions. */
  under?: (ctx: Ctx, k: Kit, v: RoomView, look: Look) => void;
  things?: (ctx: Ctx, k: Kit, v: RoomView, look: Look) => Thing[];
  lights?: (add: AddLight, v: RoomView, look: Look, lx: Ctx, k: Kit) => void;
  /** After the light: glows, beams, floating things. */
  air?: (ctx: Ctx, k: Kit, v: RoomView, look: Look) => void;
}

const GATE_MS = 800, FULL = 640;
const ease = (k: number) => k * k * (3 - 2 * k);

export function createRoom(id: RoomId, a: RoomSheet, assets: Assets, spec: RoomSpec) {
  const items = assets.clearing, kit: Kit = { a, assets };
  const [light, lx] = canvas(ROOM_W, ROOM_H);
  const statics = ([0, 1] as const).map((look) => Object.entries(a.cells).filter(([n]) => !n.endsWith("!") && !/^(tuft|bush|gate|over)/.test(n) && (!n.includes("@") || n.endsWith(`@${look}`))).map(([name, c]) => ({ name, foot: c.foot })));
  /** Under an open sky only the land and what stands on it may darken: its silhouette, tinted. */
  const masks = a.sky ? ([0, 1] as const).map((look) => {
    const [c, x] = canvas(ROOM_W, ROOM_H);
    x.drawImage(a.ground[look], 0, 0); for (const s of statics[look]!) blit(x, a, s.name);
    x.globalCompositeOperation = "source-in"; x.fillStyle = spec.night[look]; x.fillRect(0, 0, ROOM_W, ROOM_H);
    return c;
  }) : null;
  const over = (look: Look) => (a.cells["over"] ? "over" : `over@${look}`);

  function gate(ctx: Ctx, v: RoomView) {
    const c = a.cells["gate"]; if (!c) return;
    const k = !v.gateOpen ? 0 : v.gateAt === null || v.reduced ? 1 : Math.min(1, Math.max(0, (v.t - v.gateAt) / GATE_MS));
    if (k >= 1) return;
    // thorns sink into the soil; doors and grilles rise into the wall
    if (id === 2) { const h = Math.round(c.h * (1 - ease(k))); if (h > 0) ctx.drawImage(a.img, c.x, c.y, c.w, h, c.ox, c.oy + c.h - h, c.w, h); }
    else blit(ctx, a, "gate", k && Math.floor(v.t / 40) % 2 ? 1 : 0, -ease(k) * 54);
  }

  function creature(ctx: Ctx, c: CreatureView, v: RoomView): void {
    const s = assets.creatures, cx = c.x * T + 12, foot = c.y * T + 20, f = v.reduced ? 0 : Math.floor(v.t / (c.boss ? 150 : 120) + c.id) % 4;
    const kind = c.boss ? "boss" : id === 4 ? "moth" : "stray", w = c.boss ? 48 : id === 4 ? 40 : 28, h = c.boss ? 44 : id === 4 ? 32 : 28, hover = v.reduced || kind === "stray" ? 0 : Math.round(Math.sin(v.t / 260 + c.id) * 2) - (kind === "moth" ? 7 : 1);
    ctx.fillStyle = "rgba(12,14,36,.36)"; ctx.fillRect(Math.round(cx - w / 4), foot - 1, w / 2, 3);
    blit(ctx, s, c.flash ? `${kind}-hit` : `${kind}${f}`, cx - w / 2, foot - h + hover);
  }

  function scene(ctx: Ctx, v: RoomView, look: Look) {
    const t = v.t;
    if (a.sky) ctx.drawImage(a.sky[v.night ? 1 : 0], 0, 0);
    if (a.sky) backdrop(ctx, v, look);
    ctx.drawImage(a.ground[look], 0, 0);
    spec.under?.(ctx, kit, v, look);
    const things: Thing[] = statics[look]!.filter((s) => !spec.hidden?.(s.name, v)).map((s) => ({ foot: s.foot, draw: () => blit(ctx, a, s.name) }));
    if (a.cells["gate"]) things.push({ foot: a.cells["gate"].foot, draw: () => gate(ctx, v) });
    if (a.cells["tuft0@0-2"]) for (const g of tallGrass()) {
      if (v.cut.has(`${g.x},${g.y}`)) { for (let i = 0; i < 6; i++) dot(ctx, g.x * T + 3 + i * 3.4, g.y * T + 12 + hash(i, g.x) * 8, look ? "#48995a" : "#33605e", 1, 3); continue; }
      for (let i = 0; i < 3; i++) {
        const x = g.x * T + 4 + i * 8 + (hash(g.x * 7 + i, g.y) - 0.5) * 6, foot = g.y * T + 11 + ((i * 5 + g.x) % 3) * 5, hx = v.hero.x + 12 - x;
        const near = Math.abs(hx) < 15 && Math.abs(heroFoot(v.hero) - foot) < 12, bend = near ? (hx > 0 ? -2 : 2) : v.reduced ? 0 : Math.round(Math.sin(t / 700 + x / 46) * 0.95);
        things.push({ foot, draw: () => blit(ctx, a, `tuft${(g.x + g.y + i) % 3}@${look}-${bend + 2}`, x - 15, foot - 22) });
      }
    }
    for (const b of bushes()) if (!v.cut.has(`${b.x},${b.y}`)) things.push({ foot: b.y * T + 21, draw: () => blit(ctx, a, `bush@${look}`, b.x * T - 8, b.y * T - 12) });
    v.drops.forEach((d, i) => things.push({ foot: d.y * T + 16, draw: () => {
      const bob = v.reduced ? 0 : Math.round(Math.sin(t / 240 + i) * 2);
      dot(ctx, d.x * T + 9, d.y * T + 17, "rgba(12,14,36,.3)", 6, 2);
      if (d.kind === "spark") blit(ctx, items, `spark${v.reduced ? 0 : Math.floor(t / 130 + i) % 4}`, d.x * T + 6, d.y * T + 3 + bob); else blit(ctx, items, "crystal", d.x * T + 7, d.y * T + 2 + bob);
    } }));
    for (const c of v.creatures) {
      if (c.alive) things.push({ foot: c.y * T + 20, draw: () => creature(ctx, c, v) });
      // what was noise stays as a small calm light
      else if (c.boss) things.push({ foot: c.homeY * T + 18, draw: () => blit(ctx, assets.creatures, `wisp${v.reduced ? 0 : Math.floor(t / 170 + c.id) % 4}`, c.homeX * T + 4 + (v.reduced ? 0 : Math.sin(t / 900 + c.id * 2) * 12), c.homeY * T - 14 + (v.reduced ? 0 : Math.sin(t / 620 + c.id) * 4)) });
    }
    things.push({ foot: heroFoot(v.hero), draw: () => drawHero(ctx, assets.hero, v.hero, t, v.reduced) });
    things.push(...(spec.things?.(ctx, kit, v, look) ?? []));
    things.sort((m, n) => m.foot - n.foot).forEach((o) => o.draw());
    blit(ctx, a, over(look));

    const ambient = v.night ? spec.night[look] : spec.day[look];
    if (ambient) {
      lx.globalCompositeOperation = "source-over"; lx.globalAlpha = 1; lx.fillStyle = masks ? "#fff" : ambient; lx.fillRect(0, 0, ROOM_W, ROOM_H);
      if (masks) lx.drawImage(masks[look]!, 0, 0);
      lx.globalCompositeOperation = "lighter";
      const add: AddLight = (x, y, r, rgb, k = 1) => { lx.globalAlpha = k; lx.drawImage(pool(r, rgb), Math.round(x - r), Math.round(y - r)); };
      add(v.hero.x + 12, v.hero.y + 6, 50, "150,220,215", v.night ? 0.8 : 0.35);
      v.drops.forEach((d) => add(d.x * T + 12, d.y * T + 9, 16, "255,220,130", 0.8));
      for (const c of v.creatures) if (c.alive) add(c.x * T + 12, c.y * T + 4, c.boss ? 38 : 24, id === 4 ? "150,190,255" : "230,130,230", 0.7); else if (c.boss) add(c.homeX * T + 12, c.homeY * T, 34, "150,240,220", 0.8);
      spec.lights?.(add, v, look, lx, kit);
      lx.globalAlpha = 1;
      ctx.globalCompositeOperation = "multiply"; ctx.drawImage(light, 0, 0); ctx.globalCompositeOperation = "source-over";
    }
    spec.air?.(ctx, kit, v, look);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }

  /** Clouds at three speeds, a dawn-green aurora, falling stars. */
  function backdrop(ctx: Ctx, v: RoomView, look: Look) {
    const when = v.night ? "night" : "day", t = v.reduced ? 40000 : v.t;
    if (v.night && look) for (let x = 0; x < ROOM_W; x += 3) {
      const n = Math.sin(x / 47 + t / 2600) + Math.sin(x / 23 - t / 3900) * 0.6, y = 24 + n * 9, h = 20 + Math.sin(x / 13 + t / 900) * 7;
      for (let j = 0; j < h; j += 2) { ctx.globalAlpha = (1 - j / h) * 0.42; dot(ctx, x, y + j, j < h * 0.35 ? "#8ff0c8" : j < h * 0.7 ? "#5fb8d8" : "#9a7ae0", 3, 2); }
    }
    ctx.globalAlpha = 1;
    if (v.night && !v.reduced) for (let i = 0; i < 2; i++) { const k = (t / (5200 + i * 2300) + i * 0.4) % 1; if (k < 0.1) for (let j = 0; j < 12; j++) { ctx.globalAlpha = 1 - j / 12; dot(ctx, 120 + i * 210 + k * 900 - j * 3, 8 + k * 340 - j * 1.4, "#ffffff", j < 2 ? 2 : 1); } }
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 3; i++) blit(ctx, a, `cloud${i}-${when}!`, ((t * (0.004 + i * 0.003) + i * 210) % 640) - 150, 66 + i * 11);
    ctx.globalAlpha = 1;
  }

  function hints(ctx: Ctx, v: RoomView) {
    const bob = v.reduced ? 0 : Math.round(Math.sin(v.t / 380) * 1.6);
    for (const l of locations()) { const m = spec.marks[l.id]; if (m && (v.highlight === l.id || !v.done.has(l.id))) gem(ctx, m[0], m[1] + bob, v.highlight === l.id); }
    for (const side of ["north", "south", "east", "west"] as const) {
      if (v.locked.includes(side)) continue;
      const o = openings(side); if (!o.length) continue;
      const mx = (o.reduce((n, p) => n + p.x, 0) / o.length) * T + 12, my = (o.reduce((n, p) => n + p.y, 0) / o.length) * T + 12;
      for (let i = 0; i < 4; i++) {
        const k = v.reduced ? i / 4 : (v.t / 1900 + i / 4) % 1, d = 58 * (1 - k);
        ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9;
        const x = side === "east" ? ROOM_W - d : side === "west" ? d : mx, y = side === "south" ? ROOM_H - d : side === "north" ? d : my;
        dot(ctx, x - 2, y - 1, "#ffd977", 4, 2); dot(ctx, x - 1, y - 2, "#fff8d8", 2, 4);
      }
    }
    ctx.globalAlpha = 1;
  }

  return {
    draw(ctx: Ctx, v: RoomView) {
      const grown = (d: Deed) => (d.at === null || v.reduced ? 1 : Math.min(1, Math.max(0, (v.t - d.at) / WAVE_MS)));
      const last = v.deeds.reduce<Deed | null>((m, d) => (!m || (d.at ?? -1) > (m.at ?? -1) ? d : m), null);
      const rings = v.deeds.map((d) => ({ d, k: grown(d), r: spec.reach }));
      if (v.whole && last) rings.push({ d: last, k: grown(last), r: FULL });
      const open = rings.filter((r) => r.k > 0);
      if (open.some((r) => r.k === 1 && r.r === FULL)) scene(ctx, v, 1);
      else {
        scene(ctx, v, 0);
        if (open.length) {
          const rim: [number, number, number][] = [];
          ctx.save(); ctx.beginPath();
          for (const { d, k, r } of open) {
            const R = ease(k) * r;
            // a main pool with uneven lobes, so a half-healed place has no compass-drawn edge
            const lobes = Array.from({ length: r === FULL ? 1 : 10 }, (_, i) => { const g = i * 0.698, far = i ? R * (0.66 + hash(i, 61) * 0.2) : 0; return [d.x + Math.cos(g) * far, d.y + (Math.sin(g) * far) / 1.2, i ? R * (0.16 + hash(i, 62) * 0.3) : R * 0.8 + (r === FULL ? R * 0.2 : 0)] as const; });
            for (const [ox, oy, lr] of lobes) for (let y = 0; y < ROOM_H; y += 2) {
              const dy = (y - oy) * 1.2; if (Math.abs(dy) >= lr) continue;
              const w = Math.sqrt(lr * lr - dy * dy), l = Math.round(ox - w - hash(y, 31) * 12 + 6), q = Math.round(ox + w + hash(y, 37) * 12 - 6);
              if (q <= l) continue; ctx.rect(l, y, q - l, 2); if (k < 1 && r === FULL) rim.push([l, q, y]);
            }
          }
          ctx.clip(); scene(ctx, v, 1); ctx.restore();
          for (const [l, q, y] of rim) { dot(ctx, l - 1, y, "#fff8d8", 2); dot(ctx, q, y, "#fff8d8", 2); if (hash(y, Math.floor(v.t / 60)) > 0.6) { dot(ctx, l - 6 - hash(y, 2) * 12, y, "#f7c64f", 2); dot(ctx, q + 6 + hash(y, 3) * 12, y, "#f7c64f", 2); } }
        }
      }
      for (const p of v.puffs) { const k = (v.t - p.at) / 520; if (k < 0 || k > 1 || v.reduced) continue; for (let i = 0; i < 16; i++) { const g = (i / 16) * Math.PI * 2, d = 6 + k * (16 + hash(i, 5) * 14); ctx.globalAlpha = 1 - k; dot(ctx, p.x * T + 12 + Math.cos(g) * d, p.y * T + 8 + Math.sin(g) * d * 0.8, ["#ff5cc0", "#6ff0ec", "#ffffff"][i % 3]!, i % 3 ? 2 : 3); } ctx.globalAlpha = 1; }
      bursts(ctx, v, spec.leaves);
      hints(ctx, v);
      pops(ctx, items, v);
    },
  };
}
export type RoomRenderer = ReturnType<typeof createRoom>;
