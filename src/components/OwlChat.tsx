import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { MAX_QUESTION, ask, evidence, strengths, type Answer, type Finding } from "../lib/knowledge";
import { HINTS } from "../lib/knowledge/hints";
import { skillLabel } from "../lib/knowledge/labels";
import { languages } from "../data/experience";
import { profile } from "../data/profile";
import { localize, path, translator, type Lang, type Message, type Translate } from "../i18n";
import { content } from "../i18n/content";
import { track } from "../lib/metrics";
import Proof from "./Proof";

type Pose = "repouso" | "evidencia" | "consulta" | "duvida";

/** The owl's pose is the real state of the answer, never decoration. */
function poseOf(a: Answer): Pose {
  if (["greeting", "thanks", "owl"].includes(a.topic)) return "repouso";
  if (a.topic === "none" || a.topic === "private" || (a.findings.length > 0 && a.findings.every((f) => f.level === "none"))) return "duvida";
  return a.findings.length === 0 || a.findings.some((f) => f.level === "direct") ? "evidencia" : "consulta";
}

function aboutSkill(f: Finding, lang: Lang, t: Translate): string {
  const skill = skillLabel(f.skill.label, lang);
  if (f.level === "direct") return t("Sim. {skill} aparece em trabalho ou projeto público.", { skill });
  if (f.level === "partial") return t("Em parte. {skill} aparece só em estudo ou protótipo; não há registro público de uso profissional.", { skill });
  if (f.level === "related") return t("Não há evidência pública de {skill}. O mais próximo é {via}.", { skill, via: skillLabel(f.via!.label, lang) });
  return t("Não encontrei evidência pública de {skill}. Isso não prova que falte a experiência, só que o site não a mostra.", { skill });
}

/** Several skills at once: those with direct proof share a sentence, the others are explained one by one. */
function aboutSkills(list: readonly Finding[], lang: Lang, t: Translate): string[] {
  const direct = list.filter((f) => f.level === "direct");
  if (direct.length < 2) return list.map((f) => aboutSkill(f, lang, t));
  return [t("Sim. Há prova direta de {list}.", { list: direct.map((f) => skillLabel(f.skill.label, lang)).join(", ") }), ...list.filter((f) => f.level !== "direct").map((f) => aboutSkill(f, lang, t))];
}

const SAID: Record<Exclude<Answer["topic"], "skill" | "search">, Message> = {
  greeting: "Olá! Sou a versão em IA do Leandro, em forma de coruja. Pergunte o que quiser sobre meus projetos, minha experiência ou meu jeito de trabalhar.",
  thanks: "Por nada! Se quiser, pergunte outra coisa.",
  owl: "Sou a versão em IA do Leandro, em forma de coruja. Um modelo de linguagem responde com base nos registros públicos do site; quando ele não está disponível, sigo regras escritas em código.",
  who: "Leandro Jersé é AI Engineer na Finza com graduação em Ciência da Computação pela UFU. Constrói agentes de IA que rodam em produção, com custo e qualidade medidos, e pesquisou visão computacional no TCC.",
  location: "Leandro mora em Uberlândia, Minas Gerais, Brasil.",
  private: "Isso não está nos registros públicos. O melhor é perguntar direto a Leandro.",
  availability: "Leandro está aberto a conversas sobre agentes em produção, RAG, avaliação de LLMs e pesquisa aplicada. O formato de trabalho e a data de início não estão no site: vale perguntar direto.",
  projects: "Estes são os projetos em destaque. Pergunte pelo nome de um deles para saber mais.",
  skills: "As competências com prova direta incluem {list}. Pergunte por qualquer outra e eu digo o que o site comprova.",
  years: "O trabalho registrado com IA começa em ago/2025, como estagiário na Finza, e segue como AI Engineer desde ago/2026.",
  awards: "Os reconhecimentos registrados vêm de hackathons.",
  why: "Prefiro mostrar resultados medidos a elogiar. Estes são os três principais.",
  site: "Você está dentro de um jogo feito por Leandro.",
  resume: "O currículo em PDF está aqui embaixo.",
  contact: "O caminho mais direto é o e-mail: {email}. Também há o LinkedIn e o GitHub.",
  languages: "Idiomas declarados: {list}.",
  education: "A graduação em Ciência da Computação na UFU foi concluída em dez/2026. O site não registra pós-graduação.",
  work: "Hoje Leandro é AI Engineer na equipe de IA e Automações da Finza, que atende Finza e Blips.",
  cost: "O custo mensal de um agente caiu 90%, de cerca de US$ 9.000 para US$ 900, com ajustes na janela de contexto e nos fallbacks.",
  none: "Não encontrei registro público sobre isso, e prefiro admitir a inventar. Tente perguntar sobre projetos, experiência ou uma tecnologia.",
};

