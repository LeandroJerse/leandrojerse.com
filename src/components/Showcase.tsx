import { useRef, useState } from "react";
import { translator, type Lang } from "../i18n";

/** Video player: never autoplays with sound; explicit "Play with sound" action. */
export default function Showcase({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const v = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle");

  const playWithSound = () => {
    const el = v.current;
    if (!el) return;
    el.muted = false;
    el.controls = true;
    el.play().then(() => setState("playing"), () => { el.muted = true; setState("paused"); });
  };

  return (
    <div className="gallery">
      <div className="relative">
        <video
          ref={v}
          className="block aspect-square w-full"
          src="/media/avatar-agente-cobranca.mp4"
          poster="/media/avatar-agente-cobranca-poster.webp"
          preload="none"
          playsInline
          muted
          onPause={() => setState("paused")}
          onPlay={() => setState("playing")}
          aria-label={t("Avatar animado do agente de cobrança")}
        />
        {state === "idle" && (
          <button type="button" onClick={playWithSound} className="pixel-btn absolute bottom-3 left-3">
            {t("Play with sound")}
          </button>
        )}
      </div>
      <div>
        <h3 className="section-title">{t("Avatar do agente de cobrança")}</h3>
        <p className="mt-2 max-w-[60ch]">{t("Apresentação visual do avatar criado para o agente, com áudio. Não mostra atendimentos reais, telas nem dados de clientes. O vídeo só toca quando você clica.")}</p>
        <h3 className="mt-7 text-[21px]">{t("Animação 2D e 3D")}</h3>
        <ul className="mt-2 grid gap-1.5">
          <li><a className="case-link mt-0" href="https://www.instagram.com/eot_theforgottenages/" target="_blank" rel="noopener">{t("Canal de animações 2D no Instagram")}</a></li>
          <li><a className="case-link mt-0" href="https://www.instagram.com/p/Dexd5tspfXV/" target="_blank" rel="noopener">{t("Animação 3D no Instagram")}</a></li>
        </ul>
        <p className="mt-2 text-[14px] text-muted">{t("Os links do Instagram abrem fora deste site e podem pedir login.")}</p>
      </div>
    </div>
  );
}
