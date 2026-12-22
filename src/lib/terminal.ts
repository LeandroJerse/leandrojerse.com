import type { Theme } from "./theme";
import { profile } from "../data/profile";
import { projects } from "../data/projects";
import { localize, translator, type Lang } from "../i18n";
import { content } from "../i18n/content";

export type Effect =
  | { type: "theme"; theme: Theme }
  | { type: "guardrail"; scenario: "a" | "b" | "c" }
  | { type: "open-project"; slug: string }
  | { type: "sound"; on: boolean }
  | { type: "clear" };

export interface Result { lines: string[]; effects: Effect[] }

type CommandId = "help" | "whoami" | "stack" | "projects" | "contact" | "theme" | "guardrail" | "open" | "sound" | "clear";
const IDS: readonly CommandId[] = ["help", "whoami", "stack", "projects", "contact", "theme", "guardrail", "open", "sound", "clear"];
/** Commands that change with the language; the others are the same everywhere. */
const NAMES: Record<Lang, Partial<Record<CommandId, string>>> = {
  pt: { projects: "projetos", contact: "contato", theme: "tema", open: "abrir", sound: "som" },
  en: {},
  es: { projects: "proyectos", contact: "contacto", theme: "tema", open: "abrir", sound: "sonido" },
};
const THEMES: Record<Lang, Record<string, Theme>> = {
  pt: { dia: "day", noite: "night", claro: "day", escuro: "night" },
  en: { day: "day", night: "night", light: "day", dark: "night" },
  es: { "día": "day", noche: "night", claro: "day", oscuro: "night" },
};
const ANY_THEME: Record<string, Theme> = { ...THEMES.pt, ...THEMES.en, ...THEMES.es, dia: "day" };
const SLUGS = projects.map((p) => p.slug);

export const commandName = (id: CommandId, lang: Lang): string => NAMES[lang][id] ?? id;

/** A command typed in any of the three languages works on every page. */
const resolve = (typed: string): CommandId | undefined => IDS.find((id) => id === typed || Object.values(NAMES).some((n) => n[id] === typed));

const ok = (lines: string[], effects: Effect[] = []): Result => ({ lines, effects });

export function runCommand(input: string, lang: Lang = "pt"): Result {
  const t = translator(lang);
  const name = (id: CommandId) => commandName(id, lang);
  const themes = Object.keys(THEMES[lang]).slice(0, 2);
  const [rawCmd = "", ...rest] = input.trim().toLowerCase().split(/\s+/);
  const arg = rest.join(" ");
  if (!rawCmd) return ok([]);
  switch (resolve(rawCmd)) {
    case "help": {
      const row = (usage: string, about = "") => `  ${usage.padEnd(24)}${about}`.trimEnd();
      return ok([
        t("Comandos:"),
        row("whoami", t("quem sou")),
        row("stack", t("ferramentas que uso")),
        row(name("projects"), t("lista os projetos")),
        row(`${name("open")} <${t("projeto")}>`, t("rola até o projeto e abre o case")),
        row("guardrail <a|b|c>", t("roda um cenário do playground")),
        row(`${name("theme")} <${themes.join("|")}>`),
        row(`${name("sound")} <on|off>`, t("clique mecânico")),
        row(name("contact"), t("e-mail e links")),
        row("clear", t("limpa a tela")),
        t("TAB completa, ↑ e ↓ navegam no histórico."),
      ]);
    }
    case "whoami": { const me = localize(content, lang, { city: profile.city as string, education: profile.education as string }); return ok([profile.name, `${profile.role} · ${me.city}`, me.education]); }
    case "stack": return ok([`${t("IA")}: Python, Agno, FastAPI, MCP, RAG, LiteLLM, Langfuse`, `${t("Visão")}: OpenCV, YOLO11s, PyTorch, scikit-learn`, "Web: TypeScript, React, Astro, Supabase", "IoT: ESP32, MQTT, AWS IoT"]);
    case "projects": return ok(localize(content, lang, projects).map((p) => `  ${p.slug.padEnd(18)} ${p.title}`));
    case "contact": return ok([`${t("e-mail").padEnd(8)} ${profile.email}`, `linkedin ${profile.links.linkedin}`, `github   ${profile.links.github}`]);
    case "theme": {
      const theme = Object.hasOwn(ANY_THEME, arg) ? ANY_THEME[arg] : undefined;
      return theme ? ok([t("Tema: {name}.", { name: arg })], [{ type: "theme", theme }]) : ok([t("Use: {usage}", { usage: `${name("theme")} ${themes.join(" | ")}` })]);
    }
    case "guardrail":
      return arg === "a" || arg === "b" || arg === "c" ? ok([t("Rodando o cenário {id}…", { id: arg.toUpperCase() })], [{ type: "guardrail", scenario: arg }]) : ok([t("Use: {usage}", { usage: "guardrail a | b | c" })]);
    case "open":
      return SLUGS.includes(arg) ? ok([t("Abrindo {slug}…", { slug: arg })], [{ type: "open-project", slug: arg }]) : ok([t("Projeto não encontrado. Digite {command} para ver a lista.", { command: name("projects") })]);
    case "sound":
      return arg === "on" || arg === "off" ? ok([t(arg === "on" ? "Som ligado." : "Som desligado.")], [{ type: "sound", on: arg === "on" }]) : ok([t("Use: {usage}", { usage: `${name("sound")} on | off` })]);
    case "clear": return ok([], [{ type: "clear" }]);
    default: return ok([t("Comando não encontrado: {command}. Digite help.", { command: rawCmd })]);
  }
}

export function complete(prefix: string, lang: Lang = "pt"): string[] {
  const lower = prefix.toLowerCase();
  const sp = lower.indexOf(" ");
  if (sp === -1) return IDS.map((id) => commandName(id, lang)).filter((c) => c.startsWith(lower));
  const cmd = lower.slice(0, sp);
  const partial = lower.slice(sp + 1).trim();
  const id = resolve(cmd);
  const args = id === "theme" ? Object.keys(THEMES[lang]) : id === "guardrail" ? ["a", "b", "c"] : id === "open" ? SLUGS : id === "sound" ? ["on", "off"] : [];
  return args.filter((a) => a.startsWith(partial)).map((a) => `${cmd} ${a}`);
}
