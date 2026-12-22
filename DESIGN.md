# DESIGN.md — "The Legend of Leandro" (Overworld + Inventário de Engenharia)

> Releia este arquivo e `PROGRESS.md` antes de cada etapa (CLAUDE.md §0.2).
> Substitui a direção "Bancada de calibração" (preservada no histórico do git, branch `feat/fase3-interacoes`).
> Conteúdo, dados, cases, vídeos, `/arquivo`, `/llms.txt` e a regra **métricas sim, nomes não** (PRODUCT.md §5) não mudam.
> Branch: `feat/zelda-overworld`.

## 0. Limites de propriedade intelectual
É uma estética **inspirada** nos RPGs de ação top-down 16-bit, não uma recriação de nenhum jogo específico.
- Sprites, tiles, ícones e sons são autorais, desenhados em código (matrizes de pixels e Web Audio sintetizado). Nenhum asset, personagem, música, logotipo, fonte de logotipo ou layout de mapa de jogo existente.
- **Nenhum nome de marca na interface.** "Hyrule" vira **Campo Diurno**, "Rupee" vira **Gema**. O protagonista é um elfo original de cabelos castanhos, sem asas.
- O título "The Legend of Leandro" é escrito na tipografia do site (Pixelify Sans), sem imitar o logotipo de nenhuma série.
- Corações, baús, placas e caixas de diálogo são convenções do gênero e entram.

## 1. Conceito
O topo é um pequeno mundo jogável que resume a carreira em 4 lugares. Quem quer brincar anda; quem tem 30 segundos clica no lugar e lê. Abaixo do mapa, a página vira o **menu de pausa**: caixas de diálogo legíveis com o conteúdo de verdade.

**Regra de ouro:** nada exige jogar. Todo conteúdo do mapa também existe na página em texto normal, alcançável por link, Tab e leitor de tela.

**Modo da superfície:** Experience no topo (o artefato lidera), Read abaixo (estrutura e legibilidade vencem a expressão).

## 2. Paleta (tokens: `bg surface ink muted accent dialog dialog-ink gold`)

| Token | Campo Diurno (padrão) | Dungeon Noturna | Uso |
|---|---|---|---|
| `bg` | `#EEE6D2` areia de caminho | `#12172A` pedra de masmorra | fundo da página |
| `surface` | `#FBF7EC` pergaminho claro | `#1D2340` laje | painéis de inventário, campos |
| `ink` | `#1C2433` tinta | `#ECE6D6` luz de vela | texto principal |
| `muted` | `#4E5568` grafite | `#A9AEC2` névoa | texto secundário, placeholders |
| `accent` | `#2D6B34` grama escura (botões, links) | `#F2A541` tocha | ação principal, foco |
| `dialog` | `#1F3C8F` azul royal | `#22398A` azul royal | caixas de diálogo, HUD |
| `dialog-ink` | `#FFFFFF` | `#FFFFFF` | texto dentro do diálogo |
| `gold` | `#F5C542` dourado | `#F5C542` dourado | gema, corações, moldura, título no diálogo |

Contrastes medidos (WCAG): ink/bg 12,5 · muted/bg 6,0 · branco/dialog 10,0 · dourado/dialog 6,2 · ink/dourado 9,6 · branco/accent 6,4 (diurno); ink/bg 14,3 · muted/bg 8,1 · tocha/bg 8,7 · tocha/surface 7,5 · branco/dialog 10,4 (noturno). Todos ≥ AA; texto corrido ≥ AAA. O teste de contraste existente é reescrito para os 2 temas.

**Overworld (cores de tile, fora dos tokens de texto):** grama `#5CB85C`/`#4A9E4A`, grama alta `#3E8E41`, caminho `#D9C08C`/`#C7AA72`, água `#3D8FD6`/`#6DB6F2` (2 quadros), copa `#2F7A3A`/`#24602D`, tronco `#7A4E2D`, pedra `#9A9A8E`, telhado `#B5523B`. À noite o mesmo mapa recebe um véu `#12172A` a 45% com luz das tochas e janelas acesas (não é outro mapa).

