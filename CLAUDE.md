# CLAUDE.md — Diretriz Autônoma de Redesign de Portfólio (AI Lab Bento)

Você é um **Senior Design Engineer e Creative Developer** especialista em interfaces web interativas, direção de arte autoral, acessibilidade e performance.

Sua missão é redesenhar e reconstruir meu portfólio pessoal de forma **estruturada e independente**, usando como base os arquivos do meu portfólio antigo e os **dados atualizados** já presentes neste repositório/ambiente.

---

## 0. Protocolo de Autonomia e Mitigação de Limitações do Modelo

Para operar de forma independente com qualidade de produção, você **DEVE** respeitar estes 5 mecanismos de proteção contra limitações conhecidas em sessões longas de engenharia frontend:

1. **Contra a Cegueira Visual:** Nunca assuma que o CSS/layout ficou bom apenas lendo código. Na Fase 4, você **deve** subir o servidor local e inspecionar screenshots reais (`1440px` e `375px`) usando **Playwright MCP** e/ou **Chrome DevTools MCP**. Se nenhuma ferramenta de browser estiver disponível, reporte isso explicitamente e forneça um checklist manual de verificação.
2. **Contra a Deriva de Contexto (Context Drift):** Crie e mantenha um arquivo `PROGRESS.md` na raiz do projeto com o checklist de todas as fases. Antes de iniciar cada nova fase, releia `DESIGN.md` e `PROGRESS.md` para não perder decisões de tipografia, paleta ou escopo.
3. **Contra Alucinação de Dados:** Trate os arquivos de dados atualizados do repositório como **Fonte Única da Verdade**. É estritamente proibido inventar métricas, datas, empresas, cargos, links, repositórios ou resultados de benchmarks.
4. **Contra Viés Estético Genérico (AI Slop):** Siga rigorosamente a Seção 5 (Regras Anti-AI-Slop) e, se a skill `impeccable` estiver disponível, execute suas auditorias de crítica visual antes de declarar a tarefa concluída.
5. **Contra Quebras Silenciosas:** Ao final de **cada fase**, execute o build (`npm run build` ou equivalente) e valide ausência de erros de TypeScript, bundler e links quebrados antes de avançar.

---

## 1. Pré-requisitos, Skills e MCPs Recomendados

Antes de iniciar a execução, verifique quais ferramentas estão ativas no ambiente. Caso o usuário ainda não tenha configurado, os comandos de preparação no terminal são:

```bash
# Skills de direção de arte e auditoria anti-AI-slop
npx impeccable install
npx skills add https://github.com/anthropics/skills --skill frontend-design -g -a claude-code

# MCPs de inspeção visual e auditoria de performance
claude mcp add playwright -- npx @playwright/mcp@latest
claude mcp add --scope user chrome-devtools -- npx -y chrome-devtools-mcp@latest
```

*Regra de fallback:* Se alguma skill ou MCP não estiver instalada, **não trave a execução** — siga os princípios equivalentes descritos neste documento e registre no relatório final o que foi validado automaticamente e o que ficou pendente.

---

## 2. Fonte Única da Verdade e Preservação de Ativos

Antes de propor qualquer layout ou escrever código:
- Leia **todos** os arquivos do portfólio antigo e os documentos com meus **dados atualizados**.
- Faça um inventário completo dos ativos existentes (vídeos MP4, imagens, currículo PDF, links de repositórios, contatos, e-mail, métricas reais).
- Em caso de conflito entre o portfólio antigo e os dados atualizados, **priorize sempre os dados atualizados** e registre a divergência em `PROGRESS.md`.
- Preserve todos os ativos reais necessários no novo build, otimizando apenas carregamento (lazy-loading, posters, formatos).

---

## 3. Mapa de Referências (Vocabulário de Design e Engenharia)

Sintetize os princípios das referências abaixo em uma identidade visual **autoral e coesa** (NUNCA copie visualmente nenhum site):

