import repos from "../../data/repos.json";
import type { Lang } from "../../i18n";
import { repoText } from "../../i18n/repos";
import { evidence, type Evidence, type EvidenceId } from "./evidence";
import { MAX_QUESTION } from "./limits";
import { skills, type Skill } from "./skills";

export { MAX_QUESTION, evidence, skills, type Evidence, type EvidenceId, type Skill };

/** How far public evidence supports a skill. There is no score: the reader sees the proof. */
export type Level = "direct" | "partial" | "related" | "none";
export interface Finding { skill: Skill; level: Level; proof: Evidence[]; via?: Skill }

export const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const matchers = new Map(skills.map((s) => [s.id, new RegExp(`(?:^|[^a-z0-9+#.])(?:${[...s.aliases].sort((a, b) => b.length - a.length).map(escape).join("|")})(?![a-z0-9+#]|\\.[a-z])`)]));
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
  // no lookbehind anywhere in this file: Safari before 16.4 cannot parse it
  const lines = text.slice(0, MAX_JOB).replace(/([.!?])\s+/g, "$1\n").split(/\r?\n|;/).map((l) => l.replace(/^[\s\-–—•*·▪◦]+/, "").trim()).filter((l) => l.length > 2);
  const found = new Map<string, Skill>(), unread: string[] = [];
  for (const line of lines) { const here = skillsIn(line); here.forEach((s) => found.set(s.id, s)); if (!here.length) unread.push(line); }
  const order: Level[] = ["direct", "partial", "related", "none"];
  return { findings: [...found.values()].map((s) => assess(s, lang)).sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level)), unread };
}

/* ---------- questions ---------- */

export type Topic =
  | "greeting" | "thanks" | "owl" | "who" | "location" | "private" | "availability" | "projects" | "skills" | "years" | "awards" | "why" | "site" | "resume"
  | "contact" | "languages" | "education" | "work" | "cost" | "skill" | "search" | "none";
export interface Answer { topic: Topic; findings: Finding[]; proof: Evidence[]; /** Where the conversation can continue. */ next?: "contact" | "resume" }

interface Rule { topic: Topic; re: RegExp; ids?: readonly EvidenceId[]; next?: Answer["next"] }
const word = (alternatives: string) => new RegExp(`(?:^|[^a-z0-9])(?:${alternatives})(?![a-z0-9])`);

/** Small talk and questions about the owl itself. */
const TALK: readonly Rule[] = [
  { topic: "owl", re: word("(voce|vc|tu) (e|eh|usa) (uma? )?(ia|robo|bot|llm|chatgpt|gpt|modelo).*|are you (an? )?(ai|bot|robot|llm|human|real).*|(eres|usas) (una? )?(ia|robot|bot|llm|modelo).*|(como|how do|como) (voce|vc|you|tu)? ?(funciona|funcionas|work)|quem (e|eh) (voce|vc)|who are you|quien eres|about yourself|sobre voce|sobre ti|mini llm") },
  { topic: "greeting", re: /^(oi+|ola|opa|eai|e ai|bom dia|boa tarde|boa noite|hello|hi|hey|good (morning|afternoon|evening)|hola|buenas|buenos dias|buenas tardes)(?![a-z])[^a-z]*(tudo bem|tudo bom|coruja|owl|there|buho|que tal|como vai|arquivista|how are you)?[^a-z]*$/ },
  { topic: "thanks", re: /^(muito |many |muchas )?(obrigad[oa]|valeu|thanks?|thank you|gracias|brigad[oa])/ },
];

/** Projects by the names people use. */
const NAMED: readonly (readonly [string, RegExp])[] = [
  ["gaiapus", word("gaiapus|gaia pus")], ["stylai", word("stylai|style ?ai")], ["finstream", word("finstream|tubar(ao|oes)|sharks?|tiburon(es)?")],
  ["tcc-visem", word("tcc|visem|thesis|tfg|tesis|monografia|trabalho de conclusao|final project")], ["lamau-iot", word("lamau|aacd")],
  ["nutrition-harness", word("nutrition|nutricao|nutricion|harness")], ["comando-facility", word("comando facility")], ["sumo-neuronio", word("sumo")],
  ["agente-cobranca", word("agente de cobranca|agente de cobranza|(debt )?collection agent|cobranca|cobranza")],
];