**Temas:** passam de 3 para 2. O tema Terminal sai. O seletor do HUD vira uma chave Dia/Noite; o mini-terminal continua no Lab e na paleta.

## 3. Tipografia
| Papel | Fonte | Onde |
|---|---|---|
| Display / HUD / botões | **Pixelify Sans** (variável, OFL, `@fontsource-variable/pixelify-sans` 5.3.1) | título "The Legend of Leandro", h1–h3, HUD, rótulos de botão, nomes dos locais. Nunca em parágrafo. |
| Corpo | **Atkinson Hyperlegible Next** (já no projeto) | todo texto corrido, inclusive dentro das caixas de diálogo |
| Dados | **Martian Mono** (já no projeto) | números das leituras, JSON do escudo, F1 |

Escala (px): 14 · 16 · 18 (corpo) · 22 · 28 · 36 · 48. Pixelify em tamanhos múltiplos de 4 para não borrar. Corpo 18 px, entrelinha 1,6, medida ≤ 70ch. Sem caixa-alta rastreada.

## 4. HUD (header fixo, 56 px)
```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Leandro Jersé  ♥♥♥  ◆ -90% custo      [Mapa  Ctrl K]  [☀ Dia|☾ Noite]  [♪ off] │
└──────────────────────────────────────────────────────────────────────────────┘
375 px:  Leandro Jersé ♥♥♥ ◆-90%                          [Ctrl K] [☰]
         (☰ abre: navegação, Dia/Noite, Som)
```
- Fundo `dialog`, borda inferior dourada de 2 px em degraus, texto branco.
- **Corações:** 3 SVG pixel 12×12, decorativos (`aria-hidden`).
- **Gema:** losango pixel dourado + `-90% custo`, link para o case do agente de cobrança.
- **Mapa/Inventário (Ctrl K):** a paleta de comandos atual, reestilizada como janela de inventário.
- **Som 8-bit:** desligado por padrão. Efeitos sintetizados (onda quadrada/triângulo, envelope curto, volume baixo): passo, abrir baú (arpejo de 4 notas), letra de diálogo (bip a cada 3 caracteres), seleção. Nunca toca sem opt-in.

## 5. Overworld (primeira dobra)
Acima do mapa, o título **The Legend of Leandro** em Pixelify dourado sobre faixa azul, e a frase de apresentação atual em Atkinson ("Construo agentes de IA que rodam em produção e meço quanto custam.").

Canvas 2D, grade de **20 × 12 tiles de 16 px** (320 × 192 lógicos), escala inteira com `image-rendering: pixelated`:
- ≥ 1280 px: escala 3 (960 × 576), ao lado da caixa de diálogo de apresentação.
- 768–1279 px: escala 2 (640 × 384), largura total.
- 375 px: ajuste à largura (≈ 1,07×), com D-pad abaixo.

### Mapa ASCII
```
   0 1 2 3 4 5 6 7 8 9 A B C D E F G H I J
 0 T T T T T T T T T ~ ~ T T T T T T T T T
 1 T . * * . . T . . ~ ~ . . . . . . . . T      T árvore (bloqueia)
 2 T . F F F . . . . = = . . . S S S . . T      . grama   , grama alta
 3 T . F F F . : : : : : : : . S S S . . T      : caminho de pedra
 4 T . . f . . : . . ~ ~ . : . . s . . . T      ~ água (anima, bloqueia)
 5 T , . : : : : . . ~ ~ . : : : : : . , T      = ponte
 6 T . . . . . : . . . . . : . . . . . . T      F Forja dos Agentes (3×2) · f porta
 7 T . V V V . : . . @ . . : . . . . . . T      V Templo da Visão (3×2)  · v porta
 8 T . V V V . : : : : : : : : : : B . . T      S Torre das Estrelas (3×2)· s porta
 9 T . . v . . . . , . . , . . . . . P . T      B Baú do Currículo · P Placa de Contato
 A T , . . . . . . . . . . . . . . . , . T      @ início do herói   * flores
 B T T T T T T T T T T T T T T T T T T T T
```
O caminho de pedra liga os 4 locais a partir do centro. O mapa cabe inteiro na tela, sem câmera rolando.

