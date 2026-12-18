import { useEffect, useRef, useState } from "react";
import { complete, runCommand, type Effect } from "../lib/terminal";
import { emit, on } from "../lib/bus";
import { applyTheme } from "../lib/theme";
import { playClick } from "../lib/sound";

interface Line { kind: "in" | "out"; text: string }
const GREETING: Line[] = [{ kind: "out", text: "leandro.py — terminal conectado à página. Digite help." }];

function apply(e: Effect, clear: () => void) {
  switch (e.type) {
    case "theme": applyTheme(e.theme); break;
    case "guardrail": emit("guardrail", e.scenario); break;
    case "open-project": emit("open-project", e.slug); break;
    case "sound": emit("sound", e.on); break;
    case "calibrate": emit("calibrate", undefined); break;
    case "clear": clear(); break;
  }
}

export default function MiniTerminal() {
  const [lines, setLines] = useState<Line[]>(GREETING);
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

  const submit = () => {
    const cmd = value;
    setValue("");
    if (!cmd.trim()) return;
    history.current.unshift(cmd);
    cursor.current = -1;
    playClick(1.4);
    const r = runCommand(cmd);
    let cleared = false;
    r.effects.forEach((e) => apply(e, () => { cleared = true; }));
    setLines((prev) => cleared ? [] : [...prev, { kind: "in", text: cmd }, ...r.lines.map((t) => ({ kind: "out" as const, text: t }))]);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { e.preventDefault(); submit(); }
    else if (e.key === "Tab") {
      const opts = complete(value);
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
    <div ref={root} data-terminal className="flex h-full min-h-[22rem] flex-col rounded-[var(--radius-block)] border border-muted/30 bg-bg font-mono text-[13px]" onClick={() => input.current?.focus()}>
      <div className="flex items-center gap-2 border-b border-muted/25 px-3 py-2 text-[12px] text-muted">
        <span aria-hidden="true" className="led led-on" /> leandro.py
        <span className="ml-auto">tente: guardrail c · tema terminal · abrir gaiapus</span>
      </div>
      <div ref={screen} className="flex-1 overflow-y-auto px-3 py-2" role="log" aria-live="polite" aria-label="Saída do terminal">
        {lines.map((l, i) => (
          <p key={i} className={`whitespace-pre-wrap break-words ${l.kind === "in" ? "text-signal" : ""}`}>{l.kind === "in" ? `> ${l.text}` : l.text}</p>
        ))}
      </div>
      <label className="flex items-center gap-2 border-t border-muted/25 px-3 py-2">
        <span className="text-signal" aria-hidden="true">&gt;</span>
        <span className="sr-only">Comando</span>
        <input ref={input} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={onKey} autoComplete="off" autoCapitalize="off" spellCheck={false} className="w-full bg-transparent outline-none placeholder:text-muted placeholder:opacity-100" placeholder="help" />
      </label>
    </div>
  );
}
