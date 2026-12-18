# DESIGN.md — "AI Lab Bento"

> Releia este arquivo e `PROGRESS.md` antes de cada fase (CLAUDE.md §0.2).

## 1. Conceito: **Bancada de calibração**
O assunto do Leandro é medir sistemas não-determinísticos: agentes com custo e guardrail, detectores com F1, sensores com telemetria. O site se comporta como uma **bancada de instrumentos**: cada bloco do bento é um instrumento que mostra uma leitura (número, vídeo, simulação) e, ao ser tocado, abre o "esquema" por trás dela (Problema → Arquitetura → Evidência).

Linguagem visual derivada disso — e não de "tema tech genérico":
- **Leituras, não enfeites.** Números aparecem como leituras de instrumento: valor grande, unidade e janela de medição sempre juntos ("−90% · custo/mês · jul–ago/2026"). Nunca número sem contexto.
- **Traço de sinal** como única assinatura gráfica: uma linha fina (1.5px, cor `signal`) que no hero desenha um traçado tipo osciloscópio e reaparece como sublinhado ativo, foco e progresso do playground. Nada de gradientes, glows ou blobs.
- **Escala de calibração**: marcas de régua (ticks) nas bordas de alguns blocos indicam hierarquia — blocos maiores têm régua. Estrutura = informação.
- ~~Momento memorável único: o Playground. Todo o resto é quieto.~~ **Revisado por Leandro (2026-12-18):** o site inteiro deve ter fator "uau" nos primeiros 3 s, no nível de marocos.dev / jhey.dev / joshwcomeau.com, sem trair a metáfora.

### 1.1 Calibração "uau" (aprovada por Leandro)
1. **Primeira dobra viva — Osciloscópio de bancada.** No lado direito do hero (desktop) / logo abaixo do título (mobile), um visor de osciloscópio em SVG mostra um traço de sinal contínuo que **reage ao cursor/toque**: a posição horizontal muda a frequência, a vertical muda a amplitude; parado, o traço volta à calibração por mola. Abaixo do visor, um **botão giratório de calibração** (knob) arrastável/teclável (setas) com física de mola ajusta o "ruído" do sinal; um mostrador em Martian Mono exibe a leitura (`freq`, `amp`, `ruído`) e um LED acende quando o sinal está "calibrado" (ruído ≈ 0). O widget de presença vira uma linha do próprio painel (hora de Uberlândia + LED de status). Com `prefers-reduced-motion`: traço estático, knob funciona sem animação.
2. **Hardware tátil.** Interações com spring (`motion/react`, stiffness ~500, damping ~30): o seletor de tema é uma **chave física de 3 posições** com cursor deslizante por mola e LED por posição; cards do bento afundam levemente ao pressionar (`whileTap` scale 0.98) e têm **LED de status** (âmbar = medido em produção, contorno = pesquisa) e marcadores de escala; botões primários têm curso de tecla (translateY 1px). **Som mecânico sutil** via Web Audio sintetizado (clique curto filtrado, sem arquivos), **desligado por padrão**, toggle "Som" no header, preferência salva, nunca toca antes do opt-in.
3. **Terminal conectado à interface (inspirado em os.ryo.lu, sem metáfora de desktop).** Comandos do mini-terminal agem na página: `tema escuro|claro|terminal` troca o tema, `guardrail a|b|c` rola até o playground e dispara o cenário, `abrir <projeto>` rola e expande o case, `som on|off`, `calibrar` zera o ruído do osciloscópio. Implementação via um barramento de eventos tipado (`src/lib/bus.ts`) compartilhado por terminal, paleta Ctrl+K e componentes. (Fase 3; o barramento nasce na Fase 2.)

## 2. Paleta (5 tokens `oklch()` × 3 temas)
Nomes semânticos iguais nos três temas; só os valores mudam. Contraste alvo: `ink/bg ≥ 7:1`, `muted/bg ≥ 4.5:1`, `signal/bg ≥ 4.5:1` (texto) — verificar na Fase 2 com script e na Fase 4 com Lighthouse.

| Token | Função | AI Lab Escuro (principal) | Editorial Claro | Terminal / CRT |
|---|---|---|---|---|
| `bg` | fundo | `oklch(0.21 0.025 235)` azul-ardósia profundo (não preto) | `oklch(0.965 0.008 170)` papel de caderno técnico, levemente esverdeado (corrigido de hue 95, que renderizava creme, na auditoria da Fase 4) | `oklch(0.17 0.02 160)` fósforo apagado |
| `surface` | blocos do bento | `oklch(0.26 0.03 235)` | `oklch(0.995 0 0)` | `oklch(0.21 0.03 160)` |
| `ink` | texto | `oklch(0.94 0.01 230)` | `oklch(0.24 0.03 250)` tinta azul-nanquim | `oklch(0.88 0.13 150)` verde-fósforo |
| `muted` | texto secundário, régua | `oklch(0.72 0.02 230)` | `oklch(0.47 0.02 250)` | `oklch(0.70 0.09 150)` |
| `signal` | traço, foco, ação primária | `oklch(0.82 0.14 75)` âmbar de instrumento | `oklch(0.52 0.16 35)` vermelho-lacre de anotação | `oklch(0.85 0.15 85)` âmbar CRT |

