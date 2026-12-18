import { useEffect, useState } from "react";
import { LazyMotion, domAnimation, m } from "motion/react";
import { applyTheme, currentTheme, THEME_EVENT, type Theme } from "../lib/theme";
import { playClick } from "../lib/sound";

const LABELS: Record<Theme, string> = { lab: "Escuro", editorial: "Claro", crt: "Terminal" };

/** Three-position physical switch: spring-driven slider + one LED per position. */
export default function ThemeSwitcher({ id = "theme" }: { id?: string }) {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(currentTheme());
    const onChange = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
    window.addEventListener(THEME_EVENT, onChange);
    return () => window.removeEventListener(THEME_EVENT, onChange);
  }, []);

  return (
    <LazyMotion features={domAnimation} strict>
      <div role="group" aria-label="Tema" className="relative flex rounded-[var(--radius-control)] border border-muted/40 bg-bg p-0.5 font-mono text-[12px]">
        {(Object.keys(LABELS) as Theme[]).map((t) => {
          const active = theme === t;
          return (
            <button
              key={t}
              type="button"
              aria-pressed={theme ? active : undefined}
              onClick={() => { playClick(1.1); applyTheme(t); }}
              className="relative flex items-center gap-1.5 rounded-[3px] px-2 py-1 transition-colors active:translate-y-px aria-pressed:text-bg"
            >
              {active && (
                <m.span
                  layoutId={`${id}-thumb`}
                  className="absolute inset-0 rounded-[3px] bg-signal"
                  transition={{ type: "spring", stiffness: 520, damping: 30 }}
                />
              )}
              <span aria-hidden="true" className={`led relative ${active ? "led-on-ink" : ""}`} />
              <span className={`relative ${active ? "font-bold text-bg" : "text-muted"}`}>{LABELS[t]}</span>
            </button>
          );
        })}
      </div>
    </LazyMotion>
  );
}
