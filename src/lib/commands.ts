import type { Theme } from "./theme";

export interface CommandCtx {
  navigate: (href: string) => void;
  copyEmail: () => void;
  setTheme: (t: Theme) => void;
  openTerminal: () => void;
  download: (href: string) => void;
}

export interface CommandEnv {
  /** Whether a page target exists: a section id (e.g. "projetos") or a route name (e.g. "arquivo"). */
  hasTarget: (target: string) => boolean;
  hasTerminal: boolean;
}

const ALL_AVAILABLE: CommandEnv = { hasTarget: () => true, hasTerminal: true };

export interface Command {
  id: string;
  /** Section id or route name this command needs; absent = always available. */
  target?: string;
  label: string;
  group: "Navegar" | "Projetos" | "Ações";
  keywords?: string;
  run: (ctx: CommandCtx) => void;
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function buildCommands(env: CommandEnv = ALL_AVAILABLE): Command[] {
  const go = (id: string, label: string, href: string, group: Command["group"] = "Navegar"): Command =>
    ({ id, label, group, target: href.replace(/^\/#?/, ""), run: (c) => c.navigate(href) });
  const cmds: Command[] = [
    go("go-sobre", "Ir para Sobre", "/#sobre"),
    go("go-leituras", "Ir para Evidências", "/#evidencias"),
    go("go-projetos", "Ir para Projetos", "/#projetos"),
    go("go-lab", "Ir para Lab", "/#lab"),
    go("go-playground", "Abrir playground de guardrail", "/#playground"),
    go("go-vitrine", "Ir para Vitrine audiovisual", "/#vitrine"),
    go("go-experiencia", "Ir para Experiência", "/#experiencia"),
    go("go-contato", "Ir para Contato", "/#contato"),
    go("go-arquivo", "Abrir arquivo de repositórios", "/arquivo"),
    go("proj-tcc", "Projeto: TCC VISEM-Tracking", "/#projeto-tcc-visem", "Projetos"),
    go("proj-agente", "Projeto: agente de cobrança em produção", "/#projeto-agente-cobranca", "Projetos"),
    go("proj-gaiapus", "Projeto: Gaiapus (NASA Space Apps 2026)", "/#projeto-gaiapus", "Projetos"),
    go("proj-harness", "Projeto: Sports Nutrition Agent Harness", "/#projeto-nutrition-harness", "Projetos"),
    go("proj-stylai", "Projeto: StylAI", "/#projeto-stylai", "Projetos"),
    { id: "copy-email", label: "Copiar e-mail", group: "Ações", keywords: "contato email", run: (c) => c.copyEmail() },
    { id: "download-cv", label: "Baixar currículo (PDF)", group: "Ações", keywords: "cv resume", run: (c) => c.download("/media/curriculo-leandro-marques.pdf") },
    { id: "open-terminal", target: "@terminal", label: "Abrir terminal leandro.py", group: "Ações", keywords: "shell console", run: (c) => c.openTerminal() },
    { id: "theme-lab", label: "Tema escuro (AI Lab)", group: "Ações", run: (c) => c.setTheme("lab") },
    { id: "theme-editorial", label: "Tema claro (Editorial)", group: "Ações", run: (c) => c.setTheme("editorial") },
    { id: "theme-crt", label: "Tema terminal (CRT)", group: "Ações", run: (c) => c.setTheme("crt") },
  ];
  return cmds.filter((c) => !c.target || (c.target === "@terminal" ? env.hasTerminal : env.hasTarget(c.target)));
}

/** Case- and accent-insensitive filter; word-prefix matches rank before substring matches. */
export function filterCommands(cmds: Command[], query: string): Command[] {
  const q = fold(query.trim());
  if (!q) return cmds;
  const scored: { c: Command; s: number }[] = [];
  for (const c of cmds) {
    const hay = fold(`${c.label} ${c.keywords ?? ""}`);
    if (hay.split(/[\s():·-]+/).some((w) => w.startsWith(q))) scored.push({ c, s: 0 });
    else if (hay.includes(q)) scored.push({ c, s: 1 });
  }
  return scored.sort((a, b) => a.s - b.s).map((x) => x.c);
}
