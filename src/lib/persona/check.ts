import { evidence } from "../knowledge/evidence";
import { profile } from "../../data/profile";
import { LANGS } from "../../i18n";

export interface Reply { text: string; sources: string[] }
export const MAX_REPLY = 900;

/** "9.000", "9,000" and "9000" are the same number; "0,72" and "0.72" too. */
const canonical = (n: string) => n.replace(/[.,](?=\d{3}(?!\d))/g, "").replace(",", ".");
const numbers = (s: string): string[] => (s.match(/\d+(?:[.,]\d+)*/g) ?? []).map(canonical);
const LINK = /(?:https?:\/\/|www\.)[^\s)]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|dev|net|org|app|br|shop|io|me|site)\b(?:\/[^\s)]*)?/gi;

const all = LANGS.flatMap((l) => evidence(l));
const ids = new Set<string>(all.map((e) => e.id));
const facts = [...all.map((e) => `${e.title} ${e.text} ${e.stack.join(" ")}`), ...Object.values(profile.links), "leandrojerse.com"].join("\n");
const known = new Set(numbers(facts));

/**
 * The last word belongs to code: a number or link that is not in the public records throws the answer away.
 * It cannot judge every sentence, only what can be checked exactly.
 */
export function checkReply(raw: unknown): Reply | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { text, sources } = raw as Record<string, unknown>;
  if (typeof text !== "string" || !Array.isArray(sources)) return null;
  const clean = text.replace(/\s*\[?ev\.[\w.-]+\]?/g, "").replace(/\*\*/g, "").trim();
  if (!clean || clean.length > MAX_REPLY) return null;
  if (numbers(clean).some((n) => !known.has(n))) return null;
  if ((clean.match(LINK) ?? []).some((l) => !facts.toLowerCase().includes(l.toLowerCase().replace(/[.,;:!?/]+$/, "")))) return null;
  const cited = sources.filter((s): s is string => typeof s === "string" && ids.has(s));
  // the agent Leandro is proud of is not named: joining it to another agent's figures would be a guess
  if (cited.includes("ev.voice.proud") && cited.some((s) => /^ev\.(project\.agente-cobranca|reading\.(cost|volume)|work\.0)/.test(s))) return null;
  return { text: clean, sources: [...new Set(cited)].slice(0, 3) };
}
