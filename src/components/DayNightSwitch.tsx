import { useEffect, useState } from "react";
import { THEME_EVENT, applyTheme, currentTheme, type Theme } from "../lib/theme";
import { playBlip } from "../lib/sound";

const OPTIONS: [Theme, string, string][] = [["day", "Dia", "☀"], ["night", "Noite", "☾"]];

/** Two-position Day/Night switch for the HUD. */
export default function DayNightSwitch() {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    setTheme(currentTheme());
    const h = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
    addEventListener(THEME_EVENT, h);
    return () => removeEventListener(THEME_EVENT, h);
  }, []);
  return (
    <div role="group" aria-label="Tema" className="hud-switch">
      {OPTIONS.map(([t, label, glyph]) => (
        <button
          key={t}
          type="button"
          aria-pressed={theme === null ? undefined : theme === t}
          onClick={() => { playBlip(); applyTheme(t); }}
          className="hud-switch-opt"
        >
          <span aria-hidden="true">{glyph}</span> {label}
        </button>
      ))}
    </div>
  );
}
