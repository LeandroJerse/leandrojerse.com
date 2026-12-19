import { useState } from "react";
import { copyText } from "../lib/clipboard";
import { playClick } from "../lib/sound";

interface Props { email: string; linkedin: string; github: string; cv: string }

export default function Contact({ email, linkedin, github, cv }: Props) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={async () => { playClick(1.3); const r = await copyText(email); setMsg(r === "copied" ? "E-mail copiado." : `Copie: ${email}`); }}
        className="rounded-[var(--radius-control)] bg-signal px-4 py-2.5 font-bold text-bg active:translate-y-px"
      >
        Copiar e-mail
      </button>
      <a href={`mailto:${email}`} className="rounded-[var(--radius-control)] border border-ink/50 px-4 py-2.5 active:translate-y-px">Mandar e-mail</a>
      <a href={linkedin} target="_blank" rel="noopener" className="rounded-[var(--radius-control)] border border-ink/50 px-4 py-2.5">LinkedIn</a>
      <a href={github} target="_blank" rel="noopener" className="rounded-[var(--radius-control)] border border-ink/50 px-4 py-2.5">GitHub</a>
      <a href={cv} download className="rounded-[var(--radius-control)] border border-ink/50 px-4 py-2.5">Currículo</a>
      <p role="status" aria-live="polite" className="w-full select-all font-mono text-[13px] text-signal">{msg ?? ""}</p>
    </div>
  );
}
