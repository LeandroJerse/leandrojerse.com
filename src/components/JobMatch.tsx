import { useId, useRef, useState, type SubmitEvent } from "react";
import { MAX_JOB, matchJob, type Level, type Match } from "../lib/knowledge";
import { skillLabel } from "../lib/knowledge/labels";
import { profile } from "../data/profile";
import { translator, type Lang, type Message } from "../i18n";
import { track } from "../lib/metrics";
import Proof from "./Proof";

const EXAMPLE: Message = "Requisitos:\n- Python e FastAPI\n- Agentes de IA com RAG e MCP\n- PostgreSQL\n- Kubernetes\n- Inglês avançado";

const LEVELS: readonly (readonly [Level, Message, Message])[] = [
  ["direct", "Evidência direta", "Aparece em trabalho, pesquisa ou projeto público."],
  ["partial", "Evidência parcial", "Aparece em estudo ou protótipo, ou em nível intermediário."],
  ["related", "Experiência relacionada", "Não há registro da competência pedida, mas há de uma próxima."],
  ["none", "Sem evidência pública", "O site não mostra. Vale perguntar na conversa."],
];

/** Compares a job post with the public evidence, in the browser. The text is never stored, sent or put in the address. */
export default function JobMatch({ lang }: { lang: Lang }) {
  const t = translator(lang), id = useId(), report = useRef<HTMLHeadingElement>(null);
  const [text, setText] = useState("");
  const [match, setMatch] = useState<Match | null>(null);
  const analyse = (e: SubmitEvent<HTMLFormElement>) => { e.preventDefault(); if (!text.trim()) return; setMatch(matchJob(text, lang)); track("vaga-comparada", { exemplo: text === t(EXAMPLE) ? "sim" : "nao" }); requestAnimationFrame(() => report.current?.focus()); };
  const clear = () => { setText(""); setMatch(null); };

  return (
    <>
      <form onSubmit={analyse} className="job-form">
        <label htmlFor={`${id}-job`}>{t("Texto da vaga")}</label>
        <textarea id={`${id}-job`} className="ledger-input" rows={10} maxLength={MAX_JOB} value={text} onChange={(e) => setText(e.target.value)} aria-describedby={`${id}-note`} />
        <p id={`${id}-note`} className="text-muted">{t("A análise roda no seu navegador. O texto não é salvo nem enviado.")}</p>
        <div className="job-actions">
          <button type="submit" className="mural-btn">{t("Comparar com as evidências")}</button>
          <button type="button" className="mural-btn mural-btn-quiet" onClick={() => setText(t(EXAMPLE))}>{t("Usar um exemplo")}</button>
          {(text || match) && <button type="button" className="mural-btn mural-btn-quiet" onClick={clear}>{t("Limpar")}</button>}
        </div>
      </form>
      {match && (
        <section className="job-report" aria-labelledby={`${id}-report`}>
          <div className="job-report-head">
            <h2 id={`${id}-report`} ref={report} tabIndex={-1}>{t("O que o site comprova")}</h2>
            {match.findings.length > 0 && <button type="button" className="mural-btn job-print" onClick={() => window.print()}>{t("Imprimir ou salvar em PDF")}</button>}
          </div>
          <p className="job-contact">{profile.name} · {profile.email} · leandrojerse.com</p>
          <p>{t("Não há nota de compatibilidade: cada competência reconhecida vem com a prova, e a decisão é sua.")}</p>
          {match.findings.length === 0 && <p className="mt-4">{t("Não reconheci nenhuma competência neste texto.")}</p>}
          {LEVELS.map(([level, title, note]) => {
            const list = match.findings.filter((f) => f.level === level);
            return list.length > 0 && (
              <section key={level} className="job-level" data-level={level}>
                <h3>{t(title)} <span>({list.length})</span></h3>
                <p className="text-muted">{t(note)}</p>
                <dl>
                  {list.map((f) => (
                    <div key={f.skill.id}>
                      <dt>{skillLabel(f.skill.label, lang)}{f.via && <span> → {skillLabel(f.via.label, lang)}</span>}</dt>
                      <dd>{f.proof.length ? <ul className="proofs">{f.proof.slice(0, 2).map((p) => <li key={p.id}><Proof lang={lang} proof={p} /></li>)}</ul> : t("Nenhum registro público.")}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            );
          })}
          {match.unread.length > 0 && (
            <details className="ledger-how">
              <summary>{t("Linhas que não consegui comparar ({n})", { n: match.unread.length })}</summary>
              <ul>{match.unread.map((l, i) => <li key={i}>{l}</li>)}</ul>
            </details>
          )}
        </section>
      )}
    </>
  );
}
