import { profile } from "./profile";

export type WorldActionKind = "copy-email" | "close" | "goto-shield" | "story-restart";
export interface WorldAction { label: string; href?: string; download?: boolean; action?: WorldActionKind; external?: boolean }
export interface WorldEntry { title: string; text: string; actions: WorldAction[] }

/** Dialog copy for the overworld places. Facts come from readings.ts / projects.ts / profile.ts (PRODUCT.md §5). */
export const WORLD: Record<"ufu" | "noise" | "sign" | "library", WorldEntry> & Record<"temple" | "tower", Pick<WorldEntry, "actions">> = {
  ufu: {
    title: "Placa da UFU",
    text: `${profile.education}. Foi aqui que começou a vontade de tirar modelos de IA dos notebooks e colocá-los no mundo real.`,
    actions: [{ label: "Ver formação e experiência", href: "#experiencia" }],
  },
  library: {
    title: "Biblioteca do Conhecimento",
    text: "O Arquivista guarda cada registro público desta jornada. Faça uma pergunta: ele responde com a evidência ao lado ou admite que não encontrou.",
    actions: [
      { label: "Abrir em página inteira", href: "/arquivista" },
      { label: "Cruzar com uma vaga", href: "/recrutador" },
    ],
  },
  noise: {
    title: "Pedra do Ruído",
    text: "O choque de levar LLMs para produção: respostas imprevisíveis, dados sujos, alucinações e custos saindo do controle. Corte o mato e desfaça as Alucinações para abrir a passagem.",
    actions: [{ label: "Ver o Escudo de Validação", action: "goto-shield" }],
  },
  temple: {
    actions: [
      { label: "Ver o vídeo e o comparador", href: "#projeto-tcc-visem" },
      { label: "Ler o case", href: "/projetos/tcc-visem" },
    ],
  },
  tower: {
    actions: [
      { label: "Gaiapus", href: "/projetos/gaiapus" },
      { label: "FINSTREAM", href: "/projetos/finstream" },
      { label: "LAMAU e AACD", href: "/projetos/lamau-iot" },
    ],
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
