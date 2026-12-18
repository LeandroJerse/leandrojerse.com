import type { Theme } from "./theme";
import { profile } from "../data/profile";
import { projects } from "../data/projects";

export type Effect =
  | { type: "theme"; theme: Theme }
  | { type: "guardrail"; scenario: "a" | "b" | "c" }
  | { type: "open-project"; slug: string }
  | { type: "sound"; on: boolean }
  | { type: "calibrate" }
  | { type: "clear" };

export interface Result { lines: string[]; effects: Effect[] }

const THEMES: Record<string, Theme> = { escuro: "lab", claro: "editorial", terminal: "crt" };
const SLUGS = projects.map((p) => p.slug);

const HELP = [
  "Comandos:",
  "  whoami                  quem sou",
  "  stack                   ferramentas que uso",
  "  projetos                lista os projetos",
  "  abrir <projeto>         rola até o projeto e abre o case",
  "  guardrail <a|b|c>       roda um cenário do playground",
  "  tema <escuro|claro|terminal>",
  "  som <on|off>            clique mecânico",
  "  calibrar                zera o ruído do osciloscópio",
  "  contato                 e-mail e links",
  "  clear                   limpa a tela",
  "TAB completa, ↑ e ↓ navegam no histórico.",
];

const ARGS: Record<string, string[]> = {
  tema: Object.keys(THEMES),
  guardrail: ["a", "b", "c"],
  abrir: SLUGS,
  som: ["on", "off"],
};
const COMMANDS = ["help", "whoami", "stack", "projetos", "contato", "tema", "guardrail", "abrir", "som", "calibrar", "clear"];

const ok = (lines: string[], effects: Effect[] = []): Result => ({ lines, effects });

export function runCommand(input: string): Result {
  const [rawCmd = "", ...rest] = input.trim().toLowerCase().split(/\s+/);
  const arg = rest.join(" ");
  if (!rawCmd) return ok([]);
  switch (rawCmd) {
    case "help": return ok(HELP);
    case "whoami": return ok([`${profile.name}`, `${profile.role} · ${profile.city}`, profile.education]);
    case "stack": return ok(["IA: Python, Agno, FastAPI, MCP, RAG, LiteLLM, Langfuse", "Visão: OpenCV, YOLO11s, PyTorch, scikit-learn", "Web: TypeScript, React, Astro, Supabase", "IoT: ESP32, MQTT, AWS IoT"]);
    case "projetos": return ok(projects.map((p) => `  ${p.slug.padEnd(18)} ${p.title}`));
    case "contato": return ok([`e-mail   ${profile.email}`, `linkedin ${profile.links.linkedin}`, `github   ${profile.links.github}`]);
    case "tema": {
      const t = THEMES[arg];
      return t ? ok([`Tema: ${arg}.`], [{ type: "theme", theme: t }]) : ok(["Use: tema escuro | claro | terminal"]);
    }
    case "guardrail":
      return arg === "a" || arg === "b" || arg === "c" ? ok([`Rodando o cenário ${arg.toUpperCase()}…`], [{ type: "guardrail", scenario: arg }]) : ok(["Use: guardrail a | b | c"]);
    case "abrir":
      return SLUGS.includes(arg) ? ok([`Abrindo ${arg}…`], [{ type: "open-project", slug: arg }]) : ok([`Projeto não encontrado. Digite projetos para ver a lista.`]);
    case "som":
      return arg === "on" || arg === "off" ? ok([`Som ${arg === "on" ? "ligado" : "desligado"}.`], [{ type: "sound", on: arg === "on" }]) : ok(["Use: som on | off"]);
    case "calibrar": return ok(["Ruído zerado. Sinal calibrado."], [{ type: "calibrate" }]);
    case "clear": return ok([], [{ type: "clear" }]);
    default: return ok([`Comando não encontrado: ${rawCmd}. Digite help.`]);
  }
}

export function complete(prefix: string): string[] {
  const lower = prefix.toLowerCase();
  const sp = lower.indexOf(" ");
  if (sp === -1) return COMMANDS.filter((c) => c.startsWith(lower));
  const cmd = lower.slice(0, sp);
  const partial = lower.slice(sp + 1).trim();
  return (ARGS[cmd] ?? []).filter((a) => a.startsWith(partial)).map((a) => `${cmd} ${a}`);
}
