import { useCallback, useEffect, useRef, useState } from "react";
import { LOCATIONS, MAP_H, MAP_W, TILE, type LocationId } from "../lib/world/map";
import { createHero, facing as facingTile, interactTarget, step, type Dir, type Hero } from "../lib/world/engine";
import { keyToAction } from "../lib/world/input";
import { SWING_MS, VIEW_H, VIEW_W, drawBase, drawFrame, drawOver } from "../lib/world/render";
import { GEM_VALUE, blockedIn, createField, pickup, rollDrop, slash, type Field } from "../lib/world/field";
import { createLife, damage, heal, type Life } from "../lib/world/combat";
import { createMonsters, hitMonster, moveMonster, type Monster } from "../lib/world/monsters";
import { isBlocked } from "../lib/world/map";
import { playCut, playFanfare, playGem, playHit, playHurt, playSlash, playStep } from "../lib/sound";
import { emit } from "../lib/bus";
import WorldDialog from "./WorldDialog";
import { createStory, loadStory, objective, reduce, saveStory, type Story, type StoryEvent } from "../lib/world/story";
import { storyEntry, type DialogKey } from "../data/story";
import type { WorldActionKind } from "../data/world";
import { profile } from "../data/profile";
import { HALLUCINATION_ID } from "../lib/world/monsters";
import { STEP_MS, canStep, createMotion, currentDir, pressKey, releaseAll, releaseKey, renderPos, snap, startSlide, walkFrame, type Motion } from "../lib/world/motion";

const MONSTER_SLIDE_MS = 240;
const MONSTER_MS = 650;
const SECRET_GEMS = 5;
const RESPAWN_MS = 12000;
const BACK: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

