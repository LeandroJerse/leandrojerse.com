import { useEffect, useState } from "react";
import { isSoundEnabled, playChest, setSoundEnabled } from "../lib/sound";
import { emit, on } from "../lib/bus";

/** Opt-in 8-bit sound. Off by default; nothing plays before the visitor turns it on. */
export default function SoundToggle() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    setEnabled(isSoundEnabled());
    return on("sound", (v) => { setSoundEnabled(v); setEnabled(v); if (v) playChest(); });
  }, []);
  return (
    <button
      type="button"
      aria-pressed={enabled}
      onClick={() => emit("sound", !enabled)}
      className="hud-btn"
      title="Som 8-bit (desligado por padrão)"
    >
      <span aria-hidden="true">♪</span> Som {enabled ? "ligado" : "desligado"}
    </button>
  );
}
