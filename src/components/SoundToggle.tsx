import { useEffect, useState } from "react";
import { isSoundEnabled, playChest, setSoundEnabled } from "../lib/sound";
import { emit, on } from "../lib/bus";
import { translator, type Lang } from "../i18n";

/** Opt-in 8-bit sound. Off by default; nothing plays before the visitor turns it on. */
export default function SoundToggle({ lang }: { lang: Lang }) {
  const t = translator(lang);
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
      title={t("Som 8-bit (desligado por padrão)")}
    >
      <span aria-hidden="true">♪</span> {t(enabled ? "Som ligado" : "Som desligado")}
    </button>
  );
}
