import { localize, pick, type Lang } from "../i18n";
import { worldText } from "../i18n/world";
import { WORLD, type WorldEntry } from "./world";
import { profile } from "./profile";
import type { LocationId } from "../lib/world/map";
import { isExplorer, type Story } from "../lib/world/story";

export type DialogKey = LocationId;

/**
 * Dialog copy for "A Crônica do Engenheiro". Facts come from readings.ts, projects.ts and profile.ts:
 * best F1 0,72 is Faster R-CNN (YOLO11s 0,7185); Leandro co-founded StylAI (confirmed 2026-12-19).
 */
export function storyEntry(key: DialogKey, s: Story, lang: Lang = "pt"): WorldEntry {
  const entry = localize(worldText, lang, sourceEntry(key));
  const complete = (key === "temple" || key === "tower") && isExplorer(s);
  return complete ? { ...entry, text: `${entry.text} ${pick(worldText, lang, "Explorador completo: você ativou os dois altares!")}` } : entry;
}

/** The Portuguese source of a dialog. */
export function sourceEntry(key: DialogKey): WorldEntry {
  switch (key) {
    case "tree":
      return {
        title: "A Clareira das Origens",
        text: "Em Uberlândia-MG, um estudante de Ciência da Computação da UFU decidiu que modelos de IA não deveriam viver presos em notebooks. A árvore despertou, e a trilha para o leste também.",
        actions: [{ label: "Ver formação e experiência", href: "#experiencia" }, { label: "Seguir a trilha", action: "close" }],
      };
    case "forge":
      return {
        title: "Sala 3 — A Forja em Chamas",
        text: "O caos foi domado com engenharia: um agente de cobrança roda em produção com guardrails determinísticos, derrubando o custo mensal em −90% (≈ US$ 9.000 → US$ 900, jul–ago/2026) e sustentando 4.602 atendimentos de 1 a 22/dez/2026. As chamas se acalmam e o portal norte se abre.",
        actions: [
          { label: "Ver o Escudo de Validação", action: "goto-shield" },
          { label: "Ler o case", href: "/projetos/agente-cobranca" },
          { label: "Seguir para o Templo", action: "close" },
        ],
      };
    case "temple":
      return {
        title: "Sala 4 — O Altar da Visão",
        text: "Aqui a pesquisa encontra a precisão: no TCC na UFU, 9 sistemas de visão computacional foram comparados no VISEM-Tracking. O melhor F1 foi 0,72, com Faster R-CNN; o YOLO11s chegou a 0,7185.",
        actions: WORLD.temple.actions,
      };
    case "tower":
      return {
        title: "Sala 4 — O Altar das Estrelas",
        text: "Nos hackathons, o ritmo acelera: menção honrosa no NASA Space Apps 2025 com o FINSTREAM, líder técnico do Gaiapus no Space Apps 2026 e 4º e 9º lugar no Biochallenge 2025, fase Sudeste.",
        actions: WORLD.tower.actions,
      };
    case "chest":
      return {
        title: "Sala 5 — O Cume do Futuro",
        text: "Você concluiu a crônica! Hoje atuo como AI Engineer e co-fundo a StylAI, levando IA generativa para produtos reais. Que tal construirmos o próximo capítulo juntos?",
        actions: [
          { label: "Baixar Currículo (PDF)", href: profile.links.cv, download: true },
          { label: "Entrar em Contato", href: "#contato" },
          { label: "Jogar Novamente", action: "story-restart" },
        ],
      };
    case "sign":
      return WORLD.sign;
    case "ufu":
      return WORLD.ufu;
    case "library":
      return WORLD.library;
    case "noise":
      return WORLD.noise;
  }
}