### Controles
- **Teclado:** WASD/Setas movem em grade de 16 px (passo interpolado em 120 ms); Espaço/Enter interage com o que está à frente. O canvas recebe foco (`tabindex=0`) e só captura as setas enquanto focado, sem prender a rolagem da página.
- **Clique/toque:** cada local tem uma área clicável sobre o canvas (botão real, transparente, com nome acessível e foco visível). Clicar abre o diálogo na hora, sem andar até lá.
- **D-pad (telas de toque e < 768 px):** 4 setas + botão A, 44 × 44 px, abaixo do mapa.
- **Legenda fixa abaixo do mapa:** `WASD/Setas para explorar · Espaço para interagir · ou clique nos locais`.
- **Leitor de tela:** lista de 4 links "Ir para: Forja dos Agentes…" antes do canvas; o canvas tem `role="application"` com `aria-label` e `aria-describedby` na legenda.

### Os 4 locais
| Local | Diálogo (resumo) | Ações |
|---|---|---|
| **Forja dos Agentes** | "Aqui o agente de cobrança roda em produção: −90% no custo mensal (≈ US$ 9.000 → US$ 900, jul–ago/2026) e 762 atendimentos com mensagens em set/2026." | Ler o case · Testar o Escudo de Validação |
| **Templo da Visão** | "TCC na UFU: 9 sistemas de detecção comparados no VISEM-Tracking. Melhor F1: 0,72." | Ver o vídeo do YOLO11s · Abrir o comparador |
| **Torre das Estrelas** | "Menção honrosa no NASA Space Apps 2025 (FINSTREAM). Líder técnico do Gaiapus no Space Apps 2026. 4º e 9º lugar no Biochallenge 2025." | Ver os projetos |
| **Baú do Currículo** + **Placa de Contato** | Baú: animação curta de abrir + "Você obteve o Currículo!" e o download. Placa: e-mail, LinkedIn, GitHub. | Baixar PDF · Copiar e-mail |

Os textos saem de `readings.ts`, `projects.ts` e `profile.ts`: nenhum dado novo.

### Caixa de diálogo
Painel `dialog` com moldura pixel de 2 camadas (dourado por fora, branco por dentro, cantos em degrau), corpo em Atkinson 18 px, título em Pixelify dourado. Efeito máquina de escrever (18 ms/caractere; Espaço ou clique completa na hora). Com `prefers-reduced-motion`, o texto aparece inteiro. Fecha com Esc, clique fora ou "Fechar"; o foco vai ao diálogo ao abrir e volta ao local ao fechar.

## 6. Sprites (todos autorais, em código)
Cada sprite é uma matriz de caracteres → índice de paleta, rasterizada uma vez em `ImageBitmap` no carregamento.

| Sprite | Tamanho | Quadros |
|---|---|---|
| Herói (capuz azul, mochila marrom) | 16×16 | 4 direções × 2 passos |
| Grama, grama alta, flores, caminho, ponte | 16×16 | 1 (flores: 2) |
| Água | 16×16 | 2 (a cada 500 ms) |
| Árvore | 16×16 | 1 |
| Forja (bigorna + chaminé com fumaça) | 48×32 | fumaça: 3 |
| Templo (colunas + lente) | 48×32 | 1 |
| Torre (estrela no topo) | 48×32 | estrela: 2 |
| Baú (fechado/aberto) e Placa | 16×16 | 2 / 1 |
| Coração, gema (HUD, SVG) | 12×12 | — |

**Movimento ambiente:** só água, fumaça e estrela, a 2–4 quadros por segundo. Com `prefers-reduced-motion`, ficam parados e o herói teleporta de tile. O loop usa `requestAnimationFrame` e pausa quando o mapa sai da tela (`IntersectionObserver`) ou a aba fica oculta.

