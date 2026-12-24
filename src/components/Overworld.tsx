import { useCallback, useEffect, useRef, useState } from "react";
import { MAP_H, MAP_W, ROOMS, ROOM_IDS, type LocationId, type RoomId } from "../lib/world/map";
import { keyToAction } from "../lib/world/input";
import { createGame, type Banner, type Game } from "../lib/world/game";
import { loadAssets } from "../lib/world/render/assets";
import { createStory, objective, restoration, type Story } from "../lib/world/story";
import type { Dir } from "../lib/world/engine";
import { storyEntry, type DialogKey } from "../data/story";
import type { WorldActionKind } from "../data/world";
import { on } from "../lib/bus";
import { milestones, once, trackEvent } from "../lib/metrics";
import WorldDialog from "./WorldDialog";
import { pick, translator, type Lang } from "../i18n";
import { worldText } from "../i18n/world";
import poster from "../assets/world/poster.webp?url";

/** How far above its tile a place's click area reaches (tall props), in tiles. */
const LIFT: Partial<Record<LocationId, number>> = { ufu: 0.6, noise: 0.7, forge: 0.3, temple: 0.3, tower: 0.3, library: 2.4 };
const PAD = [["up", "Andar para cima", "col-start-2 row-start-1"], ["left", "Andar para a esquerda", "col-start-1 row-start-2"], ["right", "Andar para a direita", "col-start-3 row-start-2"], ["down", "Andar para baixo", "col-start-2 row-start-3"]] as const satisfies readonly (readonly [Dir, string, string])[];

/** Direction under a finger on the D-pad. The centre and the diagonals keep `current`, so a resting thumb never flickers. */
function padDirection(r: DOMRect, x: number, y: number, current: Dir | null): Dir | null {
  const dx = (x - r.left) / r.width - 0.5, dy = (y - r.top) / r.height - 0.5;
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (Math.max(ax, ay) < 0.1) return current;
  const wasHorizontal = current === "left" || current === "right";
  const horizontal = current === null ? ax >= ay : wasHorizontal ? ax * 1.2 >= ay : ax > ay * 1.2;
  return horizontal ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
}

/** Phones: the controls read the screen's touches directly. Elsewhere (pens, some laptops) pointer events do the work. */
const touches = () => "ontouchstart" in window;