/** Playable overworld (DESIGN.md §5). Every place is also a real button, so nobody has to play to read. */
export default function Overworld() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const hero = useRef<Hero>(createHero());
  const motion = useRef<Motion>(createMotion(hero.current));
  const chest = useRef<{ open: boolean; at: number | null }>({ open: false, at: null });
  const field = useRef<Field>(createField());
  const fx = useRef<{ leaves: { x: number; y: number; at: number }[]; pops: { x: number; y: number; at: number; text: string }[]; puffs: { x: number; y: number; at: number }[] }>({ leaves: [], pops: [], puffs: [] });
  const life = useRef<Life>(createLife());
  const monsters = useRef<Monster[]>(createMonsters());
  const mSlide = useRef(new Map<number, Motion>());
  /** Slide a monster from where it is drawn now. */
  const slideMonster = (id: number, from: { x: number; y: number }, to: { x: number; y: number }, now: number) => {
    const cur = mSlide.current.get(id) ?? createMotion(from);
    mSlide.current.set(id, startSlide(cur, to, now, MONSTER_SLIDE_MS));
  };
  const defeatedAt = useRef(new Map<number, number>());
  const lastTick = useRef(0);
  const secretAt = useRef<number | null>(null);
  const winAt = useRef<number | null>(null);
  const [secret, setSecret] = useState(false);
  const attack = useRef<{ at: number; dir: Dir } | null>(null);
  const [open, setOpen] = useState<DialogKey | null>(null);
  const openRef = useRef<DialogKey | null>(null);
  const [story, setStory] = useState<Story>(createStory());
  const storyRef = useRef<Story>(story);
  const bossDown = useRef(false);
  const prologueSeen = useRef(false);
  const [hot, setHot] = useState<LocationId | null>(null);
  const hotRef = useRef<LocationId | null>(null);
  const [scale, setScale] = useState(1);
  const [reduced, setReduced] = useState(false);
  const reducedRef = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);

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
  useEffect(() => { const s = loadStory(); storyRef.current = s; setStory(s); prologueSeen.current = s.act > 0; }, []);

  /** Advance the chronicle; acts only move forward and progress survives a reload. */
  const tell = useCallback((e: StoryEvent) => {
    const next = reduce(storyRef.current, e);
    if (next === storyRef.current) return;
    storyRef.current = next;
    setStory(next);
    saveStory(next);
  }, []);

  /** The prologue opens on the first real interaction with the map, never on page load. */
  const wake = useCallback(() => {
    if (prologueSeen.current || storyRef.current.act > 0) return false;
    prologueSeen.current = true;
    returnFocus.current = canvas.current;
    setOpen("prologue");
    return true;
  }, []);
  useEffect(() => { hotRef.current = hot; }, [hot]);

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

  const openPlace = useCallback((id: LocationId, from?: HTMLElement | null) => {
    returnFocus.current = from ?? (document.activeElement as HTMLElement | null);
    prologueSeen.current = true;
    if (id === "forge" || id === "temple" || id === "tower" || id === "chest") tell(id);
    if (id === "chest" && !chest.current.open) {
      chest.current = { open: true, at: performance.now() };
      winAt.current = chest.current.at;
      playFanfare();
      if (!reducedRef.current) { window.setTimeout(() => setOpen("chest"), 700); return; }
    }
    setOpen(id);
  }, [tell]);

  const close = useCallback(() => {
    setOpen(null);
    window.setTimeout(() => returnFocus.current?.focus({ preventScroll: true }), 0);
  }, []);

  const monsterAt = (x: number, y: number) => monsters.current.find((m) => m.alive && m.x === x && m.y === y);

  /** Half a heart, a blink and a one-tile knockback; at zero the hero wakes up at the start. */
  const hurt = useCallback((push: Dir) => {
    const now = performance.now();
    const next = damage(life.current, now);
    if (next === life.current) return;
    life.current = next;
    playHurt();
    const h = hero.current;
    const back = step({ ...h }, push, (x, y) => blockedIn(field.current)(x, y) || !!monsterAt(x, y));
    if (back.x !== h.x || back.y !== h.y) { motion.current = startSlide(motion.current, back, now); hero.current = { ...back, dir: h.dir }; }
    if (life.current.halves === 0) {
      const fresh = createHero();
      motion.current = snap(releaseAll(motion.current), fresh);
      hero.current = fresh;
      life.current = { ...createLife(), invUntil: now + 1500 };
    }
    emit("life", life.current.halves);
  }, []);

  const move = useCallback((dir: Dir) => {
    const h = hero.current;
    const ahead = { x: h.x + (dir === "left" ? -1 : dir === "right" ? 1 : 0), y: h.y + (dir === "up" ? -1 : dir === "down" ? 1 : 0) };
    const now = performance.now();
    motion.current = { ...motion.current, lastStepAt: now };
    if (monsterAt(ahead.x, ahead.y)) { hero.current = { ...h, dir }; hurt(BACK[dir]); return; }
    const n = step(h, dir, blockedIn(field.current));
    if (n.x !== h.x || n.y !== h.y) {
      motion.current = startSlide(motion.current, n, now);
      playStep();
      const p = pickup(field.current, n.x, n.y);
      if (p.got === "heart") {
        field.current = p.field;
        life.current = heal(life.current);
        fx.current.pops = [...fx.current.pops.slice(-4), { x: n.x, y: n.y, at: performance.now(), text: "+1♥" }];
        playGem();
        emit("life", life.current.halves);
      } else if (p.got) {
        field.current = p.field;
        fx.current.pops = [...fx.current.pops.slice(-4), { x: n.x, y: n.y, at: performance.now(), text: `+${GEM_VALUE[p.got]}` }];
        playGem();
        emit("gems", p.field.total);
        if (p.field.total >= SECRET_GEMS && secretAt.current === null) {
          secretAt.current = performance.now();
          winAt.current = secretAt.current;
          setSecret(true);
          window.setTimeout(playFanfare, 250);
        }
      }
    }
    hero.current = n;
  }, []);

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
      monsters.current = monsters.current.map((m) => (m.id === target.id ? r.monster : m));
      slideMonster(target.id, prev, r.monster, now);
      playHit();
      if (r.defeated) {
        defeatedAt.current.set(target.id, now);
        fx.current.puffs = [...fx.current.puffs.slice(-3), { x: r.monster.x, y: r.monster.y, at: now }];
        const kind = rollDrop(Math.random()) ?? "green";
        field.current = { ...field.current, gems: [...field.current.gems, { x: r.monster.x, y: r.monster.y, kind }] };
        if (target.id === HALLUCINATION_ID) {
          bossDown.current = true;
          tell("hallucination");
          returnFocus.current = canvas.current;
          window.setTimeout(() => setOpen("forge"), reducedRef.current ? 0 : 500);
        }
      }
      return;
    }
    const r = slash(field.current, hero.current);
    if (r.cut) {
      field.current = r.field;
      fx.current.leaves = [...fx.current.leaves.slice(-5), { x: r.cut.x, y: r.cut.y, at: now }];
      playCut();
      tell("cut");
    }
  }, [tell]);

  // Render loop: paused off-screen and in hidden tabs.
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    const base = Object.assign(document.createElement("canvas"), { width: VIEW_W, height: VIEW_H });
    drawBase(base.getContext("2d")!);
    const over = Object.assign(document.createElement("canvas"), { width: VIEW_W, height: VIEW_H });
    drawOver(over.getContext("2d")!);
    let visible = true;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) loop(); });
    io.observe(cv);

    function loop() {
      cancelAnimationFrame(raf);
      if (!visible || document.hidden) return;
      const now = performance.now();
      const want = currentDir(motion.current);
      if (want && !openRef.current && canStep(motion.current, now)) move(want);
      if (!openRef.current && now - lastTick.current >= MONSTER_MS) {
        lastTick.current = now;
        const hp = { x: hero.current.x, y: hero.current.y };
        monsters.current = monsters.current.map((m) => {
          if (!m.alive) {
            const at = defeatedAt.current.get(m.id) ?? 0;
            const far = Math.abs(hp.x - m.home.x) + Math.abs(hp.y - m.home.y) > 3;
            if (!m.boss && now - at > RESPAWN_MS && far && !isBlocked(m.home.x, m.home.y)) { mSlide.current.delete(m.id); return { ...m, x: m.home.x, y: m.home.y, hp: 2, alive: true, flashUntil: 0 }; }
            return m;
          }
          const occ = new Set(monsters.current.filter((o) => o.alive && o.id !== m.id).map((o) => `${o.x},${o.y}`));
          for (const g of field.current.gems) occ.add(`${g.x},${g.y}`);
          const r = moveMonster(m, Math.random, hp, occ);
          if (r.attacked) hurt(r.monster.dir);
          if (r.monster.x !== m.x || r.monster.y !== m.y) slideMonster(m.id, m, r.monster, now);
          return r.monster;
        });
      }
      const h = hero.current;
      const pos = reducedRef.current ? h : renderPos(motion.current, now);
      const sliding = now - motion.current.at < STEP_MS;
      const moving = sliding || currentDir(motion.current) !== null;
      const x = pos.x * TILE, y = pos.y * TILE;
      const facing = interactTarget(h);
      const views = monsters.current.map((m) => {
        const sl = mSlide.current.get(m.id);
        const mp = !sl || reducedRef.current ? m : renderPos(sl, now, MONSTER_SLIDE_MS);
        return { id: m.id, boss: !!m.boss, alive: m.alive, flash: now < m.flashUntil, x: mp.x * TILE, y: mp.y * TILE };
      });
      drawFrame(ctx, base, over, {
        t: now,
        hero: { x, y, dir: h.dir, frame: walkFrame(moving, now), moving, blink: now < life.current.invUntil },
        chestOpen: chest.current.open,
        chestOpenedAt: chest.current.at,
        highlight: hotRef.current ?? facing,
        night: document.documentElement.dataset["theme"] === "night",
        reduced: reducedRef.current,
        cut: field.current.cut,
        gems: field.current.gems,
        puffs: fx.current.puffs,
        monsters: views,
        secretAt: secretAt.current,
        winAt: winAt.current,
        forgeLit: storyRef.current.forgeLit,
        chestGlow: storyRef.current.act === 3 && !chest.current.open,
        leaves: fx.current.leaves,
        pops: fx.current.pops,
        attack: attack.current,
      });
      raf = requestAnimationFrame(loop);
    }
    const onVis = () => loop();
    document.addEventListener("visibilitychange", onVis);
    loop();
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", onVis); };
  }, [move, hurt, wake]);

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
    if (canStep(motion.current, performance.now())) move(d);
  };
  const press = (d: Dir) => { if (open) return; hold(d); };
  const releaseDir = (d: Dir) => { motion.current = releaseKey(motion.current, d); };
  const release = () => { motion.current = releaseAll(motion.current); };

  const onAction = (a: WorldActionKind) => {
    if (a === "close") { close(); return; }
    if (a === "story-continue") { tell("continue"); close(); return; }
    if (a === "goto-shield") {
      setOpen(null);
      const el = document.getElementById("playground");
      el?.scrollIntoView({ behavior: reducedRef.current ? "auto" : "smooth", block: "start" });
      return;
    }
    if (a === "story-restart") {
      tell("restart");
      chest.current = { open: false, at: null };
      monsters.current = createMonsters();
      bossDown.current = false;
      prologueSeen.current = false;
      const fresh = createHero();
      hero.current = fresh;
      motion.current = snap(releaseAll(motion.current), fresh);
      mSlide.current.clear();
      close();
    }
  };

  const toMural = () => document.getElementById("prologo")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });

  const w = VIEW_W * scale, h = VIEW_H * scale;

  return (
    <div>
      <div className="quest-bar mb-6">
        <p className="quest-tracker" aria-live="polite">
          <span className="quest-label">Missão</span>
          <span>{objective(story)}</span>
          {story.act === 0 && <kbd aria-label="X ou botão B">X / B</kbd>}
        </p>
        <div className="flex flex-wrap gap-2">
          <a className="mural-btn" href={profile.links.cv} download>Baixar Currículo (PDF)</a>
          <button type="button" className="mural-btn mural-btn-quiet" onClick={toMural}>Ir para o Mural (Projetos)</button>
        </div>
      </div>
      <nav aria-label="Locais do mapa" className="sr-only">
        <ul>{LOCATIONS.map((l) => <li key={l.id}><button type="button" onClick={(e) => openPlace(l.id, e.currentTarget)}>Ir para: {l.name}</button></li>)}</ul>
      </nav>
      <div ref={wrap} className="w-full">
        <div className="pixel-frame relative mx-auto" style={{ width: w, height: h }}>
          <canvas
            ref={canvas}
            width={VIEW_W}
            height={VIEW_H}
            tabIndex={0}
            role="application"
            aria-label="Mapa jogável da carreira de Leandro. Use as setas ou WASD para andar, Espaço para interagir e X para usar a espada contra mato e monstros."
            aria-describedby="overworld-help"
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            onBlur={release}
            onPointerDown={() => { wake(); }}
            className="block h-full w-full [image-rendering:pixelated]"
          />
          {LOCATIONS.map((l) => (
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
                left: `${((l.rect.x - (l.rect.w === 1 ? 0.25 : 0)) / MAP_W) * 100}%`,
                top: `${((l.rect.y - (l.id === "tower" ? 1.6 : l.id === "forge" ? 0.6 : 0.25)) / MAP_H) * 100}%`,
                width: `${((l.rect.w + (l.rect.w === 1 ? 0.5 : 0)) / MAP_W) * 100}%`,
                height: `${((l.rect.h + (l.id === "tower" ? 1.6 : l.id === "forge" ? 0.6 : 0.25)) / MAP_H) * 100}%`,
              }}
            >
              <span className="place-label">{l.name}</span>
            </button>
          ))}
        </div>
      </div>
      <ul id="overworld-help" className="controls mt-7" aria-label="Controles do mapa">
        <li><kbd>W A S D</kbd><span className="sr-only"> ou </span><kbd aria-label="setas">↑ ↓ ← →</kbd> andar</li>
        <li><kbd>Espaço</kbd> ler</li>
        <li><kbd>X</kbd> espada</li>
        <li><kbd>Clique</kbd> nos locais</li>
      </ul>
      {secret && (
        <p role="status" className="secret-toast mt-4">
          <strong>Segredo encontrado: 5 gemas!</strong> Tudo neste mapa, do herói ao rio, é desenhado em código, sem nenhuma imagem. Sua espada agora brilha em ouro.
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
          <button type="button" className="dpad-btn dpad-b" aria-label="Usar a espada" onClick={() => { if (!open) swing(); }}>B</button>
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
        entry={open ? storyEntry(open, story, { bossDown: bossDown.current }) : null}
        reduced={reduced}
        onClose={close}
        onAction={onAction}
      />
    </div>
  );
}