const TOPICS: readonly Rule[] = [
  { topic: "search", re: word("(por ?que|why|por ?que) .*(escolh\\w+|chose|choose|eleg\\w+|elig\\w+|gosta|like|love|gusta)|motiva\\w+"), ids: ["ev.voice.why"] },
  { topic: "search", re: word("orgulh\\w+|proud\\w*|orgullos\\w+|orgullo|favorit[oa]s?|favou?rite project"), ids: ["ev.voice.proud"] },
  { topic: "search", re: word("(o que|que|what) .*(busca|buscas|procura|looking for)|objetivos?|goals?|metas?|proximos passos|next steps?"), ids: ["ev.voice.next"] },
  { topic: "private", re: word("idade|quantos anos (ele |o leandro |leandro )?tem|how old|age|cuantos anos tiene|edad|casad[oa]|married|solteir[oa]|namorad[oa]|filhos|salari\\w*|salary|sueldo|pretensao|remuneracao|compensation|ponto fraco|pontos fracos|fraquezas?|defeitos?|weakness(es)?|puntos? debil(es)?|debilidades"), next: "contact" },
  { topic: "availability", re: word("disponivel|disponibilidade|available|availability|disponible|disponibilidad|remot[oa]|remote|remotely|hibrido|hybrid|presencial|on-?site|relocat\\w+|mudar de cidade|open to|aberto a|abierto a|freela\\w*|pj|clt"), ids: ["ev.contact"], next: "contact" },
  { topic: "resume", re: word("curriculo|curriculum|cv|resume|hoja de vida"), next: "resume" },
  { topic: "contact", re: word("contato|contact\\w*|contacto|e-?mail|correo|linkedin|github|telefone|whatsapp|phone|telefono|(falar|falo|conversar) com (ele|o leandro|leandro)|reach (him|them|leandro|out)|hablar con (el|leandro)|(talk|speak) (to|with) (him|leandro)"), ids: ["ev.contact"], next: "contact" },
  { topic: "languages", re: word("idiomas?|que linguas?|quais linguas|spoken|what languages (does|do|can)|(fala|speaks?|habla) (ingles|english|espanhol|spanish|espanol|portugues|portuguese|italian\\w*)|ingles|english|espanhol|spanish|espanol|italian\\w*|bilingue|fluent\\w*|fluencia"), ids: ["ev.languages"] },
  { topic: "awards", re: word("premios?|premiad[oa]|awards?|prizes?|hackathons?|hackatons?|conquistas?|achievements?|logros?|reconhecimentos?|mencao honrosa|ganhou|won|gano|nasa|biochallenge|competi\\w+"), ids: ["ev.reading.nasa", "ev.reading.bio", "ev.project.gaiapus"] },
  { topic: "years", re: word("quantos anos|quanto tempo|how many years|how long|years of experience|cuantos anos|cuanto tiempo|senioridade|seniority|junior|pleno|senior"), ids: ["ev.position.0", "ev.position.1"] },
  { topic: "education", re: word("formacao|faculdade|universidade|graduacao|form(a|ou|ar|ado|ada)|estud(a|ou|ei|io|ia|ante)|education|degree|university|college|studied|study|studies|graduat\\w+|formacion|universidad|carrera universitaria|gradu(a|o)|mestrado|doutorado|pos-?graduacao|master'?s?|phd|maestria|doctorado|ufu"), ids: ["ev.education.2", "ev.education.3"] },
  { topic: "why", re: word("por ?que (eu )?(devo |deveria )?(contrat\\w+|escolher)|why (should|would) \\w+ hire|why hire|why leandro|por ?que (deberia )?contratar\\w*|pontos? fortes?|strengths?|puntos? fuertes?|fortalezas|diferencia(l|is|les)|resultados?|results?|impacto?|metricas?|metrics"), ids: ["ev.reading.cost", "ev.reading.volume", "ev.reading.tcc"] },
  { topic: "site", re: word("(este|esse|deste|desse|neste|this|el|the|o) (site|sitio|jogo|game|juego|website|portfolio|mundo)|jogos?|games?|juegos?|pixel art|coruja|owl|buho"), ids: ["ev.site"] },
  { topic: "location", re: word("onde (ele |o leandro |leandro )?(mora|vive|fica|esta)|de onde|where (does|is) (he|leandro|they) ?(live|based|from|located)?|where.*(live|based|from)|donde (vive|esta|es|reside)|de donde|cidade|city|ciudad|uberlandia|localizacao|location"), ids: ["ev.profile"] },
];
const COST: Rule = { topic: "cost", re: word("custos?|economi\\w+|costs?|sav(e|ed|ing|ings)|costos?|costes?|ahorr\\w+|90 ?%?|finops"), ids: ["ev.reading.cost", "ev.work.0"] };
const PROJECTS: Rule = { topic: "projects", re: word("projetos?|projects?|proyectos?|portfolio|portafolio|o que (ele |leandro )?(ja )?(fez|construiu|criou)|what (has|did) (he|leandro) (built|build|made|make|done)|que (ha )?(hecho|construido)|trabalhos"), ids: ["ev.project.agente-cobranca", "ev.project.tcc-visem", "ev.project.gaiapus", "ev.project.nutrition-harness", "ev.project.stylai"] };
const SKILLS: Rule = { topic: "skills", re: word("habilidades?|competencias?|skills?|stack|tecnologias?|technolog(y|ies)|tech|ferramentas?|tools?|herramientas?|linguagens?|programming languages?|lenguajes?|sabe (fazer|hacer)|domina\\w*|o que (ele )?sabe|especialidades?|expertise|good at"), ids: ["ev.work.1", "ev.work.3", "ev.work.4"] };
const WORK: Rule = { topic: "work", re: word("trabalh\\w+|cargos?|empregos?|carreira|profiss\\w+|current (job|role)|works?|worked|working|jobs?|experiencias?|experience|trabaj\\w+|empleos?|puestos?|carrera|finza|blips|empresas?|company|companies|atua\\w*"), ids: ["ev.position.0", "ev.position.1", "ev.work.0", "ev.work.1"] };
const WHO: Rule = { topic: "who", re: word("quem (e|eh)|who is|who'?s|quien es|(me )?(fal[ea]|cont[ea]|diga)( me)? (sobre|do|de|mais)|tell me (more )?about|cuentame|hablame|o que (ele |o leandro |leandro )?faz|what does (he|leandro|they) do|que hace|resum[aoe]\\w*|summary|bio(grafia|graphy)?|apresent\\w+|introduce|leandro"), ids: ["ev.profile", "ev.reading.cost", "ev.project.tcc-visem"] };