Estado semântico do playground reutiliza tokens: aprovado = `ink` com marca ✓, bloqueado = `signal`. Sem verde/vermelho extra (mantém 5 tokens; daltônico-seguro pois o estado também vem em texto e ícone).

*Revisão anti-default:* primeira ideia foi preto + verde-ácido (default nº 2 do frontend-design) → trocada por ardósia + âmbar, que remete a mostrador analógico/instrumento, coerente com "calibração". Claro evitou o creme + terracota (default nº 1): papel frio + vermelho-lacre de caneta de revisão.

## 3. Tipografia (sem Inter/Roboto/Arial)
| Papel | Família | Por quê |
|---|---|---|
| Display | **Anybody** (variable, eixo `wdth` 50–150) | A largura variável vira parte do design: headlines comprimidas como etiquetas de equipamento; o hero anima `wdth` uma única vez no load (respeita reduced-motion). |
| Corpo | **Atkinson Hyperlegible Next** | Feita para legibilidade máxima — coerente com o trabalho de acessibilidade (LAMAU/AACD). |
| Mono | **Martian Mono** | Métricas, JSON do playground, terminal. Usada para dados reais, não para rótulos decorativos. |

Escala (base 17px, razão 1.25, corpo `line-height 1.55`, máx 68ch): 14 · 17 · 21 · 27 · 33 · 42 · 52 · 66 (hero desktop; 42 no mobile). Sentence case em tudo; sem eyebrows ALL-CAPS; sem palavra destacada em itálico/cor nas headlines; sem "→" automático em botões.

Fontes self-hosted (`@fontsource-variable/*`), `font-display: swap`, subset latin.

## 4. Layout — wireframes
Alinhamento: tudo alinhado à esquerda numa grade de 12 colunas (desktop) / 4 (mobile); gutters 16/24px. Raio: 6px nos blocos, 4px em controles — hierarquia vem de tamanho e régua, não de raio/sombra. Sem cards dentro de cards.

