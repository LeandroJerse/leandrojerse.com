# PROGRESS.md

> Releia `DESIGN.md` e este arquivo antes de cada fase.

## Fases
- [x] **Fase 1 — Auditoria e plano** (2026-12-18): spec lida; portfólio antigo e inventário auditados; PRODUCT.md, DESIGN.md, PROGRESS.md criados. **⏸ Aguardando aprovação do Leandro.**
- [x] **Fase 2 — Fundação** (2026-12-18, branch `feat/fase2-fundacao`): Astro 7 + React 19 + Tailwind 4 + motion; 3 temas (contraste AA/AAA testado); skip link, foco visível, reduced-motion; Header, Hero com traço animado, Presença (hora de Uberlândia), bento de 6 leituras com esquema expansível, Command Palette Ctrl+K (18 comandos). `bun run test` 23/23, `bun run build` 0 erros. Screenshots 1440 (claro) e 375 (escuro) sem overflow; console sem erros.
- [x] **Fase 3 — Interações, cases e rotas** (2026-12-18, branch `feat/fase3-interacoes`): playground de guardrail (3 cenários, 4 checks determinísticos testados), 5 projetos em destaque + 5 no Lab, 10 páginas de case `/projetos/<slug>`, comparador do TCC (9 sistemas, F1 bruto/pipeline do README, vídeo sem som sob demanda), vitrine com "Play with sound" (avatar do agente de cobrança, 22,7 MB → 0,6 MB sem perder áudio/duração), experiência/formação/contato com copiar e-mail, mini-terminal conectado (tema, guardrail, abrir, som, calibrar), `/arquivo` (68 repos públicos, busca e filtros), `/llms.txt`. Testes 59/59, build 0 erros, 13 páginas. Browser: terminal → playground bloqueia C, `abrir gaiapus` rola ao card, `calibrar` calibra; console limpo; 375px sem overflow.
- [x] **Fase 4 — QA, auditoria e deploy** (2026-12-18): auditoria impeccable 14/20 → correções (relatório em `docs/audits/2026-12-18-impeccable-audit.md`); Lighthouse mobile 73 → 89, desktop 95 → 99, acessibilidade/boas práticas/SEO 100; LCP mobile 7,7 s → 3,5 s; home 1,18 MB → 362 KB; tema Claro corrigido para papel frio; setas nos radiogroups (testado); paleta, presença, vitrine e terminal com os detalhes pendentes resolvidos; 3 temas × 1440/375 sem overflow; guia de deploy em `DEPLOY.md`. Pendente: push, merge e deploy (aguardam Leandro).

## Ferramentas disponíveis (verificado 2026-12-18)
- Skills: `impeccable` ✓, `frontend-design` ✓, `superpowers` ✓, `frontend-visual-qa` ✓
- MCP browser: Playwright plugin ✓ (`mcp__plugin_playwright_*`), Claude in Chrome ✓. Chrome DevTools MCP ✗ (Lighthouse via `bunx lighthouse` CLI na Fase 4).

## Fontes auditadas
| Fonte | Local | Uso |
|---|---|---|
| Spec | `CLAUDE.md` (cópia de `Downloads/prompt_aut_nomo_para_claude_novo_portf_lio.md`) | regras |
| Dados atualizados (verdade) | `Documents/Curriculo/portfolio-inventory/report.md` + `results/*.json` | conteúdo |
| Portfólio antigo (nov/2026) | `Documents/_ref_portifolio_antigo` (clone de `portifolio_leandro`) | ativos + texto de referência |
| Site antigo local (ago/2025) | `Documents/Curriculo/{index.html,script.js,styles.css,Image/}` | obsoleto; 1 imagem de WhatsApp sem uso definido |