/** Broad areas, answered with the skills that stand for them. */
const AREAS: readonly (readonly [RegExp, readonly string[]])[] = [
  [word("front-?end|frontend|front end|interfaces?"), ["react", "typescript", "next", "tailwind"]],
  [word("back-?end|backend|back end|apis?"), ["fastapi", "python", "postgres"]],
  [word("full-?stack|full stack"), ["react", "typescript", "fastapi", "postgres"]],
  [word("bancos? de dados|databases?|bases? de datos|dados|data"), ["postgres", "sql", "supabase", "neo4j"]],
  [word("cloud|nuvem|nube|devops|infra\\w*"), ["aws", "docker", "kubernetes", "terraform"]],
  [word("ia|ai|inteligencia artificial|artificial intelligence"), ["agents", "llm", "rag", "vision"]],
  [word("mobile|celular|android|ios|apps?|aplicativos?"), ["flutter", "react"]],
];

const STOP = new Set("a o as os um uma de da do das dos em no na nos nas para por com sem sobre que qual quais quem como onde quando e ou se ja foi ser tem ter fez faz voce ele ela seu sua seus suas dele dela me mais muito melhor leandro jerse the an of in on at to for with without about what which who how where when and or is are was were be has have had did does do done you he she they his her their him your me more best any el la los las un una unos unas del al en y con sin que cual cuales quien donde cuando ya fue es son tiene hizo hace tu su sus mas mejor algun alguna existe existem hay there can could show mostre conte time".split(" "));

/** On a tie, a project's summary explains more than a single figure. */
const isProject = (id: string) => /^ev\.project\.[^.]+$/.test(id);
const byName = (id: string) => skills.find((s) => s.id === id)!;

/** The strongest skills with direct proof, for a one-line summary. */
export const strengths = (lang: Lang): Skill[] => ["python", "typescript", "react", "fastapi", "agents", "rag", "mcp", "evals", "postgres", "vision", "deep"].map(byName).filter((s) => assess(s, lang).level === "direct");