/** The playable world's shell: canvas, real buttons over every place, touch controls, mission and room map. */
export default function Overworld({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const place = (name: string) => pick(worldText, lang, name);
  const shell = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const game = useRef<Game | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [story, setStory] = useState<Story>(createStory);
  const [open, setOpen] = useState<DialogKey | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [secret, setSecret] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const room = story.room;
  // The finger that owns the D-pad and the direction it holds; `held` only paints the pressed button.
  const padPointer = useRef<number | null>(null);
  const padDir = useRef<Dir | null>(null);
  const [held, setHeld] = useState<Dir | null>(null);
  const steer = useCallback((d: Dir | null) => {
    const was = padDir.current;
    if (d === was) return;
    padDir.current = d;
    if (was) game.current?.release(was);
    if (d) game.current?.hold(d);
    setHeld(d);
  }, []);
  const dropPad = useCallback(() => { padPointer.current = null; steer(null); }, [steer]);

  useEffect(() => {
    const cv = canvas.current, el = stage.current;
    if (!cv || !el) return;
    let live = true, ro: ResizeObserver | null = null, last: Story | null = null;
    void loadAssets().then((assets) => {
      if (!live) return;
      const g = createGame(cv, assets, {
        story: (s) => { milestones(last, s).forEach(trackEvent); last = s; setStory(s); }, banner: setBanner, dialog: setOpen, secret: setSecret,
        camera: (x) => { if (layer.current) layer.current.style.transform = `translateX(${(-x / (MAP_W * 24)) * 100}%)`; },
      }, lang);
      game.current = g;
      ro = new ResizeObserver(([e]) => { const { width, height } = e!.contentRect; if (!height) return;
        // the tap areas must cover the drawing exactly: on a tall phone the room is wider than the screen
        if (layer.current) layer.current.style.width = `${(height / 288) * MAP_W * 24}px`;
        g.resize(width / (height / 288));
      });
      ro.observe(el);
      if (padDir.current) g.hold(padDir.current); // a finger already down when the art finished loading
      setReady(true);
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; ro?.disconnect(); game.current?.destroy(); game.current = null; };
  }, [attempt, lang]);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)"), set = () => setReduced(mq.matches);
    set(); mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  // Whatever interrupts the game also lets go of the D-pad: walking again takes a new press.
  useEffect(() => { dropPad(); }, [open, expanded, dropPad]);
  useEffect(() => {
    const hidden = () => { if (document.hidden) dropPad(); };
    window.addEventListener("blur", dropPad);
    document.addEventListener("visibilitychange", hidden);
    return () => { window.removeEventListener("blur", dropPad); document.removeEventListener("visibilitychange", hidden); };
  }, [dropPad]);
  useEffect(() => on("played", () => once("jogo-iniciado")), []);
  // One dialog at a time: the command palette closes this one and holds the game still.
  const palette = useRef(false);
  useEffect(() => { game.current?.pause(open !== null || palette.current); }, [open]);
  useEffect(() => on("palette", (shown) => { palette.current = shown; if (shown) { setOpen(null); dropPad(); } game.current?.pause(shown); }), [dropPad]);
  useEffect(() => {
    if (!banner) return;
    const id = window.setTimeout(() => setBanner(null), 3000);
    return () => window.clearTimeout(id);
  }, [banner]);
  useEffect(() => {
    if (!expanded) return;
    document.documentElement.classList.add("game-expanded");
    // The phone's back button, or any link followed from a dialog, leaves the game instead of the page.
    window.history.pushState({ game: true }, "");
    const back = () => setExpanded(false);
    window.addEventListener("popstate", back);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) setExpanded(false); };
    window.addEventListener("keydown", esc);
    return () => { document.documentElement.classList.remove("game-expanded"); window.removeEventListener("keydown", esc); window.removeEventListener("popstate", back); };
  }, [expanded]);

  const openPlace = useCallback((id: LocationId, from: HTMLElement | null) => { returnFocus.current = from; game.current?.open(id); }, []);
  const close = useCallback(() => { setOpen(null); window.setTimeout(() => returnFocus.current?.focus({ preventScroll: true }), 0); }, []);
  // Never waits for the art: the controls open at once and the world appears behind them when it is ready.
  const play = () => { setExpanded(true); canvas.current?.focus({ preventScroll: true }); };
  // A tap made before this script arrived was noted by the page (Hero.astro).
  useEffect(() => { const root = document.documentElement; if (root.dataset["play"]) { delete root.dataset["play"]; setExpanded(true); } root.dataset["world"] = "live"; }, []);
  const retry = () => { setFailed(false); setAttempt((n) => n + 1); };
  const jump = (to: RoomId) => { game.current?.jump(to); canvas.current?.focus({ preventScroll: true }); };

  // The keys work as soon as the map is on screen, without clicking it first. Arrows, Space and Enter stay with the page until the map has focus.
  useEffect(() => {
    if (!ready) return;
    const wake = (e: KeyboardEvent) => {
      const cv = canvas.current, at = document.activeElement, a = keyToAction(e.key, e);
      if (!cv || !a || e.defaultPrevented || e.repeat || at === cv || open || palette.current || document.querySelector("dialog[open]")) return;
      if (at instanceof HTMLElement && (at.isContentEditable || at.closest("input, textarea, select, [role=radiogroup], [role=log]"))) return;
      const letter = e.key.length === 1 && e.key !== " ";
      if (!letter && !(expanded && (a !== "interact" || at === document.body))) return;
      const r = cv.getBoundingClientRect(), seen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      if (seen < r.height * 0.5) return;
      e.preventDefault();
      cv.focus({ preventScroll: true });
      if (a === "interact") { returnFocus.current = cv; game.current?.interact(); } else if (a === "attack") game.current?.strike(); else game.current?.hold(a);
    };
    window.addEventListener("keydown", wake);
    return () => window.removeEventListener("keydown", wake);
  }, [ready, open, expanded]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const a = keyToAction(e.key, e);
    if (!a || open) return;
    e.preventDefault();
    if (e.repeat) return;
    if (a === "interact") { returnFocus.current = canvas.current; game.current?.interact(); }
    else if (a === "attack") game.current?.strike();
    else game.current?.hold(a);
  };
  const onKeyUp = (e: React.KeyboardEvent) => { const a = keyToAction(e.key); if (a && a !== "interact" && a !== "attack") game.current?.release(a); };

  // Losing keyboard focus drops the keys, never a direction a finger is still holding.
  const onCanvasBlur = () => { game.current?.releaseAll(); if (padDir.current) game.current?.hold(padDir.current); };

  const onPadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.pointerType === "touch" && touches())) return;
    e.preventDefault();
    padPointer.current = e.pointerId;
    steer(padDirection(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY, null));
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* the finger is already gone; touch captures implicitly anyway */ }
  };
  const onPadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId === padPointer.current) steer(padDirection(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY, padDir.current));
  };
  const onPadEnd = (e: React.PointerEvent<HTMLDivElement>) => { if (e.pointerId === padPointer.current) dropPad(); };

  const read = (from: HTMLElement) => { returnFocus.current = from; game.current?.interact(); };
  // Secondary fingers don't synthesize a click. Primary pointers and keyboard use native click.
  const onReadPointer = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!(e.pointerType === "touch" && touches()) && !e.isPrimary && e.currentTarget.contains(document.elementFromPoint(e.clientX, e.clientY))) read(e.currentTarget);
  };

  // Every control is found by where the finger is on the screen, from the window down, so nothing in between can swallow it.
  useEffect(() => {
    const root = shell.current;
    if (!expanded || !root || !touches()) return;
    type Press = { act: () => void; x: number; y: number };
    const presses = new Map<number, Press>();
    let pad: number | null = null;
    const inside = (el: Element | null, x: number, y: number, grow = 0): el is Element => { if (!el) return false; const r = el.getBoundingClientRect(); return x >= r.left - grow && x <= r.right + grow && y >= r.top - grow && y <= r.bottom + grow; };
    const get = (s: string) => root.querySelector(s);
    const start = (e: TouchEvent) => {
      if (document.querySelector("dialog[open]")) return;
      let mine = false;
      for (const { identifier: id, clientX: x, clientY: y } of e.changedTouches) {
        const dpad = get(".dpad"), place = inside(stage.current, x, y) ? [...root.querySelectorAll<HTMLElement>("[data-place]")].find((p) => inside(p, x, y)) : undefined;
        if (inside(get(".dpad-b"), x, y, 6)) game.current?.strike();
        else if (inside(get(".dpad-a"), x, y, 6)) presses.set(id, { x, y, act: () => { returnFocus.current = null; game.current?.readNearest(); } });
        else if (pad === null && inside(dpad, x, y, 10)) { pad = id; steer(padDirection(dpad.getBoundingClientRect(), x, y, null)); }
        else if (place) presses.set(id, { x, y, act: () => { returnFocus.current = null; game.current?.tapPlace(place.dataset["place"] as LocationId, x, y); } });
        else continue;
        mine = true;
      }
      if (mine) e.preventDefault();
    };
    const moved = (e: TouchEvent) => {
      const t = [...e.changedTouches].find((f) => f.identifier === pad), dpad = get(".dpad");
      if (t && dpad) { e.preventDefault(); steer(padDirection(dpad.getBoundingClientRect(), t.clientX, t.clientY, padDir.current)); }
    };
    const end = (e: TouchEvent) => {
      for (const t of e.changedTouches) {
        if (t.identifier === pad) { pad = null; steer(null); }
        const p = presses.get(t.identifier);
        presses.delete(t.identifier);
        if (p) { e.preventDefault(); if (e.type === "touchend" && Math.hypot(t.clientX - p.x, t.clientY - p.y) < 24) p.act(); }
      }
    };
    const how = { capture: true, passive: false } as const;
    window.addEventListener("touchstart", start, how); window.addEventListener("touchmove", moved, how);
    window.addEventListener("touchend", end, how); window.addEventListener("touchcancel", end, how);
    return () => { window.removeEventListener("touchstart", start, how); window.removeEventListener("touchmove", moved, how); window.removeEventListener("touchend", end, how); window.removeEventListener("touchcancel", end, how); };
  }, [expanded, steer]);

  const onAction = (a: WorldActionKind) => {
    if (a === "goto-shield") {
      setOpen(null); setExpanded(false);
      document.getElementById("playground")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      return;
    }
    if (a === "story-restart") { returnFocus.current = canvas.current; game.current?.restart(); }
    close();
  };

  const state = (r: RoomId) => restoration(story, r);
  return (
    <div ref={shell} className={`world ${expanded ? "world-expanded" : ""}`}>
      <nav aria-label={t("Locais do mapa")} className="sr-only">
        <ul>
          {ROOM_IDS.flatMap((r) => ROOMS[r].locations.map((l) => (
            <li key={l.id}><button type="button" disabled={!ready} onClick={(e) => openPlace(l.id, e.currentTarget)}>{t("Ir para: {place} ({room})", { place: place(l.name), room: place(ROOMS[r].name) })}</button></li>
          )))}
        </ul>
      </nav>
      <div className="world-frame">
        <div ref={stage} className="world-stage">
          <img src={poster} alt="" width={480} height={288} fetchPriority="high" className="world-poster" data-hidden={ready ? "" : undefined} />
          <canvas
            ref={canvas}
            tabIndex={0}
            role="application"
            aria-label={t("Mapa jogável: {room}. Setas ou WASD andam, Espaço interage e X brande a espada.", { room: place(ROOMS[room].name) })}
            aria-describedby="overworld-help"
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            onBlur={onCanvasBlur}
            className="world-canvas"
          />
          <div ref={layer} className="world-layer">
            {ready && ROOMS[room].locations.map((l) => {
              const lift = LIFT[l.id] ?? 0;
              return (
                <button
                  key={l.id}
                  type="button"
                  data-place={l.id}
                  aria-label={t("Abrir {place}", { place: place(l.name) })}
                  onClick={(e) => openPlace(l.id, e.currentTarget)}
                  onMouseEnter={() => game.current?.highlight(l.id)}
                  onMouseLeave={() => game.current?.highlight(null)}
                  onFocus={() => game.current?.highlight(l.id)}
                  onBlur={() => game.current?.highlight(null)}
                  className="place-hit absolute cursor-pointer"
                  style={{ left: `${((l.rect.x - 0.25) / MAP_W) * 100}%`, top: `${((l.rect.y - lift - 0.25) / MAP_H) * 100}%`, width: `${((l.rect.w + 0.5) / MAP_W) * 100}%`, height: `${((l.rect.h + lift + 0.5) / MAP_H) * 100}%` }}
                >
                  <span className="place-label">{place(l.name)}</span>
                </button>
              );
            })}
          </div>
          {banner && <div key={banner.key} className="room-banner" role="status"><strong>{banner.title}</strong><span>{banner.sub}</span></div>}
          <button type="button" className="world-expand" aria-pressed={expanded} onClick={() => setExpanded((v) => !v)}>{t("Expandir")}</button>
          {!expanded && <button type="button" className="world-play" data-play aria-label={t("Jogar em tela cheia")} onClick={play}><span className="pixel-btn">{t("Jogar")}</span></button>}
          {expanded && !ready && <div className="world-wait" role="status">{failed ? <button type="button" className="pixel-btn" onClick={retry}>{t("Tentar carregar o jogo novamente")}</button> : <span>{t("Carregando o jogo…")}</span>}</div>}
        </div>
      </div>
      {expanded && (
        <div className="game-bar">
          <p><strong>{place(ROOMS[room].name)}</strong><span>{objective(story, lang)}</span></p>
          <button type="button" className="hud-btn" onClick={() => setExpanded(false)}>{t("Sair")}</button>
        </div>
      )}

      <div className="touch-pad" role="group" aria-label={t("Controles de toque")} onContextMenu={(e) => e.preventDefault()}>
        <div
          className="dpad grid grid-cols-3 grid-rows-3 gap-1"
          onPointerDown={onPadDown}
          onPointerMove={onPadMove}
          onPointerUp={onPadEnd}
          onPointerCancel={(e) => { if (e.pointerId === padPointer.current) { dropPad(); game.current?.releaseAll(); } }}
          onLostPointerCapture={(e) => { if (e.target === e.currentTarget) onPadEnd(e); }}
        >
          {PAD.map(([d, label, pos]) => (
            <button
              key={d}
              type="button"
              aria-label={t(label)}
              data-held={held === d ? "" : undefined}
              className={`dpad-btn dpad-${d} ${pos}`}
              onClick={(e) => { if (e.detail === 0) { game.current?.hold(d); window.setTimeout(() => { if (padDir.current !== d) game.current?.release(d); }, 60); } }}
            ><span aria-hidden="true" /></button>
          ))}
        </div>
        <p className="touch-help">{t("Toque no mapa para andar, no inimigo ou arbusto para atacar e nos lugares para ler.")}</p>
        <div className="pad-actions">
          <button type="button" className="dpad-btn dpad-b" onPointerDown={(e) => { if (e.pointerType === "touch" && touches()) return; e.preventDefault(); game.current?.strike(); }} onClick={(e) => { if (e.detail === 0) game.current?.strike(); }}>{t("Golpe")}</button>
          <button type="button" className="dpad-btn dpad-a" onPointerUp={onReadPointer} onClick={(e) => read(e.currentTarget)}>{t("Ler")}</button>
        </div>
      </div>

      {!ready && !expanded && <div role="status" className="text-center p-2">
        {failed ? <button className="mural-btn" onClick={retry}>{t("Tentar carregar o jogo novamente")}</button> : t("Carregando o jogo…")}
      </div>}
      <div className="world-foot">
        <p className="quest-tracker" aria-live="polite"><span className="quest-label">{t("Missão")}</span> <span>{objective(story, lang)}</span></p>
        <nav aria-label={t("Salas da jornada")} className="room-map">
          <ol>
            {ROOM_IDS.map((r) => (
              <li key={r}>
                <button type="button" disabled={!ready} aria-current={r === room ? "location" : undefined} data-visited={story.visited.includes(r) ? "" : undefined} data-restored={state(r)} onClick={() => jump(r)}>
                  <span className="room-num" aria-hidden="true">{r}</span>
                  <span className="room-name">{place(ROOMS[r].name)}<span className="sr-only">{state(r) === 2 ? t(", restaurada") : state(r) === 1 ? t(", em recuperação") : ""}</span></span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <ul id="overworld-help" className="controls" aria-label={t("Controles do mapa")}>
          <li><kbd>WASD</kbd> {t("ou")} <kbd aria-label={t("setas")}>↑↓←→</kbd> {t("andar")}</li>
          <li><kbd>{t("Espaço")}</kbd> {t("interagir")}</li>
          <li><kbd>X</kbd> {t("espada")}</li>
          <li className="controls-mouse"><kbd>{t("Clique")}</kbd> {t("andar ou atacar")}</li>
        </ul>
        {secret && <p role="status" className="secret-toast"><strong>{t("Segredo encontrado: 5 centelhas!")}</strong> {t("Toda a arte deste mundo foi escrita em código, pixel a pixel. Sua espada agora brilha em ouro.")}</p>}
      </div>
      <WorldDialog lang={lang} dialogKey={open} entry={open ? storyEntry(open, story, lang) : null} reduced={reduced} onClose={close} onAction={onAction} />
    </div>
  );
}
