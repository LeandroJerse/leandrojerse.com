import { useEffect, useRef, useState } from "react";
import { commandName, complete, runCommand, type Effect } from "../lib/terminal";
import { translator, type Lang } from "../i18n";
import { emit, on } from "../lib/bus";
import { applyTheme } from "../lib/theme";
import { playClick } from "../lib/sound";

interface Line { kind: "in" | "out"; text: string }

function apply(e: Effect, clear: () => void) {
  switch (e.type) {
    case "theme": applyTheme(e.theme); break;
    case "guardrail": emit("guardrail", e.scenario); break;
    case "open-project": emit("open-project", e.slug); break;
    case "sound": emit("sound", e.on); break;
    case "clear": clear(); break;
  }
}

export default function MiniTerminal({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const [lines, setLines] = useState<Line[]>(() => [{ kind: "out", text: t("leandro.py — terminal conectado à página. Digite help.") }]);
  const [value, setValue] = useState("");
  const history = useRef<string[]>([]);
  const cursor = useRef(-1);
  const input = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => { screen.current?.scrollTo({ top: screen.current.scrollHeight }); }, [lines]);
  useEffect(() => on("open-terminal", () => {
    root.current?.scrollIntoView({ block: "center" });
    input.current?.focus({ preventScroll: true });
  }), []);

  const submit = (cmd = value) => {
    setValue("");
    if (!cmd.trim()) return;
    history.current.unshift(cmd);
    cursor.current = -1;
    playClick(1.4);
    const r = runCommand(cmd, lang);
    let cleared = false;
    r.effects.forEach((e) => apply(e, () => { cleared = true; }));
    setLines((prev) => cleared ? [] : [...prev, { kind: "in", text: cmd }, ...r.lines.map((text) => ({ kind: "out" as const, text }))]);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { e.preventDefault(); submit(); }
    else if (e.key === "Tab") {
      const opts = complete(value, lang);
      if (opts.length === 1) {
        e.preventDefault();
        const only = opts[0]!;
        // A bare command gets a trailing space for its argument; a full "cmd arg" completion does not.
        setValue(only.includes(" ") ? only : `${only} `);
      }
      else if (opts.length > 1) { e.preventDefault(); setLines((p) => [...p, { kind: "out", text: opts.join("   ") }]); }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      cursor.current = Math.min(cursor.current + 1, history.current.length - 1);
      setValue(history.current[cursor.current] ?? value);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      cursor.current = Math.max(cursor.current - 1, -1);
      setValue(cursor.current === -1 ? "" : history.current[cursor.current] ?? "");
    }
  };

  return (
    <div ref={root} data-terminal className="terminal" onClick={() => input.current?.focus()}>
      <p className="terminal-head">leandro.py</p>
      <div ref={screen} className="terminal-screen" role="log" aria-live="polite" aria-label={t("Saída do terminal")}>
        {lines.map((l, i) => (
          <p key={i} className={`whitespace-pre-wrap break-words ${l.kind === "in" ? "terminal-in" : ""}`}>{l.kind === "in" ? `> ${l.text}` : l.text}</p>
        ))}
      </div>
      <div className="terminal-try">
        {["help", "whoami", commandName("projects", lang), "guardrail c"].map((c) => <button key={c} type="button" onClick={(e) => { e.stopPropagation(); submit(c); }}>{c}</button>)}
      </div>
      <label className="terminal-prompt">
        <span aria-hidden="true">&gt;</span>
        <span className="sr-only">{t("Comando")}</span>
        <input ref={input} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={onKey} autoComplete="off" autoCapitalize="off" spellCheck={false} className="w-full bg-transparent outline-none" placeholder={t("digite um comando")} />
      </label>
    </div>
  );
}