/** Answers by rules, from the most specific to the most general. No language model takes part. */
export function ask(question: string, lang: Lang): Answer {
  const q = fold(question.slice(0, MAX_QUESTION)).replace(/[¿?¡!,]+/g, " ").replace(/\s+/g, " ").trim();
  const all = evidence(lang), byId = new Map(all.map((e) => [e.id, e]));
  const reply = (r: Rule): Answer => ({ topic: r.topic, findings: [], proof: (r.ids ?? []).map((id) => byId.get(id)!), ...(r.next ? { next: r.next } : {}) });
  const about = (list: readonly Skill[]): Answer => ({ topic: "skill", findings: list.slice(0, 4).map((s) => assess(s, lang)), proof: [] });

  const talk = TALK.find((r) => r.re.test(q));
  if (talk) return reply(talk);
  const project = NAMED.find(([, re]) => re.test(q))?.[0];
  if (COST.re.test(q) && (!project || project === "agente-cobranca")) return reply(COST);
  if (project) return { topic: "search", findings: [], proof: all.filter((e) => e.id === `ev.project.${project}` || new RegExp(`^ev\\.project\\.${project}\\.\\d$`).test(e.id)).slice(0, 3) };

  const named = skillsIn(q).filter((s) => !["english", "spanish", "portuguese", "degree"].includes(s.id));
  // "agents" and "LLM" are implied by most questions here; keep them only when nothing more precise was named
  const precise = named.length > 1 ? named.filter((s) => s.id !== "agents" && s.id !== "llm") : named;
  const topic = TOPICS.find((r) => r.re.test(q));
  // "github" alone asks for the profile; a skill named with a verb of work asks about the skill
  if (topic && !(precise.length && ["years", "site", "why", "education"].includes(topic.topic))) return reply(topic);
  if (precise.length) return about(precise);
  if (PROJECTS.re.test(q)) return reply(PROJECTS);
  const area = AREAS.find(([re]) => re.test(q));
  if (area) return about(area[1].map(byName));
  if (SKILLS.re.test(q)) return reply(SKILLS);

  const words = [...new Set(q.match(/[a-z0-9]{3,}/g) ?? [])].filter((w) => !STOP.has(w));
  const general = WORK.re.test(q) ? WORK : WHO.re.test(q) ? WHO : null;
  // a general question stays general only if every other word is also general
  if (general && words.every((w) => WORK.re.test(w) || WHO.re.test(w) || w.length < 4 || GENERAL.has(w))) return reply(general);
  const ranked = source.map((e) => { const hay = fold(`${e.title} ${e.folded}`); return { id: e.id, href: e.href, n: words.filter((w) => (canon.get(w) ?? [w]).some((v) => new RegExp(`(?:^|[^a-z0-9])${v}`).test(hay))).length }; })
    .filter((r) => r.n > 0 && r.n * 2 >= words.length).sort((a, b) => b.n - a.n || Number(isProject(b.id)) - Number(isProject(a.id)));
  const seen = new Set<string>();
  const proof = ranked.filter((r) => !seen.has(r.href) && seen.add(r.href)).slice(0, 3).map((r) => byId.get(r.id)!);
  return proof.length ? { topic: "search", findings: [], proof } : { topic: "none", findings: [], proof: [], next: "contact" };
}
const GENERAL = new Set("hoje atualmente atual agora profissional professional professionally now today currently current ahora actual actualmente hoy laboral historico history anterior previous vida life pouco little poco mesmo favor please onde equipe team equipo fale fala falar conta contar diga tell cuentame hablame quem quien resumo resuma".split(" "));
/** Words that mean the same across the three languages. */
const SAME = [["chuva", "rain", "rainfall", "lluvia"], ["safra", "harvest", "cosecha", "agriculture", "agricultura", "plantio"], ["acessibilidade", "accessibility", "accesibilidad"], ["satelite", "satelites", "satellite", "satellites"], ["pagamento", "pagamentos", "payment", "payments", "pago", "pagos"], ["audio", "transcricao", "transcription", "transcripcion"], ["microscopia", "microscopy", "espermatozoides", "sperm"], ["moda", "estilo", "fashion", "style"], ["seguranca", "security", "seguridad"]];
const canon = new Map(SAME.flatMap((g) => g.map((w) => [w, g] as const)));
