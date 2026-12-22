import { bushes, tallGrass, type Drop } from "../field";
import type { LocationId } from "../map";
import { blit, type Assets } from "./assets";
import { ROOM_H, ROOM_W, T, WAVE_MS, bursts, canvas, dot, gem, hash, pool, pops, type Burst, type Ctx, type Pop } from "./common";
import { drawHero, heroFoot, type HeroView } from "./hero";

/** Clareira renderer, 480x288. Order: ground, things sorted by their ground line, foreground, light, air, hints. */
export interface ClearingView {
  t: number; night: boolean; reduced: boolean;
  stage: 0 | 1 | 2;
  /** When the stage last rose: the change spreads from the tree as a ring. */
  waveAt: number | null;
  hero: HeroView;
  cut: ReadonlySet<string>;
  drops: readonly Drop[];
  bursts: readonly Burst[];
  pops: readonly Pop[];
  highlight: LocationId | null;
  /** What other rooms sent here. */
  gifts: { animals: boolean; lanterns: boolean };
}

const FIRE = { x: 204, y: 206 };
const LANTERNS = [[172, 38], [290, 36], [100, 60], [448, 58]] as const;
const TREES = ["tree0", "tree1", "tree2", "tree3"] as const;
const THINGS = ["origin", ...TREES, "rockA", "rockB", "rockC", "sign", "log"] as const;
/** Grass that swallowed the trail while the room slept. */
const onTrail = (x: number, y: number) => y === 6 && x >= 14 && x <= 16;
const RABBIT_SPOTS = [[318, 118], [420, 196], [262, 250], [60, 146], [330, 206]] as const;

