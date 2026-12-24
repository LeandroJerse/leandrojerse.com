import {
  MAP_H, MAP_W, ROOMS, ROOM_IDS, activeRoom, entryPoint, exitThrough, gateOpen, isBlocked, locationAt, lockedSides, roomOf, setActiveRoom, setOpenGates, tileAt,
  type LocationId, type Point, type RoomId, type Side,
} from "./map";
import { DELTA, createHero, facing, interactTarget, step, type Dir, type Hero } from "./engine";
import { blockedIn, bushes, createField, isCut, pickup, rollDrop, slash, type Field } from "./field";
import { createLife, damage, heal, type Life } from "./combat";
import { createMonsters, hitMonster, type Monster } from "./monsters";
import { occupiedBy, tickMonsters } from "./simulation";
import { createSchedule } from "./schedule";
import { STEP_MS, canStep, createMotion, crossDir, currentDir, pressKey, releaseAll, releaseKey, renderPos, snap, startSlide, stepTime, type Motion } from "./motion";
import { SLIMES_TO_CLEAR, createStory, gatesOpen, loadStory, objective, reduce, restoration, saveStory, type Story, type StoryEvent } from "./story";
import { loadRoom, type Assets, type PaintedRoom } from "./render/assets";
import { SWING_MS, type HeroView } from "./render/hero";
import { ROOM_H, ROOM_W, T, WAVE_MS, type Burst, type Pop } from "./render/common";
import { pathTo } from "./path";
import { createClearing } from "./render/clearing";
import { createRoom, type Deed, type RoomRenderer } from "./render/room";
import { SPECS } from "./render/specs";
import { playBlip, playCut, playFanfare, playGem, playHit, playHurt, playSlash, playStep } from "../sound";
import { emit } from "../bus";
import { pick, type Lang } from "../../i18n";
import { worldText } from "../../i18n/world";

const MONSTER_MS = 650;
const MONSTER_SLIDE_MS = 240;
const RESPAWN_MS = 12000;
const TRANSITION_MS = 340;
const HIT_STOP_MS = 45;
/** Pause between the blows of a hero sent by a click. */
const CHASE_MS = 330;
const SECRET_SPARKS = 5;
/** The output canvas doubles the 480x288 room. */
export const OUT_SCALE = 2;
const DIRS = Object.keys(DELTA) as Dir[];
/** What a tap sent the hero to do. */
type Errand = { kind: "creature"; id: number } | { kind: "bush"; at: Point } | { kind: "place"; id: LocationId };
const BACK: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

export interface Banner { title: string; sub: string; key: number }
export interface Host {
  story(s: Story): void;
  banner(b: Banner): void;
  dialog(id: LocationId): void;
  secret(found: boolean): void;
  /** Left edge of the visible slice of the room, in room pixels. */
  camera(x: number): void;
}