## Inventário de ativos (nada perdido)
| Ativo | Origem | Destino no site novo |
|---|---|---|
| `tcc-deteccao-yolo.mp4` (6,4 MB) + `tcc-deteccao-yolo.png` (poster) | antigo/assets | Comparador TCC (preview mudo) |
| `[interno]-apresentacao.mp4` (22,7 MB) + `[interno]-poster.jpg` | antigo/assets | Vitrine, **condicional** (pendência: nome no vídeo) — renomear arquivo para `avatar-agente-cobranca.mp4` |
| `curriculo-leandro-marques.pdf` | antigo/assets | placeholder até CV novo |
| `leandro-portrait.png`, `leandro.png`, `leandro-about.png` | antigo/assets | foto (hero/sobre) — escolher 1, otimizar para AVIF/WebP |
| `esp32-dev-board.jpg` (CC BY-SA 4.0), `campiufu.jpg` (CC BY-SA 3.0), `ocean-color...jpg` (domínio público), `swot-payload.jpg`, `tadaridade.png` | antigo/assets + `credits.json` | cards Lab; **manter créditos** no rodapé |
| `favicon.svg` | antigo | substituir por novo coerente com o conceito |
| `repos.json` (62 repos) | antigo/assets | base do `/arquivo`; regerar via `gh` (hoje há mais repos: Gaiapus, harness, StylAI, etc.) |
| Ícones Tabler/Devicon (MIT) | antigo/assets/icons | reutilizar os necessários |
| Links externos: GitHub, LinkedIn, e-mail `leandrojerse@gmail.com`, Drive FINSTREAM, Instagram `@eot_theforgottenages`, post 3D, `@tadaridade_`, demos Vercel (Clone_TabNews, deep-fin-tracker, Mobilizaufu) | antigo | manter; LinkedIn atualizado (ver divergências) |
| Novos links (inventário) | report.md | Gaiapus live + PDF, VISEM live + PDF defesa, tcc-deteccao-individuos live, cronograma_tcc, stylai.shop, comando-facility-web.vercel.app, VR-CG live, Sumô×Neurônio live, sports-nutrition-harness repo |

## Divergências registradas (dados atualizados vencem)
| # | Portfólio antigo | Dado atualizado | Decisão |
|---|---|---|---|
| 1 | LinkedIn `in/leandro-marques-b377a6271` | `in/leandro-jerse` (informado por Leandro) | usar o novo |
| 2 | Nome "Leandro Marques" | "Leandro Marques Gontijo Jersé" (Leandro) | nome completo; curto "Leandro Jersé" (proposta) |
| 3 | Agentes "[interno]" e "Fátima", [interno], [interno] | Regra "métricas sim, nomes não" (Leandro) | remover nomes; manter −90% e 762 |
| 4 | TCC: "7 pipelines comparados" | `visem-sperm-tracking` (commits até 2026-12-17): 9 sistemas; melhor F1 0,7248 Faster R-CNN / 0,7185 YOLO11s; apresentação `tcc-deteccao-individuos` cita 7 | usar **9** (mais recente); confirmar com Leandro |
| 5 | Sem Gaiapus, harness, StylAI, Comando, VR-CG, Sumô | presentes no inventário | adicionar |
| 6 | Gaiapus papel incerto | "líder técnico" (Leandro) | usar |
| 7 | Fonte Inter | proibida pela spec | Anybody / Atkinson Hyperlegible Next / Martian Mono |
| 8 | Período Blips no inventário "≈2026-06 [incerto]" | cargo antigo: Intern ago/2025–ago/2026, AI Engineer ago/2026– (confirmado por Leandro) | usar o do cargo |

## Pendências do Leandro
- [ ] CV em PDF novo
- [x] Vídeo do avatar: Leandro liberou falar de "agente de cobrança" sem nome → volta à vitrine
- [x] 9 sistemas confirmados por Leandro
- [x] "Leandro Jersé" aprovado

## Decisões da Fase 2
- Vídeo do avatar **removido** da vitrine (resposta veio em branco no template; opção conservadora pela regra de confidencialidade). Reverter se Leandro confirmar que não cita nome.
- TCC: **9 sistemas** (dado mais recente).
- Toolchain: Astro roda via `bun --bun` (Node 22.23.2 < mínimo 22.23.4 do Astro) e TypeScript fixado em 6 (`astro check` não aceita TS 7).