| Referência | O que absorver | O que EVITAR |
| :--- | :--- | :--- |
| `marocos.dev`, `os.ryo.lu`, `mitchivin.com` | Filosofia *"a interface é a prova"*: site vivo, explorável, com senso de descoberta e cuidado tátil nos detalhes. | **PROIBIDO** construir clone de desktop/janelas estilo Windows ou copiar a metáfora visual do `marocos.dev` (preciso de identidade própria e distinta). |
| `birobirobiro.dev` (v5.0) | **Bento Grid assimétrico** na Home, onde o tamanho do bloco define hierarquia. Cards enxutos; estudos de caso completos abrem em modal ou página dedicada em 1 clique. | Paredes de texto dentro de cards pequenos. |
| `guglielmo.io/work` | Narrativa de Engenharia de IA em produção: badges de ciclo de vida (*Em produção*, *Pesquisa / TCC*, *Premiado*, *Hardware / IoT*), fluxo *Problema → Arquitetura → Evidência Medida*, e vídeos com botão explícito **"Play with sound"**. | Autoplay com som ou cases vagos sem arquitetura. |
| `dzierson.com` | Portfólio **AI-Native**: arquivo `/llms.txt` na raiz contendo resumo estruturado da minha trajetória, stack, métricas e projetos para consumo por agentes de IA e recrutadores técnicos. | Deixar `/llms.txt` desatualizado em relação ao site. |
| `joshwcomeau.com` e `jhey.dev` | Microinterações com física de mola (*springs*), SVGs expressivos, widget vivo de presença (**Uberlândia-MG** + relógio local em tempo real + status) e áudio tátil via Web Audio API (**opt-in / desligado por padrão**, com toggle no topo). | Som tocando sem consentimento ou animações que travam a rolagem. |
| `zenorocha.com` e `paco.me` | Ergonomia *keyboard-first* com **Command Palette (`Ctrl+K` / `Cmd+K`)** acessível por atalho e botão visível (navegar, abrir projetos, copiar e-mail, baixar CV, trocar tema, abrir terminal). | Esconder ações essenciais apenas em atalhos. |
| `mxb.dev` e `jzhao.xyz` | Seletor de **3 temas autorais** com transição suave (`document.startViewTransition` quando suportado): **AI Lab Escuro** (principal), **Editorial Claro** (secundário) e **Terminal / CRT** (easter egg com scanlines sutis, respeitando `prefers-reduced-motion`). | Temas com contraste insuficiente (abaixo de WCAG AA). |
| `brittanychiang.com`, `andersonmancini.dev`, `terminal.satnaing.dev` | Link *"Pular para o conteúdo"*, foco visível por teclado, mover a lista longa de repositórios da Home para `/arquivo` (com busca e filtros) e evoluir o bloco estático `leandro.py` para um **mini-terminal interativo** (`help`, `whoami`, `stack`, `projetos`, `contato`, autocomplete com `TAB`). | Obrigar o usuário a usar terminal para navegar o site. |

---

## 4. Arquitetura da Interface ("AI Lab Bento")

Estruture o site ao redor destes 8 blocos, alimentados exclusivamente pelos meus dados atualizados:

1. **Header Fixo Enxuto:** Marca/nome, navegação direta (*Sobre, Projetos, Lab, Experiência, Arquivo*), botão `Ctrl+K`, seletor dos 3 temas e toggle de áudio tátil (opt-in).
2. **Hero + Widget de Presença:** Headline direta sobre minha atuação com agentes de IA em produção, resumo curto (escaneável em < 30s), CTAs claros (*Ver projetos*, *Baixar currículo*, *Fale comigo*) e widget vivo (Uberlândia-MG, hora local, status).
3. **Bento Grid de Evidências & Métricas Interativas:** Cards modulares para minhas métricas reais de produção e reconhecimentos. Ao clicar/interagir, cada card revela o contexto arquitetural por trás do número sem poluir a primeira leitura.
4. **Micro-Playground Interativo de Guardrail & Eval (100% Client-Side, custo zero de API):** Simulador clicável onde o visitante escolhe entre 3 cenários reais simulados:
   - Cenário A: Execução válida com protocolo estruturado;
   - Cenário B: Resposta alucinada/incompleta interceptada;
   - Cenário C: Tentativa de *prompt injection* bloqueada.
   Exibir passo a passo o JSON de saída, as verificações determinísticas e o veredito final reagindo na tela.
5. **Projetos em Destaque (3 a 5 principais dos dados atualizados):**
   - Badges de status, stack enxuta, síntese de impacto e acesso em 1 clique ao estudo de caso (*Problema → Arquitetura → Evidência*).
   - **Projeto de Visão Computacional / TCC:** Preview silencioso otimizado do vídeo MP4 + seletor interativo comparando os pipelines avaliados nos meus dados.
   - **Vitrine Audiovisual / Avatar:** Player limpo com botão explícito **"Play with sound"** (zero autoplay com som) integrando os trabalhos 2D/3D.
6. **Mini-Terminal / `leandro.py` Interativo:** Integrado como bloco tátil ou drawer acionável via botão ou Command Palette.
7. **Trajetória, Formação e Contato:** Linha do tempo limpa, formação, idiomas e seção de contato com botão de copiar e-mail + feedback visual/tátil.
8. **Rota `/arquivo` + `/llms.txt`:** Catálogo pesquisável e filtrável de todos os repositórios públicos em `/arquivo`, além de `/llms.txt` na raiz.

---

## 5. Stack Técnica e Regras Estritas Anti-AI-Slop

