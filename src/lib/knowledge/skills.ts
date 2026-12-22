import type { EvidenceId } from "./evidence";

/**
 * What a job post may ask for. A skill never states a level: the level comes from the evidence that mentions it.
 * `aliases` are matched on accent-folded, lower-cased text, as whole words, in the three languages.
 */
export interface Skill {
  id: string;
  label: string;
  aliases: string[];
  /** Skills close enough to be worth showing when this one has no evidence. */
  related?: string[];
  /** Public study repositories (names in repos.json). They count as partial evidence. */
  repos?: string[];
  /** Evidence that proves the skill without naming it. */
  proof?: EvidenceId[];
}

export const skills: Skill[] = [
  { id: "python", label: "Python", aliases: ["python"] },
  { id: "typescript", label: "TypeScript", aliases: ["typescript"] },
  { id: "javascript", label: "JavaScript", aliases: ["javascript"], related: ["typescript"] },
  { id: "react", label: "React", aliases: ["react", "react.js", "reactjs"] },
  { id: "next", label: "Next.js", aliases: ["next.js", "nextjs"], related: ["react"] },
  { id: "node", label: "Node.js", aliases: ["node.js", "nodejs", "node"], related: ["typescript"], repos: ["Projects_node", "AppNode.js"] },
  { id: "vue", label: "Vue", aliases: ["vue", "vue.js", "vuejs"], related: ["react"] },
  { id: "angular", label: "Angular", aliases: ["angular"], related: ["react"] },
  { id: "tailwind", label: "Tailwind CSS", aliases: ["tailwind", "tailwind 4", "tailwind css"] },
  { id: "fastapi", label: "FastAPI", aliases: ["fastapi"] },
  { id: "flask", label: "Flask", aliases: ["flask"], related: ["fastapi"], repos: ["FlaskAPI"] },
  { id: "django", label: "Django", aliases: ["django"], related: ["fastapi"] },
  { id: "java", label: "Java", aliases: ["java"], repos: ["StudyingJava", "CrudClient"] },
  { id: "spring", label: "Spring", aliases: ["spring", "spring boot"], related: ["java"], repos: ["JavaSpring", "spring-boot-oauth2-jwt-demo"] },
  { id: "rust", label: "Rust", aliases: ["rust"], repos: ["Rust"] },
  { id: "cpp", label: "C++", aliases: ["c++", "cpp"] },
  { id: "go", label: "Go", aliases: ["golang", "linguagem go", "programar em go", "programar en go", "program in go", "sabe go", "know go", "go lang"] },
  { id: "dotnet", label: "C# / .NET", aliases: ["c#", ".net", "dotnet"] },
  { id: "flutter", label: "Flutter", aliases: ["flutter", "dart"], repos: ["FlutterProjects"] },
  { id: "llm", label: "LLMs", aliases: ["llm", "llms", "gpt", "claude", "openai", "anthropic", "ia generativa", "generative ai", "genai", "large language models"] },
  { id: "agents", label: "Agentes de IA", aliases: ["agente llm", "agentes llm", "llm agent", "llm agents", "ai agent", "ai agents", "agentes de ia", "agente de ia", "agentic", "multi-agent", "multiagentes", "multiagente", "agente", "agentes", "agent", "agents"], proof: ["ev.project.agente-cobranca"] },
  { id: "rag", label: "RAG", aliases: ["rag", "retrieval", "retrieval-augmented generation"] },
  { id: "vector", label: "Busca vetorial e embeddings", aliases: ["embeddings", "embedding", "busca vetorial", "vector search", "vector database", "vector databases", "busqueda vectorial", "banco vetorial", "base de datos vectorial", "pgvector", "pinecone", "chroma"] },
  { id: "mcp", label: "MCP", aliases: ["mcp", "model context protocol"] },
  { id: "agno", label: "Agno", aliases: ["agno"] },
  { id: "langchain", label: "LangChain", aliases: ["langchain"], related: ["agno", "agents"] },
  { id: "langgraph", label: "LangGraph", aliases: ["langgraph"], related: ["agno", "agents"] },
  { id: "evals", label: "Avaliação de LLMs", aliases: ["golden set", "golden sets", "llm-as-a-judge", "evals", "llm evaluation", "avaliacao de llms", "avaliacao de prompts", "prompt evaluation", "evaluacion de llm", "evaluacion de prompts"] },
  { id: "guardrails", label: "Guardrails", aliases: ["guardrail", "guardrails"] },
  { id: "prompt", label: "Engenharia de prompt", aliases: ["prompt engineering", "engenharia de prompt", "engenharia de prompts", "ingenieria de prompts", "prompts"] },
  { id: "observability", label: "Observabilidade de LLMs", aliases: ["langfuse", "litellm", "observability", "observabilidade", "observabilidad", "llmops"] },
  { id: "finops", label: "Redução de custo de IA", aliases: ["finops", "cost optimization", "reducao de custo", "reducao de custos", "otimizacao de custos", "reduccion de costes", "reduccion de costos", "optimizacion de costes", "optimizacion de costos"], proof: ["ev.reading.cost"] },
  { id: "n8n", label: "n8n", aliases: ["n8n"] },
  { id: "automation", label: "Automação de processos", aliases: ["automation", "automacao", "automacoes", "automatizacion", "zapier", "make.com", "workflow automation"], related: ["n8n"], proof: ["ev.work.1"] },
  { id: "ocr", label: "OCR", aliases: ["ocr"] },
  { id: "vision", label: "Visão computacional", aliases: ["visao computacional", "computer vision", "vision por computador", "vision artificial", "opencv", "yolo", "yolo11s"] },
  { id: "ml", label: "Machine learning", aliases: ["machine learning", "aprendizado de maquina", "aprendizaje automatico", "svm", "scikit-learn"] },
  { id: "deep", label: "Deep learning", aliases: ["deep learning", "redes neurais", "neural networks", "redes neuronales", "pytorch", "tensorflow", "keras"] },
  { id: "sql", label: "SQL", aliases: ["sql", "mysql", "sql server"] },
  { id: "postgres", label: "PostgreSQL", aliases: ["postgresql", "postgres"] },
  { id: "supabase", label: "Supabase", aliases: ["supabase"] },
  { id: "neo4j", label: "Neo4j", aliases: ["neo4j", "knowledge graph", "grafo de conhecimento", "grafo de conocimiento"] },
  { id: "mongodb", label: "MongoDB", aliases: ["mongodb", "nosql"], related: ["postgres"] },
  { id: "aws", label: "AWS", aliases: ["aws", "aws iot", "amazon web services"] },
  { id: "gcp", label: "Google Cloud", aliases: ["gcp", "google cloud", "vertex ai"], related: ["aws"] },
  { id: "azure", label: "Azure", aliases: ["azure"], related: ["aws"] },
  { id: "docker", label: "Docker", aliases: ["docker", "containers", "conteineres", "contenedores"] },
  { id: "kubernetes", label: "Kubernetes", aliases: ["kubernetes", "k8s"], related: ["docker"] },
  { id: "terraform", label: "Terraform", aliases: ["terraform"] },
  { id: "testing", label: "Testes automatizados", aliases: ["playwright", "testes unitarios", "testes automatizados", "unit tests", "automated testing", "automated tests", "pruebas unitarias", "pruebas automatizadas", "end-to-end", "tdd"] },
  { id: "git", label: "Git", aliases: ["git", "github", "gitlab", "pull requests"] },
  { id: "agile", label: "Métodos ágeis", aliases: ["scrum", "agile", "agil", "agiles", "ageis", "kanban"] },
  { id: "iot", label: "IoT", aliases: ["iot", "esp32", "mqtt", "embedded", "embarcados", "embebidos"] },
  { id: "leadership", label: "Liderança técnica", aliases: ["lideranca", "leadership", "liderazgo", "tech lead", "technical lead", "lider tecnico", "liderou", "lidero", "liderar", "led teams", "led a team", "lead teams", "lidera"], proof: ["ev.project.gaiapus", "ev.reading.bio"] },
  { id: "degree", label: "Graduação em Computação", aliases: ["ciencia da computacao", "computer science", "ciencias de la computacion", "ingenieria informatica", "bachelor", "graduacao", "ensino superior", "degree", "titulacion"], proof: ["ev.education.2"] },
  { id: "portuguese", label: "Português", aliases: ["portugues", "portuguese"], proof: ["ev.languages"] },
  { id: "spanish", label: "Espanhol", aliases: ["espanhol", "spanish", "espanol"], proof: ["ev.languages"] },
  { id: "english", label: "Inglês", aliases: ["ingles", "english"], proof: ["ev.languages"] },
];
