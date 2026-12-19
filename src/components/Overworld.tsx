import { useCallback, useEffect, useRef, useState } from "react";
import { LOCATIONS, MAP_H, MAP_W, TILE, type LocationId } from "../lib/world/map";
import { createHero, interactTarget, step, type Dir, type Hero } from "../lib/world/engine";
import { keyToAction } from "../lib/world/input";
import { SWING_MS, VIEW_H, VIEW_W, drawBase, drawFrame } from "../lib/world/render";
import { BUSHES, GEM_VALUE, blockedIn, createField, isCut, pickup, slash, type Field } from "../lib/world/field";
import { playCut, playFanfare, playGem, playSlash, playStep } from "../lib/sound";
import { emit } from "../lib/bus";
import WorldDialog from "./WorldDialog";

const STEP_MS = 150;
const SLIDE_MS = 130;

/** Playable overworld (DESIGN.md §5). Every place is also a real button, so nobody has to play to read. */
export default function Overworld() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const hero = useRef<Hero>(createHero());
  const slide = useRef({ fromX: hero.current.x, fromY: hero.current.y, at: 0 });
  const held = useRef<Dir | null>(null);
  const lastStep = useRef(0);
  const chest = useRef<{ open: boolean; at: number | null }>({ open: false, at: null });
  const field = useRef<Field>(createField());
  const fx = useRef<{ leaves: { x: number; y: number; at: number }[]; pops: { x: number; y: number; at: number; text: string }[] }>({ leaves: [], pops: [] });
  const attack = useRef<{ at: number; dir: Dir } | null>(null);
  const [open, setOpen] = useState<LocationId | null>(null);
  const openRef = useRef<LocationId | null>(null);
  const [hot, setHot] = useState<LocationId | null>(null);
  const hotRef = useRef<LocationId | null>(null);
  const [scale, setScale] = useState(1);
  const [reduced, setReduced] = useState(false);
  const reducedRef = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => { openRef.current = open; }, [open]);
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
    if (id === "chest" && !chest.current.open) {
      chest.current = { open: true, at: performance.now() };
      playFanfare();
      if (!reducedRef.current) { window.setTimeout(() => setOpen("chest"), 700); return; }
    }
    setOpen(id);
  }, []);

  const close = useCallback(() => {
    setOpen(null);
    window.setTimeout(() => returnFocus.current?.focus({ preventScroll: true }), 0);
  }, []);

  const move = useCallback((dir: Dir) => {
    const h = hero.current;
    const n = step(h, dir, blockedIn(field.current));
    if (n.x !== h.x || n.y !== h.y) {
      slide.current = { fromX: h.x, fromY: h.y, at: performance.now() };
      playStep();
      const p = pickup(field.current, n.x, n.y);
      if (p.got) {
        field.current = p.field;
        fx.current.pops = [...fx.current.pops.slice(-4), { x: n.x, y: n.y, at: performance.now(), text: `+${GEM_VALUE[p.got]}` }];
        playGem();
        emit("gems", p.field.total);
      }
    }
    hero.current = n;
    lastStep.current = performance.now();
  }, []);

  const swing = useCallback(() => {
    const now = performance.now();
    if (attack.current && now - attack.current.at < SWING_MS) return;
    attack.current = { at: now, dir: hero.current.dir };
    playSlash();
    const r = slash(field.current, hero.current);
    if (r.cut) {
      field.current = r.field;
      fx.current.leaves = [...fx.current.leaves.slice(-5), { x: r.cut.x, y: r.cut.y, at: now }];
      playCut();
    }
  }, []);

  // Render loop: paused off-screen and in hidden tabs.
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    const base = Object.assign(document.createElement("canvas"), { width: VIEW_W, height: VIEW_H });
    drawBase(base.getContext("2d")!);
    let visible = true;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) loop(); });
    io.observe(cv);

    function loop() {
      cancelAnimationFrame(raf);
      if (!visible || document.hidden) return;
      const now = performance.now();
      if (held.current && !openRef.current && now - lastStep.current >= STEP_MS) move(held.current);
      const h = hero.current;
      const k = reducedRef.current ? 1 : Math.min(1, (now - slide.current.at) / SLIDE_MS);
      const x = (slide.current.fromX + (h.x - slide.current.fromX) * k) * TILE;
      const y = (slide.current.fromY + (h.y - slide.current.fromY) * k) * TILE;
      const facing = interactTarget(h);
      drawFrame(ctx, base, {
        t: now,
        hero: { x, y, dir: h.dir, frame: h.frame, moving: k < 1 || held.current !== null },
        chestOpen: chest.current.open,
        chestOpenedAt: chest.current.at,
        highlight: hotRef.current ?? facing,
        night: document.documentElement.dataset["theme"] === "night",
        reduced: reducedRef.current,
        bushes: BUSHES.filter((b) => !isCut(field.current, b.x, b.y)),
        stubble: BUSHES.filter((b) => isCut(field.current, b.x, b.y)),
        gems: field.current.gems,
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
  }, [move]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const a = keyToAction(e.key);
    if (!a || open) return;
    e.preventDefault();
    if (a === "interact") {
      const t = interactTarget(hero.current);
      if (t) openPlace(t, canvas.current);
      return;
    }
    if (a === "attack") { if (!e.repeat) swing(); return; }
    if (e.repeat) return;
    held.current = a;
    move(a);
  };
  const onKeyUp = (e: React.KeyboardEvent) => {
    const a = keyToAction(e.key);
    if (a && a === held.current) held.current = null;
  };

  const press = (d: Dir) => { if (open) return; held.current = d; move(d); };
  const release = () => { held.current = null; };

  const w = VIEW_W * scale, h = VIEW_H * scale;

  return (
    <div>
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
            aria-label="Mapa jogável da carreira de Leandro. Use as setas ou WASD para andar, Espaço para interagir e X para usar a espada."
            aria-describedby="overworld-help"
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            onBlur={release}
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
      <p id="overworld-help" className="mt-3 text-center font-display text-[16px]">
        WASD/Setas para andar · Espaço para ler · X para a espada · ou clique nos locais
      </p>
      <div className="mt-3 flex items-center justify-center gap-8 md:hidden" aria-label="Controle direcional">
        <div className="grid grid-cols-3 grid-rows-3 gap-1">
          {([["up", "↑", "col-start-2 row-start-1"], ["left", "←", "col-start-1 row-start-2"], ["right", "→", "col-start-3 row-start-2"], ["down", "↓", "col-start-2 row-start-3"]] as const).map(([d, g, pos]) => (
            <button
              key={d}
              type="button"
              aria-label={{ up: "Andar para cima", down: "Andar para baixo", left: "Andar para a esquerda", right: "Andar para a direita" }[d]}
              className={`dpad-btn ${pos}`}
              onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); press(d); }}
              onPointerUp={release}
              onPointerCancel={release}
              onLostPointerCapture={release}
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
      <WorldDialog id={open} reduced={reduced} onClose={close} />
    </div>
  );
}