## 7. Abaixo do mapa (menu de pausa)
1. **Overworld** (título + mapa + legenda + atalhos).
2. **Status do herói** (as 6 leituras medidas): painéis com moldura pixel; números em Martian Mono.
3. **Escudo de Validação** (o Guardrail Playground): mesmo motor e cenários; os cenários viram "Ataque: execução válida / alucinação / injeção de prompt"; cada check é um escudo que acende verde ou vermelho; o veredito sai numa caixa de diálogo.
4. **Inventário de Stack**: grade de slots 56 × 56 (6 colunas no desktop, 4 no mobile) com ícone pixel autoral e nome. Selecionar (clique/Enter; setas navegam a grade) mostra no painel lateral o que é e **em quais projetos foi usado**, com link para o case. Itens só do que aparece em `projects.ts`: Python, Agno, FastAPI, n8n, RAG, MCP, LiteLLM, Langfuse, YOLO, OpenCV, PyTorch, React, TypeScript, Supabase, ESP32.
5. **Projetos em destaque e Lab**: cards com moldura de baú; o comparador do TCC fica no bloco do Templo.
6. **Quest Log**: **Main Quests** — AI Engineer · Finza (ago/2026–hoje), AI Engineer Intern (ago/2025–ago/2026), Ciência da Computação · UFU (2023–dez/2026), Computação Gráfica · IFTM. **Side Quests** — StylAI, Comando Facility, VR-CG, Sumô × Neurônio. Status "em andamento"/"concluída" e marcador de pergaminho.
7. **Vitrine**, **Contato** e rodapé, no mesmo sistema de diálogo.

`/arquivo`, `/projetos/<slug>` e o terminal recebem o mesmo HUD, paleta e moldura; o conteúdo não muda.

## 8. Componentes
| Componente | Arquivo | Tipo |
|---|---|---|
| HUD | `Hud.astro` + `DayNightSwitch.tsx`, `SoundToggle.tsx` (reaproveitado) | Astro + ilhas |
| Overworld | `Overworld.tsx` (`client:load`) + `lib/world/{map,sprites,engine,input}.ts` | React só no invólucro; jogo em canvas puro, lógica testável sem DOM |
| Diálogo | `DialogBox.tsx` (`<dialog>` nativo) | ilha |
| D-pad | `DPad.tsx` | ilha |
| Escudo de Validação | `GuardrailPlayground.tsx` reestilizado | ilha |
| Inventário | `StackInventory.tsx` + `data/stack.ts` | ilha |
| Quest Log | `QuestLog.astro` | estático |
| Som 8-bit | `lib/sound.ts` ampliado (`playStep`, `playChest`, `playBlip`) | — |
| Moldura pixel | utilitário CSS `.pixel-frame` (`border-image` com SVG inline) | CSS |

Sai: `Oscilloscope.tsx`, `scope.ts`, tema CRT e os testes deles.

## 9. Desempenho e acessibilidade
- Motor sem bibliotecas: meta < 15 KB gzip para `lib/world` + `Overworld`. Nenhuma imagem para o mundo: sprites em código. Pixelify só com subconjunto latino, pré-carregada.
- Lighthouse alvo igual ao atual: ≥ 90 mobile, 100 acessibilidade.
- Foco visível dourado de 2 px; ordem de Tab: HUD → atalhos dos locais → canvas → D-pad → resto.
- O jogo nunca prende o teclado: Tab sai do canvas; Esc fecha o diálogo.
- `prefers-reduced-motion`: sem máquina de escrever, sem tiles animados, herói teleporta.

## 10. Testes novos
- `world/map`: 20×12, bordas bloqueiam, cada porta é alcançável a partir de `@` (busca em largura).
- `world/engine`: colisão, interação só com o tile à frente, passo em grade.
- `world/input`: mapeamento de teclas; setas ignoradas fora do foco.
- `stack`: todo item do inventário aponta para um projeto existente.
- `confidentiality`: continua valendo, agora também para os textos dos diálogos.
- Contraste: 2 temas × pares da tabela §2.

