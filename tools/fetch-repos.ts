/// <reference types="bun" />
/**
 * Regenerates src/data/repos.json from the GitHub CLI (public repos only).
 * Run: bun tools/fetch-repos.ts
 * Areas: kept from the previous catalog when known, otherwise inferred from name/language.
 */
import { readFileSync, writeFileSync } from "node:fs";

interface GhRepo { name: string; description: string; primaryLanguage: { name: string } | null; isFork: boolean; url: string; homepageUrl: string; pushedAt: string }
interface OldRepo { name: string; area?: string }

const raw = Bun.spawnSync(["gh", "repo", "list", "LeandroJerse", "--visibility", "public", "--limit", "300", "--json", "name,description,primaryLanguage,isFork,url,homepageUrl,pushedAt"]);
if (raw.exitCode !== 0) throw new Error(raw.stderr.toString());
const list = JSON.parse(raw.stdout.toString()) as GhRepo[];

let old: OldRepo[] = [];
try { old = JSON.parse(readFileSync("../_ref_portifolio_antigo/assets/repos.json", "utf8")) as OldRepo[]; } catch { /* no previous catalog */ }
const known = new Map(old.filter((o) => o.area).map((o) => [o.name, o.area!]));

const infer = (r: GhRepo): string => {
  const n = `${r.name} ${r.description}`.toLowerCase();
  if (/nasa|gaiapus|visem|tcc|ai|nutrition|neuron|neur|opencv|image|research/.test(n)) return "IA e dados";
  if (/esp32|mqtt|iot|sensor|rust/.test(n)) return "Sistemas e IoT";
  if (/cg|vr|game|minigame/.test(n)) return "Gráficos e jogos";
  if (/java|spring|api|flask|node/.test(n)) return "Back-end";
  return "Web e mobile";
};

const repos = list
  .filter((r) => r.name !== "leandrojerse.com")
  .map((r) => ({
    name: r.name,
    description: r.description || null,
    language: r.primaryLanguage?.name ?? null,
    area: known.get(r.name) ?? infer(r),
    fork: r.isFork,
    url: r.url,
    homepage: r.homepageUrl || null,
    updated: r.pushedAt.slice(0, 10),
  }))
  .sort((a, b) => b.updated.localeCompare(a.updated));

writeFileSync("src/data/repos.json", JSON.stringify(repos, null, 2) + "\n");
console.log(`${repos.length} public repos`);
