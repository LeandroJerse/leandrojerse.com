import { useState } from "react";
import { copyText } from "../lib/clipboard";
import { track } from "../lib/metrics";
import { playClick } from "../lib/sound";
import { translator, type Lang } from "../i18n";

interface Props { lang: Lang; email: string; linkedin: string; github: string; cv: string }

export default function Contact({ lang, email, linkedin, github, cv }: Props) {
  const t = translator(lang);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="contact">
      <a className="contact-mail" href={`mailto:${email}`}>{email}</a>
      <div className="contact-actions">
        <button type="button" className="pixel-btn" onClick={async () => { playClick(1.3); track("contato", { canal: "email-copiado" }); const r = await copyText(email); setMsg(r === "copied" ? t("E-mail copiado.") : t("Copie: {email}", { email })); }}>{t("Copiar e-mail")}</button>
        <a className="pixel-btn pixel-btn-quiet" href={cv} download>{t("Baixar currículo")}</a>
      </div>
      <p className="contact-links">
        <a href={linkedin} target="_blank" rel="noopener">LinkedIn</a>
        <a href={github} target="_blank" rel="noopener">GitHub</a>
      </p>
      <p role="status" aria-live="polite" className="contact-status">{msg ?? ""}</p>
    </div>
  );
}
