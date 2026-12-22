export type Badge = "Em produção" | "Pesquisa / TCC" | "Premiado" | "Hardware / IoT" | "Hackathon" | "Open source" | "Produto" | "Cliente" | "Estudo";

export interface Project {
  slug: string;
  title: string;
  badge: Badge;
  featured: boolean;
  period: string;
  role: string;
  summary: string;
  stack: string[];
  problem: string;
  architecture: string;
  evidence: string[];
  links: { label: string; href: string }[];
}

/** Source of truth: portfolio-inventory/report.md, visem-sperm-tracking README, PRODUCT.md §5–6. */
export const projects: Project[] = [
  {
    slug: "agente-cobranca",
    title: "Agente de cobrança em produção",
    badge: "Em produção",
    featured: true,
    period: "2025 – hoje",
    role: "AI Engineer na equipe de IA e Automações (Finza e Blips)",
    summary: "Agente LLM que atende clientes por mensagem: identifica quem fala, consulta cobranças, gera pagamentos e passa a uma pessoa quando precisa.",
    stack: ["Python", "Agno", "FastAPI", "MCP", "RAG", "LiteLLM", "Langfuse"],
    problem: "Cobrança por mensagem dependia de atendimento humano em cada contato, e o primeiro agente custava cerca de US$ 9.000 por mês.",
    architecture: "Agente em Python com ferramentas MCP de pagamento (controle de concorrência e recuperação de falhas), RAG com chunking semântico e busca vetorial por contato, rastreamento de tokens e custo com LiteLLM e Langfuse, e avaliação de prompts com golden sets, LLM-as-a-judge e checks determinísticos.",
    evidence: [
      "Custo mensal de cerca de US$ 9.000 para US$ 900 (−90%) entre julho e agosto de 2026, otimizando janela de contexto e fallbacks.",
      "4.602 atendimentos entre 1 e 22 de dezembro de 2026 (mede volume, não conversão).",
      "Também lê áudio, imagens e documentos, entrega a conversa a uma pessoa com um resumo e responde a chamadas de outros agentes.",
      "Falha omitida ao registrar intenção de pagamento corrigida e validada em reteste controlado.",
      "Caso corporativo: sem código nem demo públicos. O playground da página inicial é uma simulação didática.",
    ],
    links: [],
  },
  {
    slug: "tcc-visem",
    title: "TCC: detecção e rastreamento em VISEM-Tracking",
    badge: "Pesquisa / TCC",
    featured: true,
    period: "abr – dez/2026",
    role: "Autor (Ciência da Computação, UFU)",
    summary: "Nove sistemas de detecção comparados em vídeos de microscopia, do limiar clássico ao Faster R-CNN, com avaliação reprodutível.",
    stack: ["Python", "OpenCV", "scikit-learn (SVM)", "YOLO11s", "PyTorch", "Faster R-CNN"],
    problem: "Detectar e acompanhar espermatozoides individuais em vídeos de microscopia, onde há aglomerados, células pequenas e baixo contraste.",
    architecture: "Seis pipelines clássicos e híbridos (limiarização, blobs e watershed, com e sem SVM) e três modelos modernos (YOLO11s, Faster R-CNN, SSDLite-MobileNetV3). Partições separadas de desenvolvimento, seleção e avaliação final, pareamento por IoU ≥ 0,50 e F1 de indivíduos agregado em cinco dobras.",
    evidence: [
      "Melhor F1 bruto: Faster R-CNN 0,7248. Melhor F1 de pipeline: Faster R-CNN 0,7188 e YOLO11s 0,7185.",
      "Os sistemas clássicos e híbridos ficaram entre 0,40 e 0,67.",
      "Repositório público com avaliador, suíte de testes e apresentação de defesa.",
    ],
    links: [
      { label: "Repositório", href: "https://github.com/LeandroJerse/visem-sperm-tracking" },
      { label: "Apresentação", href: "https://leandrojerse.github.io/visem-sperm-tracking/" },
      { label: "PDF da defesa", href: "https://github.com/LeandroJerse/visem-sperm-tracking/raw/apenasavaliacao-deteccao/apresentacao/apresentacao_defesa.pdf" },
      { label: "Apresentação científica", href: "https://leandrojerse.github.io/tcc-deteccao-individuos/" },
    ],
  },
  {
    slug: "gaiapus",
    title: "Gaiapus · NASA Space Apps 2026",
    badge: "Hackathon",
    featured: true,
    period: "nov/2026",
    role: "Líder técnico de um time de 5",
    summary: "Dados de chuva da NASA para simular como a safra reagiria a mudanças no plantio, com apresentação interativa.",
    stack: ["Python", "NASA GPM IMERG", "MLP", "React", "TypeScript", "MapLibre GL", "three.js"],
    problem: "Desafio Field Shift: adaptar decisões de plantio usando dados abertos da NASA sobre água e clima.",
    architecture: "Pipeline em Python com dados NASA GPM IMERG e um modelo MLP; front-end em React e TypeScript com mapa em MapLibre GL e cena 3D; apresentação em WebGL publicada no GitHub Pages.",
    evidence: [
      "Simulação histórica de sensibilidade em seis safras (2015/16 a 2020/21) para Sorriso (MT). São cenários sobre o passado, não previsões.",
      "Apresentação interativa e slides públicos.",
    ],
    links: [
      { label: "Apresentação", href: "https://leandrojerse.github.io/gaiapus-warm-welcome/" },
      { label: "Slides (PDF)", href: "https://leandrojerse.github.io/gaiapus-warm-welcome/slides/Gaiapus-NASA-Space-Apps-7-slides.pdf" },
      { label: "Repositório", href: "https://github.com/LeandroJerse/Gaiapus_nasa" },
    ],
  },
  {
    slug: "nutrition-harness",
    title: "Sports Nutrition Agent Harness",
    badge: "Open source",
    featured: true,
    period: "dez/2026",
    role: "Autor",
    summary: "Harness de agentes para nutrição esportiva baseada em evidência, com grafo de conhecimento em Neo4j.",
    stack: ["Python", "FastAPI", "React", "TypeScript", "Neo4j", "SQLite"],
    problem: "Planos de nutrição e divisão de treino costumam ignorar a composição corporal medida e as tabelas de alimentos brasileiras.",
    architecture: "CLI e aplicação web (FastAPI e React) que combinam bioimpedância de 8 eletrodos, TDEE adaptativo e a tabela TACO, com conhecimento em grafo Neo4j e skills para agentes.",
    evidence: ["Repositório público com CLI, aplicação web e dossiê em HTML."],
    links: [{ label: "Repositório", href: "https://github.com/LeandroJerse/sports-nutrition-harness" }],
  },
  {
    slug: "stylai",
    title: "StylAI",
    badge: "Produto",
    featured: true,
    period: "nov/2026",
    role: "Cofundador · desenvolvimento e design",
    summary: "Produto de estilo com IA: landing no ar coletando lista de espera e app mobile-first pronto para a API.",
    stack: ["React", "TypeScript", "Vite", "Tailwind 4", "TanStack Query", "Supabase", "Playwright"],
    problem: "Validar a demanda de um assistente de estilo antes de construir o back-end completo.",
    architecture: "Landing na Vercel com lista de espera em Supabase (Postgres com RLS); front-end mobile em React 19 e Vite com TanStack Query, testes unitários e end-to-end com Playwright.",
    evidence: ["Landing pública em stylai.shop.", "Repositório do app público com testes."],
    links: [
      { label: "stylai.shop", href: "https://stylai.shop" },
      { label: "Repositório do app", href: "https://github.com/LeandroJerse/stylai" },
    ],
  },
  {
    slug: "finstream",
    title: "FINSTREAM · NASA Space Apps 2025",
    badge: "Premiado",
    featured: false,
    period: "out/2025",
    role: "Coordenação da equipe",
    summary: "Menção honrosa com dados NASA SWOT e MODIS e rede neural multissaída.",
    stack: ["Python", "TensorFlow", "Keras"],
    problem: "Integrar dados de satélite oceânicos para monitoramento.",
    architecture: "Mineração e integração de dados NASA SWOT e MODIS com telemetria sintética; rede multissaída em TensorFlow/Keras para classificação e regressão.",
    evidence: ["Menção honrosa no NASA International Space Apps Challenge 2025."],
    links: [
      { label: "Projeto no Drive", href: "https://drive.google.com/drive/folders/1Svb9tGn2uLuBnoFUHAmx4cYg-GttnVIS" },
      { label: "FinStream", href: "https://github.com/LeandroJerse/FinStream" },
      { label: "FinStream_Nasa", href: "https://github.com/LeandroJerse/FinStream_Nasa" },
    ],
  },
  {
    slug: "lamau-iot",
    title: "LAMAU e AACD · acessibilidade e IoT",
    badge: "Hardware / IoT",
    featured: false,
    period: "2025",
    role: "Coordenação de projetos e equipes",
    summary: "Projetos de acessibilidade com a AACD e protótipo IoT com ESP32 na UFU.",
    stack: ["ESP32", "MQTT", "AWS IoT", "C++"],
    problem: "Criar soluções de acessibilidade com usuários reais da AACD.",
    architecture: "Protótipo IoT com ESP32 comunicando por MQTT e AWS IoT.",
    evidence: ["Duas equipes lideradas em 4º e 9º lugar no Biochallenge 2025, fase Sudeste."],
    links: [
      { label: "Cadeira de banho", href: "https://github.com/LeandroJerse/Cadeira-de-Banho-tipo-3" },
      { label: "MQTTProject", href: "https://github.com/LeandroJerse/MQTTProject" },
      { label: "Tadaridade no Instagram", href: "https://www.instagram.com/tadaridade_/" },
    ],
  },
  {
    slug: "comando-facility",
    title: "Comando Facility",
    badge: "Cliente",
    featured: false,
    period: "nov/2026",
    role: "Desenvolvimento",
    summary: "Site institucional para cliente, no ar.",
    stack: ["Next.js 16", "TypeScript", "Tailwind 4", "Prisma", "Zod"],
    problem: "A Comando Facility precisava de um site institucional próprio.",
    architecture: "Next.js 16 com TypeScript estrito, Tailwind v4, shadcn/ui, Motion, Prisma e Zod, publicado na Vercel.",
    evidence: ["Site publicado e respondendo."],
    links: [{ label: "Site", href: "https://comando-facility-web.vercel.app" }],
  },
  {
    slug: "vr-cg",
    title: "Cartas em realidade aumentada",
    badge: "Estudo",
    featured: false,
    period: "2025 – 2026",
    role: "Autor (Computação Gráfica)",
    summary: "Modelos 3D sobre cartas físicas, direto no navegador.",
    stack: ["A-Frame", "MindAR", "GLB"],
    problem: "Trabalho de Computação Gráfica com realidade aumentada sem instalar app.",
    architecture: "Rastreamento de imagem com MindAR e cena A-Frame com modelos GLB, publicada no GitHub Pages.",
    evidence: ["Demo pública no GitHub Pages."],
    links: [
      { label: "Demo", href: "https://leandrojerse.github.io/VR-CG/" },
      { label: "Repositório", href: "https://github.com/LeandroJerse/VR-CG" },
    ],
  },
  {
    slug: "sumo-neuronio",
    title: "Sumô × Neurônio",
    badge: "Estudo",
    featured: false,
    period: "nov/2026",
    role: "Autor da apresentação",
    summary: "Apresentação interativa que abre a rede neural de um jogo de sumô.",
    stack: ["JavaScript", "KaTeX", "Bun test"],
    problem: "Explicar visualmente o que acontece dentro de uma rede neural pequena.",
    architecture: "Apresentação em JavaScript com fórmulas em KaTeX; a matemática em JS é testada contra os valores do código Python do projeto.",
    evidence: ["Apresentação pública no GitHub Pages."],
    links: [
      { label: "Apresentação", href: "https://leandrojerse.github.io/sumo-neuronio-apresentacao/" },
      { label: "Repositório", href: "https://github.com/LeandroJerse/sumo-neuronio-apresentacao" },
    ],
  },
];

export const featured = projects.filter((p) => p.featured);
export const lab = projects.filter((p) => !p.featured);