## 11. Abordagens consideradas
1. **Canvas 2D com motor próprio (escolhida):** leve, controle total do pixel, lógica testável em Node.
2. Biblioteca de jogo (Phaser/Kaboom): dezenas a centenas de KB a mais para 4 interações; descartada pelo orçamento de bundle.
3. Mapa em DOM/CSS grid: acessível por padrão, mas animação e colisão ficam desajeitadas e o pixel perde nitidez; descartada. A acessibilidade vem da camada de botões sobre o canvas.

## 5.3 Espada, arbustos e gemas (upgrade da Etapa 2, 2026-12-19)
- Ataque com `X`/`J` (botão **B** no celular): arco de corte de 150° em 200 ms, com rastro.
- 10 arbustos (`b` no mapa) bloqueiam a passagem até serem cortados; viram folhas animadas e podem deixar uma gema: 35% nada, 45% verde (1), 15% azul (5), 5% vermelha (20). Andar por cima coleta e soma no contador do HUD.
- HUD: VIDA com 3 corações, contador de gemas (`000`), `-90% custo` e slots **[B]** espada / **[A]** ler.
- Paleta do mapa: grama verde viva, trilhas de terra ocre com cantos arredondados, água turquesa, copas cheias.
- Sons opcionais próprios: corte, arbusto, gema, texto e fanfarra crescente do baú.
- Limite de IP mantido: herói autoral (capuz azul, escudo vermelho), sem nomes, personagens, símbolos ou músicas de jogos existentes.

## 7. Tapeçaria / Mural (revisão 2026-12-19)

Abaixo do mapa, a página vira um mural tecido que conta a lenda em capítulos. Estilo medieval genérico e autoral; não reproduz tapeçarias de nenhum jogo.

- **Dia (pergaminho tecido):** bg `#EAE0C8`, surface `#F3ECDA`, trama `#DFD1B4`, tinta `#241B15` (12,9:1), muted `#5A4636`, musgo `#2E563B`, carmesim `#8C2727`, ouro envelhecido `#C6922E` (só decoração; nunca texto sobre o pergaminho).
- **Noite (mural de templo à luz de tocha):** bg `#181512`, surface `#221D18`, texto `#F2E8D5` (15:1), fio de ouro `#E5B54F`, carmesim `#E8826F`.
- **Tipografia:** Cinzel (títulos de capítulo, botões-selo, medalhões), Atkinson Hyperlegible Next (corpo), Martian Mono (JSON do escudo), Pixelify Sans só no HUD e no mapa.
- **Estrutura:** faixas laterais tecidas (losangos dourados em SVG) a partir de 900 px; cada capítulo = brasão circular + estandarte carmesim.
  - Prólogo — Olá, viajante (`#prologo`)
  - Capítulo I — A Forja dos Agentes (`#projetos`, medalhões −90% e 762)
  - Capítulo II — O Escudo de Validação (`#escudo` › `#playground`, duelo contra Alucinação e Injeção de Prompt)
  - Capítulo III — O Templo da Visão e as Conquistas (`#evidencias`, medalhões TCC/NASA/Biochallenge/Gaiapus, comparador dos 9 sistemas)
  - Capítulo IV — O Inventário do Herói e as Crônicas (`#inventario`, `#experiencia`)
  - Apêndice (`#lab`), Interlúdio (`#vitrine`), Epílogo (`#contato`)
- **Mapa:** sem faixa azul; moldura de madeira escura com filetes de ouro e cantoneiras em losango.

## 8. Overworld vivo (revisão 2026-12-19)

- Arte procedural em camadas: chão (cache) → água, flores, mato alto, arbustos → entidades ordenadas por Y → copas (cache) → torre → marcadores → noite.
- Bosques orgânicos (copas com lobos, dois tons, variação por tile), tocos, pedras com musgo, trilhas com cantos arredondados.
- Mato alto (`,`) balança e é cortável: 40% de chance de drop (coração 25%, gema verde 12%, azul 3%).
- Forja (enxaimel, chaminé com fumaça, fornalha tremeluzente, bigorna), Templo da Visão (frontão com olho, colunas, musgo, escadaria, tochas), Torre das Estrelas (ameias, telhado cônico, bandeira, estrela).
- 4 monstros (slime de dia, morcego à noite) patrulham raio 2 sem ocupar portas, pontes ou locais. Golpe: knockback + flash; 2 golpes derrotam com fumaça e drop; reaparecem após 12 s longe do herói.
- Vida: 3 corações em meios; contato tira meio coração com 1 s de invulnerabilidade; zero → herói volta ao início com vida cheia. HUD reflete via evento `life`.
- Assets CC0 não usados: estilo misto e sem como verificar cada folha; tudo é gerado em código.

