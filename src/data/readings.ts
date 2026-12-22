export interface Reading {
  id: string;
  value: string;
  label: string;
  window: string;
  size: "lg" | "md" | "sm";
  /** LED: lit = measured in production; outline = research/competition. */
  kind: "production" | "research";
  detail: { problem: string; architecture: string; evidence: string };
}

/** Source: portfolio-inventory/report.md + decisions in PRODUCT.md §5 (metrics yes, internal names no). */
export const readings: Reading[] = [
  {
    id: "cost",
    value: "−90%",
    label: "custo mensal de um agente de cobrança",
    window: "jul–ago/2026",
    size: "lg",
    kind: "production",
    detail: {
      problem: "O agente em produção custava cerca de US$ 9.000 por mês.",
      architecture: "Reduzi a janela de contexto enviada a cada chamada e reorganizei os fallbacks entre modelos.",
      evidence: "Custo mensal caiu para cerca de US$ 900, medido entre julho e agosto de 2026.",
    },
  },
  {
    id: "volume",
    value: "4.602",
    label: "atendimentos",
    window: "1 a 22/dez/2026",
    size: "md",
    kind: "production",
    detail: {
      problem: "Cobrança por mensagem exigia atendimento humano em cada contato.",
      architecture: "Agente LLM em Python que identifica o cliente, consulta cobranças, gera pagamentos, lê áudio, imagens e documentos e passa a conversa a uma pessoa com um resumo.",
      evidence: "4.602 atendimentos conduzidos entre 1 e 22 de dezembro de 2026. O número mede volume, não conversão.",
    },
  },
  {
    id: "tcc",
    value: "F1 0,72",
    label: "melhor detecção entre 9 sistemas",
    window: "TCC · UFU · 2026",
    size: "md",
    kind: "research",
    detail: {
      problem: "Detectar e rastrear espermatozoides em vídeos de microscopia (VISEM-Tracking).",
      architecture: "Nove sistemas comparados: limiarização clássica, híbridos com SVM, YOLO11s e Faster R-CNN, com avaliação por IoU e pareamento.",
      evidence: "Faster R-CNN chegou a F1 0,7248 e YOLO11s a 0,7185; os clássicos ficaram entre 0,40 e 0,67.",
    },
  },
  {
    id: "nasa",
    value: "Menção honrosa",
    label: "NASA Space Apps · FINSTREAM",
    window: "2025",
    size: "sm",
    kind: "research",
    detail: {
      problem: "Monitorar a costa com dados de satélite.",
      architecture: "Dados NASA SWOT e MODIS com telemetria sintética e rede neural multissaída em TensorFlow/Keras.",
      evidence: "Menção honrosa no NASA International Space Apps Challenge 2025. Coordenei a equipe.",
    },
  },
  {
    id: "bio",
    value: "4º e 9º",
    label: "Biochallenge, fase Sudeste",
    window: "2025",
    size: "sm",
    kind: "research",
    detail: {
      problem: "Acessibilidade com a AACD no laboratório LAMAU da UFU.",
      architecture: "Protótipos de acessibilidade e IoT com ESP32, MQTT e AWS IoT.",
      evidence: "Duas equipes que liderei ficaram em 4º e 9º lugar na fase Sudeste.",
    },
  },
  {
    id: "gaiapus",
    value: "Gaiapus",
    label: "líder técnico · NASA Space Apps",
    window: "2026",
    size: "sm",
    kind: "research",
    detail: {
      problem: "Ajudar produtores a adaptar o plantio às mudanças de chuva.",
      architecture: "Pipeline com dados NASA GPM IMERG, modelo MLP e apresentação interativa em WebGL.",
      evidence: "Simulação histórica de seis safras em Sorriso (MT), com apresentação e slides públicos.",
    },
  },
];

/** The "cost" reading drawn to scale. Both values are approximate, as stated in its evidence. */
export const costDrop = [
  { when: "Antes", usd: 9000, label: "cerca de US$ 9.000" },
  { when: "Depois", usd: 900, label: "cerca de US$ 900" },
] as const;