## Calibração "uau" (pedido do Leandro, 2026-12-18) — aplicada sobre a Fase 2
- [x] DESIGN.md §1.1 atualizado (primeira dobra viva, hardware tátil, terminal conectado).
- [x] Osciloscópio na primeira dobra (desktop à direita; mobile logo abaixo do título): traço reage a cursor/toque (x→freq, y→amp) com retorno por mola; knob de ruído arrastável e por teclado (role=slider), LED "calibrado"; presença integrada ao painel. Verificado no browser: ponteiro leva freq a 5,46 Hz; 12× seta-baixo → "calibrado" + LED aceso.
- [x] Chave de tema física (cursor com spring via layoutId + LED por posição); cards do bento com afundamento por mola, LED (aceso = produção) e clique; botões com curso de tecla.
- [x] Som mecânico sintetizado (Web Audio), **desligado por padrão**, toggle "Som" no header, preferência salva; teste garante que nenhum AudioContext é criado antes do opt-in.
- [x] Barramento de eventos tipado `src/lib/bus.ts` (tema, som, calibrar, guardrail, abrir projeto, terminal, paleta) — base do terminal conectado da Fase 3.
- [x] Terminal conectado — entregue na Fase 3.
- Testes: 32/32. Build: 0 erros. 375px sem overflow.

## Redesign "The Legend of Leandro" (branch `feat/zelda-overworld`)
- [x] **Etapa 1 — DESIGN.md** aprovado por Leandro (2026-12-19): paleta Campo Diurno/Dungeon Noturna, Pixelify Sans + Atkinson + Martian Mono, mapa 20×12, sem marcas da Nintendo.
- [x] **Etapa 2 — HUD, Overworld e 4 locais** (2026-12-19): HUD azul royal com nome, 3 corações, gema `-90% custo`, Mapa (Ctrl+K), chave Dia/Noite e som 8-bit opcional; mapa em canvas 2D com tiles sombreados (grama texturizada, pedras com borda, telhados em 3 tons, água animada com espuma, sombras projetadas), herói autoral com 2 quadros de caminhada em 4 direções, "!" flutuante e contorno dourado nos locais; Forja, Templo, Torre, Baú (abre com o currículo subindo) e Placa clicáveis ou por Espaço/Enter; diálogo com máquina de escrever pulável; D-pad no celular; noite com véu e luzes. Tema Terminal e osciloscópio removidos. Testes 104/104, build 0 erros; conferido em 1440 e 375 px, console limpo.
- [x] Upgrade da Etapa 2 (2026-12-19): espada, arbustos cortáveis, gemas, HUD com VIDA/contador/slots B-A, paleta 16-bit, sons novos.
- [x] **Etapa 3** (2026-12-19): Escudo de Validação (playground em caixa de diálogo, escudos por verificação), Inventário de stack (41 itens derivados de `projects.ts`, gema = produção), Quest Log (missões principais, secundárias, conquistas), painéis pixel em toda a página, cases e `/arquivo`; rodapé no estilo HUD. 121 testes, build ok, conferido em 1440 e 375 px, dia e noite.

## 2026-12-19 — Overworld vivo + Tapeçaria
- Mapa: bosques orgânicos, mato alto cortável (corações e gemas), templo/forja/torre detalhados, 4 monstros com combate e vida em meios corações; moldura madeira/ouro.
- Página: tapeçaria em capítulos (Prólogo → Epílogo), paleta pergaminho/pedra, Cinzel, brasões SVG, medalhões.
- Verificação: 133/133 testes, build 0 erros, Playwright 1440/375 dia e noite, 0 overflow, console limpo.

## 2026-12-19 — A Crônica do Engenheiro (história jogável)
- Máquina de estados pura (`lib/world/story.ts`, 5 testes): Prólogo → Ato I (Slime da Alucinação diante da Forja) → Ato II (Templo/Torre, "Explorador completo") → Epílogo (Baú do Futuro). Atos só avançam; qualquer local funciona fora de ordem; progresso salvo em localStorage; "Reiniciar História".
- Barra de missão acima do mapa com "Baixar Currículo (PDF)" e "Ir para o Mural (Projetos)"; subtítulo novo com divisor ornamental.
- Ruling: o F1 0,72 é do Faster R-CNN (YOLO11s 0,7185) e o texto do Templo diz isso; StylAI aparece como "desenvolvo" (dados: desenvolvimento e design), não "co-fundo", até confirmação.
- Verificação: 153/153 testes, build 0 erros, fluxo completo no Playwright, 375/1440 dia e noite sem overflow.

