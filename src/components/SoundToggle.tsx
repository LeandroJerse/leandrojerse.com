import { useEffect, useState } from "react";
import { isSoundEnabled, playClick, setSoundEnabled } from "../lib/sound";
import { emit, on } from "../lib/bus";

export default function SoundToggle() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    setEnabled(isSoundEnabled());
    return on("sound", (v) => { setSoundEnabled(v); setEnabled(v); if (v) playClick(); });
  }, []);
  return (
    <button
      type="button"
      aria-pressed={enabled}
      onClick={() => emit("sound", !enabled)}
      className="flex items-center gap-1.5 rounded-[var(--radius-control)] border border-muted/40 px-2.5 py-1 font-mono text-[12px] text-muted hover:text-ink active:translate-y-px aria-pressed:text-ink"
      title="Som tátil (desligado por padrão)"
    >
      <span aria-hidden="true" className={`led ${enabled ? "led-on" : ""}`} />
      Som
    </button>
  );
}
