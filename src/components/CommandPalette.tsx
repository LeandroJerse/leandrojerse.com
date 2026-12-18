import { useEffect, useRef, useState } from "react";
import { buildCommands, filterCommands, type Command, type CommandCtx } from "../lib/commands";
import { copyText } from "../lib/clipboard";
import { applyTheme } from "../lib/theme";

/** Routes that exist in this build; extend as pages ship (e.g. "arquivo" in Fase 3). */
const ROUTES = new Set<string>([]);

const EMAIL = "leandrojerse@gmail.com";

export default function CommandPalette() {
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
      hasTarget: (t) => Boolean(document.getElementById(t)) || ROUTES.has(t),
      hasTerminal: Boolean(document.querySelector("[data-terminal]")),
    }));
    opener.current = from ?? (document.activeElement as HTMLElement | null);
    setQuery(""); setActive(0); setNotice(null); setOpen(true);
  };
  const close = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) opener.current?.focus();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialogRef.current?.open) close(); else show();
      }
    };
    const onOpen = (e: Event) => show((e as CustomEvent<HTMLElement>).detail);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-palette", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("open-palette", onOpen); };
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
    download: (href) => { close(); const a = document.createElement("a"); a.href = href; a.download = ""; a.click(); },
    setTheme: (t) => { applyTheme(t); close(); },
    openTerminal: () => { close(); window.dispatchEvent(new CustomEvent("open-terminal")); },
    copyEmail: () => {
      void copyText(EMAIL).then((r) => setNotice(r === "copied" ? "E-mail copiado." : `Copie: ${EMAIL}`));
    },
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(i + 1, results.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    if (e.key === "Enter") { e.preventDefault(); results[active]?.run(ctx); }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Paleta de comandos"
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => e.target === dialogRef.current && close()}
      className="m-auto mt-[12vh] w-[min(560px,calc(100vw-2rem))] rounded-[var(--radius-block)] border border-muted/40 bg-surface p-0 text-ink backdrop:bg-bg/70"
    >
      <input
        ref={inputRef}
        role="combobox"
        aria-expanded="true"
        aria-controls="palette-list"
        aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
        aria-label="Buscar comando"
        placeholder="Buscar projeto, seção ou ação"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setActive(0); }}
        onKeyDown={onInputKey}
        className="w-full border-b border-muted/30 bg-transparent px-4 py-3.5 text-[17px] outline-none placeholder:text-muted"
      />
      <ul id="palette-list" role="listbox" aria-label="Comandos" className="max-h-[50vh] overflow-y-auto p-2">
        {results.length === 0 && <li className="px-3 py-2 text-muted">Nada encontrado. Tente "projeto", "tema" ou "e-mail".</li>}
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
            <span className="font-mono text-[11px] opacity-70">{c.group}</span>
          </li>
        ))}
      </ul>
      <p role="status" aria-live="polite" className="select-all px-4 pb-3 font-mono text-[13px] text-signal empty:hidden">{notice ?? ""}</p>
    </dialog>
  );
}