## 2026-12-19 — Overworld em 5 salas
- Motor reescrito em salas (`map.ts` ROOMS, portões, saídas), renderizador com tema por sala, transições slide/fade, mini-mapa clicável, letreiro de sala.
- História por sala (`story.ts`): slimes 2/2, altar da forja, altares do templo, baú; StylAI agora "co-fundo" (confirmado por Leandro).
- Testes 154/154; build 0 erros; Playwright: fluxo 1→5 em 1440px, mini-mapa e noite em 375px, sem rolagem horizontal, console limpo.
- Não verificado no navegador: derrotar os slimes com a espada (coberto por testes de unidade).

## 2026-12-21 — Mundo evolutivo: itens 1 e 2 (Clareira como vertical slice)
Direção aprovada pelo Leandro (DESIGN.md §10).
- [x] Item 1: corrida entre IA e troca de sala, objetivos após saltos, temporizadores pendentes, reinício completo, chefes salvos por id, sobreposição e knockback, contagem de coletáveis, atalhos modificados, Ctrl+K sobre diálogo, botão "Ver projetos", header em 768 px.
- [x] Item 2: Clareira completa (3 estágios, dia/noite), herói novo, primeira dobra, controles de toque, modo expandido.
- [x] Avaliação do Leandro: Clareira aprovada; salas 2–5 destoavam; herói deveria ser aventureiro/fada com espada sagrada.
- [x] Item 3: Bosque, Forja, Templo e Cume repintados no padrão da Clareira (dois estados, dia/noite, cura por regiões, portões animados); criaturas novas; herói Guardião com a Espada da Aurora; renderizador antigo removido.
- [ ] **⏸ Avaliação das salas 2–5 e do herói pelo Leandro.**
- [ ] Interações de engenharia no Bosque, Forja e Templo. Item 4: mini-mapa ilustrado, mural evolutivo, som por sala.
- [x] Validação do build em 2026-12-21: 154 testes, 0 erros de tipos; 375, 390, 768, 1440 e 1920 px sem rolagem horizontal; LCP 0,9–1,2 s desktop e 2,2–2,3 s em celular simulado; CLS até 0,03; INP até 104 ms (laboratório, não usuários reais).
- [x] Currículo: a `main` já publica o PDF revisado, com teste de integridade (branch atualizada por fast-forward).
- [ ] Biblioteca do Conhecimento e case do Arquivista: proposta em avaliação; nada implementado.

## 2026-12-22 — Jogo no celular e redesenho do restante do site
- [x] Problema relatado: não dava para jogar no celular. Causas: controles abaixo da dobra, página rolando no lugar do jogo, página mais larga que a tela em 320 px.
- [x] Jogo em tela cheia no toque, "toque para andar" com rota, controles maiores, paisagem, botão voltar.
- [x] Capítulos, projetos, duelo, TCC, inventário, experiência, oficina, galeria, contato, páginas de projeto e Arquivo redesenhados (DESIGN.md §11).
- [ ] **⏸ Teste do Leandro em aparelho real.**

## 2026-12-22 — Site, jogo e currículo em português, inglês e espanhol
- Rotas estáticas `/`, `/en/` e `/es/` a partir de um único arquivo por página (`src/pages/[...lang]`), com `hreflang`, endereço canônico e seletor PT/EN/ES. Sem redirecionamento automático.
- Textos em `src/i18n` (interface, jogo, currículo, repositórios). A frase em português é a chave; `tests/i18n.test.ts` falha se faltar tradução ou se um número mudar entre idiomas.
- PDFs gerados por `bun run cv` a partir de `tools/cv/content.ts`. Corrigidos em relação ao anterior: LinkedIn atual, nove sistemas no TCC e inglês B1 (confirmado em 2026-12-08).