function Reply({ answer: a, lang }: { answer: Answer; lang: Lang }) {
  const t = translator(lang);
  const list = a.topic === "skills" ? strengths(lang).map((s) => skillLabel(s.label, lang)).join(", ") : localize(content, lang, languages).join(", ");
  // a question about one thing is answered with its own record; the rest are sources
  const lead = a.topic === "search" ? a.proof[0] : undefined;
  const proofs = [...new Map([...a.findings.flatMap((f) => f.proof.slice(0, a.findings.length > 1 ? 1 : 2)), ...a.proof].map((p) => [p.id, p])).values()];
  return (
    <div className="owl-said">
      <span className="owl" data-pose={poseOf(a)} aria-hidden="true" />
      <div className="owl-words">
        <span className="sr-only">{t("Coruja:")}</span>
        {a.topic === "skill" ? aboutSkills(a.findings, lang, t).map((line) => <p key={line}>{line}</p>)
          : a.topic === "search" ? <p>{lead!.text}</p>
          : <p>{t(SAID[a.topic], { list, email: profile.email })}</p>}
        {a.next === "resume" && <p><a className="pixel-btn" href={path(lang, profile.links.cv)} download>{t("Baixar currículo")}</a></p>}
        {(a.next === "contact") && <p><a className="inv-link" href={`mailto:${profile.email}`}>{t("Escrever para Leandro")}</a> · <a className="inv-link" href={profile.links.linkedin} target="_blank" rel="noopener">LinkedIn</a> · <a className="inv-link" href={profile.links.github} target="_blank" rel="noopener">GitHub</a></p>}
        {proofs.length > 0 && a.topic !== "contact" && a.topic !== "availability" && a.topic !== "languages" && (
          <ul className="proofs" aria-label={t("Fontes")}>{proofs.map((p) => <li key={p.id}><Proof lang={lang} proof={p === lead ? { ...p, text: "" } : p} /></li>)}</ul>
        )}
      </div>
    </div>
  );
}

/** The model's answer: its words, and the records it leaned on. */
function AiReply({ reply, lang }: { reply: AiAnswer; lang: Lang }) {
  const t = translator(lang), all = evidence(lang);
  const proofs = reply.sources.flatMap((id) => all.find((e) => e.id === id) ?? []);
  return (
    <div className="owl-said">
      <span className="owl" data-pose={proofs.length ? "evidencia" : "repouso"} aria-hidden="true" />
      <div className="owl-words">
        <span className="sr-only">{t("Coruja:")}</span>
        <p>{reply.text}</p>
        {proofs.length > 0 && (
          <details className="owl-sources">
            <summary>{t("Fontes")} ({proofs.length})</summary>
            <ul className="proofs">{proofs.map((p) => <li key={p.id}><Proof lang={lang} proof={p} /></li>)}</ul>
          </details>
        )}
      </div>
    </div>
  );
}

interface AiAnswer { text: string; sources: string[] }
interface Said { q: string; ai?: AiAnswer; rules?: Answer; limited?: boolean }

