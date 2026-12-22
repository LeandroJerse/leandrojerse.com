import { useId, useState, type SubmitEvent } from "react";
import { MAX_QUESTION, ask, evidence, type Answer, type Finding } from "../lib/knowledge";
import { skillLabel } from "../lib/knowledge/labels";
import { path, translator, type Lang, type Message } from "../i18n";
import Proof from "./Proof";

const SUGGESTIONS: Message[] = ["Tem experiência com RAG?", "Como o custo do agente caiu?", "Qual a experiência com Rust?", "O que foi o TCC?", "Leandro fala inglês?", "Já usou Kubernetes?"];
const SPOKEN = new Set(["portuguese", "spanish", "english"]);
type Pose = "repouso" | "evidencia" | "consulta" | "duvida";

/** The owl's pose is the real state of the answer, never decoration. */
function poseOf(a: Answer | null): Pose {
  if (!a) return "repouso";
  if (a.topic === "none" || (a.findings.length > 0 && a.findings.every((f) => f.level === "none"))) return "duvida";
  return a.findings.length === 0 || a.findings.some((f) => f.level === "direct") ? "evidencia" : "consulta";
}

export default function Archivist({ lang }: { lang: Lang }) {
  const t = translator(lang), id = useId();
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState<{ q: string; a: Answer } | null>(null);
  const answer = asked?.a ?? null;

  const submit = (q: string) => { const clean = q.trim(); if (clean) setAsked({ q: clean, a: ask(clean, lang) }); };
  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => { e.preventDefault(); submit(question); };

  const about = (f: Finding): string => {
    const skill = skillLabel(f.skill.label, lang);
    if (SPOKEN.has(f.skill.id)) return t("O nível declarado está na evidência.");
    if (f.level === "direct") return t("Sim. {skill} aparece em trabalho ou projeto público.", { skill });
    if (f.level === "partial") return t("Em parte. {skill} aparece só em estudo ou protótipo; não há registro público de uso profissional.", { skill });
    if (f.level === "related") return t("Não há evidência pública de {skill}. O mais próximo é {via}.", { skill, via: skillLabel(f.via!.label, lang) });
    return t("Não encontrei evidência pública de {skill}. Isso não prova que falte a experiência, só que o site não a mostra.", { skill });
  };
  const general: Record<Exclude<Answer["topic"], "skill">, Message> = {
    contact: "O caminho mais direto é o e-mail ou o LinkedIn.", languages: "Estes são os idiomas declarados no currículo.", education: "Esta é a formação registrada.",
    work: "Este é o trabalho registrado, do mais recente ao mais antigo.", cost: "O custo caiu no agente de cobrança, medido em produção.",
    search: "Encontrei estes registros com as palavras da pergunta.", none: "Não encontrei evidência pública sobre isso. Prefiro admitir a inventar.",
  };
  const route: Message = answer?.topic === "skill" ? "A pergunta cita uma competência da lista; o nível vem das evidências ligadas a ela." : answer?.topic === "search" ? "Nenhuma regra serviu; procurei as palavras da pergunta nos registros." : answer?.topic === "none" ? "Nenhuma regra serviu e a busca por palavras não achou registro suficiente." : "A pergunta caiu em um assunto conhecido, com evidências fixas.";
  const proofs = answer ? (answer.topic === "skill" ? answer.findings.flatMap((f) => f.proof.slice(0, 4)) : answer.proof) : [];
  const unique = [...new Map(proofs.map((p) => [p.id, p])).values()];

  return (
    <div className="ledger">
      <section className="ledger-page" aria-labelledby={`${id}-ask`}>
        <div className="ledger-owl"><span className="owl" data-pose={poseOf(answer)} aria-hidden="true" />
          <div>
            <h2 id={`${id}-ask`}>{t("Faça uma pergunta")}</h2>
            <p className="text-muted">{t("Sem modelo de IA: a resposta é montada no seu navegador, a partir dos registros do site. A pergunta não é enviada.")}</p>
          </div>
        </div>
        <form onSubmit={onSubmit} className="ledger-form">
          <label htmlFor={`${id}-q`}>{t("Sua pergunta")}</label>
          <input id={`${id}-q`} type="text" className="ledger-input" maxLength={MAX_QUESTION} autoComplete="off" value={question} onChange={(e) => setQuestion(e.target.value)} />
          <button type="submit" className="mural-btn">{t("Perguntar")}</button>
        </form>
        <ul className="ledger-hints" aria-label={t("Perguntas de exemplo")}>
          {SUGGESTIONS.map((s) => <li key={s}><button type="button" className="inv-tag" onClick={() => { setQuestion(t(s)); submit(t(s)); }}>{t(s)}</button></li>)}
        </ul>
        <div role="status" className="ledger-answer">
          {asked && answer && <>
            <p className="ledger-asked">{asked.q}</p>
            {answer.topic === "skill" ? answer.findings.map((f) => <p key={f.skill.id}><strong>{skillLabel(f.skill.label, lang)}.</strong> {about(f)}</p>) : <p>{t(general[answer.topic])}</p>}
            {answer.next && <p><a className="inv-link" href={answer.next}>{t("Perguntar direto ao Leandro")}</a></p>}
          </>}
        </div>
      </section>
      <section className="ledger-page" aria-labelledby={`${id}-proof`}>
        <h2 id={`${id}-proof`}>{t("Evidências")}</h2>
        {unique.length ? <ul className="proofs">{unique.map((p) => <li key={p.id}><Proof lang={lang} proof={p} /></li>)}</ul>
          : <p className="mt-3 text-muted">{t(answer ? "Página em branco: nada público para mostrar." : "As fontes de cada resposta aparecem nesta página.")}</p>}
        <details className="ledger-how">
          <summary>{t("Ver como funciona")}</summary>
          <ol>
            <li>{t("A pergunta perde acentos e maiúsculas e é comparada com regras nas três línguas.")}</li>
            <li>{answer ? t(route) : t("Se cita uma competência, o nível vem das evidências; senão, valem os assuntos conhecidos e a busca por palavras.")}</li>
            <li>{t("Só entram os {n} registros públicos do site e os repositórios de estudo. Sem registro, a resposta é que não há evidência.", { n: evidence(lang).length })}</li>
          </ol>
          <p>{t("Os mesmos dados, para programas:")} <a className="inv-link" href={path(lang, "/api/evidence.json")}>evidence.json</a>, <a className="inv-link" href={path(lang, "/api/skills.json")}>skills.json</a>, <a className="inv-link" href={path(lang, "/resume.json")}>resume.json</a>, <a className="inv-link" href={path(lang, "/llms-full.txt")}>llms-full.txt</a></p>
        </details>
      </section>
    </div>
  );
}
