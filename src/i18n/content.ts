import type { Dictionary } from "./index";

/** Résumé content (profile, projects, readings, experience): Portuguese source -> [English, Spanish]. */
export const content = {
  // profile
  "Ciência da Computação · UFU · concluída em dez/2026": ["Computer Science · UFU · completed Dec 2026", "Ciencias de la Computación · UFU · finalizada en dic 2026"],
  "Uberlândia-MG": ["Uberlândia, Brazil", "Uberlândia, Brasil"],

  // link labels
  "Repositório": ["Repository", "Repositorio"],
  "Apresentação": ["Presentation", "Presentación"],
  "PDF da defesa": ["Defense slides (PDF)", "PDF de la defensa"],
  "Apresentação científica": ["Scientific presentation", "Presentación científica"],
  "Slides (PDF)": ["Slides (PDF)", "Diapositivas (PDF)"],
  "Repositório do app": ["App repository", "Repositorio de la app"],
  "Projeto no Drive": ["Project on Drive", "Proyecto en Drive"],
  "Cadeira de banho": ["Shower chair", "Silla de baño"],
  "Tadaridade no Instagram": ["Tadaridade on Instagram", "Tadaridade en Instagram"],
  "Site": ["Website", "Sitio web"],

  // periods and shared roles
  "2025 – hoje": ["2025 – present", "2025 – actualidad"],
  "abr – dez/2026": ["Apr – Dec 2026", "abr – dic 2026"],
  "nov/2026": ["Nov 2026", "nov 2026"],
  "dez/2026": ["Dec 2026", "dic 2026"],
  "out/2025": ["Oct 2025", "oct 2025"],
  "Autor": ["Author", "Autor"],

  // agente-cobranca
  "Agente de cobrança em produção": ["Debt collection agent in production", "Agente de cobranza en producción"],
  "AI Engineer na equipe de IA e Automações (Finza e Blips)": ["AI Engineer on the AI and Automation team (Finza and Blips)", "AI Engineer en el equipo de IA y Automatización (Finza y Blips)"],
  "Agente LLM que atende clientes por mensagem: identifica quem fala, consulta cobranças, gera pagamentos e passa a uma pessoa quando precisa.": ["LLM agent that serves customers over messaging: it identifies who is talking, looks up bills, generates payments and hands over to a person when needed.", "Agente LLM que atiende a clientes por mensajería: identifica quién habla, consulta cobros, genera pagos y pasa a una persona cuando hace falta."],
  "Cobrança por mensagem dependia de atendimento humano em cada contato, e o primeiro agente custava cerca de US$ 9.000 por mês.": ["Collection over messaging needed a human on every contact, and the first agent cost about US$9,000 a month.", "La cobranza por mensajería dependía de atención humana en cada contacto, y el primer agente costaba cerca de US$ 9.000 al mes."],
  "Agente em Python com ferramentas MCP de pagamento (controle de concorrência e recuperação de falhas), RAG com chunking semântico e busca vetorial por contato, rastreamento de tokens e custo com LiteLLM e Langfuse, e avaliação de prompts com golden sets, LLM-as-a-judge e checks determinísticos.": ["Python agent with MCP payment tools (concurrency control and failure recovery), RAG with semantic chunking and per-contact vector search, token and cost tracking with LiteLLM and Langfuse, and prompt evaluation with golden sets, LLM-as-a-judge and deterministic checks.", "Agente en Python con herramientas MCP de pago (control de concurrencia y recuperación de fallos), RAG con chunking semántico y búsqueda vectorial por contacto, seguimiento de tokens y coste con LiteLLM y Langfuse, y evaluación de prompts con golden sets, LLM-as-a-judge y verificaciones deterministas."],
  "Custo mensal de cerca de US$ 9.000 para US$ 900 (−90%) entre julho e agosto de 2026, otimizando janela de contexto e fallbacks.": ["Monthly cost down from about US$9,000 to US$900 (−90%) between July and August 2026, by optimizing the context window and fallbacks.", "Coste mensual de cerca de US$ 9.000 a US$ 900 (−90 %) entre julio y agosto de 2026, optimizando la ventana de contexto y los fallbacks."],
  "4.602 atendimentos entre 1 e 22 de dezembro de 2026 (mede volume, não conversão).": ["4,602 conversations between December 1 and 22, 2026 (measures volume, not conversion).", "4.602 conversaciones entre el 1 y el 22 de diciembre de 2026 (mide volumen, no conversión)."],
  "Também lê áudio, imagens e documentos, entrega a conversa a uma pessoa com um resumo e responde a chamadas de outros agentes.": ["It also reads audio, images and documents, hands the conversation to a person with a summary, and answers calls from other agents.", "También lee audio, imágenes y documentos, entrega la conversación a una persona con un resumen y responde a llamadas de otros agentes."],
  "Falha omitida ao registrar intenção de pagamento corrigida e validada em reteste controlado.": ["Fixed a failure the agent did not report when recording a payment intent, and validated the fix in a controlled retest.", "Corregido un fallo que el agente omitía al registrar la intención de pago, y validado en una nueva prueba controlada."],
  "Caso corporativo: sem código nem demo públicos. O playground da página inicial é uma simulação didática.": ["Corporate case: no public code or demo. The playground on the home page is a teaching simulation.", "Caso corporativo: sin código ni demo públicos. El playground de la página de inicio es una simulación didáctica."],

  // tcc-visem
  "TCC: detecção e rastreamento em VISEM-Tracking": ["Thesis: detection and tracking on VISEM-Tracking", "TFG: detección y seguimiento en VISEM-Tracking"],
  "Autor (Ciência da Computação, UFU)": ["Author (Computer Science, UFU)", "Autor (Ciencias de la Computación, UFU)"],
  "Nove sistemas de detecção comparados em vídeos de microscopia, do limiar clássico ao Faster R-CNN, com avaliação reprodutível.": ["Nine detection systems compared on microscopy videos, from classical thresholding to Faster R-CNN, with reproducible evaluation.", "Nueve sistemas de detección comparados en vídeos de microscopía, del umbral clásico a Faster R-CNN, con evaluación reproducible."],
  "Detectar e acompanhar espermatozoides individuais em vídeos de microscopia, onde há aglomerados, células pequenas e baixo contraste.": ["Detect and follow individual sperm cells in microscopy videos, with clusters, small cells and low contrast.", "Detectar y seguir espermatozoides individuales en vídeos de microscopía, con aglomerados, células pequeñas y bajo contraste."],
  "Seis pipelines clássicos e híbridos (limiarização, blobs e watershed, com e sem SVM) e três modelos modernos (YOLO11s, Faster R-CNN, SSDLite-MobileNetV3). Partições separadas de desenvolvimento, seleção e avaliação final, pareamento por IoU ≥ 0,50 e F1 de indivíduos agregado em cinco dobras.": ["Six classical and hybrid pipelines (thresholding, blobs and watershed, with and without SVM) and three modern models (YOLO11s, Faster R-CNN, SSDLite-MobileNetV3). Separate development, selection and final evaluation splits, matching at IoU ≥ 0.50, and F1 over individuals aggregated across five folds.", "Seis pipelines clásicos e híbridos (umbralización, blobs y watershed, con y sin SVM) y tres modelos modernos (YOLO11s, Faster R-CNN, SSDLite-MobileNetV3). Particiones separadas de desarrollo, selección y evaluación final, emparejamiento con IoU ≥ 0,50 y F1 de individuos agregado en cinco pliegues."],
  "Melhor F1 bruto: Faster R-CNN 0,7248. Melhor F1 de pipeline: Faster R-CNN 0,7188 e YOLO11s 0,7185.": ["Best raw F1: Faster R-CNN 0.7248. Best pipeline F1: Faster R-CNN 0.7188 and YOLO11s 0.7185.", "Mejor F1 bruto: Faster R-CNN 0,7248. Mejor F1 de pipeline: Faster R-CNN 0,7188 y YOLO11s 0,7185."],
  "Os sistemas clássicos e híbridos ficaram entre 0,40 e 0,67.": ["Classical and hybrid systems landed between 0.40 and 0.67.", "Los sistemas clásicos e híbridos quedaron entre 0,40 y 0,67."],
  "Repositório público com avaliador, suíte de testes e apresentação de defesa.": ["Public repository with the evaluator, test suite and defense presentation.", "Repositorio público con evaluador, suite de pruebas y presentación de la defensa."],

  // gaiapus
  "Líder técnico de um time de 5": ["Technical lead of a team of 5", "Líder técnico de un equipo de 5"],
  "Dados de chuva da NASA para simular como a safra reagiria a mudanças no plantio, com apresentação interativa.": ["NASA rainfall data used to simulate how a harvest would respond to planting changes, with an interactive presentation.", "Datos de lluvia de la NASA para simular cómo reaccionaría la cosecha a cambios en la siembra, con presentación interactiva."],
  "Desafio Field Shift: adaptar decisões de plantio usando dados abertos da NASA sobre água e clima.": ["Field Shift challenge: adapt planting decisions using open NASA data on water and climate.", "Desafío Field Shift: adaptar decisiones de siembra usando datos abiertos de la NASA sobre agua y clima."],
  "Pipeline em Python com dados NASA GPM IMERG e um modelo MLP; front-end em React e TypeScript com mapa em MapLibre GL e cena 3D; apresentação em WebGL publicada no GitHub Pages.": ["Python pipeline with NASA GPM IMERG data and an MLP model; React and TypeScript front end with a MapLibre GL map and a 3D scene; WebGL presentation published on GitHub Pages.", "Pipeline en Python con datos NASA GPM IMERG y un modelo MLP; front-end en React y TypeScript con mapa en MapLibre GL y escena 3D; presentación en WebGL publicada en GitHub Pages."],
  "Simulação histórica de sensibilidade em seis safras (2015/16 a 2020/21) para Sorriso (MT). São cenários sobre o passado, não previsões.": ["Historical sensitivity simulation over six harvests (2015/16 to 2020/21) for Sorriso, Mato Grosso, Brazil. These are scenarios about the past, not forecasts.", "Simulación histórica de sensibilidad en seis cosechas (2015/16 a 2020/21) para Sorriso, Mato Grosso, Brasil. Son escenarios sobre el pasado, no previsiones."],
  "Apresentação interativa e slides públicos.": ["Public interactive presentation and slides.", "Presentación interactiva y diapositivas públicas."],

  // nutrition-harness
  "Harness de agentes para nutrição esportiva baseada em evidência, com grafo de conhecimento em Neo4j.": ["Agent harness for evidence-based sports nutrition, with a Neo4j knowledge graph.", "Harness de agentes para nutrición deportiva basada en evidencia, con grafo de conocimiento en Neo4j."],
  "Planos de nutrição e divisão de treino costumam ignorar a composição corporal medida e as tabelas de alimentos brasileiras.": ["Nutrition plans and training splits often ignore measured body composition and Brazilian food tables.", "Los planes de nutrición y las rutinas de entrenamiento suelen ignorar la composición corporal medida y las tablas de alimentos brasileñas."],
  "CLI e aplicação web (FastAPI e React) que combinam bioimpedância de 8 eletrodos, TDEE adaptativo e a tabela TACO, com conhecimento em grafo Neo4j e skills para agentes.": ["CLI and web application (FastAPI and React) combining 8-electrode bioimpedance, adaptive TDEE and the Brazilian TACO food table, with a Neo4j knowledge graph and agent skills.", "CLI y aplicación web (FastAPI y React) que combinan bioimpedancia de 8 electrodos, TDEE adaptativo y la tabla brasileña de alimentos TACO, con conocimiento en un grafo Neo4j y skills para agentes."],
  "Repositório público com CLI, aplicação web e dossiê em HTML.": ["Public repository with CLI, web application and an HTML dossier.", "Repositorio público con CLI, aplicación web y dosier en HTML."],

  // stylai
  "Cofundador · desenvolvimento e design": ["Co-founder · development and design", "Cofundador · desarrollo y diseño"],
  "Produto de estilo com IA: landing no ar coletando lista de espera e app mobile-first pronto para a API.": ["AI style product: live landing page collecting a waitlist, and a mobile-first app ready for the API.", "Producto de estilo con IA: landing en línea que recoge una lista de espera y app mobile-first lista para la API."],
  "Validar a demanda de um assistente de estilo antes de construir o back-end completo.": ["Validate demand for a style assistant before building the full back end.", "Validar la demanda de un asistente de estilo antes de construir el back-end completo."],
  "Landing na Vercel com lista de espera em Supabase (Postgres com RLS); front-end mobile em React 19 e Vite com TanStack Query, testes unitários e end-to-end com Playwright.": ["Landing page on Vercel with a Supabase waitlist (Postgres with RLS); mobile front end in React 19 and Vite with TanStack Query, plus unit and end-to-end tests with Playwright.", "Landing en Vercel con lista de espera en Supabase (Postgres con RLS); front-end móvil en React 19 y Vite con TanStack Query, pruebas unitarias y end-to-end con Playwright."],
  "Landing pública em stylai.shop.": ["Public landing page at stylai.shop.", "Landing pública en stylai.shop."],
  "Repositório do app público com testes.": ["Public app repository with tests.", "Repositorio público de la app con pruebas."],

  // finstream
  "Coordenação da equipe": ["Team coordination", "Coordinación del equipo"],
  "Menção honrosa com dados NASA SWOT e MODIS e rede neural multissaída.": ["Honorable mention, using NASA SWOT and MODIS data and a multi-output neural network.", "Mención honorífica con datos NASA SWOT y MODIS y red neuronal multisalida."],
  "Integrar dados de satélite oceânicos para monitoramento.": ["Integrate ocean satellite data for monitoring.", "Integrar datos satelitales oceánicos para monitorización."],
  "Mineração e integração de dados NASA SWOT e MODIS com telemetria sintética; rede multissaída em TensorFlow/Keras para classificação e regressão.": ["Mining and integration of NASA SWOT and MODIS data with synthetic telemetry; multi-output TensorFlow/Keras network for classification and regression.", "Minería e integración de datos NASA SWOT y MODIS con telemetría sintética; red multisalida en TensorFlow/Keras para clasificación y regresión."],
  "Menção honrosa no NASA International Space Apps Challenge 2025.": ["Honorable mention at the NASA International Space Apps Challenge 2025.", "Mención honorífica en el NASA International Space Apps Challenge 2025."],

  // lamau-iot
  "LAMAU e AACD · acessibilidade e IoT": ["LAMAU and AACD · accessibility and IoT", "LAMAU y AACD · accesibilidad e IoT"],
  "Coordenação de projetos e equipes": ["Project and team coordination", "Coordinación de proyectos y equipos"],
  "Projetos de acessibilidade com a AACD e protótipo IoT com ESP32 na UFU.": ["Accessibility projects with AACD, a Brazilian disability-care organization, and an ESP32 IoT prototype at UFU.", "Proyectos de accesibilidad con AACD, entidad brasileña de atención a la discapacidad, y prototipo IoT con ESP32 en la UFU."],
  "Criar soluções de acessibilidade com usuários reais da AACD.": ["Create accessibility solutions with real AACD users.", "Crear soluciones de accesibilidad con usuarios reales de AACD."],
  "Protótipo IoT com ESP32 comunicando por MQTT e AWS IoT.": ["ESP32 IoT prototype communicating over MQTT and AWS IoT.", "Prototipo IoT con ESP32 que se comunica por MQTT y AWS IoT."],
  "Duas equipes lideradas em 4º e 9º lugar no Biochallenge 2025, fase Sudeste.": ["Two teams led to 4th and 9th place at Biochallenge 2025, Southeast Brazil stage.", "Dos equipos liderados en 4.º y 9.º puesto en el Biochallenge 2025, fase Sudeste de Brasil."],

  // comando-facility
  "Desenvolvimento": ["Development", "Desarrollo"],
  "Site institucional para cliente, no ar.": ["Company website for a client, live.", "Sitio web corporativo para un cliente, en línea."],
  "A Comando Facility precisava de um site institucional próprio.": ["Comando Facility needed a company website of its own.", "Comando Facility necesitaba un sitio web corporativo propio."],
  "Next.js 16 com TypeScript estrito, Tailwind v4, shadcn/ui, Motion, Prisma e Zod, publicado na Vercel.": ["Next.js 16 with strict TypeScript, Tailwind v4, shadcn/ui, Motion, Prisma and Zod, deployed on Vercel.", "Next.js 16 con TypeScript estricto, Tailwind v4, shadcn/ui, Motion, Prisma y Zod, publicado en Vercel."],
  "Site publicado e respondendo.": ["Website published and responding.", "Sitio publicado y en funcionamiento."],

  // vr-cg
  "Cartas em realidade aumentada": ["Augmented reality cards", "Cartas en realidad aumentada"],
  "Autor (Computação Gráfica)": ["Author (Computer Graphics)", "Autor (Computación Gráfica)"],
  "Modelos 3D sobre cartas físicas, direto no navegador.": ["3D models over physical cards, right in the browser.", "Modelos 3D sobre cartas físicas, directamente en el navegador."],
  "Trabalho de Computação Gráfica com realidade aumentada sem instalar app.": ["Computer Graphics coursework: augmented reality with no app to install.", "Trabajo de Computación Gráfica con realidad aumentada sin instalar una app."],
  "Rastreamento de imagem com MindAR e cena A-Frame com modelos GLB, publicada no GitHub Pages.": ["Image tracking with MindAR and an A-Frame scene with GLB models, published on GitHub Pages.", "Seguimiento de imagen con MindAR y escena A-Frame con modelos GLB, publicada en GitHub Pages."],
  "Demo pública no GitHub Pages.": ["Public demo on GitHub Pages.", "Demo pública en GitHub Pages."],

  // sumo-neuronio
  "Sumô × Neurônio": ["Sumo × Neuron", "Sumo × Neurona"],
  "Autor da apresentação": ["Author of the presentation", "Autor de la presentación"],
  "Apresentação interativa que abre a rede neural de um jogo de sumô.": ["Interactive presentation that opens up the neural network of a sumo game.", "Presentación interactiva que abre la red neuronal de un juego de sumo."],
  "Explicar visualmente o que acontece dentro de uma rede neural pequena.": ["Explain visually what happens inside a small neural network.", "Explicar visualmente lo que ocurre dentro de una red neuronal pequeña."],
  "Apresentação em JavaScript com fórmulas em KaTeX; a matemática em JS é testada contra os valores do código Python do projeto.": ["JavaScript presentation with KaTeX formulas; the JS math is tested against the values from the project's Python code.", "Presentación en JavaScript con fórmulas en KaTeX; las matemáticas en JS se prueban contra los valores del código Python del proyecto."],
  "Apresentação pública no GitHub Pages.": ["Public presentation on GitHub Pages.", "Presentación pública en GitHub Pages."],

  // readings
  "custo mensal de um agente de cobrança": ["monthly cost of a debt collection agent", "coste mensual de un agente de cobranza"],
  "jul–ago/2026": ["Jul–Aug 2026", "jul–ago 2026"],
  "O agente em produção custava cerca de US$ 9.000 por mês.": ["The production agent cost about US$9,000 a month.", "El agente en producción costaba cerca de US$ 9.000 al mes."],
  "Reduzi a janela de contexto enviada a cada chamada e reorganizei os fallbacks entre modelos.": ["I reduced the context window sent on each call and reorganized the fallbacks between models.", "Reduje la ventana de contexto enviada en cada llamada y reorganicé los fallbacks entre modelos."],
  "Custo mensal caiu para cerca de US$ 900, medido entre julho e agosto de 2026.": ["Monthly cost fell to about US$900, measured between July and August 2026.", "El coste mensual bajó a cerca de US$ 900, medido entre julio y agosto de 2026."],
  "atendimentos": ["conversations", "conversaciones"],
  "1 a 22/dez/2026": ["Dec 1–22, 2026", "1 al 22 dic 2026"],
  "4.602": ["4,602", "4.602"],
  "Cobrança por mensagem exigia atendimento humano em cada contato.": ["Collection over messaging required a human on every contact.", "La cobranza por mensajería exigía atención humana en cada contacto."],
  "Agente LLM em Python que identifica o cliente, consulta cobranças, gera pagamentos, lê áudio, imagens e documentos e passa a conversa a uma pessoa com um resumo.": ["Python LLM agent that identifies the customer, looks up bills, generates payments, reads audio, images and documents, and hands the conversation to a person with a summary.", "Agente LLM en Python que identifica al cliente, consulta cobros, genera pagos, lee audio, imágenes y documentos y pasa la conversación a una persona con un resumen."],
  "4.602 atendimentos conduzidos entre 1 e 22 de dezembro de 2026. O número mede volume, não conversão.": ["4,602 conversations handled between December 1 and 22, 2026. The number measures volume, not conversion.", "4.602 conversaciones atendidas entre el 1 y el 22 de diciembre de 2026. La cifra mide volumen, no conversión."],
  "F1 0,72": ["F1 0.72", "F1 0,72"],
  "melhor detecção entre 9 sistemas": ["best detection among 9 systems", "mejor detección entre 9 sistemas"],
  "TCC · UFU · 2026": ["Thesis · UFU · 2026", "TFG · UFU · 2026"],
  "Detectar e rastrear espermatozoides em vídeos de microscopia (VISEM-Tracking).": ["Detect and track sperm cells in microscopy videos (VISEM-Tracking).", "Detectar y seguir espermatozoides en vídeos de microscopía (VISEM-Tracking)."],
  "Nove sistemas comparados: limiarização clássica, híbridos com SVM, YOLO11s e Faster R-CNN, com avaliação por IoU e pareamento.": ["Nine systems compared: classical thresholding, SVM hybrids, YOLO11s and Faster R-CNN, evaluated by IoU and matching.", "Nueve sistemas comparados: umbralización clásica, híbridos con SVM, YOLO11s y Faster R-CNN, con evaluación por IoU y emparejamiento."],
  "Faster R-CNN chegou a F1 0,7248 e YOLO11s a 0,7185; os clássicos ficaram entre 0,40 e 0,67.": ["Faster R-CNN reached F1 0.7248 and YOLO11s 0.7185; classical and hybrid systems landed between 0.40 and 0.67.", "Faster R-CNN llegó a F1 0,7248 y YOLO11s a 0,7185; los clásicos e híbridos quedaron entre 0,40 y 0,67."],
  "Menção honrosa": ["Honorable mention", "Mención honorífica"],
  "Monitorar a costa com dados de satélite.": ["Monitor the coast with satellite data.", "Monitorizar la costa con datos satelitales."],
  "Dados NASA SWOT e MODIS com telemetria sintética e rede neural multissaída em TensorFlow/Keras.": ["NASA SWOT and MODIS data with synthetic telemetry and a multi-output TensorFlow/Keras neural network.", "Datos NASA SWOT y MODIS con telemetría sintética y red neuronal multisalida en TensorFlow/Keras."],
  "Menção honrosa no NASA International Space Apps Challenge 2025. Coordenei a equipe.": ["Honorable mention at the NASA International Space Apps Challenge 2025. I coordinated the team.", "Mención honorífica en el NASA International Space Apps Challenge 2025. Coordiné el equipo."],
  "4º e 9º": ["4th and 9th", "4.º y 9.º"],
  "Biochallenge, fase Sudeste": ["Biochallenge, Southeast Brazil stage", "Biochallenge, fase Sudeste de Brasil"],
  "Acessibilidade com a AACD no laboratório LAMAU da UFU.": ["Accessibility with AACD at UFU's LAMAU laboratory.", "Accesibilidad con AACD en el laboratorio LAMAU de la UFU."],
  "Protótipos de acessibilidade e IoT com ESP32, MQTT e AWS IoT.": ["Accessibility and IoT prototypes with ESP32, MQTT and AWS IoT.", "Prototipos de accesibilidad e IoT con ESP32, MQTT y AWS IoT."],
  "Duas equipes que liderei ficaram em 4º e 9º lugar na fase Sudeste.": ["Two teams I led placed 4th and 9th in the Southeast Brazil stage.", "Dos equipos que lideré quedaron en 4.º y 9.º puesto en la fase Sudeste de Brasil."],
  "líder técnico · NASA Space Apps": ["technical lead · NASA Space Apps", "líder técnico · NASA Space Apps"],
  "Ajudar produtores a adaptar o plantio às mudanças de chuva.": ["Help farmers adapt planting to changing rainfall.", "Ayudar a los productores a adaptar la siembra a los cambios en las lluvias."],
  "Pipeline com dados NASA GPM IMERG, modelo MLP e apresentação interativa em WebGL.": ["Pipeline with NASA GPM IMERG data, an MLP model and an interactive WebGL presentation.", "Pipeline con datos NASA GPM IMERG, modelo MLP y presentación interactiva en WebGL."],
  "Simulação histórica de seis safras em Sorriso (MT), com apresentação e slides públicos.": ["Historical simulation of six harvests in Sorriso, Mato Grosso, Brazil, with public presentation and slides.", "Simulación histórica de seis cosechas en Sorriso, Mato Grosso, Brasil, con presentación y diapositivas públicas."],
  "Antes": ["Before", "Antes"],
  "Depois": ["After", "Después"],
  "cerca de US$ 9.000": ["about US$9,000", "cerca de US$ 9.000"],
  "cerca de US$ 900": ["about US$900", "cerca de US$ 900"],

  // thesis systems
  "Limiarização clássica": ["Classical thresholding", "Umbralización clásica"],
  "Blobs clássico": ["Classical blobs", "Blobs clásico"],
  "Watershed clássico": ["Classical watershed", "Watershed clásico"],
  "Limiarização híbrida": ["Hybrid thresholding", "Umbralización híbrida"],
  "Blobs híbrido": ["Hybrid blobs", "Blobs híbrido"],
  "Watershed híbrido": ["Hybrid watershed", "Watershed híbrido"],

  // experience
  "Finza · equipe de IA e Automações (Finza e Blips)": ["Finza · AI and Automation team (Finza and Blips)", "Finza · equipo de IA y Automatización (Finza y Blips)"],
  "Finza · equipe de IA e Automações": ["Finza · AI and Automation team", "Finza · equipo de IA y Automatización"],
  "ago/2026 – hoje": ["Aug 2026 – present", "ago 2026 – actualidad"],
  "ago/2025 – ago/2026": ["Aug 2025 – Aug 2026", "ago 2025 – ago 2026"],
  "2023 – dez/2026": ["2023 – Dec 2026", "2023 – dic 2026"],
  "Bacharelado em Ciência da Computação": ["B.Sc. in Computer Science", "Grado en Ciencias de la Computación"],
  "Universidade Federal de Uberlândia": ["Federal University of Uberlândia (UFU), Brazil", "Universidad Federal de Uberlândia (UFU), Brasil"],
  "Computação Gráfica": ["Computer Graphics", "Computación Gráfica"],
  "Reduzi o custo mensal de um agente de cerca de US$ 9.000 para US$ 900 (jul–ago/2026), otimizando a janela de contexto e os fallbacks.": ["Cut an agent's monthly cost from about US$9,000 to US$900 (Jul–Aug 2026) by optimizing the context window and fallbacks.", "Reduje el coste mensual de un agente de cerca de US$ 9.000 a US$ 900 (jul–ago 2026), optimizando la ventana de contexto y los fallbacks."],
  "Desenvolvi agentes de cobrança e de diagnóstico operacional e conduzo a migração de n8n para Python, Agno e FastAPI.": ["Built agents for debt collection and operational diagnostics, and lead the migration from n8n to Python, Agno and FastAPI.", "Desarrollé agentes de cobranza y de diagnóstico operativo y dirijo la migración de n8n a Python, Agno y FastAPI."],
  "OCR multimodal, transcrição de áudio e guardrails determinísticos; LiteLLM e Langfuse para rastrear execução, tokens e custo.": ["Multimodal OCR, audio transcription and deterministic guardrails; LiteLLM and Langfuse to trace runs, tokens and cost.", "OCR multimodal, transcripción de audio y guardrails deterministas; LiteLLM y Langfuse para rastrear ejecución, tokens y coste."],
  "RAG com chunking semântico, embeddings e busca vetorial; ferramentas MCP de pagamento com controle de concorrência e testes.": ["RAG with semantic chunking, embeddings and vector search; MCP payment tools with concurrency control and tests.", "RAG con chunking semántico, embeddings y búsqueda vectorial; herramientas MCP de pago con control de concurrencia y pruebas."],
  "Avaliação de prompts com golden sets, LLM-as-a-judge e checks determinísticos.": ["Prompt evaluation with golden sets, LLM-as-a-judge and deterministic checks.", "Evaluación de prompts con golden sets, LLM-as-a-judge y verificaciones deterministas."],
  "Português nativo": ["Native Portuguese", "Portugués nativo"],
  "Espanhol avançado em conversação": ["Advanced conversational Spanish", "Español avanzado en conversación"],
  "Inglês intermediário (B1)": ["Intermediate English (B1)", "Inglés intermedio (B1)"],
  "Italiano, noções básicas": ["Basic Italian", "Italiano, nociones básicas"],
} as const satisfies Dictionary;