/** The whole playable world, free of React: state, rules, one clock and one render loop. */
export function createGame(cv: HTMLCanvasElement, assets: Assets, host: Host, lang: Lang = "pt") {
  const out = cv.getContext("2d")!;
  const make = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!; x.imageSmoothingEnabled = false; return [c, x]; };
  const [frame, fctx] = make(ROOM_W, ROOM_H);
  const [full, full2d] = make(ROOM_W * OUT_SCALE, ROOM_H * OUT_SCALE);
  const [shot, shot2d] = make(ROOM_W * OUT_SCALE, ROOM_H * OUT_SCALE);
  const clearing = createClearing(assets);
  const painted = new Map<PaintedRoom, RoomRenderer>();
  const schedule = createSchedule();
  const media = matchMedia("(prefers-reduced-motion: reduce)");

  let story: Story = loadStory();
  let hero: Hero = createHero();
  let motion: Motion = createMotion(hero);
  // Keep only the most recent tap while the previous tile is still animating.
  let pending: Dir | null = null;
  // Steps left of a tap-to-walk route, and the tile it leads to.
  let route: Dir[] = [], goalTile: Point | null = null;
  let errand: Errand | null = null;
  const halt = () => { pending = null; route = []; goalTile = null; errand = null; };
  let life: Life = createLife();
  let fields = new Map<RoomId, Field>();
  let creatures = new Map<RoomId, Monster[]>();
  let slides = new Map<number, Motion>();
  let fallenAt = new Map<string, number>();
  let bursts: Burst[] = [];
  let pops: Pop[] = [];
  let puffs: { x: number; y: number; at: number }[] = [];
  let attack: { at: number; dir: Dir } | null = null;
  let hurtAt: number | null = null, cheerAt: number | null = null, waveAt: number | null = null, chestAt: number | null = null, secretAt: number | null = null, shakeAt: number | null = null, gateAt: number | null = null;
  /** When each deed of this visit happened, so its wave can be drawn. */
  let deedAt = new Map<string, number>();
  let awaited: RoomId | null = null;
  let freezeUntil = 0, lastTick = 0;
  let transition: { side: Side | null; at: number } | null = null;
  let hot: LocationId | null = null;
  let paused = false, visible = true, raf = 0, viewW = ROOM_W, cam = 0, dead = false;

  let begun = false;
  const begin = () => { if (!begun) { begun = true; emit("played", undefined); } };
  const reduced = () => media.matches;
  const room = () => activeRoom().id;
  const field = (): Field => { let f = fields.get(room()); if (!f) fields.set(room(), (f = createField())); return f; };
  const here = (): Monster[] => {
    let list = creatures.get(room());
    if (!list) creatures.set(room(), (list = createMonsters(room()).map((m) => (m.boss && story.slain.includes(m.id) ? { ...m, alive: false, hp: 0 } : m))));
    return list;
  };
  const creatureAt = (x: number, y: number) => here().find((m) => m.alive && m.x === x && m.y === y);
  const changing = (now: number) => transition !== null && now - transition.at < TRANSITION_MS;
  const say = (title: string, sub: string) => host.banner({ title: pick(worldText, lang, title), sub: pick(worldText, lang, sub), key: performance.now() });

  function commit(next: Story) { const shut = !gateOpen(); story = next; saveStory(next); setOpenGates(gatesOpen(next)); if (shut && gateOpen()) gateAt = performance.now(); host.story(next); }
  /** The room's painting, fetched on first need. */
  async function ready(id: RoomId): Promise<void> { if (id === 1 || painted.has(id)) return; const sheet = await loadRoom(id); if (!painted.has(id)) painted.set(id, createRoom(id, sheet, assets, SPECS[id])); }
  function tell(e: StoryEvent) { const next = reduce(story, e); if (next !== story) commit(next); }
  function place(at: Point) { halt(); hero = createHero(at); motion = snap(releaseAll(motion), hero); }

  function enter(to: RoomId, at: Point, side: Side | null) {
    const now = performance.now();
    if (changing(now)) return;
    if (to !== 1 && !painted.has(to)) {
      // still downloading: wait at the door, and only the last destination asked for counts
      awaited = to;
      void ready(to).then(() => { if (awaited === to && !dead) enter(to, at, side); }, () => { if (awaited === to) { awaited = null; say("O caminho não carregou", "Verifique a conexão e tente de novo."); } });
      return;
    }
    awaited = null;
    schedule.clear(); // nothing planned in the old room may happen in the new one
    shot2d.drawImage(full, 0, 0);
    setActiveRoom(to);
    halt();
    hero = { ...hero, x: at.x, y: at.y };
    motion = snap(motion, hero);
    slides = new Map(); bursts = []; pops = []; puffs = []; attack = null; waveAt = null; gateAt = null; deedAt = new Map();
    lastTick = now; // creatures of the new room get a full beat before they act
    tell({ type: "enter", room: to });
    transition = reduced() ? null : { side, at: now };
    playBlip();
    say(ROOMS[to].name, objective(story, lang));
  }

  function hurt(push: Dir) {
    const now = performance.now(), next = damage(life, now);
    if (next === life) return;
    life = next; hurtAt = now; shakeAt = now;
    playHurt();
    const back = step({ ...hero }, push, (x, y) => x < 0 || y < 0 || x >= MAP_W || y >= MAP_H || blockedIn(field())(x, y) || !!creatureAt(x, y));
    if (back.x !== hero.x || back.y !== hero.y) { motion = startSlide(motion, back, now); hero = { ...back, dir: hero.dir }; }
    if (life.halves === 0) { place(activeRoom().spawn); life = { ...createLife(), invUntil: now + 1500 }; }
    emit("life", life.halves);
  }

  function collect() {
    const p = pickup(field(), hero.x, hero.y);
    if (!p.got) return;
    const now = performance.now();
    fields.set(room(), p.field);
    pops = [...pops.slice(-4), { x: hero.x, y: hero.y, at: now, kind: p.got }];
    playGem();
    if (p.got === "crystal") { life = heal(life); emit("life", life.halves); return; }
    const total = [...fields.values()].reduce((n, f) => n + f.sparks, 0);
    emit("sparks", total);
    if (total >= SECRET_SPARKS && secretAt === null) { secretAt = cheerAt = now; host.secret(true); schedule.after(250, playFanfare); }
  }

  const ahead = (d: Dir): Point => ({ x: hero.x + DELTA[d].x, y: hero.y + DELTA[d].y });
  const free = (p: Point) => p.x >= 0 && p.y >= 0 && p.x < MAP_W && p.y < MAP_H && !blockedIn(field())(p.x, p.y) && !creatureAt(p.x, p.y);

  /** One step of the held keys: two axes walk diagonally, and a wall on one of them lets the hero slide along the other. */
  function walk(now: number) {
    begin();
    const dir = currentDir(motion), side = crossDir(motion);
    if (!dir) return;
    if (!side) { move(dir); return; }
    const a = ahead(dir), b = ahead(side), corner = { x: a.x + DELTA[side].x, y: a.y + DELTA[side].y };
    if (free(a) && free(b) && free(corner)) {
      const at = stepTime(motion, now);
      hero = { ...corner, dir: hero.dir === side ? side : dir, frame: hero.frame === 0 ? 1 : 0 };
      motion = { ...startSlide(motion, corner, at, Math.round(STEP_MS * Math.SQRT2)), lastStepAt: at };
      playStep(); collect();
      return;
    }
    move(!free(a) && !exitThrough(a) && free(b) ? side : dir);
  }

  function move(dir: Dir) {
    begin();
    const now = performance.now(), at = stepTime(motion, now), ahead = { x: hero.x + DELTA[dir].x, y: hero.y + DELTA[dir].y };
    motion = { ...motion, lastStepAt: at };
    const side = exitThrough(ahead);
    if (side) { hero = { ...hero, dir }; enter(activeRoom().exits[side]!, entryPoint(side, hero), side); return; }
    if (creatureAt(ahead.x, ahead.y)) { hero = { ...hero, dir }; hurt(BACK[dir]); return; }
    const n = step(hero, dir, blockedIn(field()));
    const moved = n.x !== hero.x || n.y !== hero.y;
    hero = n;
    if (moved) { motion = startSlide(motion, n, at); playStep(); collect(); }
  }

  const toward = (to: Point): Dir | undefined => DIRS.find((d) => { const p = ahead(d); return p.x === to.x && p.y === to.y; });
  const cuttable = (p: Point) => (tileAt(p.x, p.y) === "b" || tileAt(p.x, p.y) === ",") && !isCut(field(), p.x, p.y);
  const bushAt = (p: Point) => tileAt(p.x, p.y) === "b" && !isCut(field(), p.x, p.y);
  const way = (to: Point): Dir[] => { const solid = blockedIn(field()); return pathTo(hero, to, (x, y) => solid(x, y) || !!creatureAt(x, y)); };

  /** One beat of what a tap asked for. The way is found again at every step, because creatures move. */
  function pursue(now: number) {
    const job = errand;
    if (!job) return;
    if (job.kind === "place") {
      const beside = DIRS.find((d) => { const p = ahead(d); return locationAt(p.x, p.y) === job.id; });
      if (beside) { hero = { ...hero, dir: beside }; halt(); open(job.id); return; }
      const ways = activeRoom().locations.find((l) => l.id === job.id)!.approach.flatMap((p) => {
        const w = way(p), end = w.reduce((q, d) => ({ x: q.x + DELTA[d].x, y: q.y + DELTA[d].y }), { x: hero.x, y: hero.y });
        return w.length && end.x === p.x && end.y === p.y ? [{ p, w }] : [];
      }).sort((m, n) => m.w.length - n.w.length);
      if (!ways[0]) { halt(); open(job.id); return; } // no way there on foot: read it from here
      goalTile = ways[0].p;
      move(ways[0].w[0]!);
      errand = job;
      return;
    }
    const target = job.kind === "bush" ? (bushAt(job.at) ? job.at : undefined) : here().find((c) => c.id === job.id && c.alive);
    if (!target) { halt(); return; }
    goalTile = { x: target.x, y: target.y };
    const next = toward(target);
    if (next) {
      hero = { ...hero, dir: next };
      if (!attack || now - attack.at >= CHASE_MS) strike();
      return;
    }
    const first = way(target)[0];
    if (!first) { halt(); return; }
    move(first);
    errand = job;
  }

  function strike() {
    const now = performance.now();
    if (paused || changing(now) || (attack && now - attack.at < SWING_MS)) return;
    begin();
    // the blow finds what is beside the hero: a creature first, then a plant, when nothing is ahead
    const reach = DIRS.map((d) => ({ d, p: ahead(d) })), front = facing(hero);
    if (!creatureAt(front.x, front.y)) {
      const turn = reach.find(({ p }) => creatureAt(p.x, p.y)) ?? (cuttable(front) ? undefined : reach.find(({ p }) => bushAt(p)));
      if (turn) hero = { ...hero, dir: turn.d };
    }
    attack = { at: now, dir: hero.dir };
    playSlash();
    const t = facing(hero), target = creatureAt(t.x, t.y);
    if (target) {
      const r = hitMonster(target, hero.dir, now, new Set([...occupiedBy(here(), target.id), `${hero.x},${hero.y}`]));
      slides.set(target.id, startSlide(slides.get(target.id) ?? createMotion(target), r.monster, now, MONSTER_SLIDE_MS));
      creatures.set(room(), here().map((m) => (m.id === target.id ? r.monster : m)));
      playHit();
      if (!reduced()) { freezeUntil = now + HIT_STOP_MS; shakeAt = now; }
      if (!r.defeated) return;
      fallenAt.set(`${room()}:${target.id}`, now);
      puffs = [...puffs.slice(-3), { x: r.monster.x, y: r.monster.y, at: now }];
      const f = field();
      fields.set(room(), { ...f, drops: [...f.drops, { x: r.monster.x, y: r.monster.y, kind: rollDrop(Math.random()) ?? "crystal" }] });
      if (target.boss) {
        deedAt.set(`slime:${target.id}`, now);
        tell({ type: "slime", id: target.id });
        if (story.slain.length >= SLIMES_TO_CLEAR) { schedule.after(200, playFanfare); say("A passagem se abriu", "Os espinhos recuaram: siga para o leste até a Forja."); }
      }
      return;
    }
    const r = slash(field(), hero);
    if (r.cut) { fields.set(room(), r.field); bursts = [...bursts.slice(-5), { x: r.cut.x, y: r.cut.y, at: now, dir: hero.dir }]; playCut(); }
  }

  /** Read or activate a place, from anywhere on the page. */
  function open(id: LocationId) {
    begin();
    const home = roomOf(id);
    if (home !== 1 && !painted.has(home)) { void ready(home).then(() => { if (!dead) open(id); }, () => host.dialog(id)); return; }
    let wait = 0;
    if (home !== room()) {
      transition = null;
      enter(home, ROOMS[home].spawn, null);
      if (!reduced()) wait = TRANSITION_MS + 60;
    }
    const now = performance.now();
    if (id === "tree" && !story.discovered) {
      waveAt = cheerAt = now + wait;
      tell({ type: "discover" });
      schedule.after(wait, playFanfare);
      if (!reduced()) wait += WAVE_MS + 250;
    } else if (id === "forge" && !story.forgeLit) {
      tell({ type: "forge" });
      deedAt.set("forge", now + wait); cheerAt = now + wait;
      schedule.after(wait, playFanfare);
      if (!reduced()) wait += WAVE_MS;
      schedule.after(wait + 200, () => say("As chamas se acalmaram", "O portal norte se abriu: siga para o Templo da Visão."));
    } else if (id === "temple" || id === "tower") {
      const before = gateOpen(4), fresh = !story.altars[id];
      tell({ type: id });
      if (fresh) { deedAt.set(id, now + wait); cheerAt = now + wait; schedule.after(wait, playFanfare); if (!reduced()) wait += WAVE_MS; }
      if (!before) schedule.after(wait + 200, () => say("A escadaria se abriu", "Suba ao Cume do Futuro, ao norte."));
    } else if (id === "chest" && !story.chestOpen) {
      tell({ type: "chest" });
      chestAt = cheerAt = now + wait;
      schedule.after(wait, playFanfare);
      deedAt.set("chest", now + wait);
      if (!reduced()) wait += 4200; // the sky answers before anybody speaks
    }
    drop();
    if (wait) schedule.after(wait, () => host.dialog(id)); else host.dialog(id);
  }

  function restart() {
    schedule.clear();
    fields = new Map(); creatures = new Map(); slides = new Map(); fallenAt = new Map();
    bursts = []; pops = []; puffs = [];
    attack = null; hurtAt = cheerAt = waveAt = chestAt = secretAt = shakeAt = gateAt = null; deedAt = new Map(); awaited = null;
    freezeUntil = 0; transition = null; hot = null;
    life = createLife();
    commit(createStory());
    setActiveRoom(1);
    place(ROOMS[1].spawn);
    host.secret(false); emit("sparks", 0); emit("life", life.halves);
    say(ROOMS[1].name, objective(story, lang));
  }

  /* ---------- clock ---------- */

  function simulate(now: number) {
    if (paused || changing(now) || now < freezeUntil) return;
    // a tap shorter than one step still counts; a key still down is read with the others
    const tapped = pending && !motion.keys.includes(pending) ? pending : null;
    const want = tapped ?? currentDir(motion) ?? route[0];
    if (!want && errand && canStep(motion, now)) pursue(now);
    else if (want && canStep(motion, now) && !tapped && currentDir(motion)) { pending = null; walk(now); }
    else if (want && canStep(motion, now)) {
      const { x, y } = hero, walking = route.length > 0;
      const threat = walking && creatureAt(x + DELTA[want].x, y + DELTA[want].y);
      if (threat) halt(); // a creature stepped into the way: stop instead of walking into it
      else {
        pending = null;
        if (walking) route = route.slice(1);
        move(want);
        if (walking && ((hero.x === x && hero.y === y) || !route.length)) halt();
      }
    }
    // move() may have changed the room: everything below reads the active room again
    if (changing(now) || now - lastTick < MONSTER_MS) return;
    lastTick = now;
    const id = room();
    const list = here().map((m) => {
      const at = fallenAt.get(`${id}:${m.id}`) ?? 0;
      const far = Math.abs(hero.x - m.home.x) + Math.abs(hero.y - m.home.y) > 3;
      return !m.alive && !m.boss && at && now - at > RESPAWN_MS && far && !isBlocked(m.home.x, m.home.y) && !creatureAt(m.home.x, m.home.y) ? { ...m, x: m.home.x, y: m.home.y, hp: 2, alive: true, flashUntil: 0 } : m;
    });
    const r = tickMonsters(list, Math.random, hero, field().drops.map((d) => `${d.x},${d.y}`));
    r.list.forEach((m, i) => { const was = list[i]!; if (m.x !== was.x || m.y !== was.y) slides.set(m.id, startSlide(slides.get(m.id) ?? createMotion(was), m, now, MONSTER_SLIDE_MS)); });
    creatures.set(id, r.list);
    const hit = r.attacks[0];
    if (hit) hurt(hit.dir);
  }

  /** Where the room was healed: its own deeds, each with a centre and a moment. */
  function deeds(id: PaintedRoom): Deed[] {
    const mark = (key: string, x: number, y: number): Deed => ({ x, y, at: deedAt.get(key) ?? null });
    switch (id) {
      case 2: return here().filter((m) => m.boss && story.slain.includes(m.id)).map((m) => mark(`slime:${m.id}`, m.home.x * T + 12, m.home.y * T));
      case 3: return story.forgeLit ? [mark("forge", 276, 156)] : [];
      case 4: return [...(story.altars.temple ? [mark("temple", 120, 120)] : []), ...(story.altars.tower ? [mark("tower", 360, 120)] : [])];
      case 5: return story.chestOpen ? [mark("chest", 240, 176)] : [];
    }
  }
  function doneHere(): Set<LocationId> {
    const s = new Set<LocationId>();
    if (story.slain.length >= SLIMES_TO_CLEAR) s.add("noise");
    if (story.forgeLit) s.add("forge");
    if (story.altars.temple) s.add("temple");
    if (story.altars.tower) s.add("tower");
    if (story.chestOpen) s.add("chest");
    return s;
  }
  function drawRoom(id: PaintedRoom, now: number, view: HeroView, night: boolean) {
    const f = field(), calm = reduced();
    painted.get(id)?.draw(fctx, {
      t: now, night, reduced: calm, deeds: deeds(id), whole: restoration(story, id) === 2, hero: view, cut: f.cut, drops: f.drops, bursts, pops, puffs,
      creatures: here().map((m) => { const s = slides.get(m.id), p = !s || calm ? m : renderPos(s, now); return { id: m.id, boss: !!m.boss, alive: m.alive, flash: now < m.flashUntil, x: p.x, y: p.y, homeX: m.home.x, homeY: m.home.y }; }),
      highlight: hot ?? interactTarget(hero), done: doneHere(), gateOpen: gateOpen(), gateAt, locked: lockedSides(), chestAt: story.chestOpen ? chestAt ?? 0 : null,
    });
  }

  function render(now: number) {
    const calm = reduced(), pos = calm ? hero : renderPos(motion, now), night = document.documentElement.dataset["theme"] === "night";
    const view: HeroView = {
      x: pos.x * T, y: pos.y * T, dir: hero.dir, moving: now - motion.at < motion.ms || (currentDir(motion) !== null && !paused),
      attackAt: attack?.at ?? null, hurtAt, cheerAt, ghost: now < life.invUntil, golden: secretAt !== null,
      power: ROOM_IDS.filter((r) => restoration(story, r) > 0).length,
    };
    const current = room();
    if (current === 1) {
      const f = field();
      clearing.draw(fctx, {
        t: now, night, reduced: calm, stage: restoration(story, 1), waveAt, hero: view, cut: f.cut, drops: f.drops, bursts, pops,
        highlight: hot ?? interactTarget(hero), gifts: { animals: restoration(story, 2) === 2, lanterns: story.forgeLit },
      });
    } else drawRoom(current, now, view, night);
    if (goalTile && !transition) {
      const x = goalTile.x * T + 3, y = goalTile.y * T + 3, d = calm || now % 500 < 250 ? 0 : 1;
      fctx.fillStyle = "#ffe08a";
      for (const [cx, cy] of [[x + d, y + d], [x + 17 - d, y + d], [x + d, y + 17 - d], [x + 17 - d, y + 17 - d]] as const) fctx.fillRect(cx - 1, cy - 1, 3, 3);
    }
    full2d.drawImage(frame, 0, 0, full.width, full.height);

    const target = Math.round(Math.max(0, Math.min(ROOM_W - viewW, view.x + 12 - viewW / 2)));
    if (target !== cam) { cam = target; host.camera(cam); }
    const shake = shakeAt !== null && now - shakeAt < 110 && !calm ? (Math.floor((now - shakeAt) / 28) % 2 ? 2 : -2) : 0;
    const sx = -cam * OUT_SCALE + shake;
    out.imageSmoothingEnabled = false;
    if (transition && changing(now)) {
      const p = (now - transition.at) / TRANSITION_MS, k = 1 - (1 - p) ** 2, W = cv.width, H = cv.height, s = transition.side;
      const dx = s === "east" ? -1 : s === "west" ? 1 : 0, dy = s === "south" ? -1 : s === "north" ? 1 : 0;
      // the camera may jump sides between rooms: the old picture keeps the edge the hero left through
      const from = s === "east" ? -(ROOM_W - viewW) * OUT_SCALE : s === "west" ? 0 : sx;
      if (s) { out.drawImage(shot, Math.round(from + dx * k * W), Math.round(dy * k * H)); out.save(); out.beginPath(); out.rect(Math.round(-dx * (1 - k) * W), Math.round(-dy * (1 - k) * H), W, H); out.clip(); out.drawImage(full, Math.round(sx - dx * (1 - k) * W), Math.round(-dy * (1 - k) * H)); out.restore(); }
      else { out.drawImage(full, sx, 0); out.globalAlpha = 1 - k; out.drawImage(shot, sx, 0); out.globalAlpha = 1; }
    } else { transition = null; out.drawImage(full, sx, 0); }
  }

  function loop() {
    cancelAnimationFrame(raf);
    if (dead || !visible || document.hidden) return;
    const now = performance.now();
    simulate(now);
    render(performance.now());
    raf = requestAnimationFrame(loop);
  }

  const drop = () => { halt(); motion = releaseAll(motion); };
  function requestStep(d: Dir) {
    const now = performance.now();
    halt();
    if (paused || changing(now)) return;
    if (canStep(motion, now) && now >= freezeUntil) { if (motion.keys.includes(d)) walk(now); else move(d); }
    else pending = d;
  }
  /** Where the pointer is, in tiles with fractions. */
  const under = (clientX: number, clientY: number): Point => { const r = cv.getBoundingClientRect(); return { x: (cam + (clientX - r.left) * viewW / r.width) / T, y: (clientY - r.top) * ROOM_H / r.height / T }; };
  /** The creature drawn under the pointer; a finger, less exact than a mouse, gets a wider reach. */
  function creatureUnder(p: Point, reach = 1): Monster | undefined {
    const now = performance.now();
    const far = (m: Monster) => { const s = slides.get(m.id), at = s ? renderPos(s, now) : m; return Math.max(Math.abs(p.x - at.x - 0.5), Math.abs(p.y - at.y - 0.3)); };
    return here().filter((m) => m.alive && far(m) < reach).sort((a, b) => far(a) - far(b))[0];
  }
  /** Walk to the tile under the finger; on a border tile with an open way out, keep going into the next room. */
  function walkTo(clientX: number, clientY: number) {
    if (paused || changing(performance.now()) || currentDir(motion)) return;
    const p = under(clientX, clientY), goal = { x: Math.floor(p.x), y: Math.floor(p.y) };
    errand = null;
    const solid = blockedIn(field());
    pending = null;
    route = pathTo(hero, goal, (x, y) => solid(x, y) || !!creatureAt(x, y));
    const end = route.reduce((p, d) => ({ x: p.x + DELTA[d].x, y: p.y + DELTA[d].y }), { x: hero.x, y: hero.y });
    if (end.x === goal.x && end.y === goal.y) {
      const out = (Object.keys(DELTA) as Dir[]).find((d) => exitThrough({ x: end.x + DELTA[d].x, y: end.y + DELTA[d].y }));
      if (out) route.push(out);
    }
    goalTile = route.length ? end : null;
  }
  // A tap walks there; a finger that stays down or drags keeps leading the way.
  let finger: { id: number; x: number; y: number; at: number } | null = null;
  const hunt = (e: Pick<PointerEvent, "clientX" | "clientY" | "pointerType">): boolean => {
    const target = paused || changing(performance.now()) || currentDir(motion) ? undefined : creatureUnder(under(e.clientX, e.clientY), e.pointerType === "mouse" ? 1 : 1.5);
    if (target) { halt(); errand = { kind: "creature", id: target.id }; return true; }
    if (paused || changing(performance.now()) || currentDir(motion)) return false;
    const p = under(e.clientX, e.clientY), tile = { x: Math.floor(p.x), y: Math.floor(p.y) };
    const near = (b: Point) => Math.hypot(p.x - b.x - 0.5, p.y - b.y - 0.5);
    // a finger may land beside the leaves: the nearest bush counts, unless it chose a free tile
    const bush = bushAt(tile) ? tile : e.pointerType !== "mouse" && !free(tile) ? [...bushes()].filter((b) => bushAt(b) && near(b) < 1.2).sort((a, b) => near(a) - near(b))[0] : undefined;
    if (!bush) return false;
    halt();
    errand = { kind: "bush", at: { ...bush } };
    return true;
  };
  const lead = (e: PointerEvent) => { finger = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() }; walkTo(e.clientX, e.clientY); };
  const onDown = (e: PointerEvent) => {
    // on the page a finger scrolls; it only leads in full screen, where the canvas takes every touch
    if (finger || e.button !== 0 || (e.pointerType !== "mouse" && getComputedStyle(cv).touchAction !== "none")) return;
    if (hunt(e)) return; // the finger chose a creature or a bush: it does not lead the way
    lead(e);
    try { cv.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
  };
  const onMove = (e: PointerEvent) => {
    if (!finger && e.pointerType === "mouse") cv.style.cursor = !paused && (creatureUnder(under(e.clientX, e.clientY)) || bushAt({ x: Math.floor(under(e.clientX, e.clientY).x), y: Math.floor(under(e.clientX, e.clientY).y) })) ? "crosshair" : "";
    if (finger?.id === e.pointerId && performance.now() - finger.at > 90) lead(e);
  };
  const onUp = (e: PointerEvent) => { if (finger?.id === e.pointerId) finger = null; };
  cv.addEventListener("pointerdown", onDown); cv.addEventListener("pointermove", onMove);
  for (const end of ["pointerup", "pointercancel", "lostpointercapture"] as const) cv.addEventListener(end, onUp);
  const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) loop(); else drop(); });
  if (story.room !== 1 && !painted.has(story.room)) { const saved = story.room; story = { ...story, room: 1 }; void ready(saved).then(() => { if (!dead && room() === 1) enter(saved, ROOMS[saved].spawn, null); }, () => undefined); }
  setActiveRoom(story.room); setOpenGates(gatesOpen(story)); place(ROOMS[story.room].spawn);
  host.story(story);
  io.observe(cv);
  document.addEventListener("visibilitychange", loop);
  window.addEventListener("blur", drop);
  loop();
  const warm = () => { void ROOM_IDS.reduce((p, id) => p.then(() => (dead ? undefined : ready(id))), Promise.resolve()).catch(() => undefined); };
  // the first paint has the network to itself; whoever reaches a door sooner fetches that room at once
  const warmTimer = setTimeout(warm, 3500);

  return {
    /** Hold a direction: the first press answers at once, the loop takes over from there. */
    hold(d: Dir) { if (paused) return; motion = pressKey(motion, d); requestStep(d); },
    release(d: Dir) { motion = releaseKey(motion, d); },
    releaseAll: drop,
    strike,
    interact() { if (paused || changing(performance.now())) return; const t = interactTarget(hero); if (t) open(t); },
    /** The touch "read" button: what is ahead, or a walk to the nearest place of the room. */
    readNearest() {
      if (paused || changing(performance.now())) return;
      const t = interactTarget(hero);
      if (t) { open(t); return; }
      const away = (l: { approach: Point[] }) => Math.min(...l.approach.map((p) => Math.abs(p.x - hero.x) + Math.abs(p.y - hero.y)));
      const nearest = [...activeRoom().locations].sort((a, b) => away(a) - away(b))[0];
      if (nearest) { halt(); errand = { kind: "place", id: nearest.id }; }
    },
    /** A tap on a place: walk there and read it, unless a creature stands in front of it. */
    tapPlace(id: LocationId, clientX: number, clientY: number) {
      if (paused || changing(performance.now()) || hunt({ clientX, clientY, pointerType: "touch" })) return;
      halt();
      errand = { kind: "place", id };
    },
    open,
    jump(to: RoomId) { if (to !== room()) enter(to, ROOMS[to].spawn, null); },
    restart,
    highlight(id: LocationId | null) { hot = id; },
    pause(on: boolean) { paused = on; if (on) drop(); },
    /** Visible width in room pixels; the canvas keeps whole pixels and the camera follows the hero. */
    resize(w: number) { viewW = Math.max(200, Math.min(ROOM_W, Math.round(w))); cv.width = viewW * OUT_SCALE; cv.height = ROOM_H * OUT_SCALE; cam = -1; if (!raf || !visible) render(performance.now()); },
    destroy() { dead = true; cv.removeEventListener("pointerdown", onDown); cv.removeEventListener("pointermove", onMove); for (const end of ["pointerup", "pointercancel", "lostpointercapture"] as const) cv.removeEventListener(end, onUp); clearTimeout(warmTimer); cancelAnimationFrame(raf); schedule.clear(); io.disconnect(); document.removeEventListener("visibilitychange", loop); window.removeEventListener("blur", drop); },
  };
}
export type Game = ReturnType<typeof createGame>;
