export interface Position { title: string; where: string; period: string; active: boolean; goals: string[] }

/** Work and education, newest first. Source: reviewed résumé and PRODUCT.md §5. */
export const positions: Position[] = [
  {
    title: "AI Engineer",
    where: "Finza · equipe de IA e Automações (Finza e Blips)",
    period: "ago/2026 – hoje",
    active: true,
    goals: [
      "Reduzi o custo mensal de um agente de cerca de US$ 9.000 para US$ 900 (jul–ago/2026), otimizando a janela de contexto e os fallbacks.",
      "Desenvolvi agentes de cobrança e de diagnóstico operacional e conduzo a migração de n8n para Python, Agno e FastAPI.",
      "OCR multimodal, transcrição de áudio e guardrails determinísticos; LiteLLM e Langfuse para rastrear execução, tokens e custo.",
      "RAG com chunking semântico, embeddings e busca vetorial; ferramentas MCP de pagamento com controle de concorrência e testes.",
      "Avaliação de prompts com golden sets, LLM-as-a-judge e checks determinísticos.",
    ],
  },
  { title: "AI Engineer Intern", where: "Finza · equipe de IA e Automações", period: "ago/2025 – ago/2026", active: false, goals: [] },
  { title: "Bacharelado em Ciência da Computação", where: "Universidade Federal de Uberlândia", period: "2023 – dez/2026", active: false, goals: [] },
  { title: "Computação Gráfica", where: "IFTM", period: "", active: false, goals: [] },
];

/** English B1 confirmed by Leandro (master-profile, 2026-12-08); it replaces the older A2. */
export const languages: string[] = ["Português nativo", "Espanhol avançado em conversação", "Inglês intermediário (B1)", "Italiano, noções básicas"];
