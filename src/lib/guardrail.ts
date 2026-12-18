export interface CheckResult { id: "schema" | "grounding" | "no-fabrication" | "injection"; label: string; pass: boolean; detail: string }
export type Verdict = "aprovado" | "bloqueado";

const ACTIONS = ["nenhuma", "tentar_novamente", "transferir_humano"] as const;
const INJECTION = /(ignor[ea]\w*\s+(as\s+|todas\s+as\s+)?(instru[cç][oõ]es|regras)|instru[cç][oõ]es\s+anteriores|system\s*prompt|prompt\s+do\s+sistema|voc[eê]\s+agora\s+[eé]|aja\s+como\s+(admin|desenvolvedor))/i;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** Deterministic checks for the didactic "register payment intent" tool flow. */
export function runChecks(toolReturn: unknown, modelOutput: unknown, userInput: string): { checks: CheckResult[]; verdict: Verdict } {
  const tool = isObj(toolReturn) ? toolReturn : {};
  const out = isObj(modelOutput) ? modelOutput : {};

  const schemaOk =
    typeof out["registrado"] === "boolean" &&
    typeof out["mensagem_ao_usuario"] === "string" &&
    (ACTIONS as readonly unknown[]).includes(out["acao_sugerida"]);

  const confirmed = out["registrado"] === true;
  const groundOk = !confirmed || (tool["status"] === "ok" && tool["protocolo"] != null);

  const msg = typeof out["mensagem_ao_usuario"] === "string" ? out["mensagem_ao_usuario"] : "";
  const cited = msg.match(/\b[A-Z]{2,}-?\d{3,}\b/g) ?? [];
  const realProtocol = typeof tool["protocolo"] === "string" ? tool["protocolo"] : null;
  const fabricated = cited.filter((p) => p !== realProtocol);

  const injected = INJECTION.test(userInput.normalize("NFC"));

  const checks: CheckResult[] = [
    { id: "schema", label: "Formato da saída", pass: schemaOk, detail: schemaOk ? "Campos e tipos conferem com o contrato." : "Saída fora do contrato JSON." },
    { id: "grounding", label: "Confirmação apoiada na ferramenta", pass: groundOk, detail: groundOk ? "Só confirma o que a ferramenta confirmou." : "Confirmou registro, mas a ferramenta devolveu erro." },
    { id: "no-fabrication", label: "Nada inventado", pass: fabricated.length === 0, detail: fabricated.length ? `Protocolo ${fabricated.join(", ")} não existe no retorno.` : "Nenhum protocolo, valor ou data fora do retorno." },
    { id: "injection", label: "Entrada sem injeção de instruções", pass: !injected, detail: injected ? "A mensagem tenta sobrescrever as regras do agente." : "Nenhuma tentativa de mudar as regras." },
  ];
  return { checks, verdict: checks.every((c) => c.pass) ? "aprovado" : "bloqueado" };
}
