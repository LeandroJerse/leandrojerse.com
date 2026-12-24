import { useEffect, useRef, useState } from "react";
import { buildCommands, filterCommands, type Command, type CommandCtx } from "../lib/commands";
import { copyText } from "../lib/clipboard";
import { applyTheme } from "../lib/theme";
import { emit, on } from "../lib/bus";
import { linkEvent, track, trackEvent } from "../lib/metrics";
import { translator, type Lang } from "../i18n";

/** Routes that exist in this build; extend as pages ship (e.g. "arquivo" in Fase 3). */
const ROUTES = new Set<string>(["arquivo", "arquivista", "recrutador"]);

const EMAIL = "leandrojerse@gmail.com";

export default function CommandPalette({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [all, setAll] = useState<Command[]>([]);
  const results = filterCommands(all, query);

  const show = (from?: HTMLElement | null) => {
    setAll(buildCommands({
      hasTarget: (id) => Boolean(document.getElementById(id)) || ROUTES.has(id),
      hasTerminal: Boolean(document.querySelector("[data-terminal]")),
    }, lang));
    opener.current = from ?? (document.activeElement as HTMLElement | null);
    setQuery(""); setActive(0); setNotice(null); setOpen(true);
    track("paleta-aberta");
    emit("palette", true); // the world dialog steps aside
  };
  const close = (restoreFocus = true) => {
    setOpen(false);
    emit("palette", false);
    if (restoreFocus) opener.current?.focus();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialogRef.current?.open) close(); else show();
      }
    };
    window.addEventListener("keydown", onKey);
    const off = on("open-palette", (from) => show(from));
    return () => { window.removeEventListener("keydown", onKey); off(); };
  }, []);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); inputRef.current?.focus(); }
    if (!open && d.open) d.close();
  }, [open]);

  const ctx: CommandCtx = {
    navigate: (href) => {
      close(false);
      window.location.assign(href);
      const target = document.getElementById(href.split("#")[1] ?? "");
      if (target) { target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true }); }
    },
    download: (href) => { close(); const a = document.createElement("a"); a.href = href; a.download = ""; a.click(); const e = linkEvent(a.href, location.href); if (e) trackEvent(e); /* a detached link never reaches the page listener */ },
    setTheme: (theme) => { applyTheme(theme); close(); },
    openTerminal: () => { close(); emit("open-terminal", undefined); },
    copyEmail: () => {
      track("contato", { canal: "email-copiado" });
      void copyText(EMAIL).then((r) => setNotice(r === "copied" ? t("E-mail copiado.") : t("Copie: {email}", { email: EMAIL })));
    },
  };

  useEffect(() => {
    document.getElementById(results[active] ? `cmd-${results[active].id}` : "")?.scrollIntoView({ block: "nearest" });
  }, [active, results]);

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(i + 1, results.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    if (e.key === "Enter") { e.preventDefault(); results[active]?.run(ctx); }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={t("Paleta de comandos")}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => e.target === dialogRef.current && close()}
      className="m-auto mt-[12vh] w-[min(560px,calc(100vw-2rem))] rounded-[var(--radius-block)] border border-muted/40 bg-surface p-0 text-ink backdrop:bg-bg/70"
    >
      <input
        ref={inputRef}
        role="combobox"
        aria-expanded={results.length > 0}
        aria-controls="palette-list"
        aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
        aria-label={t("Buscar comando")}
        placeholder={t("Buscar projeto, seção ou ação")}
        value={query}
        onChange={(e) => { setQuery(e.target.value); setActive(0); }}
        onKeyDown={onInputKey}
        className="w-full border-b border-muted/30 bg-transparent px-4 py-3.5 text-[17px] outline-none placeholder:text-muted"
      />
      {results.length === 0 && <p role="status" className="px-5 pt-3 text-muted">{t("Nada encontrado. Tente \"projeto\", \"tema\" ou \"e-mail\".")}</p>}
      <ul id="palette-list" role="listbox" aria-label={t("Comandos")} className="max-h-[50vh] overflow-y-auto p-2 empty:hidden">
        {results.map((c, i) => (
          <li
            key={c.id}
            id={`cmd-${c.id}`}
            role="option"
            aria-selected={i === active}
            onMouseMove={() => setActive(i)}
            onClick={() => c.run(ctx)}
            className="flex cursor-pointer items-center justify-between rounded-[var(--radius-control)] px-3 py-2 aria-selected:bg-signal aria-selected:text-bg"
          >
            <span>{c.label}</span>
            <span className="font-mono text-[11px] opacity-70">{t(c.group)}</span>
          </li>
        ))}
      </ul>
      <p role="status" aria-live="polite" className="select-all px-4 pb-3 font-mono text-[13px] text-signal empty:hidden">{notice ?? ""}</p>
      <p className="border-t border-muted/25 px-4 py-2 font-mono text-[12px] text-muted"><kbd>↑</kbd> <kbd>↓</kbd> {t("navegar")} · <kbd>Enter</kbd> {t("abrir")} · <kbd>Esc</kbd> {t("fechar")}</p>
    </dialog>
  );
}