## 9. Overworld em 5 salas (2026-12-19)

Substitui o mapa único do §8. Motor em `src/lib/world/` (salas como dados em `map.ts`, sala ativa global).

| Sala | Chão / parede | Atmosfera | Objetivo | Portão |
|---|---|---|---|---|
| 1 Clareira de Uberlândia | grama viva, árvores redondas, fogueira, placa da UFU | borboletas, fumaça | seguir a trilha leste | — |
| 2 Bosque do Ruído | musgo escuro, pinheiros, mato denso, Pedra do Ruído com estática | névoa à deriva, escurecimento | cortar arbustos, derrotar 2 Slimes da Alucinação | espinheiro violeta (leste) |
| 3 Forja em Chamas | basalto, rachaduras incandescentes, lava, ferraria | calor vermelho + faíscas; depois do altar tudo vira ouro | acionar o Altar da Forja | grade de ferro (norte) |
| 4 Templo da Visão | lajotas azuis, colunas de mármore, caminho com ouro, mini-labirinto | feixes de luz, poeira | ativar Altar da Visão ou das Estrelas | selo com olho → escadaria (norte) |
| 5 Cume do Futuro | campina clara, penhascos lilás, céu de amanhecer | estrelas, nuvens, sol nascente, partículas douradas | abrir o Baú Dourado (CV, contato, jogar de novo) | — |

- Transição: slide de 300 ms pela borda; fade de 300 ms ao pular pelo mini-mapa; instantânea com movimento reduzido.
- Saídas: chevron dourado pulsante + faixa brilhante na borda; cinza com cadeado enquanto o portão estiver fechado.
- Nunca trava: chegar a uma sala abre o portão atrás dela; mini-mapa clicável (teclado e toque) pula para qualquer sala; locais de outras salas abrem com um clique.
- Progresso salvo em `localStorage` (`lj-story-v2`).

## 10. Mundo vivo e evolutivo (direção aprovada em 2026-12-21)

Substitui, onde houver conflito, as seções 5, 6, 8 e 9. Revoga a regra "nenhuma imagem": a arte agora é **pintada offline por código** (`tools/art`, `bun run art`) e publicada como atlas PNG.

**Resolução.** Sala de 480×288 px, tiles de 24 px, grade lógica 20×12. A saída dobra a sala (2×); em telas estreitas a câmera segue o herói. As cinco salas usam o mesmo padrão; a primeira geração (320×192) foi removida em 2026-12-21.

**Herói — o Guardião.** Elfo de cabelos castanhos, orelhas pontudas, túnica verde, calça, botas, escudo redondo e Espada da Aurora. Caminha no chão, sem asas ou flutuação. Ao andar, levanta poeira das botas.

**Salas 2 a 5.** `render/room.ts` desenha todas; `render/specs.ts` diz o que move e brilha em cada uma. Cada sala é pintada em dois estados (`nome@0` encontrado, `nome@1` restaurado) e cada feito abre uma região irregular do segundo dentro do primeiro. No Cume o céu é uma pintura própria para o dia e outra para a noite, e o mapa de luz só escurece a terra. Só a sala atual é baixada antes de jogar; as outras vêm quando a página fica ociosa.

**Ordem de desenho.** Terreno → objetos e personagens pela linha do chão → ar → primeiro plano → luz → avisos.

**Luz.** Sombras puxam para azul-verde e luzes para amarelo. À noite há um mapa de luz multiplicado, com poças em faixas pontilhadas (sem gradiente liso, sem blur).

