import { WORLD, type WorldEntry } from "./world";
import { profile } from "./profile";
import type { LocationId } from "../lib/world/map";
import type { Story } from "../lib/world/story";

export type DialogKey = LocationId | "prologue";

/**
 * Dialog copy for "A Crônica do Engenheiro". Facts come from readings.ts, projects.ts and profile.ts:
 * best F1 0,72 is Faster R-CNN (YOLO11s 0,7185); StylAI role is development and design.
 */
export function storyEntry(key: DialogKey, s: Story, opts: { bossDown: boolean }): WorldEntry {
  switch (key) {
    case "prologue":
      return {
        title: "Prólogo — O Despertar em Uberlândia",
        text: "Em Uberlândia-MG, um estudante de Ciência da Computação da UFU decidiu que modelos de IA não deveriam viver presos em notebooks. Hora de colocar código em produção. Use a espada para cortar o mato alto e abrir caminho até a Forja.",
        actions: [{ label: "Começar a jornada", action: "close" }],
      };
    case "forge":
      return {
        title: "Ato I — A Forja dos Agentes",
        text: `${opts.bossDown ? "Alucinação contida! " : ""}Na Forja, um agente de cobrança roda em produção com guardrails determinísticos: −90% no custo mensal (≈ US$ 9.000 → US$ 900, jul–ago/2026) e 762 atendimentos em set/2026, com custo e tokens medidos.`,
        actions: [
          { label: "Ver o Escudo de Validação", action: "goto-shield" },
          ...(s.act < 2 ? [{ label: "Continuar a jornada", action: "story-continue" as const }] : []),
          { label: "Ler o case", href: "/projetos/agente-cobranca" },
        ],
      };
    case "temple":
      return {
        title: "Ato II — O Templo da Visão",
        text: `Aqui a pesquisa encontra a precisão: no TCC na UFU, 9 sistemas de visão computacional foram comparados no VISEM-Tracking. O melhor F1 foi 0,72, com Faster R-CNN; o YOLO11s chegou a 0,7185.${s.explorer ? " Explorador completo: você visitou o Templo e a Torre!" : ""}`,
        actions: WORLD.temple.actions,
      };
    case "tower":
      return {
        title: "Ato II — A Torre das Estrelas",
        text: `Nos hackathons, o ritmo acelera: menção honrosa no NASA Space Apps 2025 com o FINSTREAM, líder técnico do Gaiapus no Space Apps 2026 e 4º e 9º lugar no Biochallenge 2025, fase Sudeste.${s.explorer ? " Explorador completo: você visitou o Templo e a Torre!" : ""}`,
        actions: WORLD.tower.actions,
      };
    case "chest":
      return {
        title: "Epílogo — O Baú do Futuro",
        text: "Você concluiu a crônica! Hoje atuo como AI Engineer e desenvolvo a StylAI, levando IA para um produto de estilo real. Que tal construirmos o próximo capítulo juntos?",
        actions: [
          { label: "Baixar Currículo (PDF)", href: profile.links.cv, download: true },
          { label: "Entrar em Contato", href: "#contato" },
          { label: "Reiniciar História", action: "story-restart" },
        ],
      };
    case "sign":
      return WORLD.sign;
  }
}
