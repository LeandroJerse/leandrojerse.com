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
import WorldDialog from "./WorldDialog";
import poster from "../assets/world/poster.webp?url";

/** How far above its tile a place's click area reaches (tall props), in tiles. */
const LIFT: Partial<Record<LocationId, number>> = { ufu: 0.6, noise: 0.7, forge: 0.3, temple: 0.3, tower: 0.3 };
const PAD: readonly (readonly [Dir, string, string])[] = [["up", "Andar para cima", "col-start-2 row-start-1"], ["left", "Andar para a esquerda", "col-start-1 row-start-2"], ["right", "Andar para a direita", "col-start-3 row-start-2"], ["down", "Andar para baixo", "col-start-2 row-start-3"]];

/** The playable world's shell: canvas, real buttons over every place, touch controls, mission and room map. */
export default function Overworld() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const game = useRef<Game | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [ready, setReady] = useState(false);
  const [story, setStory] = useState<Story>(createStory);
  const [open, setOpen] = useState<DialogKey | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [secret, setSecret] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const room = story.room;

  useEffect(() => {
    const cv = canvas.current, el = stage.current;
    if (!cv || !el) return;
    let live = true, ro: ResizeObserver | null = null;
    void loadAssets().then((assets) => {
      if (!live) return;
      const g = createGame(cv, assets, {
        story: setStory, banner: setBanner, dialog: setOpen, secret: setSecret,
        camera: (x) => { if (layer.current) layer.current.style.transform = `translateX(${(-x / (MAP_W * 24)) * 100}%)`; },
      });
      game.current = g;
      ro = new ResizeObserver(([e]) => { const { width, height } = e!.contentRect; if (height) g.resize(width / (height / 288)); });
      ro.observe(el);
      setReady(true);
    }).catch(() => { /* the poster, the place list and the whole page below keep working without the game */ });
    return () => { live = false; ro?.disconnect(); game.current?.destroy(); game.current = null; };
  }, []);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)"), set = () => setReduced(mq.matches);
    set(); mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  // One dialog at a time: the command palette closes this one and holds the game still.
  const palette = useRef(false);
  useEffect(() => { game.current?.pause(open !== null || palette.current); }, [open]);
  useEffect(() => on("palette", (shown) => { palette.current = shown; if (shown) setOpen(null); game.current?.pause(shown); }), []);
  useEffect(() => {
    if (!banner) return;
    const id = window.setTimeout(() => setBanner(null), 3000);
    return () => window.clearTimeout(id);
  }, [banner]);
  useEffect(() => {
    if (!expanded) return;
    document.documentElement.classList.add("game-expanded");
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) setExpanded(false); };
    window.addEventListener("keydown", esc);
    return () => { document.documentElement.classList.remove("game-expanded"); window.removeEventListener("keydown", esc); };
  }, [expanded]);

  const openPlace = useCallback((id: LocationId, from: HTMLElement | null) => { returnFocus.current = from; game.current?.open(id); }, []);
  const close = useCallback(() => { setOpen(null); window.setTimeout(() => returnFocus.current?.focus({ preventScroll: true }), 0); }, []);
  const jump = (to: RoomId) => { game.current?.jump(to); canvas.current?.focus({ preventScroll: true }); };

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
    <div className={`world ${expanded ? "world-expanded" : ""}`}>
      <nav aria-label="Locais do mapa" className="sr-only">
        <ul>
          {ROOM_IDS.flatMap((r) => ROOMS[r].locations.map((l) => (
            <li key={l.id}><button type="button" disabled={!ready} onClick={(e) => openPlace(l.id, e.currentTarget)}>Ir para: {l.name} ({ROOMS[r].name})</button></li>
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
            aria-label={`Mapa jogável: ${ROOMS[room].name}. Setas ou WASD andam, Espaço interage e X brande a espada.`}
            aria-describedby="overworld-help"
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            onBlur={() => game.current?.releaseAll()}
            className="world-canvas"
          />
          <div ref={layer} className="world-layer">
            {ready && ROOMS[room].locations.map((l) => {
              const lift = LIFT[l.id] ?? 0;
              return (
                <button
                  key={l.id}
                  type="button"
                  aria-label={`Abrir ${l.name}`}
                  onClick={(e) => openPlace(l.id, e.currentTarget)}
                  onMouseEnter={() => game.current?.highlight(l.id)}
                  onMouseLeave={() => game.current?.highlight(null)}
                  onFocus={() => game.current?.highlight(l.id)}
                  onBlur={() => game.current?.highlight(null)}
                  className="place-hit absolute cursor-pointer"
                  style={{ left: `${((l.rect.x - 0.25) / MAP_W) * 100}%`, top: `${((l.rect.y - lift - 0.25) / MAP_H) * 100}%`, width: `${((l.rect.w + 0.5) / MAP_W) * 100}%`, height: `${((l.rect.h + lift + 0.5) / MAP_H) * 100}%` }}
                >
                  <span className="place-label">{l.name}</span>
                </button>
              );
            })}
          </div>
          {banner && <div key={banner.key} className="room-banner" role="status"><strong>{banner.title}</strong><span>{banner.sub}</span></div>}
          <button type="button" className="world-expand" aria-pressed={expanded} onClick={() => setExpanded((v) => !v)}>{expanded ? "Sair" : "Expandir"}</button>
        </div>
      </div>

      <div className="touch-pad" role="group" aria-label="Controles de toque">
        <div className="grid grid-cols-3 grid-rows-3 gap-1">
          {PAD.map(([d, label, pos]) => (
            <button
              key={d}
              type="button"
              aria-label={label}
              className={`dpad-btn dpad-${d} ${pos}`}
              onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); game.current?.hold(d); }}
              onPointerUp={() => game.current?.release(d)}
              onPointerCancel={() => game.current?.release(d)}
              onLostPointerCapture={() => game.current?.release(d)}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => { if (e.detail === 0) { game.current?.hold(d); window.setTimeout(() => game.current?.release(d), 60); } }}
            ><span aria-hidden="true" /></button>
          ))}
        </div>
        <div className="flex items-end gap-3">
          <button type="button" className="dpad-btn dpad-b" onPointerDown={(e) => { e.preventDefault(); game.current?.strike(); }} onClick={(e) => { if (e.detail === 0) game.current?.strike(); }}>Golpe</button>
          <button type="button" className="dpad-btn dpad-a mb-6" onClick={(e) => { returnFocus.current = e.currentTarget; game.current?.interact(); }}>Ler</button>
        </div>
      </div>

      <div className="world-foot">
        <p className="quest-tracker" aria-live="polite"><span className="quest-label">Missão</span> <span>{objective(story)}</span></p>
        <nav aria-label="Salas da jornada" className="room-map">
          <ol>
            {ROOM_IDS.map((r) => (
              <li key={r}>
                <button type="button" disabled={!ready} aria-current={r === room ? "location" : undefined} data-visited={story.visited.includes(r) ? "" : undefined} data-restored={state(r)} onClick={() => jump(r)}>
                  <span className="room-num" aria-hidden="true">{r}</span>
                  <span className="room-name">{ROOMS[r].name}<span className="sr-only">{state(r) === 2 ? ", restaurada" : state(r) === 1 ? ", em recuperação" : ""}</span></span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <ul id="overworld-help" className="controls" aria-label="Controles do mapa">
          <li><kbd>WASD</kbd> ou <kbd aria-label="setas">↑↓←→</kbd> andar</li>
          <li><kbd>Espaço</kbd> interagir</li>
          <li><kbd>X</kbd> espada</li>
        </ul>
        {secret && <p role="status" className="secret-toast"><strong>Segredo encontrado: 5 centelhas!</strong> Toda a arte deste mundo foi escrita em código, pixel a pixel. Sua espada agora brilha em ouro.</p>}
      </div>
      <WorldDialog dialogKey={open} entry={open ? storyEntry(open, story) : null} reduced={reduced} onClose={close} onAction={onAction} />
    </div>
  );
}
