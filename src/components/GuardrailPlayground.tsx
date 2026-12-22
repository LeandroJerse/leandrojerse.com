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
    <section ref={rootRef} id="playground" aria-labelledby="pg-title" className="duel">
      <div className="duel-intro">
        <h3 id="pg-title" className="section-title">O duelo do escudo</h3>
        <p>Dois inimigos rondam todo agente: a <span className="foe">Alucinação</span>, que inventa fatos, e a <span className="foe">Injeção de Prompt</span>, que tenta tomar o controle. Escolha um cenário e veja as verificações determinísticas decidirem se a resposta chega ao cliente. Tudo roda no seu navegador, sem chamar nenhum modelo.</p>
      </div>
      <div className="mural-panel duel-board">
        <div role="radiogroup" aria-label="Cenário" onKeyDown={(e) => radioGroupKeyDown(e, scenarios.findIndex((x) => x.id === id), scenarios.length, (i) => { playClick(); setId(scenarios[i]!.id); })} className="tabs">
          {scenarios.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={x.id === id} tabIndex={x.id === id ? 0 : -1} onClick={() => { playClick(); setId(x.id); }}>{x.title}</button>
          ))}
        </div>
        <div className="duel-body">
          <div className="shield-code">
            <p className="duel-summary">{s.summary}</p>
            {([["Mensagem do cliente", s.userInput], ["Retorno da ferramenta", json(s.toolReturn)], ["Saída do modelo", json(s.modelOutput)]] as const).map(([label, body]) => (
              <div key={label}>
                <p className="shield-code-label">{label}</p>
                <pre>{body}</pre>
              </div>
            ))}
          </div>
          <div className="duel-checks">
            <ol>
              {checks.map((c, i) => {
                const visible = i < shown;
                return (
                  <li key={c.id} data-shown={visible ? "" : undefined}>
                    <span aria-hidden="true" className={`shield-icon ${visible ? (c.pass ? "shield-ok" : "shield-hit") : ""}`} />
                    <div>
                      <p><strong>{c.label}:</strong> <span className={visible && !c.pass ? "font-bold text-crimson" : ""}>{visible ? (c.pass ? "passou" : "ataque detectado") : "verificando"}</span></p>
                      <p className="duel-detail">{visible ? c.detail : "\u00a0"}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p role="status" className="duel-verdict" data-verdict={done ? verdict : undefined}>
              {done ? (verdict === "aprovado" ? "Escudo intacto: a resposta segue para o cliente." : "Escudo ativado: a resposta foi bloqueada antes do cliente.") : "Verificando…"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
