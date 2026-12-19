import { useCallback, useEffect, useRef, useState } from "react";
import {
  MAP_H, MAP_W, ROOMS, ROOM_IDS, TILE, activeRoom, entryPoint, exitThrough, gateOpen, isBlocked, lockedSides,
  roomOf, setActiveRoom, setOpenGates, type LocationId, type Point, type RoomId, type Side,
} from "../lib/world/map";
import { DELTA, createHero, facing as facingTile, interactTarget, step, type Dir, type Hero } from "../lib/world/engine";
import { keyToAction } from "../lib/world/input";
import { SWING_MS, VIEW_H, VIEW_W, drawBase, drawFrame, drawOver } from "../lib/world/render";
import { GEM_VALUE, blockedIn, createField, pickup, rollDrop, slash, type Field } from "../lib/world/field";
import { createLife, damage, heal, type Life } from "../lib/world/combat";
import { createMonsters, hitMonster, moveMonster, type Monster } from "../lib/world/monsters";
import { playBlip, playCut, playFanfare, playGem, playHit, playHurt, playSlash, playStep } from "../lib/sound";
import { emit } from "../lib/bus";
import WorldDialog from "./WorldDialog";
import { SLIMES_TO_CLEAR, createStory, gatesOpen, loadStory, objective, reduce, saveStory, type Story, type StoryEvent } from "../lib/world/story";
import { storyEntry, type DialogKey } from "../data/story";
import type { WorldActionKind } from "../data/world";
import { profile } from "../data/profile";
import { STEP_MS, canStep, createMotion, currentDir, pressKey, releaseAll, releaseKey, renderPos, snap, startSlide, walkFrame, type Motion } from "../lib/world/motion";

const MONSTER_SLIDE_MS = 240;
const MONSTER_MS = 650;
const SECRET_GEMS = 5;
const RESPAWN_MS = 12000;
/** Room change: a slide through an edge exit, a fade for a jump from the room map. */
const TRANSITION_MS = 300;
const BACK: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
const ROOM_LABEL: Record<RoomId, string> = { 1: "Clareira", 2: "Bosque do Ruído", 3: "Forja em Chamas", 4: "Templo da Visão", 5: "Cume & Futuro" };
/** How far above its tile a place's click area reaches (tall props), in tiles. */
const LIFT: Partial<Record<LocationId, number>> = { noise: 0.7, forge: 0.3, temple: 0.3, tower: 0.3 };

interface Transition { snap: HTMLCanvasElement; side: Side | null; at: number }
interface Banner { title: string; sub: string; key: number }

const ease = (k: number) => 1 - (1 - k) * (1 - k);

