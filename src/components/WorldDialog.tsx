import { Suspense, lazy, useEffect, useRef, useState } from "react";
import type { WorldActionKind, WorldEntry } from "../data/world";
import { copyText } from "../lib/clipboard";
import { track } from "../lib/metrics";
import { playBlip } from "../lib/sound";
import { profile } from "../data/profile";

import { translator, type Lang } from "../i18n";

const OwlChat = lazy(() => import("./OwlChat"));

interface Props { lang: Lang; dialogKey: string | null; entry: WorldEntry | null; reduced: boolean; onClose: () => void; onAction: (a: WorldActionKind) => void }

/** Classic dialog box: typewriter text (skippable), real links and buttons, native <dialog> focus handling. */
export default function WorldDialog({ lang, dialogKey, entry, reduced, onClose, onAction }: Props) {
  const t = translator(lang);
  const ref = useRef<HTMLDialogElement>(null);
  const [shown, setShown] = useState(0);
  const [notice, setNotice] = useState("");
  const chat = dialogKey === "library";
  const full = chat ? 0 : entry?.text.length ?? 0;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (entry && !d.open) d.showModal();
    if (!entry && d.open) d.close();
    setNotice("");
    setShown(reduced ? full : 0);
  }, [dialogKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!entry || shown >= full) return;
    const h = window.setTimeout(() => { setShown((n) => n + 1); if (shown % 3 === 0) playBlip(); }, 18);
    return () => window.clearTimeout(h);
  }, [entry, shown, full]);

  const done = shown >= full;
  const skip = () => setShown(full);

  return (
    <dialog
      ref={ref}
      aria-labelledby="world-dialog-title"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      onKeyDown={(e) => { if (!done && (e.key === " " || e.key === "Enter")) { e.preventDefault(); skip(); } }}
      className={`pixel-dialog m-auto w-[min(640px,calc(100vw-1.5rem))] p-0 backdrop:bg-black/40 md:mb-auto ${chat ? "owl-dialog" : "mb-6"}`}
    >
      {entry && chat && (
        <div className="owl-dialog-body">
          <div className="owl-dialog-head">
            <h2 id="world-dialog-title">{entry.title}</h2>
            <button type="button" className="pixel-btn pixel-btn-quiet" onClick={onClose}>{t("Fechar")}</button>
          </div>
          <Suspense fallback={<p role="status" className="p-4">{t("Carregando…")}</p>}><OwlChat lang={lang} /></Suspense>
          <p className="owl-dialog-foot">{entry.actions.map((a) => <a key={a.label} href={a.href}>{a.label}</a>)}</p>
        </div>
      )}
      {entry && !chat && (
        <div className="p-5 md:p-6" onClick={() => { if (!done) skip(); }}>
          <h2 id="world-dialog-title" className="text-[22px] text-gold md:text-[28px]">{entry.title}</h2>
          <p className="mt-3 min-h-[5.2em] text-[17px] leading-relaxed md:text-[18px]" aria-live="off">
            <span>{entry.text.slice(0, shown)}</span>
            <span className="sr-only">{done ? "" : entry.text}</span>
            {!done && <span aria-hidden="true" className="ml-0.5 inline-block w-2 animate-pulse">▌</span>}
          </p>
          <div className={`mt-4 flex flex-wrap gap-2 ${done ? "" : "invisible"}`}>
            {entry.actions.map((a) => a.action === "copy-email" ? (
              <button key={a.label} type="button" className="pixel-btn" onClick={async () => { track("contato", { canal: "email-copiado" }); const r = await copyText(profile.email); setNotice(r === "copied" ? t("E-mail copiado.") : t("Copie: {email}", { email: profile.email })); }}>{a.label}</button>
            ) : a.action ? (
              <button key={a.label} type="button" className="pixel-btn" onClick={() => onAction(a.action!)}>{a.label}</button>
            ) : (
              <a key={a.label} className="pixel-btn" href={a.href} {...(a.download ? { download: "" } : {})} {...(a.external ? { target: "_blank", rel: "noopener" } : {})} onClick={() => { if (a.href?.startsWith("#")) onClose(); }}>{a.label}</a>
            ))}
            {!entry.actions.some((a) => a.action === "close") && <button type="button" className="pixel-btn pixel-btn-quiet" onClick={onClose}>{t("Fechar")}</button>}
          </div>
          <p role="status" className="mt-2 min-h-[1.4em] font-mono text-[13px] text-gold">{notice}</p>
          {!done && <p className="mt-1 text-[13px] opacity-80">{t("Clique ou aperte Espaço para mostrar tudo.")}</p>}
        </div>
      )}
    </dialog>
  );
}
