import { profile } from "../data/profile";
import { featured, lab } from "../data/projects";
import { readings } from "../data/readings";

/** Plain-text profile for AI agents and recruiters (llmstxt.org style), generated from site data. */
export function buildLlmsTxt(): string {
  const out: string[] = [
    `# ${profile.name}`,
    "",
    `> ${profile.role}. Agentes LLM em produção com custo e qualidade medidos, visão computacional e IoT. ${profile.education}. ${profile.city}.`,
    "",
    "## Contato",
    `- E-mail: ${profile.email}`,
    `- LinkedIn: ${profile.links.linkedin}`,
    `- GitHub: ${profile.links.github}`,
    `- Currículo: https://leandrojerse.com${profile.links.cv}`,
    "",
    "## Métricas",
    ...readings.map((r) => `- ${r.value}: ${r.label} (${r.window}). ${r.detail.evidence}`),
    "",
    "## Projetos em destaque",
  ];
  for (const p of featured) {
    out.push("", `### ${p.title}`, `${p.badge} · ${p.period} · ${p.role}`, p.summary, `Stack: ${p.stack.join(", ")}`, ...p.evidence.map((e) => `- ${e}`));
    for (const l of p.links) out.push(`- ${l.label}: ${l.href}`);
    out.push(`- Case: https://leandrojerse.com/projetos/${p.slug}`);
  }
  out.push("", "## Outros projetos", ...lab.map((p) => `- ${p.title}: ${p.summary} ${p.links[0]?.href ?? ""}`.trim()));
  out.push("", "## Arquivo", "- Todos os repositórios públicos: https://leandrojerse.com/arquivo", "");
  return out.join("\n");
}