/** Playable chronicle in five linked rooms (DESIGN.md §9). Every place is also a real button, and the room map jumps anywhere. */
export default function Overworld() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const hero = useRef<Hero>(createHero());
  const motion = useRef<Motion>(createMotion(hero.current));
  const chestAt = useRef<number | null>(null);
  const fields = useRef(new Map<RoomId, Field>());
  const fx = useRef<{ leaves: { x: number; y: number; at: number }[]; pops: { x: number; y: number; at: number; text: string }[]; puffs: { x: number; y: number; at: number }[] }>({ leaves: [], pops: [], puffs: [] });
  const life = useRef<Life>(createLife());
  const roomMonsters = useRef(new Map<RoomId, Monster[]>());
  const mSlide = useRef(new Map<number, Motion>());
  const defeatedAt = useRef(new Map<string, number>());
  const lastTick = useRef(0);
  const secretAt = useRef<number | null>(null);
  const winAt = useRef<number | null>(null);
  const transition = useRef<Transition | null>(null);
  const [secret, setSecret] = useState(false);
  const attack = useRef<{ at: number; dir: Dir } | null>(null);
  const [open, setOpen] = useState<DialogKey | null>(null);
  const openRef = useRef<DialogKey | null>(null);
  const [story, setStory] = useState<Story>(createStory());
  const storyRef = useRef<Story>(story);
  const prologueSeen = useRef(false);
  const [hot, setHot] = useState<LocationId | null>(null);
  const hotRef = useRef<LocationId | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [scale, setScale] = useState(1);
  const [reduced, setReduced] = useState(false);
  const reducedRef = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  const room = story.room;

  /* ---------- per-room state (cut grass, gems, monsters) lives in refs, keyed by room ---------- */
  const field = (r: RoomId = activeRoom().id): Field => {
    let f = fields.current.get(r);
    if (!f) { f = createField(); fields.current.set(r, f); }
    return f;
  };
  const setField = (f: Field) => { fields.current.set(activeRoom().id, f); };
  const gemTotal = () => [...fields.current.values()].reduce((n, f) => n + f.total, 0);
  /** Monsters of a room; Hallucination slimes already defeated in the saved story stay defeated. */
  const monstersOf = (r: RoomId): Monster[] => {
    let list = roomMonsters.current.get(r);
    if (!list) {
      let dead = r === 2 ? storyRef.current.slain : 0;
      list = createMonsters(r).map((m) => (m.boss && dead-- > 0 ? { ...m, alive: false, hp: 0 } : m));
      roomMonsters.current.set(r, list);
    }
    return list;
  };
  const setMonsters = (list: Monster[]) => { roomMonsters.current.set(activeRoom().id, list); };
  const monsterAt = (x: number, y: number) => monstersOf(activeRoom().id).find((m) => m.alive && m.x === x && m.y === y);

  useEffect(() => {
    openRef.current = open;
    // A dialog swallows key-up events: drop held keys so the hero never walks on by itself afterwards.
    if (open) motion.current = releaseAll(motion.current);
  }, [open]);
  useEffect(() => {
    const drop = () => { motion.current = releaseAll(motion.current); };
    window.addEventListener("blur", drop);
    return () => window.removeEventListener("blur", drop);
  }, []);
  useEffect(() => { hotRef.current = hot; }, [hot]);

  const commit = useCallback((next: Story) => {
    storyRef.current = next;
    setStory(next);
    saveStory(next);
    setOpenGates(gatesOpen(next));
  }, []);

  // Restore progress: the saved room, its spawn, its gates.
  useEffect(() => {
    const s = loadStory();
    setActiveRoom(s.room);
    setOpenGates(gatesOpen(s));
    prologueSeen.current = s.cut || s.visited.length > 1;
    const h = createHero(ROOMS[s.room].spawn);
    hero.current = h;
    motion.current = snap(motion.current, h);
    storyRef.current = s;
    setStory(s);
  }, []);

  /** Advance the chronicle; progress only moves forward and survives a reload. */
  const tell = useCallback((e: StoryEvent): Story => {
    const next = reduce(storyRef.current, e);
    if (next !== storyRef.current) commit(next);
    return next;
  }, [commit]);

  const announce = useCallback((title: string, sub: string) => setBanner({ title, sub, key: performance.now() }), []);
  useEffect(() => {
    if (!banner) return;
    const id = window.setTimeout(() => setBanner(null), 2800);
    return () => window.clearTimeout(id);
  }, [banner]);

  /** The prologue opens on the first real interaction with the map, never on page load. */
  const wake = useCallback(() => {
    if (prologueSeen.current) return false;
    prologueSeen.current = true;
    returnFocus.current = canvas.current;
    setOpen("prologue");
    return true;
  }, []);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => { reducedRef.current = mq.matches; setReduced(mq.matches); };
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  // Integer scaling where it fits (crisp pixels), fit-to-width on narrow phones.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e!.contentRect.width;
      const room = w - 18; // the stepped frame draws 9px outside the canvas on each side
      setScale(room >= VIEW_W * 2 ? Math.min(3, Math.floor(room / VIEW_W)) : room / VIEW_W);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const inTransition = () => {
    const tr = transition.current;
    return tr !== null && performance.now() - tr.at < TRANSITION_MS;
  };

  /** Leave for room `to`: slide through `side`, or fade when jumping from the room map. */
  const enterRoom = useCallback((to: RoomId, at: Point, side: Side | null) => {
    if (inTransition()) return;
    const shot = Object.assign(document.createElement("canvas"), { width: VIEW_W, height: VIEW_H });
    if (canvas.current) shot.getContext("2d")!.drawImage(canvas.current, 0, 0);
    setActiveRoom(to);
    const next = tell({ type: "enter", room: to });
    setOpenGates(gatesOpen(next));
    const h: Hero = { x: at.x, y: at.y, dir: hero.current.dir, frame: 0 };
    hero.current = h;
    motion.current = snap(motion.current, h);
    mSlide.current.clear();
    fx.current = { leaves: [], pops: [], puffs: [] };
    attack.current = null;
    monstersOf(to);
    transition.current = reducedRef.current ? null : { snap: shot, side, at: performance.now() };
    playBlip();
    announce(`Sala ${to} · ${ROOMS[to].name}`, objective(next));
  }, [tell, announce]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Jump from the room map: fade to that room's spawn. */
  const jump = useCallback((to: RoomId) => {
    prologueSeen.current = true;
    if (to !== activeRoom().id) enterRoom(to, ROOMS[to].spawn, null);
    canvas.current?.focus({ preventScroll: true });
  }, [enterRoom]);

  const openPlace = useCallback((id: LocationId, from?: HTMLElement | null) => {
    returnFocus.current = from ?? (document.activeElement as HTMLElement | null);
    prologueSeen.current = true;
    const home = roomOf(id);
    const elsewhere = home !== activeRoom().id;
    if (elsewhere) enterRoom(home, ROOMS[home].spawn, null);
    const delay = elsewhere && !reducedRef.current ? TRANSITION_MS + 60 : 0;
    if (id === "forge" && !storyRef.current.forgeLit) {
      tell({ type: "forge" });
      window.setTimeout(() => announce("As chamas se acalmaram", "O portal norte se abriu: siga para o Templo da Visão."), delay + 200);
    }
    if (id === "temple" || id === "tower") {
      const before = gatesOpen(storyRef.current).includes(4);
      const next = tell({ type: id });
      if (!before && gatesOpen(next).includes(4)) window.setTimeout(() => announce("A escadaria se abriu", "Suba ao Cume do Futuro, ao norte."), delay + 200);
    }
    if (id === "chest" && !storyRef.current.chestOpen) {
      tell({ type: "chest" });
      chestAt.current = performance.now() + delay;
      winAt.current = chestAt.current;
      window.setTimeout(playFanfare, delay);
      if (!reducedRef.current) { window.setTimeout(() => setOpen("chest"), delay + 700); return; }
    }
    if (delay) window.setTimeout(() => setOpen(id), delay);
    else setOpen(id);
  }, [tell, enterRoom, announce]);

  const close = useCallback(() => {
    setOpen(null);
    window.setTimeout(() => returnFocus.current?.focus({ preventScroll: true }), 0);
  }, []);

  /** Half a heart, a blink and a one-tile knockback; at zero the hero wakes up at the room's spawn. */
  const hurt = useCallback((push: Dir) => {
    const now = performance.now();
    const next = damage(life.current, now);
    if (next === life.current) return;
    life.current = next;
    playHurt();
    const h = hero.current;
    const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
    const back = step({ ...h }, push, (x, y) => !inside(x, y) || blockedIn(field())(x, y) || !!monsterAt(x, y));
    if (back.x !== h.x || back.y !== h.y) { motion.current = startSlide(motion.current, back, now); hero.current = { ...back, dir: h.dir }; }
    if (life.current.halves === 0) {
      const fresh = createHero();
      motion.current = snap(releaseAll(motion.current), fresh);
      hero.current = fresh;
      life.current = { ...createLife(), invUntil: now + 1500 };
    }
    emit("life", life.current.halves);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const collect = (x: number, y: number) => {
    const p = pickup(field(), x, y);
    if (!p.got) return;
    setField(p.field);
    const now = performance.now();
    if (p.got === "heart") {
      life.current = heal(life.current);
      fx.current.pops = [...fx.current.pops.slice(-4), { x, y, at: now, text: "+1♥" }];
      playGem();
      emit("life", life.current.halves);
      return;
    }
    fx.current.pops = [...fx.current.pops.slice(-4), { x, y, at: now, text: `+${GEM_VALUE[p.got]}` }];
    playGem();
    const total = gemTotal();
    emit("gems", total);
    if (total >= SECRET_GEMS && secretAt.current === null) {
      secretAt.current = now;
      winAt.current = now;
      setSecret(true);
      window.setTimeout(playFanfare, 250);
    }
  };

  const move = useCallback((dir: Dir) => {
    const h = hero.current;
    const ahead = { x: h.x + DELTA[dir].x, y: h.y + DELTA[dir].y };
    const now = performance.now();
    motion.current = { ...motion.current, lastStepAt: now };
    const side = exitThrough(ahead);
    if (side) {
      hero.current = { ...h, dir };
      enterRoom(activeRoom().exits[side]!, entryPoint(side, h), side);
      return;
    }
    if (monsterAt(ahead.x, ahead.y)) { hero.current = { ...h, dir }; hurt(BACK[dir]); return; }
    const n = step(h, dir, blockedIn(field()));
    if (n.x !== h.x || n.y !== h.y) {
      motion.current = startSlide(motion.current, n, now);
      playStep();
      collect(n.x, n.y);
    }
    hero.current = n;
  }, [enterRoom, hurt]); // eslint-disable-line react-hooks/exhaustive-deps

  const swing = useCallback(() => {
    const now = performance.now();
    if (attack.current && now - attack.current.at < SWING_MS) return;
    attack.current = { at: now, dir: hero.current.dir };
    playSlash();
    const t = facingTile(hero.current);
    const target = monsterAt(t.x, t.y);
    if (target) {
      const prev = { x: target.x, y: target.y };
      const r = hitMonster(target, hero.current.dir, now);
      setMonsters(monstersOf(activeRoom().id).map((m) => (m.id === target.id ? r.monster : m)));
      mSlide.current.set(target.id, startSlide(mSlide.current.get(target.id) ?? createMotion(prev), r.monster, now, MONSTER_SLIDE_MS));
      playHit();
      if (r.defeated) {
        defeatedAt.current.set(`${activeRoom().id}:${target.id}`, now);
        fx.current.puffs = [...fx.current.puffs.slice(-3), { x: r.monster.x, y: r.monster.y, at: now }];
        const kind = rollDrop(Math.random()) ?? "green";
        const f = field();
        setField({ ...f, gems: [...f.gems, { x: r.monster.x, y: r.monster.y, kind }] });
        if (target.boss) {
          const next = tell({ type: "slime" });
          if (next.slain >= SLIMES_TO_CLEAR) {
            window.setTimeout(playFanfare, 200);
            announce("A passagem se abriu", "Os espinhos recuaram: siga para o leste até a Forja.");
          }
        }
      }
      return;
    }
    const r = slash(field(), hero.current);
    if (r.cut) {
      setField(r.field);
      fx.current.leaves = [...fx.current.leaves.slice(-5), { x: r.cut.x, y: r.cut.y, at: now }];
      playCut();
      tell({ type: "cut" });
    }
  }, [tell, announce]); // eslint-disable-line react-hooks/exhaustive-deps

  // Render loop: paused off-screen and in hidden tabs.
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    const frame = Object.assign(document.createElement("canvas"), { width: VIEW_W, height: VIEW_H });
    const fctx = frame.getContext("2d")!;
    const layers = new Map<string, { base: HTMLCanvasElement; over: HTMLCanvasElement }>();
    /** Cached ground and tall layers per room (the forge room has a raging and a calm variant). */
    const layersFor = (calm: boolean) => {
      const id = activeRoom().id;
      const k = `${id}:${id === 3 && calm ? 1 : 0}`;
      let l = layers.get(k);
      if (!l) {
        const base = Object.assign(document.createElement("canvas"), { width: VIEW_W, height: VIEW_H });
        drawBase(base.getContext("2d")!, { calm });
        const over = Object.assign(document.createElement("canvas"), { width: VIEW_W, height: VIEW_H });
        drawOver(over.getContext("2d")!);
        l = { base, over };
        layers.set(k, l);
      }
      return l;
    };
    let visible = true;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) loop(); });
    io.observe(cv);

    function tickMonsters(id: RoomId, now: number) {
      lastTick.current = now;
      const list = monstersOf(id);
      const hp = { x: hero.current.x, y: hero.current.y };
      setMonsters(list.map((m) => {
        if (!m.alive) {
          const at = defeatedAt.current.get(`${id}:${m.id}`) ?? 0;
          const far = Math.abs(hp.x - m.home.x) + Math.abs(hp.y - m.home.y) > 3;
          if (!m.boss && at && now - at > RESPAWN_MS && far && !isBlocked(m.home.x, m.home.y)) { mSlide.current.delete(m.id); return { ...m, x: m.home.x, y: m.home.y, hp: 2, alive: true, flashUntil: 0 }; }
          return m;
        }
        const occ = new Set(list.filter((o) => o.alive && o.id !== m.id).map((o) => `${o.x},${o.y}`));
        for (const g of field().gems) occ.add(`${g.x},${g.y}`);
        const r = moveMonster(m, Math.random, hp, occ);
        if (r.attacked) hurt(r.monster.dir);
        if (r.monster.x !== m.x || r.monster.y !== m.y) mSlide.current.set(m.id, startSlide(mSlide.current.get(m.id) ?? createMotion(m), r.monster, now, MONSTER_SLIDE_MS));
        return r.monster;
      }));
    }

    function loop() {
      cancelAnimationFrame(raf);
      if (!visible || document.hidden) return;
      const now = performance.now();
      const tr = transition.current;
      const sliding = tr !== null && now - tr.at < TRANSITION_MS;
      if (tr && !sliding) transition.current = null;
      const id = activeRoom().id;
      const want = currentDir(motion.current);
      if (want && !openRef.current && !sliding && canStep(motion.current, now)) move(want);
      if (!openRef.current && !sliding && now - lastTick.current >= MONSTER_MS) tickMonsters(id, now);
      const s = storyRef.current;
      const h = hero.current;
      const pos = reducedRef.current ? h : renderPos(motion.current, now);
      const moving = now - motion.current.at < STEP_MS || currentDir(motion.current) !== null;
      const views = monstersOf(activeRoom().id).map((m) => {
        const sl = mSlide.current.get(m.id);
        const mp = !sl || reducedRef.current ? m : renderPos(sl, now, MONSTER_SLIDE_MS);
        return { id: m.id, boss: !!m.boss, alive: m.alive, flash: now < m.flashUntil, x: mp.x * TILE, y: mp.y * TILE };
      });
      const { base, over } = layersFor(s.forgeLit);
      const f = field();
      drawFrame(fctx, base, over, {
        t: now,
        hero: { x: pos.x * TILE, y: pos.y * TILE, dir: h.dir, frame: walkFrame(moving, now), moving, blink: now < life.current.invUntil },
        chestOpen: s.chestOpen,
        chestOpenedAt: chestAt.current,
        highlight: hotRef.current ?? interactTarget(h),
        night: document.documentElement.dataset["theme"] === "night",
        reduced: reducedRef.current,
        cut: f.cut,
        gems: f.gems,
        puffs: fx.current.puffs,
        monsters: views,
        secretAt: secretAt.current,
        winAt: winAt.current,
        calm: s.forgeLit,
        altars: s.altars,
        gateOpen: gateOpen(),
        locked: lockedSides(),
        chestGlow: !s.chestOpen,
        leaves: fx.current.leaves,
        pops: fx.current.pops,
        attack: attack.current,
      });
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      if (sliding && tr) {
        const k = ease((now - tr.at) / TRANSITION_MS);
        if (tr.side) {
          // the old room slides out while the new one slides in from the side the hero walked to
          const dx = tr.side === "east" ? -1 : tr.side === "west" ? 1 : 0;
          const dy = tr.side === "south" ? -1 : tr.side === "north" ? 1 : 0;
          ctx.drawImage(tr.snap, Math.round(dx * k * VIEW_W), Math.round(dy * k * VIEW_H));
          ctx.drawImage(frame, Math.round(-dx * (1 - k) * VIEW_W), Math.round(-dy * (1 - k) * VIEW_H));
        } else {
          ctx.drawImage(frame, 0, 0);
          ctx.globalAlpha = 1 - k;
          ctx.drawImage(tr.snap, 0, 0);
          ctx.globalAlpha = 1;
        }
      } else ctx.drawImage(frame, 0, 0);
      raf = requestAnimationFrame(loop);
    }
    const onVis = () => loop();
    document.addEventListener("visibilitychange", onVis);
    loop();
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", onVis); };
  }, [move, hurt]); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (e: React.KeyboardEvent) => {
    const a = keyToAction(e.key);
    if (!a || open) return;
    e.preventDefault();
    if (!e.repeat && wake()) return;
    if (a === "interact") {
      const t = interactTarget(hero.current);
      if (t) openPlace(t, canvas.current);
      return;
    }
    if (a === "attack") { if (!e.repeat) swing(); return; }
    if (e.repeat) return;
    hold(a);
  };
  const onKeyUp = (e: React.KeyboardEvent) => {
    const a = keyToAction(e.key);
    if (a && a !== "interact" && a !== "attack") motion.current = releaseKey(motion.current, a);
  };

  /** Hold a direction: step at once if the last step is done, otherwise the loop takes it on time. */
  const hold = (d: Dir) => {
    motion.current = pressKey(motion.current, d);
    if (!inTransition() && canStep(motion.current, performance.now())) move(d);
  };
  const press = (d: Dir) => { if (open || wake()) return; hold(d); };
  const releaseDir = (d: Dir) => { motion.current = releaseKey(motion.current, d); };
  const release = () => { motion.current = releaseAll(motion.current); };

  const onAction = (a: WorldActionKind) => {
    if (a === "close" || a === "story-continue") { close(); return; }
    if (a === "goto-shield") {
      setOpen(null);
      document.getElementById("playground")?.scrollIntoView({ behavior: reducedRef.current ? "auto" : "smooth", block: "start" });
      return;
    }
    if (a === "story-restart") {
      tell({ type: "restart" });
      chestAt.current = null;
      winAt.current = null;
      fields.current.clear();
      roomMonsters.current.clear();
      defeatedAt.current.clear();
      emit("gems", 0);
      transition.current = null;
      enterRoom(1, ROOMS[1].spawn, null);
      prologueSeen.current = false;
      close();
    }
  };

  const toMural = () => document.getElementById("prologo")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });

  const w = VIEW_W * scale, h = VIEW_H * scale;
  const places = ROOMS[room].locations;

  return (
    <div>
      <div className="quest-bar mb-4">
        <p className="quest-tracker" aria-live="polite">
          <span className="quest-label">Missão</span>
          <span>{objective(story)}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <a className="mural-btn" href={profile.links.cv} download>Baixar Currículo (PDF)</a>
          <button type="button" className="mural-btn mural-btn-quiet" onClick={toMural}>Ir para o Mural (Projetos)</button>
        </div>
      </div>
      <nav aria-label="Salas da jornada" className="room-map mb-6">
        <ol>
          {ROOM_IDS.map((r) => (
            <li key={r}>
              <button
                type="button"
                aria-current={r === room ? "location" : undefined}
                data-visited={story.visited.includes(r) ? "" : undefined}
                onClick={() => jump(r)}
                title={`Ir para a sala ${r}: ${ROOM_LABEL[r]}`}
              >
                <span className="room-num" aria-hidden="true">{r}</span>
                <span className="room-name"><span className="sr-only">Sala {r}: </span>{ROOM_LABEL[r]}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <nav aria-label="Locais do mapa" className="sr-only">
        <ul>
          {ROOM_IDS.flatMap((r) => ROOMS[r].locations.map((l) => (
            <li key={l.id}><button type="button" onClick={(e) => openPlace(l.id, e.currentTarget)}>Ir para: {l.name} (sala {r})</button></li>
          )))}
        </ul>
      </nav>
      <div ref={wrap} className="w-full">
        <div className="pixel-frame relative mx-auto" style={{ width: w, height: h }}>
          <canvas
            ref={canvas}
            width={VIEW_W}
            height={VIEW_H}
            tabIndex={0}
            role="application"
            aria-label={`Mapa jogável, sala ${room}: ${ROOMS[room].name}. Use as setas ou WASD para andar, Espaço para interagir e X para usar a espada. As setas douradas nas bordas são as saídas.`}
            aria-describedby="overworld-help"
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            onBlur={release}
            onPointerDown={() => { wake(); }}
            className="block h-full w-full [image-rendering:pixelated]"
          />
          {places.map((l) => {
            const lift = LIFT[l.id] ?? 0;
            return (
              <button
                key={l.id}
                type="button"
                aria-label={`Abrir ${l.name}`}
                title={l.name}
                onClick={(e) => openPlace(l.id, e.currentTarget)}
                onMouseEnter={() => setHot(l.id)}
                onMouseLeave={() => setHot(null)}
                onFocus={() => setHot(l.id)}
                onBlur={() => setHot(null)}
                className="place-hit absolute cursor-pointer"
                style={{
                  left: `${((l.rect.x - 0.25) / MAP_W) * 100}%`,
                  top: `${((l.rect.y - lift - 0.25) / MAP_H) * 100}%`,
                  width: `${((l.rect.w + 0.5) / MAP_W) * 100}%`,
                  height: `${((l.rect.h + lift + 0.25) / MAP_H) * 100}%`,
                }}
              >
                <span className="place-label">{l.name}</span>
              </button>
            );
          })}
          {banner && (
            <div key={banner.key} className="room-banner" role="status">
              <strong>{banner.title}</strong>
              <span>{banner.sub}</span>
            </div>
          )}
        </div>
      </div>
      <ul id="overworld-help" className="controls mt-7" aria-label="Controles do mapa">
        <li><kbd>W A S D</kbd><span className="sr-only"> ou </span><kbd aria-label="setas">↑ ↓ ← →</kbd> andar</li>
        <li><kbd>Espaço</kbd> ler</li>
        <li><kbd>X</kbd> espada</li>
        <li><kbd>Clique</kbd> nos locais e nas salas</li>
      </ul>
      {secret && (
        <p role="status" className="secret-toast mt-4">
          <strong>Segredo encontrado: 5 gemas!</strong> Tudo neste mapa, do herói à lava, é desenhado em código, sem nenhuma imagem. Sua espada agora brilha em ouro.
        </p>
      )}
      <div className="mt-3 flex items-center justify-center gap-8 md:hidden" aria-label="Controle direcional">
        <div className="grid grid-cols-3 grid-rows-3 gap-1">
          {([["up", "↑", "col-start-2 row-start-1"], ["left", "←", "col-start-1 row-start-2"], ["right", "→", "col-start-3 row-start-2"], ["down", "↓", "col-start-2 row-start-3"]] as const).map(([d, g, pos]) => (
            <button
              key={d}
              type="button"
              aria-label={{ up: "Andar para cima", down: "Andar para baixo", left: "Andar para a esquerda", right: "Andar para a direita" }[d]}
              className={`dpad-btn ${pos}`}
              onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); press(d); }}
              onPointerUp={() => releaseDir(d)}
              onPointerCancel={() => releaseDir(d)}
              onLostPointerCapture={() => releaseDir(d)}
            >{g}</button>
          ))}
        </div>
        <div className="flex items-end gap-3">
          <button type="button" className="dpad-btn dpad-b" aria-label="Usar a espada" onClick={() => { if (!open && !wake()) swing(); }}>B</button>
          <button
            type="button"
            className="dpad-btn dpad-a mb-6"
            aria-label="Interagir"
            onClick={() => { const t = interactTarget(hero.current); if (t) openPlace(t); }}
          >A</button>
        </div>
      </div>
      <WorldDialog
        dialogKey={open}
        entry={open ? storyEntry(open, story) : null}
        reduced={reduced}
        onClose={close}
        onAction={onAction}
      />
    </div>
  );
}
