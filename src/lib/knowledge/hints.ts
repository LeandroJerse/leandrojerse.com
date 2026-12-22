import { translator, type Lang, type Message } from "../../i18n";

/** Questions the page suggests: being few and public, their answers can be reused. */
export const HINTS: Message[] = ["Quem é Leandro?", "Quais são os projetos?", "Quais são as habilidades?", "Por que contratar?", "Como o custo do agente caiu?", "Já usou RAG?", "Como entro em contato?"];
export const isHint = (question: string, lang: Lang): boolean => { const t = translator(lang); return HINTS.some((h) => t(h) === question); };
