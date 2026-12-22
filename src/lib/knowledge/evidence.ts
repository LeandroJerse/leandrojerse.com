import { projects } from "../../data/projects";
import { readings } from "../../data/readings";
import { languages, positions } from "../../data/experience";
import { profile } from "../../data/profile";
import { cv } from "../../../tools/cv/content";
import { localize, path, translator, type Lang } from "../../i18n";
import { content } from "../../i18n/content";

export type EvidenceId = `ev.${string}`;
/** `study` marks coursework, prototypes and learning: it supports a skill only in part. */
export interface Evidence { id: EvidenceId; title: string; text: string; href: string; stack: readonly string[]; study: boolean }

const READING_PAGE: Record<string, string> = {
  cost: "/projetos/agente-cobranca", volume: "/projetos/agente-cobranca", tcc: "/projetos/tcc-visem", nasa: "/projetos/finstream", bio: "/projetos/lamau-iot", gaiapus: "/projetos/gaiapus",
};

/** Every public fact of the site as a citable item. Ids do not depend on the language. */
export function evidence(lang: Lang): Evidence[] {
  const t = translator(lang);
  const me = localize(content, lang, { education: profile.education as string, city: profile.city as string });
  const at = (href: string) => path(lang, href);
  const out: Evidence[] = localize(content, lang, readings).map((r) => ({ id: `ev.reading.${r.id}`, title: `${r.value} · ${r.label}`, text: `${r.detail.evidence} (${r.window})`, href: at(READING_PAGE[r.id]!), stack: [], study: false }));
  for (const p of localize(content, lang, projects)) {
    const base = { title: p.title, href: at(`/projetos/${p.slug}`), study: p.badge === "Estudo" };
    out.push({ ...base, id: `ev.project.${p.slug}`, text: `${p.summary} ${p.role}, ${p.period}.`, stack: p.stack });
    out.push({ ...base, id: `ev.project.${p.slug}.how`, text: p.architecture, stack: [] });
    p.evidence.forEach((e, i) => out.push({ ...base, id: `ev.project.${p.slug}.${i + 1}`, text: e, stack: [] }));
  }
  localize(content, lang, positions).forEach((p, i) => {
    const title = [p.title, p.period].filter(Boolean).join(" · "), school = i >= 2;
    out.push({ id: `ev.${school ? "education" : "position"}.${i}`, title, text: school && p.active ? `${p.where}. ${t("Em andamento")}.` : p.where, href: at("/#experiencia"), stack: [], study: false });
    p.goals.forEach((g, k) => out.push({ id: `ev.work.${k}`, title: p.where, text: g, href: at("/#experiencia"), stack: [], study: false }));
  });
  cv[lang].skills.list.forEach(([title, text], i) => out.push({ id: `ev.resume.${i}`, title: `${t("Currículo")} · ${title}`, text, href: at(profile.links.cv), stack: [], study: i === 1 }));
  out.push({ id: "ev.languages", title: t("Idiomas"), text: `${localize(content, lang, languages).join(", ")}.`, href: at("/#experiencia"), stack: [], study: false });
  out.push({ id: "ev.contact", title: t("Contato"), text: `${profile.email} · LinkedIn: ${profile.links.linkedin}`, href: at("/#contato"), stack: [], study: false });
  out.push({ id: "ev.profile", title: profile.name, text: `${profile.role}. ${me.education}. ${me.city}.`, href: at("/#sobre"), stack: [], study: false });
  out.push({ id: "ev.site", title: "leandrojerse.com", text: t("Este site é um jogo em pixel art com cinco salas, feito com Astro, React e Tailwind. Toda a arte foi escrita em código."), href: at("/"), stack: [], study: false });
  // Leandro's own words (2026-12-22), lightly edited; the agent's internal name stays out
  for (const [id, title, text] of [
    ["why", t("Por que computação"), t("Escolhi a computação e a automação porque são áreas que amo. Desde pequeno sempre gostei de jogos com essas temáticas.")],
    ["proud", t("Do que mais me orgulho"), t("Tenho mais orgulho dos meus projetos da NASA e do agente de IA em produção que atende um alto volume de clientes.")],
    ["next", t("O que busco agora"), t("Busco aperfeiçoar meu repertório e as aplicações práticas em IA.")],
  ] as const) out.push({ id: `ev.voice.${id}`, title, text, href: at("/#sobre"), stack: [], study: false });
  return out;
}
