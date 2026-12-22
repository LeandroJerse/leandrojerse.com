import type { Lang } from "../../src/i18n";

export interface CvContent {
  babel: string; pdfLang: string; tagline: string; phone: string;
  summary: [string, string];
  experience: { heading: string; company: string; roles: string; items: string[] };
  projects: { heading: string; list: { title: string; href?: string; items: string[] }[] };
  skills: { heading: string; list: [string, string][] };
  education: { heading: string; degree: string; period: string };
  languages: { heading: string; list: string[] };
}

const THESIS = "https://github.com/LeandroJerse/visem-sperm-tracking";
const FINSTREAM = "https://www.spaceappschallenge.org/2025/find-a-team/finstream/?tab=project";

/** The same résumé three times. Any change of fact must be made in the three languages. */
export const cv: Record<Lang, CvContent> = {
  pt: {
    babel: "brazilian", pdfLang: "pt-BR", tagline: "AI Engineer | LLMs, RAG e Sistemas Multiagentes", phone: "(34) 98429-4813",
    summary: ["Resumo", "Engenheiro de IA com foco em agentes LLM, RAG e integrações de negócio. Pesquisa em visão computacional e machine learning na UFU."],
    experience: {
      heading: "Experiência profissional", company: "Finza | Equipe de IA e Automações, com atuação em Finza e Blips", roles: "AI Engineer | ago/2026 - atual • AI Engineer Intern | ago/2025 - ago/2026",
      items: [
        "Reduzi o custo mensal de um agente de cerca de US$ 9.000 para US$ 900 (-90%, jul-ago/2026), otimizando a janela de contexto e os fallbacks.",
        "Desenvolvi um agente de cobrança (762 atendimentos com mensagens em set/2026) e outro de diagnóstico operacional. Conduzo a migração de n8n para Python, Agno e FastAPI.",
        "Implementei OCR multimodal, transcrição de áudio e guardrails determinísticos; LiteLLM e Langfuse para rastrear execução, tokens e custos.",
        "Construí RAG com chunking semântico, embeddings e busca vetorial por agente/contato; ferramentas MCP de pagamento com controle de concorrência, recuperação de falhas e testes.",
        "Desenvolvi métricas de IA, playground React/TypeScript e integrações de fluxo com validação da cobrança. Evoluo a coleta de contatos e pagamentos para medir conversão.",
        "Avalio prompts com golden sets, LLM-as-a-judge e checks determinísticos. Corrigi a omissão de falha ao registrar intenção de pagamento e validei a resposta em reteste controlado.",
      ],
    },
    projects: {
      heading: "Projetos e liderança",
      list: [
        { title: "TCC | Visão computacional e machine learning", href: THESIS, items: ["Comparei nove sistemas na VISEM-Tracking (métodos clássicos, híbridos com SVM, YOLO11s, Faster R-CNN e SSDLite), com preparação de dados, treinamento e avaliação em cinco dobras. Melhor F1: 0,72 (Faster R-CNN). Código público do avaliador com testes."] },
        { title: "FINSTREAM | NASA Space Apps Challenge 2025", href: FINSTREAM, items: ["Coordenei a equipe com menção honrosa e implementei mineração e integração de dados NASA SWOT/MODIS com telemetria sintética, além de rede neural multissaída TensorFlow/Keras para classificação e regressão."] },
        { title: "LAMAU | Universidade Federal de Uberlândia", items: ["Coordenei projetos de acessibilidade com a AACD e protótipo IoT com ESP32, MQTT e AWS IoT. Liderei duas equipes em 4º e 9º lugares na fase Sudeste do Biochallenge 2025."] },
      ],
    },
    skills: { heading: "Competências técnicas", list: [["Dados", "SQL e PostgreSQL/Supabase."], ["Estudos e protótipos", "Criação de agentes com LangChain e LangGraph."], ["Engenharia de software", "Git/GitHub, pull requests, Conventional Commits e práticas ágeis; Claude/GPT com skills e orquestração de agentes."]] },
    education: { heading: "Formação", degree: "Bacharelado em Ciência da Computação | Universidade Federal de Uberlândia (UFU)", period: "2023 - conclusão prevista em dez/2026" },
    languages: { heading: "Idiomas", list: ["Português nativo", "Espanhol avançado em conversação", "Inglês intermediário (B1)", "Italiano: noções básicas"] },
  },
  en: {
    babel: "english", pdfLang: "en", tagline: "AI Engineer | LLMs, RAG and Multi-Agent Systems", phone: "+55 (34) 98429-4813",
    summary: ["Summary", "AI Engineer focused on LLM agents, RAG and business integrations. Research in computer vision and machine learning at the Federal University of Uberlândia (UFU), Brazil."],
    experience: {
      heading: "Professional experience", company: "Finza | AI and Automation team, working across Finza and Blips", roles: "AI Engineer | Aug 2026 - present • AI Engineer Intern | Aug 2025 - Aug 2026",
      items: [
        "Cut an agent's monthly cost from about US$9,000 to US$900 (-90%, Jul-Aug 2026) by optimizing the context window and fallbacks.",
        "Built a debt collection agent (762 conversations with messages in Sep 2026) and another for operational diagnostics. Lead the migration from n8n to Python, Agno and FastAPI.",
        "Implemented multimodal OCR, audio transcription and deterministic guardrails; LiteLLM and Langfuse to trace runs, tokens and cost.",
        "Built RAG with semantic chunking, embeddings and per-agent/contact vector search; MCP payment tools with concurrency control, failure recovery and tests.",
        "Developed AI metrics, a React/TypeScript playground and workflow integrations with collection validation. Extending contact and payment data collection to measure conversion.",
        "Evaluate prompts with golden sets, LLM-as-a-judge and deterministic checks. Fixed an unreported failure when recording payment intents and validated the response in a controlled retest.",
      ],
    },
    projects: {
      heading: "Projects and leadership",
      list: [
        { title: "Undergraduate thesis | Computer vision and machine learning", href: THESIS, items: ["Compared nine systems on VISEM-Tracking (classical methods, SVM hybrids, YOLO11s, Faster R-CNN and SSDLite), covering data preparation, training and five-fold evaluation. Best F1: 0.72 (Faster R-CNN). Public evaluator code with tests."] },
        { title: "FINSTREAM | NASA Space Apps Challenge 2025", href: FINSTREAM, items: ["Coordinated the team, which earned an honorable mention, and implemented mining and integration of NASA SWOT/MODIS data with synthetic telemetry, plus a multi-output TensorFlow/Keras neural network for classification and regression."] },
        { title: "LAMAU | Federal University of Uberlândia", items: ["Coordinated accessibility projects with AACD, a Brazilian disability-care organization, and an IoT prototype with ESP32, MQTT and AWS IoT. Led two teams to 4th and 9th place in the Southeast Brazil stage of Biochallenge 2025."] },
      ],
    },
    skills: { heading: "Technical skills", list: [["Data", "SQL and PostgreSQL/Supabase."], ["Studies and prototypes", "Building agents with LangChain and LangGraph."], ["Software engineering", "Git/GitHub, pull requests, Conventional Commits and agile practices; Claude/GPT with skills and agent orchestration."]] },
    education: { heading: "Education", degree: "B.Sc. in Computer Science | Federal University of Uberlândia (UFU), Brazil", period: "2023 - expected Dec 2026" },
    languages: { heading: "Languages", list: ["Native Portuguese", "Advanced conversational Spanish", "Intermediate English (B1)", "Basic Italian"] },
  },
  es: {
    babel: "spanish", pdfLang: "es", tagline: "AI Engineer | LLM, RAG y Sistemas Multiagente", phone: "+55 (34) 98429-4813",
    summary: ["Resumen", "Ingeniero de IA enfocado en agentes LLM, RAG e integraciones de negocio. Investigación en visión por computador y machine learning en la Universidad Federal de Uberlândia (UFU), Brasil."],
    experience: {
      heading: "Experiencia profesional", company: "Finza | Equipo de IA y Automatización, con actuación en Finza y Blips", roles: "AI Engineer | ago 2026 - actualidad • AI Engineer Intern | ago 2025 - ago 2026",
      items: [
        "Reduje el coste mensual de un agente de cerca de US$ 9.000 a US$ 900 (-90 %, jul-ago 2026), optimizando la ventana de contexto y los fallbacks.",
        "Desarrollé un agente de cobranza (762 conversaciones con mensajes en sep 2026) y otro de diagnóstico operativo. Dirijo la migración de n8n a Python, Agno y FastAPI.",
        "Implementé OCR multimodal, transcripción de audio y guardrails deterministas; LiteLLM y Langfuse para rastrear ejecución, tokens y costes.",
        "Construí RAG con chunking semántico, embeddings y búsqueda vectorial por agente/contacto; herramientas MCP de pago con control de concurrencia, recuperación de fallos y pruebas.",
        "Desarrollé métricas de IA, un playground en React/TypeScript e integraciones de flujo con validación de la cobranza. Amplío la recogida de contactos y pagos para medir la conversión.",
        "Evalúo prompts con golden sets, LLM-as-a-judge y verificaciones deterministas. Corregí la omisión de un fallo al registrar la intención de pago y validé la respuesta en una nueva prueba controlada.",
      ],
    },
    projects: {
      heading: "Proyectos y liderazgo",
      list: [
        { title: "Trabajo de fin de grado | Visión por computador y machine learning", href: THESIS, items: ["Comparé nueve sistemas en VISEM-Tracking (métodos clásicos, híbridos con SVM, YOLO11s, Faster R-CNN y SSDLite), con preparación de datos, entrenamiento y evaluación en cinco pliegues. Mejor F1: 0,72 (Faster R-CNN). Código público del evaluador con pruebas."] },
        { title: "FINSTREAM | NASA Space Apps Challenge 2025", href: FINSTREAM, items: ["Coordiné el equipo, que obtuvo una mención honorífica, e implementé minería e integración de datos NASA SWOT/MODIS con telemetría sintética, además de una red neuronal multisalida en TensorFlow/Keras para clasificación y regresión."] },
        { title: "LAMAU | Universidad Federal de Uberlândia", items: ["Coordiné proyectos de accesibilidad con AACD, entidad brasileña de atención a la discapacidad, y un prototipo IoT con ESP32, MQTT y AWS IoT. Lideré dos equipos en 4.º y 9.º puesto en la fase Sudeste de Brasil del Biochallenge 2025."] },
      ],
    },
    skills: { heading: "Competencias técnicas", list: [["Datos", "SQL y PostgreSQL/Supabase."], ["Estudios y prototipos", "Creación de agentes con LangChain y LangGraph."], ["Ingeniería de software", "Git/GitHub, pull requests, Conventional Commits y prácticas ágiles; Claude/GPT con skills y orquestación de agentes."]] },
    education: { heading: "Formación", degree: "Grado en Ciencias de la Computación | Universidad Federal de Uberlândia (UFU), Brasil", period: "2023 - finalización prevista en dic 2026" },
    languages: { heading: "Idiomas", list: ["Portugués nativo", "Español avanzado en conversación", "Inglés intermedio (B1)", "Italiano: nociones básicas"] },
  },
};
