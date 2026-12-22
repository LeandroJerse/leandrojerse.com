import { profile } from "../../data/profile";
import { projects } from "../../data/projects";
import { positions } from "../../data/experience";
import { HTML_LANG, localize, path, translator, type Lang } from "../../i18n";
import { content } from "../../i18n/content";
import { buildLlmsTxt } from "../llms";
import { assess, evidence, skills } from ".";
import { skillLabel } from "./labels";

export const SITE = "https://leandrojerse.com";
const absolute = (href: string) => (href.startsWith("/") ? SITE + href : href);
const plain = { "Content-Type": "application/json; charset=utf-8" };
export const json = (data: unknown) => new Response(JSON.stringify(data, null, 2), { headers: plain });

/** Every public fact with its stable id. */
export const evidenceApi = (lang: Lang) => ({
  language: HTML_LANG[lang],
  items: evidence(lang).map((e) => ({ id: e.id, title: e.title, text: e.text, url: absolute(e.href), stack: e.stack, study: e.study })),
});

/** Skills and how far the public evidence supports each one. "none" means nothing public was found, not that the skill is absent. */
export const skillsApi = (lang: Lang) => {
  const t = translator(lang);
  return {
    language: HTML_LANG[lang],
    levels: { direct: t("Evidência direta"), partial: t("Evidência parcial"), related: t("Experiência relacionada"), none: t("Sem evidência pública") },
    items: skills.map((s) => { const f = assess(s, lang); return { id: s.id, label: skillLabel(s.label, lang), level: f.level, ...(f.via ? { via: f.via.id } : {}), evidence: f.proof.map((p) => ({ id: p.id, url: absolute(p.href) })) }; }),
  };
};

/** jsonresume.org. Periods stay as written in the résumé; no date is derived. */
export function resumeJson(lang: Lang) {
  const jobs = localize(content, lang, positions);
  return {
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: {
      name: profile.name, label: profile.role, email: profile.email, url: absolute(path(lang, "/")),
      location: { city: "Uberlândia", region: "MG", countryCode: "BR" },
      profiles: [{ network: "LinkedIn", url: profile.links.linkedin }, { network: "GitHub", username: "LeandroJerse", url: profile.links.github }],
    },
    work: jobs.slice(0, 2).map((p) => ({ name: p.where, position: p.title, summary: p.period, highlights: p.goals })),
    education: jobs.slice(2).map((p) => ({ institution: p.where, area: p.title, ...(p.period ? { note: p.period } : {}) })),
    skills: skills.map((s) => ({ s, f: assess(s, "pt") })).filter(({ f }) => f.level === "direct").map(({ s }) => ({ name: skillLabel(s.label, lang) })),
    projects: localize(content, lang, projects).map((p) => ({ name: p.title, description: p.summary, highlights: p.evidence, keywords: p.stack, roles: [p.role], url: absolute(path(lang, `/projetos/${p.slug}`)) })),
    meta: { canonical: absolute(path(lang, "/resume.json")), language: HTML_LANG[lang] },
  };
}

/** llms.txt followed by every evidence item, for agents that read one file. */
export function llmsFull(lang: Lang): string {
  const t = translator(lang);
  return [buildLlmsTxt(lang).trimEnd(), "", `## ${t("Evidências")}`, "", ...evidence(lang).flatMap((e) => [`### ${e.title}`, `id: ${e.id}`, e.text, ...(e.stack.length ? [`Stack: ${e.stack.join(", ")}`] : []), absolute(e.href), ""])].join("\n");
}

/** schema.org description of the person, for search engines. */
export function personLd(lang: Lang) {
  const [job] = localize(content, lang, positions);
  return {
    "@context": "https://schema.org", "@type": "Person", name: profile.name, alternateName: profile.shortName, url: absolute(path(lang, "/")), email: `mailto:${profile.email}`,
    jobTitle: job!.title, worksFor: { "@type": "Organization", name: "Finza" }, affiliation: { "@type": "CollegeOrUniversity", name: "Universidade Federal de Uberlândia" },
    address: { "@type": "PostalAddress", addressLocality: "Uberlândia", addressRegion: "MG", addressCountry: "BR" },
    sameAs: [profile.links.linkedin, profile.links.github],
    knowsAbout: skills.filter((s) => assess(s, "pt").level === "direct").map((s) => skillLabel(s.label, lang)),
  };
}
