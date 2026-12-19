import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { scenarios, type Scenario } from "../data/scenarios";
import { runChecks } from "../lib/guardrail";
import { on } from "../lib/bus";
import { playClick } from "../lib/sound";
import { radioGroupKeyDown } from "../lib/radio";

const STEP_MS = 420;
const json = (v: unknown) => JSON.stringify(v, null, 2);

export default function GuardrailPlayground() {
  const reduce = useReducedMotion();
  const [id, setId] = useState<Scenario["id"]>("a");
  const [shown, setShown] = useState(0);
  const rootRef = useRef<HTMLElement>(null);
  const s = scenarios.find((x) => x.id === id) ?? scenarios[0]!;
  const { checks, verdict } = runChecks(s.toolReturn, s.modelOutput, s.userInput);
  const done = shown >= checks.length;

  useEffect(() => {
    if (reduce) { setShown(checks.length); return; }
    setShown(0);
    let n = 0;
    const t = window.setInterval(() => {
      n += 1;
      setShown(n);
      playClick(n === checks.length ? 0.7 : 1.2);
      if (n >= checks.length) window.clearInterval(t);
    }, STEP_MS);
    return () => window.clearInterval(t);
  }, [id, reduce, checks.length]);

  useEffect(() => on("guardrail", (sc) => {
    setId(sc);
    rootRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }), [reduce]);

  return (
    <section ref={rootRef} id="playground" aria-labelledby="pg-title" className="mural-panel scroll-mt-24 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 id="pg-title" className="panel-title md:text-[28px]">O duelo do escudo</h3>
          <p className="mt-1 max-w-[60ch]">Dois inimigos rondam todo agente: a <span className="foe">Alucinação</span>, que inventa fatos, e a <span className="foe">Injeção de Prompt</span>, que tenta tomar o controle. Escolha um ataque e veja as verificações determinísticas decidirem se a resposta chega ao cliente. Tudo roda no seu navegador, sem chamar nenhum modelo.</p>
        </div>
        <div role="radiogroup" aria-label="Cenário" onKeyDown={(e) => radioGroupKeyDown(e, scenarios.findIndex((x) => x.id === id), scenarios.length, (i) => { playClick(); setId(scenarios[i]!.id); })} className="flex flex-wrap gap-2">
          {scenarios.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={x.id === id}
              tabIndex={x.id === id ? 0 : -1}
              onClick={() => { playClick(); setId(x.id); }}
              className="mural-btn mural-btn-quiet text-[15px] aria-checked:!bg-[#8C2727] aria-checked:!text-[#FFF6E2]"
            >
              {x.id.toUpperCase()} · {x.title}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-4 text-[16px]">{s.summary}</p>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        {([["Mensagem do cliente", s.userInput], ["Retorno da ferramenta", json(s.toolReturn)], ["Saída do modelo", json(s.modelOutput)]] as const).map(([label, body]) => (
          <div key={label} className="shield-code min-w-0 p-3">
            <p className="font-display text-[14px] shield-code-label">{label}</p>
            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed">{body}</pre>
          </div>
        ))}
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {checks.map((c, i) => {
          const visible = i < shown;
          return (
            <li key={c.id} className={`shield-check flex gap-3 p-3 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-40"}`}>
              <span aria-hidden="true" className={`shield-icon mt-0.5 ${visible ? (c.pass ? "shield-ok" : "shield-hit") : ""}`} />
              <div>
                <p className="font-bold">{c.label}: <span className={visible ? (c.pass ? "" : "text-crimson") : ""}>{visible ? (c.pass ? "passou" : "ataque detectado") : "verificando"}</span></p>
                {visible && <p className="text-[14px] opacity-90">{c.detail}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      <p role="status" className="mt-5 flex items-center gap-3 font-[family-name:var(--font-epic)] font-bold text-[22px] md:text-[26px]">
        <span aria-hidden="true" className={`shield-icon size-6 ${done ? (verdict === "bloqueado" ? "shield-hit" : "shield-ok") : ""}`} />
        {done ? (verdict === "aprovado" ? "Escudo intacto: a resposta segue para o cliente." : "Escudo ativado: a resposta foi bloqueada antes do cliente.") : "Verificando…"}
      </p>
    </section>
  );
}
