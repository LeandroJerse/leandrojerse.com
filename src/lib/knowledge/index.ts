import repos from "../../data/repos.json";
import { path, type Lang } from "../../i18n";
import { repoText } from "../../i18n/repos";
import { evidence, type Evidence, type EvidenceId } from "./evidence";
import { skills, type Skill } from "./skills";

export { evidence, skills, type Evidence, type EvidenceId, type Skill };

/** How far public evidence supports a skill. There is no score: the reader sees the proof. */
export type Level = "direct" | "partial" | "related" | "none";
export interface Finding { skill: Skill; level: Level; proof: Evidence[]; via?: Skill }

export const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const matchers = new Map(skills.map((s) => [s.id, new RegExp(`(?<![a-z0-9+#.])(?:${[...s.aliases].sort((a, b) => b.length - a.length).map(escape).join("|")})(?![a-z0-9+#]|\\.[a-z])`)]));
const mentions = (s: Skill, folded: string) => matchers.get(s.id)!.test(folded);
export const skillsIn = (text: string): Skill[] => { const f = fold(text); return skills.filter((s) => mentions(s, f)); };

const repoUrl = (name: string) => repos.find((r) => r.name === name)?.url;

/** Proof is looked up in Portuguese, the source, so the verdict never changes with the page's language. */
const source = evidence("pt").map((e) => ({ ...e, folded: fold(`${e.text} ${e.stack.join(" | ")}`) }));
const LANGUAGE = new Set(["portuguese", "spanish", "english"]);

function own(s: Skill, lang: Lang): { level: Level; proof: Evidence[] } {
  const all = evidence(lang), byId = new Map(all.map((e) => [e.id, e]));
  if (LANGUAGE.has(s.id)) return { level: s.id === "english" ? "partial" : "direct", proof: [byId.get("ev.languages")!] };
  const hits = source.filter((e) => s.proof?.includes(e.id) || (e.id !== "ev.profile" && e.id !== "ev.contact" && mentions(s, e.folded)));
  const solid = hits.filter((e) => !e.study);
  // proof named by hand first, then text that says the skill, then stacks that list it
  const weight = (e: (typeof source)[number]) => (s.proof?.includes(e.id) ? 2 : mentions(s, fold(e.text)) ? 1 : 0);
  const chosen = (solid.length ? solid : hits).sort((a, b) => weight(b) - weight(a));
  const seen = new Set<string>(), proof: Evidence[] = [];
  for (const e of chosen) if (!seen.has(e.href)) { seen.add(e.href); proof.push(byId.get(e.id)!); }
  if (solid.length) return { level: "direct", proof };
  for (const name of s.repos ?? []) proof.push({ id: `ev.repo.${name}`, title: name, text: repoText[name]?.[lang] ?? "", href: repoUrl(name)!, stack: [], study: true });
  return { level: proof.length ? "partial" : "none", proof };
}

export function assess(s: Skill, lang: Lang): Finding {
  const mine = own(s, lang);
  if (mine.level !== "none") return { skill: s, ...mine };
  for (const id of s.related ?? []) {
    const via = skills.find((x) => x.id === id)!, near = own(via, lang);
    if (near.level !== "none") return { skill: s, level: "related", proof: near.proof, via };
  }
  return { skill: s, level: "none", proof: [] };
}

/* ---------- job post ---------- */

export const MAX_JOB = 12_000;
export interface Match { findings: Finding[]; unread: string[] }

/** Splits a job post into lines, finds the skills it names and shows the public evidence for each. Runs in the browser. */
export function matchJob(text: string, lang: Lang): Match {
  const lines = text.slice(0, MAX_JOB).split(/\r?\n|;|(?<=[.!?])\s+/).map((l) => l.replace(/^[\s\-–—•*·▪◦]+/, "").trim()).filter((l) => l.length > 2);
  const found = new Map<string, Skill>(), unread: string[] = [];
  for (const line of lines) { const here = skillsIn(line); here.forEach((s) => found.set(s.id, s)); if (!here.length) unread.push(line); }
  const order: Level[] = ["direct", "partial", "related", "none"];
  return { findings: [...found.values()].map((s) => assess(s, lang)).sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level)), unread };
}

/* ---------- questions ---------- */

export const MAX_QUESTION = 300;
export type Topic = "contact" | "languages" | "education" | "work" | "cost" | "skill" | "search" | "none";
export interface Answer { topic: Topic; findings: Finding[]; proof: Evidence[]; /** Where a "none" can continue. */ next?: string }

