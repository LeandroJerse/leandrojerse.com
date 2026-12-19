# Auditoria técnica — leandrojerse.com (2026-12-18)

Método: `impeccable detect` nas páginas renderizadas (`/`, `/arquivo`, `/projetos/tcc-visem`), varredura no navegador (Playwright, 375 px, 3 temas: contraste calculado por elemento, alvos de toque, títulos, nomes acessíveis, overflow), Lighthouse 12 (mobile e desktop) e leitura do código.

## Nota

| # | Dimensão | Nota | Achado principal |
|---|---|---|---|
| 1 | Acessibilidade | 3 | Radiogroups sem setas/roving tabindex; live region duplicada no playground |
| 2 | Desempenho | 2 | LCP mobile 7,7 s: o título re-renderiza quando a fonte Anybody chega (sem preload); pôsteres PNG/JPG de 0,9 MB |
| 3 | Temas | 3 | Tokens em 100% dos componentes; o tema Claro saiu creme quente (`oklch(0.965 0.008 95)`), contrariando o "papel frio" do DESIGN.md |
| 4 | Responsivo | 3 | Sem overflow em 375 px nos 3 temas; o botão de calibração não funciona bem por toque (sem `touch-action`, sem `pointercancel`) |
| 5 | Integridade | 3 | Sistema coerente; texto funcional em 10 px no comparador; placeholders abaixo de 4,5:1 |
| **Total** | | **14/20** | **Bom** |

Lighthouse: mobile 73 / 100 / 100 / 100; desktop 95 / 100 / 100 / 100 (desempenho, acessibilidade, boas práticas, SEO). CLS 0,003 (mobile), TBT 0 ms.

## Veredito de integridade
Passa. Nenhuma cor fixa em componentes; tudo vem dos 5 tokens × 3 temas. Hierarquia de títulos sem saltos, 1 `h1`, landmarks completos, todo controle tem nome acessível, mídia com rótulo.

## Achados

- **[P1] LCP mobile de 7,7 s** — `src/layouts/Base.astro`, `src/styles/global.css`. 94% é atraso de render do `h1`: a fonte de título só é descoberta depois do CSS e o título re-pinta ao chegar. Pré-carregar o woff2 latino da Anybody. → `$impeccable optimize`
- **[P2] Calibração por toque** — `src/components/Oscilloscope.tsx:95-97`. `touch-action: none` já existia (`touch-none`); faltava `onPointerCancel`/`lostpointercapture`, então um arrasto interrompido podia ficar preso. É o elemento de assinatura da primeira dobra. Testado só por leitura de código e viewport emulado; gesto por toque não sintetizado. → `$impeccable harden`
- **[P2] Pôsteres pesados** — `public/media/*-poster.*` (708 KB PNG + 234 KB JPG). Converter para WebP/AVIF; economia estimada ~0,8 MB. → `$impeccable optimize`
- **[P2] Tema Claro creme** — `src/data/themes.ts` (`editorial.bg` hue 95 renderiza `rgb(245,243,238)`). O DESIGN.md pede papel frio levemente esverdeado justamente para fugir do creme. → `$impeccable colorize`
- **[P2] Radiogroups sem teclado de setas** — `GuardrailPlayground.tsx:50-60`, `PipelineComparator.tsx`. Cada opção é uma parada de Tab separada (WAI-ARIA radio pattern). → `$impeccable harden`
- **[P2] Texto funcional em 10 px** — `PipelineComparator.tsx:45` (família do sistema). Subir para 11–12 px. → `$impeccable typeset`
- **[P2] Placeholders com 3,1–3,2:1** — terminal (`help`) e busca do `/arquivo`. → `$impeccable polish`
- **[P3] Live region duplicada** — `GuardrailPlayground.tsx:69` + veredito com `role=status`. → `$impeccable polish`
- **[P3] Viúvas e título desbalanceado** — parágrafos com uma palavra na última linha; `h3` do Gaiapus. `text-wrap: pretty`/`balance`. → `$impeccable typeset`

## Falsos positivos e decisões do briefing
- "Bounce easing" nos cards: é o curso de tecla de 1 px pedido no §1.1 (física de mola), 160 ms, só no `:active`. Mantido.
- "Repeating stripes": são as scanlines do tema Terminal (CRT), pedidas no briefing; só existem em `[data-theme=crt]`.
- Contraste 1,00 em "Escuro": medição do script contra o fundo errado (o rótulo fica sobre o polegar do switch); o par real é `bg` sobre `signal`, coberto por teste.
- Alvos de 22–23 px nos links de texto do Lab e do menu: passam pela exceção de espaçamento do SC 2.5.8 (círculos de 24 px não se sobrepõem).

## Pontos fortes
Tokens únicos com teste de contraste, `prefers-reduced-motion` respeitado em CSS e no Motion, foco visível, skip link, sem som sem consentimento, vídeos sem autoplay com som, CLS praticamente zero, TBT 0 ms.

## Depois das correções (mesmo dia)
- Lighthouse mobile 89 / 100 / 100 / 100 (LCP 7,7 s → 3,5 s); desktop 99 / 100 / 100 / 100 (LCP 0,7 s). Peso da home 1.179 KiB → 362 KiB.
- Corrigido: preload da fonte de título, pôsteres em WebP (942 KB → 106 KB), tema Claro em papel frio (hue 170), setas/Home/End e roving tabindex nos dois radiogroups (testado), `pointercancel` no botão de calibração, texto de 10 px → 11,5 px, placeholders com a cor `muted`, live region única no playground, `text-wrap: balance/pretty`.
- Detector restante: só os falsos positivos já justificados (curso de tecla, scanlines do CRT) e o readout de 11 px do osciloscópio em 375 px, mantido para não cortar "calibrado".