## 2026-12-22 — Biblioteca do Conhecimento (entregas 1, 3 e 4)
- **Base única** em `src/lib/knowledge`: evidências com id estável, competências e regras de nível (direta, parcial, relacionada, sem evidência pública). Estudo nunca conta como evidência direta.
- **Dados públicos**, nas três línguas: `/api/evidence.json`, `/api/skills.json`, `/resume.json`, `/llms-full.txt` e JSON-LD na página inicial.
- **`/recrutador`**: compara a vaga com as evidências no navegador, sem nota, sem salvar o texto; tem folha de impressão.
- **`/arquivista`** e tronco-biblioteca na Clareira: respostas por regras, sem modelo de IA. A pose da coruja indica o resultado real.
- **Não feito:** MCP (depende do plano da Vercel); respostas com IA e case vivo (dependem de Supabase pessoal, provedor e teto mensal).

## 2026-12-22 — Celular e conversa com a coruja
- **Celular:** "Jogar" responde antes de a arte carregar (o toque é guardado até o script chegar) e o erro de carga pode ser repetido em tela cheia; arrastar ou segurar o dedo conduz o herói. Conferido em WebKit e Chromium emulados, em pé e deitado; falta aparelho real.
- **Coruja:** virou conversa (`OwlChat`), aberta no diálogo do jogo, em `/arquivista` e por um botão na abertura. Continua sem modelo de IA. As regras cobrem 21 assuntos, com casos de teste nas três línguas.
- Sem lookbehind nas expressões da base: o Safari anterior ao 16.4 não as lê.

## 2026-12-22 — Coruja com IA e jogabilidade
- **IA:** `/api/ask` (única função do site) chama o Claude Haiku 5.5 pelo AI Gateway (modelo em `src/lib/persona/answer.ts`), em primeira pessoa e só com os registros públicos. O código decide o idioma e confere números, links e fontes; reprovou duas vezes, sem crédito ou fora do ar, respondem as regras.
- **Avaliação:** `bun run owl` faz 26 perguntas ao mesmo prompt pelo CLI local. Pergunta e resposta nunca são gravadas; o log só tem tempo, tokens e estado.
- **Movimento:** WASD funciona sem clicar antes no mapa, anda na diagonal, desliza em paredes e não tem mais intervalo entre passos.
- **Clique ou toque no inimigo:** o herói vai até ele e ataca até derrotá-lo.
- **Toque (iPhone):** as áreas de toque eram mais estreitas que o mapa em pé e ficavam deslocadas; agora têm a largura do desenho. Em tela cheia, os botões leem o toque direto da janela, por posição. Tocar em arbusto corta, tocar em lugar vai até ele e lê; "Golpe" e "Ler" procuram o alvo mais próximo.
- **Voz de Leandro:** três respostas próprias em `ev.voice.*`.
- **Coruja, uso e custo (22/12/2026):** só páginas do próprio site perguntam; 8 perguntas por 10 min e 25 por dia por IP, 200 por dia no total, por instância; perguntas sugeridas reaproveitam a resposta. O teto firme fica fora do código: regra de limite no Firewall da Vercel e teto mensal no Google AI Studio.
- **Refino visual abaixo do jogo (22/12/2026):** tipografia em três vozes, tapeçaria, cartões, inventário em prateleiras, rodapé, `theme-color` e alvos de toque. Detalhes em `DESIGN.md` §11.
- **Números e formação (22/12/2026):** 4.602 atendimentos únicos de 1 a 22/12, contados no Langfuse de produção e liberados pela empresa segundo Leandro, substituem os 762 de set/2026. A graduação na UFU está concluída (confirmado por Leandro).
- **Métricas (24/12/2026):** Umami Cloud, sem cookies. `src/lib/metrics.ts` lista todos os eventos (currículo, contato, links externos, capítulos lidos, jogo, coruja, vaga, escudo, paleta). Pergunta à coruja e texto da vaga nunca são enviados. O script só conta em `leandrojerse.com`, então o ambiente local fica fora. Para não contar as próprias visitas: `localStorage.setItem("umami.disabled", "1")` no console do site.