### Desktop 1440px
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Leandro Jersé   Sobre Projetos Lab Experiência Arquivo   [Ctrl K] [◐] [♪]│ header fixo 56px
├──────────────────────────────────────────────────────────────────────────┤
│ Construo agentes de IA que rodam        │ ┌ presença ───────────────┐    │
│ em produção — e meço quanto custam.     │ │ Uberlândia-MG · 14:32   │    │
│ ~~~~~~~~~~~~~~~ traço de sinal ~~~~~~~~  │ │ ● construindo agentes    │    │
│ AI Engineer na Finza. CC na UFU (2026). │ └──────────────────────────┘    │
│ [Ver projetos] [Baixar currículo] [E-mail]                               │
├───────────────────────────┬──────────────┬───────────────┬──────────────┤
│ −90%                      │ 762          │ F1 0,72        │ NASA         │
│ custo/mês de um agente    │ atendimentos │ melhor detecção│ menção honr. │ bento de leituras
│ jul–ago/2026   [esquema ⌄]│ set/2026     │ 9 sistemas TCC │ 2025         │ (clique = esquema)
├───────────────────────────┴──────────────┼───────────────┴──────────────┤
│ PLAYGROUND · guardrail & eval            │ Biochallenge 4º e 9º │ Gaiapus │
│ (A) válido (B) alucinação (C) injeção    │──────────────────────┴─────────│
│ ┌ JSON ──────────┐ ┌ checks ──────────┐  │ Terminal  leandro.py  [abrir]  │
│ │ {...}          │ │ ✓ schema  ✓ prot.│  │ > whoami_                       │
│ └────────────────┘ └ veredito: BLOQ. ─┘  │                                │
├──────────────────────────────────────────┴───────────────────────────────┤
│ Projetos em destaque                                                     │
│ ┌ TCC VISEM (vídeo mudo + seletor 9 pipelines) ─┐ ┌ Agente cobrança ┐   │
│ │ [▶ preview mudo]   [Clássico|Híbrido|YOLO|RCNN]│ │ Em produção     │   │
│ └───────────────────────────────────────────────┘ └─────────────────┘   │
│ ┌ Gaiapus ┐ ┌ Nutrition Harness ┐ ┌ StylAI ┐                              │
├──────────────────────────────────────────────────────────────────────────┤
│ Lab: FINSTREAM · LAMAU/IoT · Comando Facility · VR-CG · Sumô×Neurônio    │ faixa de cards baixos
│ Vitrine audiovisual: player limpo [Play with sound] + 2D/3D (Instagram)  │
├──────────────────────────────────────────────────────────────────────────┤
│ Trajetória (timeline) │ Formação e idiomas │ Contato [copiar e-mail ✓]   │
└──────────────────────────────────────────────────────────────────────────┘
/arquivo: busca + filtros (área, origem, linguagem) sobre repos públicos
/llms.txt: resumo estruturado gerado do mesmo arquivo de dados
```

### Mobile 375px
```
┌───────────────────────────┐
│ Leandro Jersé  [⌘] [☰]     │  tema/áudio dentro do menu
├───────────────────────────┤
│ Construo agentes de IA    │
│ que rodam em produção —   │
│ e meço quanto custam.     │
│ ~~~~ traço ~~~~           │
│ [Ver projetos]            │
│ [Currículo] [E-mail]      │
│ Uberlândia · 14:32 · ●    │  presença vira linha
├───────────────────────────┤
│ −90% custo/mês  [⌄]       │  leituras empilhadas 1 col
│ 762 atendimentos          │  (2 col a partir de 480px)
│ F1 0,72 · 9 sistemas      │
│ NASA menção honrosa       │
├───────────────────────────┤
│ Playground: abas A|B|C    │  JSON e checks empilhados
├───────────────────────────┤
│ Projetos (1 col)          │
│ Lab · Vitrine · Terminal  │  terminal abre em drawer
│ Trajetória · Contato      │
└───────────────────────────┘
```

## 5. Mapa de componentes
| Componente | Tipo | Notas |
|---|---|---|
| `SkipLink`, `Header`, `Footer` | Astro (estático) | foco visível 2px `signal` com offset |
| `ThemeSwitcher` | ilha React | 3 temas, `startViewTransition` se suportado, persiste em `localStorage`, respeita `prefers-color-scheme` no 1º acesso |
| `AudioToggle` + `useTactileSound` | ilha React | Web Audio sintetizado (sem arquivos), **desligado por padrão** |
| `PresenceWidget` | ilha React | hora de Uberlândia via `Intl` (America/Sao_Paulo), status estático do data file |
| `ReadingCard` (bento) | ilha React | `motion` `layoutId` para expandir o esquema; conteúdo vem do data file |
| `CommandPalette` | ilha React | Ctrl/Cmd+K + botão visível; ações: navegar, abrir projeto, copiar e-mail, baixar CV, trocar tema, abrir terminal |
| `GuardrailPlayground` | ilha React | 3 cenários fixos, checks determinísticos reais em TS (validador de schema + regras), animação passo a passo |
| `PipelineComparator` | ilha React | vídeo `muted playsinline` com poster + seletor dos pipelines e F1 do TCC |
| `MediaPlayer` | ilha React | nunca autoplay com som; botão "Play with sound" |
| `MiniTerminal` | ilha React | `help`, `whoami`, `stack`, `projetos`, `contato`, `clear`, TAB autocomplete; drawer no mobile |
| `CaseStudy` | página Astro `/projetos/[slug]` | Problema → Arquitetura → Evidência |
| `/arquivo` | página Astro + ilha de filtro | dados de `repos.json` (regerado via `gh` no build-time script) |
| `/llms.txt` | endpoint Astro estático | gerado do mesmo `src/data/*.ts` |

Movimento: 80% CSS (transitions, view transitions); `motion/react` só para springs do bento/paleta/playground, com `LazyMotion` + `m` e `<MotionConfig reducedMotion="user">`. Um único momento orquestrado no load (traço + `wdth` do hero).

## 6. Abordagens consideradas (stack)
| Opção | Prós | Contras |
|---|---|---|
| **Astro + React islands + Tailwind v4 + motion** (escolhida) | HTML estático rápido; JS só nas ilhas; casa com a spec; rotas `/arquivo`, `/projetos/*`, `/llms.txt` triviais | mais dependências que HTML puro |
| Vite + React SPA | simples para quem já usa React | JS na página inteira, SEO/`llms.txt` piores; spec desaconselha sem motivo |
| HTML/CSS/JS puro (como o antigo) | zero build | Ctrl+K, playground, terminal e temas viram código artesanal difícil de manter |

Não há motivo técnico no repositório novo (vazio) para fugir da recomendação da spec.

## 7. Decisões de engenharia (minhas — corrija se quiser)
- Gerenciador: **bun** (preferência do Leandro); scripts `bun run build` equivalem ao `npm run build` da spec.
- Hospedagem: **Vercel** apontando `leandrojerse.com` (Leandro já usa Vercel); output estático continua compatível com Cloudflare Pages/GitHub Pages como a spec exige.
- Dados: um único `src/data/` tipado (TS strict, sem `any`) alimenta páginas, paleta Ctrl+K, terminal e `llms.txt` — evita divergência.
- Vídeos: mantidos em `public/media/` com `preload="none"` + poster; o MP4 de 22 MB do avatar será re-encodado (H.264 CRF ~28, 720p) se ficar.
