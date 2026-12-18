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
    <section ref={rootRef} id="playground" aria-labelledby="pg-title" className="scroll-mt-20 rounded-[var(--radius-block)] bg-surface p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="pg-title" className="text-[27px] md:text-[33px]">Guardrail em ação</h2>
          <p className="mt-1 max-w-[60ch] text-muted">Simulação no seu navegador, sem chamar nenhum modelo. Escolha um cenário e veja as verificações determinísticas decidirem se a resposta pode chegar ao cliente.</p>
        </div>
        <div role="radiogroup" aria-label="Cenário" onKeyDown={(e) => radioGroupKeyDown(e, scenarios.findIndex((x) => x.id === id), scenarios.length, (i) => { playClick(); setId(scenarios[i]!.id); })} className="flex gap-1 rounded-[var(--radius-control)] border border-muted/40 p-0.5 font-mono text-[12px]">
          {scenarios.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={x.id === id}
              tabIndex={x.id === id ? 0 : -1}
              onClick={() => { playClick(); setId(x.id); }}
              className="rounded-[3px] px-2.5 py-1.5 active:translate-y-px aria-checked:bg-signal aria-checked:font-bold aria-checked:text-bg"
            >
              {x.id.toUpperCase()} · {x.title}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-4 text-[15px]">{s.summary}</p>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        {([["Mensagem do cliente", s.userInput], ["Retorno da ferramenta", json(s.toolReturn)], ["Saída do modelo", json(s.modelOutput)]] as const).map(([label, body]) => (
          <div key={label} className="min-w-0 rounded-[4px] bg-bg p-3">
            <p className="font-mono text-[12px] text-muted">{label}</p>
            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed">{body}</pre>
          </div>
        ))}
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {checks.map((c, i) => {
          const visible = i < shown;
          return (
            <li key={c.id} className={`flex gap-3 rounded-[4px] border border-muted/25 p-3 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-25"}`}>
              <span aria-hidden="true" className={`led mt-1.5 ${visible && !c.pass ? "led-on" : ""}`} />
              <div>
                <p className="font-bold">{c.label}: <span className={visible ? (c.pass ? "" : "text-signal") : ""}>{visible ? (c.pass ? "passou" : "falhou") : "verificando"}</span></p>
                {visible && <p className="text-[14px] text-muted">{c.detail}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      <p role="status" className="mt-4 flex items-center gap-3 font-display text-[27px]" style={{ fontStretch: "85%" }}>
        <span aria-hidden="true" className={`led size-3 ${done && verdict === "bloqueado" ? "led-on" : ""}`} />
        {done ? (verdict === "aprovado" ? "Veredito: aprovado, a resposta segue." : "Veredito: bloqueado, a resposta não chega ao cliente.") : "Verificando…"}
      </p>
    </section>
  );
}
