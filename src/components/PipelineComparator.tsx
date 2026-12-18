import { useRef, useState } from "react";
import { LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { tccSystems } from "../data/tcc";
import { playClick } from "../lib/sound";
import { radioGroupKeyDown } from "../lib/radio";

const MODES = [["f1Pipeline", "F1 do pipeline"], ["f1Raw", "F1 bruto"]] as const;

type Mode = "f1Raw" | "f1Pipeline";
const fmt = (n: number) => n.toFixed(4).replace(".", ",");

export default function PipelineComparator() {
  const [mode, setMode] = useState<Mode>("f1Pipeline");
  const [playing, setPlaying] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const sorted = [...tccSystems].sort((a, b) => b[mode] - a[mode]);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) { void v.play(); setPlaying(true); } else { v.pause(); setPlaying(false); }
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <div className="relative overflow-hidden rounded-[4px] bg-bg">
              <video ref={video} className="block aspect-[1280/516] w-full" src="/media/tcc-deteccao-yolo.mp4" poster="/media/tcc-deteccao-yolo-poster.webp" muted loop playsInline preload="none" aria-label="Detecções do YOLO11s em vídeo do VISEM-Tracking: anotações à esquerda, predições à direita" onEnded={() => setPlaying(false)} />
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <button type="button" onClick={toggle} aria-pressed={playing} className="flex items-center gap-2 rounded-[var(--radius-control)] border border-muted/40 px-3 py-1.5 font-mono text-[12px] active:translate-y-px">
                <span aria-hidden="true" className={`led ${playing ? "led-on" : ""}`} />{playing ? "Pausar prévia" : "Ver prévia (sem som)"}
              </button>
              <p className="font-mono text-[11px] text-muted">YOLO11s · referência à esquerda, predição à direita</p>
            </div>
          </div>
          <div>
            <div role="radiogroup" aria-label="Métrica" onKeyDown={(e) => radioGroupKeyDown(e, MODES.findIndex(([k]) => k === mode), MODES.length, (i) => { playClick(); setMode(MODES[i]![0]); })} className="inline-flex rounded-[var(--radius-control)] border border-muted/40 p-0.5 font-mono text-[12px]">
              {MODES.map(([k, label]) => (
                <button key={k} type="button" role="radio" aria-checked={mode === k} tabIndex={mode === k ? 0 : -1} onClick={() => { playClick(); setMode(k); }} className="rounded-[3px] px-2.5 py-1 aria-checked:bg-signal aria-checked:font-bold aria-checked:text-bg">{label}</button>
              ))}
            </div>
            <ol className="mt-3 grid gap-1.5" aria-label="Sistemas ordenados por F1">
              {sorted.map((s) => (
                <m.li layout key={s.name} transition={{ type: "spring", stiffness: 420, damping: 34 }} className="grid grid-cols-[minmax(0,10.5rem)_1fr_3.6rem] items-center gap-2 text-[13px]">
                  <span className="truncate">{s.name}<span className="ml-1 font-mono text-[11.5px] text-muted">{s.family}</span></span>
                  <span className="h-2.5 rounded-full bg-bg" aria-hidden="true">
                    <m.span className={`block h-full rounded-full ${s.family === "Moderno" ? "bg-signal" : "bg-muted"}`} initial={false} animate={{ width: `${s[mode] * 100}%` }} transition={{ type: "spring", stiffness: 200, damping: 26 }} />
                  </span>
                  <span className="text-right font-mono text-[12px]">{fmt(s[mode])}</span>
                </m.li>
              ))}
            </ol>
            <p className="mt-3 text-[13px] text-muted">F1 de indivíduos agregado nos testes das cinco dobras. "Bruto" mede o detector sozinho; "pipeline" inclui o pós-processamento.</p>
          </div>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
