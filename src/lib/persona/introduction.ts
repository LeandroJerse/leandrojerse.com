import { fold } from "../knowledge";
import type { Lang } from "../../i18n";
import type { Reply } from "./check";

const TEXT: Record<Lang, string> = {
  pt: "Sou a versão em IA de Leandro Jersé, AI Engineer na Finza, com graduação em Ciência da Computação pela UFU. Construo agentes LLM em produção: em um deles, de cobrança, reduzi o custo mensal de cerca de US$ 9.000 para US$ 900.",
  en: "I'm the AI version of Leandro Jersé, an AI Engineer at Finza with a Computer Science degree from UFU, in Brazil. I build LLM agents in production: on one of them, for debt collection, I cut the monthly cost from about US$9,000 to US$900.",
  es: "Soy la versión en IA de Leandro Jersé, AI Engineer en Finza, con grado en Ciencias de la Computación por la UFU, en Brasil. Construyo agentes LLM en producción: en uno de ellos, de cobranza, reduje el costo mensual de cerca de US$ 9.000 a US$ 900.",
};

/** Whole questions only, without accents or punctuation, so "quem é você no projeto X" still goes to the model. */
const ASKED: Record<Lang, RegExp> = {
  pt: /^(?:oi |ola )?(?:quem (?:e|seria) (?:voce|vc|tu|(?:o )?leandro(?: jerse)?)|(?:me )?(?:fale|fala|conte|conta)(?: me)?(?: um pouco)? (?:sobre|de) (?:voce|vc|si|o leandro)|se apresente|(?:voce|vc) e (?:o leandro|real|humano|(?:uma )?(?:ia|pessoa)(?: real| de verdade)?|um (?:robo|bot)))$/,
  en: /^(?:hi |hello )?(?:who (?:are you|is leandro(?: jerse)?)|(?:please )?tell me(?: a (?:bit|little))? about (?:yourself|you|leandro)|introduce yourself|are you (?:leandro|real|human|an ai|a (?:real )?(?:person|human|bot|robot)))$/,
  es: /^(?:hola )?(?:quien (?:eres|es leandro(?: jerse)?)|(?:cuentame|hablame)(?: un poco)? (?:sobre|de) (?:ti|leandro)|presentate|eres (?:leandro|real|humano|(?:una )?(?:ia|persona)(?: real)?|un (?:robot|bot)))$/,
};

/** The question recruiters ask first gets a text Leandro can check, always the same and free. */
export function introduction(question: string, lang: Lang): Reply | null {
  const plain = fold(question).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  return ASKED[lang].test(plain) ? { text: TEXT[lang], sources: ["ev.profile", "ev.project.agente-cobranca.1"] } : null;
}