const TOPICS: readonly (readonly [Topic, RegExp, readonly EvidenceId[]])[] = [
  ["contact", /\b(contato|contact\w*|contacto|e-?mail|correo|linkedin|falar com|reach (him|you|them|leandro))\b/, ["ev.contact"]],
  ["languages", /\b(idiomas?|languages? (do|does|can)|spoken|(fala|speak|habla)\w*|ingles|english|espanhol|spanish|espanol|italian\w*)\b/, ["ev.languages"]],
  ["education", /\b(formacao|faculdade|universidade|graduacao|estudou|education|degree|university|college|studied|formacion|universidad|carrera|estudio)\b/, ["ev.education.2", "ev.education.3"]],
  ["cost", /\b(custos?|economi\w+|costs?|sav(e|ed|ing|ings)|costos?|costes?|ahorr\w+|90\s?%?)\b/, ["ev.reading.cost", "ev.work.0"]],
  ["work", /\b(trabalha\w*|cargo|emprego|carreira|current (job|role)|work(s|ed)? (at|for|now)|job|experiencia profissional|work experience|trabaja\w*|empleo|puesto|experiencia laboral)\b/, ["ev.position.0", "ev.position.1", "ev.work.0"]],
];
const STOP = new Set("a o as os um uma de da do das dos em no na nos nas para por com sem sobre que qual quais quem como onde quando e ou se ja foi ser tem ter fez faz voce ele ela seu sua seus suas me mais muito leandro jerse the an of in on at to for with without about what which who how where when and or is are was were be has have had did does do done you he she they his her their your me more any experience experiencia experiencias projeto projetos project projects proyecto proyectos el la los las un una unos unas del al en y con sin que cual cuales quien donde cuando ya fue es son tiene hizo hace tu su sus mas algun alguna existe existem hay there can could show mostre fale tell cuentame conte work trabalho trabajo".split(" "));
/** Words that mean the same across the three languages; the first is the one searched. */
const SAME = [["hackathon", "hackathons", "competicao", "competition", "premio", "premios", "award", "awards", "premiado", "honrosa", "honorable", "honorifica"], ["tcc", "thesis", "tfg", "tese", "monografia"], ["cobranca", "collection", "cobranza", "debt"], ["chuva", "rain", "rainfall", "lluvia"], ["safra", "harvest", "cosecha", "agriculture", "agricultura", "plantio"], ["nutricao", "nutrition", "nutricion"], ["acessibilidade", "accessibility", "accesibilidad"], ["satelite", "satellite"], ["jogo", "game", "juego"], ["pagamento", "payment", "payments", "pago", "pagos"], ["audio", "transcricao", "transcription", "transcripcion"], ["microscopia", "microscopy", "espermatozoides", "sperm"], ["moda", "estilo", "fashion", "style"]];
const canon = new Map(SAME.flatMap((g) => g.map((w) => [w, g] as const)));

/** On a tie, a project's summary explains more than a single figure. */
const isProject = (id: string) => /^ev\.project\.[^.]+$/.test(id);

export function ask(question: string, lang: Lang): Answer {
  const q = fold(question.slice(0, MAX_QUESTION)), all = evidence(lang), byId = new Map(all.map((e) => [e.id, e]));
  for (const [topic, re, ids] of TOPICS) if (re.test(q)) return { topic, findings: [], proof: ids.map((id) => byId.get(id)!) };
  const named = skillsIn(q);
  // "agents" is implied by most questions here; keep it only when nothing more precise was named
  const precise = named.length > 1 ? named.filter((s) => s.id !== "agents" && s.id !== "llm") : named;
  if (precise.length) return { topic: "skill", findings: precise.slice(0, 4).map((s) => assess(s, lang)), proof: [] };
  const words = [...new Set(q.match(/[a-z0-9]{3,}/g) ?? [])].filter((w) => !STOP.has(w));
  const ranked = source.map((e) => { const hay = fold(`${e.title} ${e.folded}`); return { id: e.id, href: e.href, n: words.filter((w) => (canon.get(w) ?? [w]).some((v) => new RegExp(`(?<![a-z0-9])${v}`).test(hay))).length }; })
    .filter((r) => r.n > 0 && r.n * 2 >= words.length).sort((a, b) => b.n - a.n || Number(isProject(b.id)) - Number(isProject(a.id)));
  const seen = new Set<string>();
  const proof = ranked.filter((r) => !seen.has(r.href) && seen.add(r.href)).slice(0, 4).map((r) => byId.get(r.id)!);
  return proof.length ? { topic: "search", findings: [], proof } : { topic: "none", findings: [], proof: [], next: path(lang, "/#contato") };
}
