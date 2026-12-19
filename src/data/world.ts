import type { LocationId } from "../lib/world/map";
import { profile } from "./profile";

export type WorldActionKind = "copy-email" | "close" | "goto-shield" | "story-continue" | "story-restart";
export interface WorldAction { label: string; href?: string; download?: boolean; action?: WorldActionKind; external?: boolean }
export interface WorldEntry { title: string; text: string; actions: WorldAction[] }

/** Dialog copy for the overworld places. Facts come from readings.ts / projects.ts / profile.ts (PRODUCT.md §5). */
export const WORLD: Record<LocationId, WorldEntry> = {
  ufu: {
    title: "Placa da UFU",
    text: `${profile.education}. Foi aqui que começou a vontade de tirar modelos de IA dos notebooks e colocá-los no mundo real.`,
    actions: [{ label: "Ver formação e experiência", href: "#experiencia" }],
  },
  noise: {
    title: "Pedra do Ruído",
    text: "O choque de levar LLMs para produção: respostas imprevisíveis, dados sujos, alucinações e custos saindo do controle. Corte o mato e derrote os Slimes da Alucinação para abrir a passagem.",
    actions: [{ label: "Ver o Escudo de Validação", action: "goto-shield" }],
  },
  forge: {
    title: "Forja dos Agentes",
    text: "Aqui o agente de cobrança roda em produção: −90% no custo mensal (≈ US$ 9.000 → US$ 900, jul–ago/2026) e 762 atendimentos com mensagens em set/2026.",
    actions: [
      { label: "Ler o case", href: "/projetos/agente-cobranca" },
      { label: "Testar o Escudo de Validação", href: "#playground" },
    ],
  },
  temple: {
    title: "Templo da Visão",
    text: "TCC na UFU: 9 sistemas de detecção comparados no VISEM-Tracking, do limiar clássico ao Faster R-CNN. Melhor F1: 0,72.",
    actions: [
      { label: "Ver o vídeo e o comparador", href: "#projeto-tcc-visem" },
      { label: "Ler o case", href: "/projetos/tcc-visem" },
    ],
  },
  tower: {
    title: "Torre das Estrelas",
    text: "Menção honrosa no NASA Space Apps 2025 com o FINSTREAM. Líder técnico do Gaiapus no Space Apps 2026. 4º e 9º lugar no Biochallenge 2025, fase Sudeste.",
    actions: [
      { label: "Gaiapus", href: "/projetos/gaiapus" },
      { label: "FINSTREAM", href: "/projetos/finstream" },
      { label: "LAMAU e AACD", href: "/projetos/lamau-iot" },
    ],
  },
  chest: {
    title: "Você obteve o Currículo!",
    text: `Currículo em PDF de ${profile.name}, ${profile.role}.`,
    actions: [{ label: "Baixar o PDF", href: profile.links.cv, download: true }],
  },
  sign: {
    title: "Placa de Contato",
    text: "Fale comigo sobre agentes em produção, RAG, avaliação de LLMs e pesquisa aplicada.",
    actions: [
      { label: "Copiar e-mail", action: "copy-email" },
      { label: "LinkedIn", href: profile.links.linkedin, external: true },
      { label: "GitHub", href: profile.links.github, external: true },
    ],
  },
};