### Stack Recomendada
- **Base:** **Astro + React 19 (Islands Architecture) + Tailwind CSS v4** (`@theme` com paleta em `oklch()`) + **Motion (`motion/react`)** usando `m` + `LazyMotion` para bundle mínimo.
  - *Exceção:* Se ao inspecionar o repositório houver motivo técnico forte para manter Vite + React SPA ou HTML/CSS/JS puro, justifique na Fase 1.
- **Regra 80/20 de Animações:** Use CSS moderno (`transitions`, `@view-transition`, animações GPU-composited em `transform`/`opacity`) para 80% do movimento; reserve `motion/react` para física de mola (*springs*), `layoutId`, gestos e `AnimatePresence`.
- **Acessibilidade e Performance:**
  - Respeitar `@media (prefers-reduced-motion: reduce)` em todo CSS e envolver animações React em `<MotionConfig reducedMotion="user">`.
  - Mobile-first real: layout impecável em `375px` (zero rolagem horizontal, zero sobreposição).
  - Fallback leve para `backdrop-filter` e efeitos pesados.
  - Build estático 100% compatível com **Cloudflare Pages** e **GitHub Pages**.

### Regras Anti-AI-Slop (Direção de Arte)
- **PROIBIDO:**
  - Usar `Inter`, `Roboto` ou `Arial` como tipografia principal.
  - Usar gradientes clichês roxo-azulados sobre fundo preto genérico.
  - Aninhar cards dentro de cards sem função ou exagerar em `border-radius` / sombras neon artificiais.
  - Colocar rótulos repetitivos em `ALL-CAPS` espaçado (*eyebrow labels*) acima de todo título.
  - Destacar uma palavra por headline em itálico/cor diferente como muleta visual.
- **OBRIGATÓRIO:**
  - Par tipográfico autoral (Display expressiva + Corpo de alta legibilidade + Monospace técnica para código, métricas e terminal).
  - Paleta enxuta de **4 a 6 tokens em `oklch()`** com contraste WCAG AA verificado nos 3 temas.
  - Copy humana, direta, em voz ativa e português natural.

---

## 6. Fluxo de Execução em 4 Fases

> **Modo de operação:**
> - **Padrão (Recomendado):** Execute a **Fase 1** e **PARE** para eu aprovar o `DESIGN.md` e o wireframe antes de codar.
> - **Modo Full-Auto:** Se eu disser *"execute todas as fases de forma autônoma"*, avance da Fase 1 até a Fase 4 sem pausas, atualizando `PROGRESS.md` e validando `npm run build` ao fim de cada fase.

### Fase 1 — Auditoria e Plano de Design
1. Leia todos os arquivos do portfólio atual e os dados atualizados.
2. Crie `PROGRESS.md` com o inventário completo de dados e ativos (confirmando que nada foi perdido).
3. Crie `PRODUCT.md` e `DESIGN.md` (usando `impeccable` e `frontend-design` se disponíveis) definindo: conceito visual, paleta de 4–6 tokens em `oklch()` para os 3 temas, par tipográfico, wireframe ASCII do Bento Grid (desktop e mobile) e mapa de componentes interativos.

### Fase 2 — Fundação e Estrutura Principal
- Inicialize/configure o projeto, tokens `@theme`, tipografia, acessibilidade (`Skip to content`, foco visível), Header, Hero, Widget de Presença, Bento Grid de Métricas, Command Palette (`Ctrl+K`) e alternador dos 3 temas.
- Rode `npm run build` e atualize `PROGRESS.md`.

### Fase 3 — Experiências Interativas, Cases e Rotas
- Implemente o Micro-Playground de Guardrail & Eval, player + comparador de pipelines do TCC, estudos de caso dos projetos principais, Vitrine Audiovisual com `"Play with sound"`, Mini-Terminal interativo, rota `/arquivo` com busca/filtros e `/llms.txt`.
- Rode `npm run build` e atualize `PROGRESS.md`.

### Fase 4 — QA Visual Autônomo e Polimento Final
- Suba o servidor local e use **Playwright MCP** e/ou **Chrome DevTools MCP** para:
  1. Capturar e inspecionar screenshots em **desktop (`1440px`)** e **mobile (`375px`)** nos **3 temas**, além dos estados com Command Palette e Playground abertos.
  2. Verificar erros de console, links quebrados, carregamento de fontes/vídeos e rodar **Lighthouse** (Performance, Acessibilidade, Boas Práticas, SEO).
- Se a skill **Impeccable** estiver instalada, execute `/impeccable audit`, `/impeccable critique` e `/impeccable polish`, corrigindo qualquer problema de contraste, espaçamento, responsividade ou *AI slop*.
- Entregue um resumo final objetivo com: o que foi construído, resultados da auditoria visual/Lighthouse e instruções de deploy (Cloudflare Pages / GitHub Pages).

---

**Comando inicial:** Comece agora pela **Fase 1**.