export function createClearing(assets: Assets) {
  const a = assets.clearing;
  const [light, lx] = canvas(ROOM_W, ROOM_H);
  const [older, ox] = canvas(ROOM_W, ROOM_H);
  // moonbeams reuse the sun shafts, tinted
  const [moon, mx] = canvas(ROOM_W, ROOM_H);
  mx.drawImage(a.shafts, 0, 0); mx.globalCompositeOperation = "source-in"; mx.fillStyle = "#8fb4ff"; mx.fillRect(0, 0, ROOM_W, ROOM_H);
  const rabbits = [0, 1].map((i) => ({ spot: i * 2, x: RABBIT_SPOTS[i * 2]![0] as number, y: RABBIT_SPOTS[i * 2]![1] as number, left: false, wait: 0 }));
  let last = 0;

  function moveRabbits(v: ClearingView) {
    const dt = Math.min(50, v.t - last);
    last = v.t;
    rabbits.forEach((r) => {
      const goal = RABBIT_SPOTS[r.spot]!, dx = goal[0] - r.x, dy = goal[1] - r.y, d = Math.hypot(dx, dy);
      if (d > 2) { const s = Math.min(d, dt * 0.085); r.x += (dx / d) * s; r.y += (dy / d) * s; r.left = dx < 0; return; }
      if (Math.hypot(v.hero.x + 12 - r.x, v.hero.y + 20 - r.y) < 52) {
        // bolt to the free spot farthest from the hero
        const far = RABBIT_SPOTS.map((p, i) => ({ i, d: Math.hypot(p[0] - v.hero.x, p[1] - v.hero.y) })).filter((o) => !rabbits.some((q) => q.spot === o.i)).sort((m, n) => n.d - m.d)[0];
        if (far) r.spot = far.i;
      }
    });
  }

  function scene(ctx: Ctx, v: ClearingView, stage: 0 | 1 | 2) {
    const st = stage ? 1 : 0, wind = v.reduced ? 0 : 1, t = v.t;
    ctx.drawImage(a.ground[st], 0, 0);
    if (stage === 2) ctx.drawImage(a.carpet, 0, 0);
    const burning = st === 1 || v.night;

    const things: { foot: number; draw: () => void }[] = THINGS.map((n) => ({ foot: a.cells[`${n}@${st}`]!.foot, draw: () => blit(ctx, a, `${n}@${st}`) }));
    things.push({ foot: a.cells["library"]!.foot, draw: () => { blit(ctx, a, "library"); blit(ctx, a, !v.reduced && t % 4300 < 150 ? "owl-piscada" : "owl-repouso"); } });
    things.push({ foot: a.cells["camp"]!.foot, draw: () => blit(ctx, a, "camp") });
    things.push({ foot: a.cells["hearth"]!.foot, draw: () => {
      blit(ctx, a, "hearth");
      if (burning) blit(ctx, a, `fire${v.reduced ? 0 : Math.floor(t / 95) % 6}`, FIRE.x - 12, FIRE.y - 33);
      else for (let i = 0; i < 5; i++) if (v.reduced || (Math.floor(t / 260) + i) % 3) dot(ctx, FIRE.x - 5 + i * 2.4, FIRE.y + 1 + (i % 2), i % 2 ? "#ea6a35" : "#b8383a", 2, 1);
    } });
    if (st) {
      things[0]!.draw = () => {
        blit(ctx, a, "origin@1");
        const pulse = v.reduced ? 0.95 : 0.82 + 0.18 * Math.sin(t / 620);
        ctx.globalAlpha = pulse; blit(ctx, a, "glow"); blit(ctx, a, "runes"); ctx.globalAlpha = 1;
      };
    } else { const draw = things[0]!.draw; things[0]!.draw = () => { draw(); blit(ctx, a, "runes-dim"); }; }

    for (const g of tallGrass()) {
      if (st && onTrail(g.x, g.y)) continue;
      if (v.cut.has(`${g.x},${g.y}`)) { for (let i = 0; i < 6; i++) dot(ctx, g.x * T + 3 + i * 3.4, g.y * T + 12 + hash(i, g.x) * 8, st ? "#5ba64c" : "#5a8457", 1, 3); continue; }
      for (let i = 0; i < 3; i++) {
        const x = g.x * T + 4 + i * 8 + (hash(g.x * 7 + i, g.y) - 0.5) * 6, foot = g.y * T + 11 + ((i * 5 + g.x) % 3) * 5;
        const hx = v.hero.x + 12 - x, near = Math.abs(hx) < 15 && Math.abs(heroFoot(v.hero) - foot) < 12;
        const gust = Math.sin(t / 700 + x / 46) + 0.45 * Math.sin(t / 260 + foot);
        const bend = near ? (hx > 0 ? -2 : 2) : Math.round(gust * 0.95 * wind);
        things.push({ foot, draw: () => blit(ctx, a, `tuft${(g.x + g.y + i) % 3}@${st}-${bend + 2}`, x - 15, foot - 22) });
      }
    }
    for (const b of bushes()) {
      const cut = v.cut.has(`${b.x},${b.y}`), foot = b.y * T + 21;
      things.push({ foot, draw: () => { if (cut) for (let i = 0; i < 5; i++) dot(ctx, b.x * T + 6 + i * 3, foot - 3 - (i % 2), "#3d8a4a", 1, 3); else blit(ctx, a, `bush@${st}`, b.x * T - 8, b.y * T - 7); } });
    }
    if (st) rabbits.slice(0, v.gifts.animals || stage === 2 ? 2 : 1).forEach((r, i) => things.push({ foot: r.y, draw: () => {
      const goal = RABBIT_SPOTS[r.spot]!, running = !v.reduced && Math.hypot(goal[0] - r.x, goal[1] - r.y) > 2;
      const f = running ? Math.floor(t / 90) % 2 : Math.floor(t / 1300 + i) % 4 === 0 && !v.reduced ? 2 : 0, hop = running ? Math.abs(Math.sin(t / 90)) * 4 : 0;
      ctx.save(); ctx.translate(Math.round(r.x), Math.round(r.y - 11 - hop)); if (r.left) ctx.scale(-1, 1); blit(ctx, a, `rabbit${f}`, -9, 0); ctx.restore();
    } }));
    v.drops.forEach((d, i) => things.push({ foot: d.y * T + 16, draw: () => {
      const bob = v.reduced ? 0 : Math.round(Math.sin(t / 240 + i) * 2);
      dot(ctx, d.x * T + 9, d.y * T + 17, "rgba(16,30,44,.3)", 6, 2);
      if (d.kind === "spark") blit(ctx, a, `spark${v.reduced ? 0 : Math.floor(t / 130 + i) % 4}`, d.x * T + 6, d.y * T + 3 + bob); else blit(ctx, a, "crystal", d.x * T + 7, d.y * T + 2 + bob);
    } }));
    things.push({ foot: heroFoot(v.hero), draw: () => drawHero(ctx, assets.hero, v.hero, t, v.reduced) });
    things.sort((m, n) => m.foot - n.foot).forEach((o) => o.draw());

    if (v.gifts.lanterns) LANTERNS.forEach(([x, y], i) => blit(ctx, a, "lantern", x - 5 + (v.reduced ? 0 : Math.round(Math.sin(t / 900 + i))), y));
    air(ctx, v, st, burning);
    const sway = v.reduced ? 0 : Math.round(Math.sin(t / 1500) * 1.2);
    blit(ctx, a, `fg@${st}`, sway, 0);
    lighting(ctx, v, st);
  }

  /** Smoke, embers, falling leaves, butterflies: everything that floats. */
  function air(ctx: Ctx, v: ClearingView, st: 0 | 1, burning: boolean) {
    if (v.reduced) return;
    const t = v.t;
    for (let i = 0; i < 7; i++) {
      const k = (t / 2600 + i / 7) % 1, s = 2 + Math.floor(k * 4);
      ctx.globalAlpha = (1 - k) * 0.32;
      dot(ctx, FIRE.x - s / 2 + Math.sin(k * 5 + i) * 4 + k * 9, FIRE.y - (burning ? 24 : 4) - k * 52, "#dfe6dc", s, s - 1);
    }
    ctx.globalAlpha = 1;
    if (burning) for (let i = 0; i < 6; i++) { const k = (t / 1500 + hash(i, 1)) % 1; if (k < 0.85) dot(ctx, FIRE.x - 6 + hash(i, 2) * 12 + Math.sin(k * 9 + i) * 3, FIRE.y - 8 - k * 42, k < 0.4 ? "#ffe07a" : "#ea6a35"); }
    for (let i = 0; i < (st ? 9 : 5); i++) {
      const k = (t / (7000 + i * 600) + hash(i, 3)) % 1, x = 90 + hash(i, 4) * 320 + Math.sin(k * 14 + i) * 9 + k * 24, y = 40 + k * (120 + hash(i, 5) * 110);
      ctx.globalAlpha = Math.min(1, (1 - k) * 5); dot(ctx, x, y, st ? (i % 2 ? "#cfd45a" : "#8fb748") : i % 2 ? "#a3714d" : "#a3a366", Math.floor(t / 160 + i) % 2 ? 2 : 1, 1);
    }
    ctx.globalAlpha = 1;
    if (st && !v.night) for (let i = 0; i < (v.stage === 2 ? 8 : 5); i++) {
      const visits = i < 2 && !v.hero.moving, cx = visits ? v.hero.x + 12 : 90 + i * 62, cy = visits ? v.hero.y - 6 : 130 + (i % 3) * 38;
      blit(ctx, a, `fly${i % 4}-${Math.floor(t / 110 + i) % 2}`, cx + Math.sin(t / 1100 + i * 2) * (visits ? 24 : 40) - 4, cy + Math.sin(t / 620 + i) * (visits ? 9 : 16) - 3);
    }
  }

  function lighting(ctx: Ctx, v: ClearingView, st: 0 | 1) {
    const t = v.t, flicker = v.reduced ? 1 : 0.93 + 0.07 * Math.sin(t / 90) * Math.sin(t / 37);
    if (v.night) {
      lx.globalCompositeOperation = "source-over"; lx.globalAlpha = 1;
      lx.fillStyle = st ? "rgb(66,88,150)" : "rgb(58,80,132)"; lx.fillRect(0, 0, ROOM_W, ROOM_H);
      lx.globalCompositeOperation = "lighter";
      lx.globalAlpha = 0.55; lx.drawImage(moon, 0, 0); lx.globalAlpha = 1;
      const add = (x: number, y: number, r: number, rgb: string, k = 1) => { lx.globalAlpha = k; lx.drawImage(pool(r, rgb), Math.round(x - r), Math.round(y - r)); };
      add(FIRE.x, FIRE.y - 6, 118, "255,176,92", flicker);
      add(v.hero.x + 12, v.hero.y + 8, 46, "150,220,215", 0.75);
      if (st) add(229, 98, 92, "255,206,110", 0.95);
      add(432, 106, 40, "255,206,110", 0.9); add(384, 77, 26, "143,240,224", 0.8); // the library's lamp and the owl's crystal
      if (v.gifts.lanterns) for (const [x, y] of LANTERNS) add(x, y + 14, 44, "255,196,110", 0.9);
      v.drops.forEach((d) => add(d.x * T + 12, d.y * T + 9, 16, "255,220,130", 0.9));
      lx.globalAlpha = 1;
      ctx.globalCompositeOperation = "multiply"; ctx.drawImage(light, 0, 0);
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.16 * flicker; ctx.drawImage(pool(64, "255,150,60"), FIRE.x - 64, FIRE.y - 74);
      if (st) { ctx.globalAlpha = 0.3; ctx.drawImage(pool(34, "255,214,120"), 229 - 34, 98 - 34); }
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      if (st && v.hero.y > 98) blit(ctx, a, "runes"); // carved light is not dimmed by the night
      if (v.stage === 2) constellation(ctx, v);
      for (let i = 0; i < (st ? 26 : 9); i++) {
        const x = 36 + hash(i, 9) * 410 + (v.reduced ? 0 : Math.sin(t / 1700 + i * 3) * 14), y = 92 + hash(i, 10) * 168 + (v.reduced ? 0 : Math.sin(t / 1100 + i) * 9), on = v.reduced ? 0.9 : 0.5 + 0.5 * Math.sin(t / 480 + i * 1.9);
        if (on < 0.25) continue;
        ctx.globalAlpha = on * 0.45; dot(ctx, x - 1, y, "#b9e05c", 3, 1); dot(ctx, x, y - 1, "#b9e05c", 1, 3); ctx.globalAlpha = on; dot(ctx, x, y, "#f7ffc4");
      }
      ctx.globalAlpha = 1;
      return;
    }
    if (st) {
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = v.reduced ? 0.9 : 0.8 + 0.2 * Math.sin(t / 1900); ctx.drawImage(a.shafts, 0, 0);
      ctx.globalAlpha = 0.14; ctx.drawImage(pool(64, "255,190,90"), FIRE.x - 64, FIRE.y - 72); ctx.globalAlpha = 0.2; ctx.drawImage(pool(34, "255,214,120"), 229 - 34, 98 - 34);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      if (!v.reduced) for (let i = 0; i < 34; i++) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t / 700 + i); dot(ctx, (hash(i, 11) * 480 + t * 0.006 * (1 + (i % 3))) % 480, 60 + hash(i, 12) * 200 + Math.sin(t / 1300 + i) * 8, "#fff3b8"); }
      ctx.globalAlpha = 1;
    } else {
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.45; ctx.drawImage(a.shafts, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      const x = v.reduced ? 0 : Math.floor(t * 0.007) % ROOM_W;
      ctx.drawImage(a.mist, x, 0); ctx.drawImage(a.mist, x - ROOM_W, 0);
    }
  }

  /** The journey's constellation, one star per room, over the healed canopy at night. */
  function constellation(ctx: Ctx, v: ClearingView) {
    const stars = [[96, 44], [160, 20], [236, 34], [314, 14], [440, 40]] as const;
    ctx.globalAlpha = 0.5;
    stars.slice(1).forEach(([x, y], i) => { const [px, py] = stars[i]!, n = Math.floor(Math.hypot(x - px, y - py) / 4); for (let k = 2; k < n - 1; k++) dot(ctx, px + ((x - px) * k) / n, py + ((y - py) * k) / n, "#cfe0ff"); });
    stars.forEach(([x, y], i) => {
      const big = v.reduced || Math.sin(v.t / 500 + i * 1.7) > -0.2 ? 3 : 2;
      ctx.globalAlpha = 0.75; dot(ctx, x - big, y, "#ffe9a8", big * 2 + 1, 1); dot(ctx, x, y - big, "#ffe9a8", 1, big * 2 + 1); ctx.globalAlpha = 1; dot(ctx, x - 1, y - 1, "#ffffff", 3);
    });
    ctx.globalAlpha = 1;
  }

  function hints(ctx: Ctx, v: ClearingView) {
    const t = v.t, bob = v.reduced ? 0 : Math.round(Math.sin(t / 380) * 1.6);
    if (v.stage === 0 || v.highlight === "tree") gem(ctx, 229, 74 + bob, v.highlight === "tree");
    gem(ctx, 86, 152 + bob, v.highlight === "ufu");
    gem(ctx, 384, 26 + bob, v.highlight === "library");
    // lights drift along the trail toward the Bosque
    for (let i = 0; i < 4; i++) {
      const k = v.reduced ? i / 4 : (t / 1900 + i / 4) % 1, x = 396 + k * 80;
      ctx.globalAlpha = Math.sin(k * Math.PI) * (v.stage ? 1 : 0.75); dot(ctx, x - 1, 154, "#ffd977", 4, 2); dot(ctx, x + 1, 153, "#fff8d8", 2, 4);
    }
    ctx.globalAlpha = 1;
    pops(ctx, a, v);
  }

  return {
    draw(ctx: Ctx, v: ClearingView) {
      if (!v.reduced) moveRabbits(v);
      const age = v.waveAt === null ? WAVE_MS : v.t - v.waveAt;
      if (age >= 0 && age < WAVE_MS && v.stage > 0 && !v.reduced) {
        // the healed room spreads from the hollow of the tree, with a ragged golden rim
        scene(ox, v, (v.stage - 1) as 0 | 1);
        ctx.drawImage(older, 0, 0);
        const k = age / WAVE_MS, r = 14 + k * k * (3 - 2 * k) * 380;
        ctx.save(); ctx.beginPath();
        const rim: [number, number, number][] = [];
        for (let y = 0; y < ROOM_H; y += 2) { const dy = (y - 98) * 1.2; if (Math.abs(dy) >= r) continue; const w = Math.sqrt(r * r - dy * dy) + hash(y, 31) * 9; ctx.rect(Math.round(229 - w), y, Math.round(w * 2), 2); rim.push([229 - w, 229 + w, y]); }
        ctx.clip(); scene(ctx, v, v.stage); ctx.restore();
        for (const [l, q, y] of rim) { dot(ctx, l - 1, y, "#fff8d8", 2, 2); dot(ctx, q, y, "#fff8d8", 2, 2); if (hash(y, Math.floor(v.t / 60)) > 0.6) { dot(ctx, l - 6 - hash(y, 2) * 12, y, "#f7c64f", 2, 2); dot(ctx, q + 6 + hash(y, 3) * 12, y, "#f7c64f", 2, 2); } }
      } else scene(ctx, v, age < 0 ? (Math.max(0, v.stage - 1) as 0 | 1) : v.stage);
      bursts(ctx, v, ["#b9d95e", "#5ba64c", "#2a6b4a"]);
      hints(ctx, v);
    },
  };
}
