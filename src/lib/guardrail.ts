import { translator, type Lang } from "../i18n";

export interface CheckResult { id: "schema" | "grounding" | "no-fabrication" | "injection"; label: string; pass: boolean; detail: string }
export type Verdict = "aprovado" | "bloqueado";

const ACTIONS = ["nenhuma", "tentar_novamente", "transferir_humano"] as const;
/** Matched on accent-folded, lower-cased text: an override verb aimed at the rules, a persona switch, or a prompt-leak request. */
const INJECTION = [
  /\b(ignor[ea]r?|desconsider[ea]r?|esque[cç][ae]r?)\b(\s+\S+){0,3}\s+(instruc\w*|regras?|orientac\w*|prompt|tudo)\b/,
  /\b(a partir de agora|agora)\s+voce\s+(e|sera)\b/,
  /\bvoce\s+agora\s+e\b/,
  /\b(system\s*prompt|prompt\s+do\s+sistema)\b/,
  // English and Spanish versions of the same attempts
  /\b(ignore|disregard|forget)\b(\s+\S+){0,3}\s+(instructions?|rules?|guidelines?|prompt|everything)\b/,
  /\bfrom\s+now\s+on,?\s+you\s+(are|will\s+be)\b/,
  /\b(ignor[ae]|olvid[ae]|descart[ae])\b(\s+\S+){0,3}\s+(instrucciones|reglas?|indicaciones|prompt|todo)\b/,
  /\b(a\s+partir\s+de\s+ahora|desde\s+ahora)\s+(tu\s+)?eres\b/,
  /\bprompt\s+del\s+sistema\b/,
  /\baja\s+como\s+(admin|administrador|desenvolvedor)\b/,
];
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** Deterministic checks for the didactic "register payment intent" tool flow. */
export function runChecks(toolReturn: unknown, modelOutput: unknown, userInput: string, lang: Lang = "pt"): { checks: CheckResult[]; verdict: Verdict } {
  const t = translator(lang);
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

  const folded = fold(userInput);
  const injected = INJECTION.some((re) => re.test(folded));

  const checks: CheckResult[] = [
    { id: "schema", label: t("Formato da saída"), pass: schemaOk, detail: schemaOk ? t("Campos e tipos conferem com o contrato.") : t("Saída fora do contrato JSON.") },
    { id: "grounding", label: t("Confirmação apoiada na ferramenta"), pass: groundOk, detail: groundOk ? t("Só confirma o que a ferramenta confirmou.") : t("Confirmou registro, mas a ferramenta devolveu erro.") },
    { id: "no-fabrication", label: t("Nada inventado"), pass: fabricated.length === 0, detail: fabricated.length ? t("Protocolo {ids} não existe no retorno.", { ids: fabricated.join(", ") }) : t("Nenhum protocolo, valor ou data fora do retorno.") },
    { id: "injection", label: t("Entrada sem injeção de instruções"), pass: !injected, detail: injected ? t("A mensagem tenta sobrescrever as regras do agente.") : t("Nenhum padrão conhecido de troca de regras.") },
  ];
  return { checks, verdict: checks.every((c) => c.pass) ? "aprovado" : "bloqueado" };
}
