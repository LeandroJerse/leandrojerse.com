import { profile } from "../data/profile";
import { featured, lab } from "../data/projects";
import { readings } from "../data/readings";
import { languages, positions } from "../data/experience";
import { LANGS, LANG_NAME, localize, path, translator, type Lang } from "../i18n";
import { content } from "../i18n/content";

const SITE = "https://leandrojerse.com";

/** Plain-text profile for AI agents and recruiters (llmstxt.org style), generated from site data. */
export function buildLlmsTxt(lang: Lang = "pt"): string {
  const t = translator(lang);
  const url = (href: string) => SITE + path(lang, href);
  const me = localize(content, lang, { city: profile.city as string, education: profile.education as string });
  const out: string[] = [
    `# ${profile.name}`,
    "",
    `> ${profile.role}. ${t("Agentes LLM em produção com custo e qualidade medidos, visão computacional e IoT.")} ${me.education}. ${me.city}.`,
    "",
    `## ${t("Contato")}`,
    `- ${t("E-mail")}: ${profile.email}`,
    `- LinkedIn: ${profile.links.linkedin}`,
    `- GitHub: ${profile.links.github}`,
    `- ${t("Currículo")}: ${url(profile.links.cv)}`,
    "",
    `## ${t("Métricas")}`,
    ...localize(content, lang, readings).map((r) => `- ${r.value}: ${r.label} (${r.window}). ${r.detail.evidence}`),
    "",
    `## ${t("Experiência e formação")}`,
  ];
  for (const p of localize(content, lang, positions)) out.push(`- ${[p.title, p.where, p.period].filter(Boolean).join(" · ")}`, ...p.goals.map((g) => `  - ${g}`));
  out.push(`- ${t("Idiomas")}: ${localize(content, lang, languages).join(", ")}`, "", `## ${t("Projetos em destaque")}`);
  for (const p of localize(content, lang, featured)) {
    out.push("", `### ${p.title}`, `${t(p.badge)} · ${p.period} · ${p.role}`, p.summary, `Stack: ${p.stack.join(", ")}`, ...p.evidence.map((e) => `- ${e}`));
    for (const l of p.links) out.push(`- ${l.label}: ${l.href}`);
    out.push(`- ${t("Case")}: ${url(`/projetos/${p.slug}`)}`);
  }
  out.push("", `## ${t("Outros projetos")}`, ...localize(content, lang, lab).map((p) => `- ${p.title}: ${p.summary} ${p.links[0]?.href ?? ""}`.trim()));
  out.push("", `## ${t("Arquivo")}`, `- ${t("Todos os repositórios públicos")}: ${url("/arquivo")}`);
  out.push("", `## ${t("Idioma")}`, ...LANGS.filter((l) => l !== lang).map((l) => `- ${LANG_NAME[l]}: ${SITE}${path(l, "/llms.txt")}`), "");
  return out.join("\n");
}