async function askModel(question: string, lang: Lang, turns: readonly Said[]): Promise<AiAnswer | "limit" | null> {
  try {
    const history = turns.flatMap((s) => (s.ai ? [{ q: s.q, a: s.ai.text }] : [])).slice(-4);
    const res = await fetch("/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, lang, history }), signal: timeout(15_000) });
    if (res.status === 429) return "limit";
    if (!res.ok) return null;
    const r = (await res.json()) as Partial<AiAnswer>;
    return typeof r.text === "string" && Array.isArray(r.sources) ? { text: r.text, sources: r.sources } : null;
  } catch { return null; }
}
/** AbortSignal.timeout is missing in older iPhones. */
function timeout(ms: number): AbortSignal { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; }

/** A conversation with Leandro's AI version. When the model cannot answer, the rules do, in the browser. */
export default function OwlChat({ lang }: { lang: Lang }) {
  const t = translator(lang), log = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [turns, setTurns] = useState<Said[]>([]);
  const [waiting, setWaiting] = useState(false);
  const say = async (q: string, hint?: Message) => {
    const clean = q.trim();
    if (!clean || waiting) return;
    setText(""); setWaiting(true);
    setTurns((all) => [...all, { q: clean }].slice(-30));
    const ai = await askModel(clean, lang, turns);
    setTurns((all) => [...all.slice(0, -1), ai && ai !== "limit" ? { q: clean, ai } : { q: clean, rules: ask(clean, lang), limited: ai === "limit" }]);
    setWaiting(false);
    track("coruja-pergunta", { resposta: ai === "limit" ? "limite" : ai ? "ia" : "regras", sugestao: hint ?? "digitada" });
  };
  // show the new question at the top of the view, so long answers are read from the start
  useEffect(() => { const box = log.current, last = box?.querySelector<HTMLElement>(".owl-turn:last-child"); if (box && last && turns.length) box.scrollTop = last.offsetTop - box.offsetTop - 8; }, [turns]);

  return (
    <section className="owl-chat" aria-label={t("Conversa com a coruja")}>
      <div ref={log} className="owl-log" role="log" tabIndex={0} aria-label={t("Conversa com a coruja")}>
        <Reply lang={lang} answer={{ topic: "greeting", findings: [], proof: [] }} />
        {turns.map(({ q, ai, rules, limited }, i) => (
          <div key={i} className="owl-turn flex flex-col gap-4">
            <p className="owl-asked"><span className="sr-only">{t("Você:")} </span>{q}</p>
            {ai ? <AiReply lang={lang} reply={ai} />
              : rules ? <div><Reply lang={lang} answer={rules} /><p className="owl-note">{t(limited ? "O limite de perguntas à IA foi atingido por enquanto; esta resposta veio das regras do site." : "A IA não respondeu agora; esta resposta veio das regras do site.")}</p></div>
              : <div className="owl-said"><span className="owl" data-pose="consulta" aria-hidden="true" /><p className="owl-words">{t("Consultando os registros…")}</p></div>}
          </div>
        ))}
      </div>
      <div className="owl-hints" role="group" aria-label={t("Perguntas de exemplo")}>
        {HINTS.map((h) => <button key={h} type="button" disabled={waiting} onClick={() => void say(t(h), h)}>{t(h)}</button>)}
      </div>
      <form className="owl-form" onSubmit={(e: SubmitEvent<HTMLFormElement>) => { e.preventDefault(); void say(text); }}>
        <input type="text" enterKeyHint="send" autoComplete="off" maxLength={MAX_QUESTION} aria-label={t("Sua pergunta")} placeholder={t("Escreva sua pergunta")} value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="pixel-btn" disabled={waiting}>{t("Perguntar")}</button>
        <p className="owl-notice">{t("Respostas por IA, que pode errar. A pergunta vai para um modelo de linguagem e este site não a guarda.")}</p>
      </form>
    </section>
  );
}