| Sala | Paleta-guia | Antes → depois | Interação |
|---|---|---|---|
| Clareira das Origens | `#1D5148 #86C04F #E0A53C` | mato na trilha, cipós, brasas → flores, runas, fogueira, animais | tocar a árvore |
| Bosque do Ruído | `#0F2F3A #5B2A78 #E84FB0 #5FE3E0` | corrupção → cura por regiões | comparar a afirmação da criatura com o registro da pedra |
| Forja dos Agentes | `#1B1517 #B4622D #FF7A2E` | máquinas fora de ritmo → sincronia, lava canalizada | ajustar contexto e fallbacks (metáfora declarada) |
| Templo da Visão | `#1F3A7A #EFE6CF #3FB8B0` | lentes desalinhadas → mosaico completo | alinhar lentes até a detecção aparecer |
| Cume do Futuro | `#1E1B4B #B79AE0 #F6A5A0 #FFD98A` | céu incompleto → constelação | abrir o baú |

**Progresso.** Visitar, ter passagem aberta, resolver e restaurar são fatos separados (`lib/world/story.ts`, save `lj-story-v3`, migra o v2). O estágio visual sai de `restoration(story, sala)`. Efeitos entre salas na Clareira: Bosque traz o segundo coelho, Forja acende lanternas, Cume põe a constelação e o tapete de flores.

**Arquitetura.** `game.ts` tem regras, relógio e loop, sem React; `Overworld.tsx` só monta a interface. Todo temporizador passa por `schedule.ts` e é cancelado ao trocar de sala, reiniciar ou desmontar.

**Primeira dobra.** Nome, especialidade, três números e os dois botões são HTML estático ao lado (≥1280 px) ou acima do mundo. No celular, mapa e controles cabem na mesma tela.

## 11. Toque e códice (2026-12-22)

Substitui, onde houver conflito, as seções 7 e 10.

**Jogar no celular.** Na página, o mundo é uma imagem viva com um botão "Jogar": rolar nunca disputa o dedo com o jogo. O jogo abre em tela cheia, com barra de missão, mapa e controles sempre visíveis. Tocar no chão traça a rota até lá (`lib/world/path.ts`); na borda aberta, segue para a sala vizinha. O direcional tem um único dono por dedo e aceita deslizar. O botão voltar do aparelho e qualquer link de diálogo saem do jogo, não do site.

**O códice.** Cada capítulo abre com uma faixa da sala correspondente já restaurada (`src/assets/scenes`, dia e noite; só a do tema atual é baixada) e o título em um estandarte. O conteúdo fica no tecido, separado por fios. Moldura só para o que se opera (duelo, terminal, inventário) e para a leitura de custo, desenhada em escala. O contato encerra no Cume. Medalhões, brasões e chips foram removidos.

**Tipos.** Cinzel em títulos e números, Atkinson no texto (mínimo de 14 px, salvo rótulos do mapa e legendas da primeira dobra), Pixelify nos botões do jogo, Martian Mono só em código e terminal.

## 11. Refino editorial abaixo do jogo (22/12/2026)
Substitui a tabela da §3 para tudo que vem depois do mapa. O jogo, o HUD e os diálogos não mudam (`--font-game`, Atkinson).

| Voz | Fonte | Onde |
|---|---|---|
| Monumento | Cinzel | "Olá, viajante", títulos de capítulo, título do contato, numerais, KPIs, conquistas |
| Editorial | Fraunces (`SOFT` 45, `WONK` 0) | demais títulos, abertura do prólogo, botões da tapeçaria, veredito |
| Leitura | Source Sans 3 | texto corrido |
| Dados | Martian Mono | datas, tecnologias, subgrupos do inventário, código |

- A tapeçaria encosta no contato, sem faixa vazia, e o conteúdo fica longe das bordas de losango.
- Capítulos sem cena pintada abrem com fio dourado e losango.
- No inventário e nos cartões, a ferramenta aparece sem versão quando outro projeto também a usa ("React"); fora de produção, cada uma tem uma prateleira (`AREAS`, em `src/data/stack.ts`).
- Fora de uma frase, todo link ou botão abaixo do jogo tem alvo de toque de pelo menos 44 px.
