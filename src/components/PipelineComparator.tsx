import { useRef, useState, type ReactNode } from "react";
import { LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { tccSystems } from "../data/tcc";
import { playClick } from "../lib/sound";
import { radioGroupKeyDown } from "../lib/radio";
import { formatDecimal, pick, translator, type Lang } from "../i18n";
import { content } from "../i18n/content";

const MODES = [["f1Pipeline", "F1 do pipeline"], ["f1Raw", "F1 bruto"]] as const;

type Mode = "f1Raw" | "f1Pipeline";

export default function PipelineComparator({ lang, children }: { lang: Lang; children?: ReactNode }) {
  const t = translator(lang);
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
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div>
          <figure>
            <div className="relative">
              <video ref={video} className="block aspect-[1280/516] w-full bg-dialog" src="/media/tcc-deteccao-yolo.mp4" poster="/media/tcc-deteccao-yolo-poster.webp" muted loop playsInline preload="none" aria-label={t("Detecções do YOLO11s em vídeo do VISEM-Tracking: anotações à esquerda, predições à direita")} onEnded={() => setPlaying(false)} />
              <button type="button" onClick={toggle} aria-pressed={playing} className="pixel-btn absolute bottom-3 left-3">{t(playing ? "Pausar" : "Ver prévia sem som")}</button>
            </div>
            <figcaption className="mt-2 text-[14px] text-muted">{t("YOLO11s em ação: referência à esquerda, predição à direita.")}</figcaption>
          </figure>
          {children}
          </div>
          <div>
            <div role="radiogroup" aria-label={t("Métrica")} onKeyDown={(e) => radioGroupKeyDown(e, MODES.findIndex(([k]) => k === mode), MODES.length, (i) => { playClick(); setMode(MODES[i]![0]); })} className="tabs tabs-small">
              {MODES.map(([k, label]) => (
                <button key={k} type="button" role="radio" aria-checked={mode === k} tabIndex={mode === k ? 0 : -1} onClick={() => { playClick(); setMode(k); }}>{t(label)}</button>
              ))}
            </div>
            <ol className="ranking" aria-label={t("Sistemas ordenados por F1")}>
              {sorted.map((s) => (
                <m.li layout key={s.name} transition={{ type: "spring", stiffness: 420, damping: 34 }}>
                  <span>{pick(content, lang, s.name)}{s.family === "Moderno" && <span className="sr-only"> {t("(moderno)")}</span>}</span>
                  <span className="ranking-track" aria-hidden="true">
                    <m.span data-family={s.family} initial={false} animate={{ width: `${s[mode] * 100}%` }} transition={{ type: "spring", stiffness: 200, damping: 26 }} />
                  </span>
                  <span className="ranking-value">{formatDecimal(lang, s[mode], 4)}</span>
                </m.li>
              ))}
            </ol>
            <p className="ranking-legend" aria-hidden="true">{(["Moderno", "Híbrido", "Clássico"] as const).map((f) => <span key={f}><i data-family={f} />{t(f)}</span>)}</p>
            <p className="mt-2 text-[14px] text-muted">{t("F1 de indivíduos agregado nos testes das cinco dobras. \"Bruto\" mede o detector sozinho; \"pipeline\" inclui o pós-processamento.")}</p>
          </div>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
