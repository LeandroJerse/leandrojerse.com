import { useEffect, useState } from "react";
import { applyTheme, currentTheme, THEME_EVENT, type Theme } from "../lib/theme";

const LABELS: Record<Theme, string> = { lab: "Escuro", editorial: "Claro", crt: "Terminal" };

export default function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>("lab");

  useEffect(() => {
    setTheme(currentTheme());
    const onChange = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
    window.addEventListener(THEME_EVENT, onChange);
    return () => window.removeEventListener(THEME_EVENT, onChange);
  }, []);

  return (
    <div role="group" aria-label="Tema" className="flex rounded-[var(--radius-control)] border border-muted/40 p-0.5 font-mono text-[12px]">
      {(Object.keys(LABELS) as Theme[]).map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={theme === t}
          onClick={() => applyTheme(t)}
          className="rounded-[3px] px-2 py-1 text-muted transition-colors hover:text-ink aria-pressed:bg-signal aria-pressed:text-bg"
        >
          {LABELS[t]}
        </button>
      ))}
    </div>
  );
}
