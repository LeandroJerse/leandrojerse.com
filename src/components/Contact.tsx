import { useState } from "react";
import { copyText } from "../lib/clipboard";
import { playClick } from "../lib/sound";

interface Props { email: string; linkedin: string; github: string; cv: string }

export default function Contact({ email, linkedin, github, cv }: Props) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="contact">
      <a className="contact-mail" href={`mailto:${email}`}>{email}</a>
      <div className="contact-actions">
        <button type="button" className="pixel-btn" onClick={async () => { playClick(1.3); const r = await copyText(email); setMsg(r === "copied" ? "E-mail copiado." : `Copie: ${email}`); }}>Copiar e-mail</button>
        <a className="pixel-btn pixel-btn-quiet" href={cv} download>Baixar currículo</a>
      </div>
      <p className="contact-links">
        <a href={linkedin} target="_blank" rel="noopener">LinkedIn</a>
        <a href={github} target="_blank" rel="noopener">GitHub</a>
      </p>
      <p role="status" aria-live="polite" className="contact-status">{msg ?? ""}</p>
    </div>
  );
}
