# Fase 2 — Fundação Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Site Astro estático com tokens dos 3 temas, tipografia, a11y base, Header, Hero + Presença, Bento de leituras, Command Palette e seletor de tema.

**Architecture:** Astro 7 gera HTML estático; React 19 só em ilhas (`client:load`/`client:idle`). Todo conteúdo vem de `src/data/*.ts` tipado. Lógica pura (tema, hora, comandos, contraste) em `src/lib/*.ts` testada com Vitest.

**Tech Stack:** bun 1.4, Astro 7.5, @astrojs/react 7.1, React 19.3, Tailwind 4.3 (`@tailwindcss/vite`), motion 15, @fontsource-variable/{anybody,martian-mono,atkinson-hyperlegible-next}, Vitest 5.

**Spec:** `CLAUDE.md`, `PRODUCT.md`, `DESIGN.md` (aprovados 2026-12-18).

## Global Constraints
- TS strict, sem `any`. Identificadores/comentários em inglês; copy em PT-BR, sentence case, voz ativa.
- Proibido: Inter/Roboto/Arial; gradiente roxo-azul; eyebrow ALL-CAPS; palavra destacada em headline; cards aninhados; "→" automático.
- 5 tokens `oklch()` (`bg surface ink muted signal`) × temas `lab` (padrão), `editorial`, `crt` — valores exatos de DESIGN.md §2.
- Confidencialidade: nunca "Valentina", "Fátima", "Hyperflow", "Torre de Controle", "Sentinela" em `src/` ou `public/`.
- `prefers-reduced-motion` respeitado em CSS e `<MotionConfig reducedMotion="user">`.
- Zero scroll horizontal em 375px.
- Build: `bun run build` sem erros ao fim da fase; `bun run test` verde.

## Review Focus
1. Tema salvo inválido/ausente no `localStorage` → cai para `prefers-color-scheme` (escuro→`lab`, claro→`editorial`), sem flash (script inline no `<head>`). Teste em Task 2.
2. `startViewTransition` indisponível (Firefox antigo) → troca de tema instantânea sem erro. Teste em Task 2.
3. Ctrl+K dentro de `<input>` do próprio palette / Esc fecha e devolve foco ao botão que abriu. Teste em Task 4.
4. Fuso do visitante ≠ Uberlândia → widget sempre mostra hora de `America/Sao_Paulo`. Teste em Task 3.
5. Copiar e-mail sem `navigator.clipboard` (http/permissão) → fallback mostra o e-mail selecionável e mensagem "Copie: leandrojerse@gmail.com". Teste em Task 4.

---

### Task 1: Scaffold, tokens, fontes, layout base, a11y
**Files:** Create `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `src/styles/global.css`, `src/layouts/Base.astro`, `src/pages/index.astro`, `src/lib/contrast.ts`, `tests/contrast.test.ts`, `public/favicon.svg`, `.gitignore`.
**Interfaces:** Produces `Base.astro` props `{ title: string; description: string }`; CSS vars `--color-{bg,surface,ink,muted,signal}` via `@theme` + `[data-theme="lab|editorial|crt"]`; utilities `font-display`, `font-body`, `font-mono`.
- [ ] Step 1: Test `contrastRatio(fg: string, bg: string): number` (oklch strings) — assert for each theme `ink/bg ≥ 7`, `muted/bg ≥ 4.5`, `signal/bg ≥ 4.5` using DESIGN.md values; ajustar L do token que falhar e registrar em DESIGN.md.
- [ ] Step 2: Implement `src/lib/contrast.ts` (oklch→linear sRGB→WCAG luminance). Run `bun run test` → PASS.
- [ ] Step 3: Scaffold Astro + React + Tailwind vite plugin; `Base.astro` com `<a class="skip-link" href="#conteudo">Pular para o conteúdo</a>`, `lang="pt-BR"`, foco `:focus-visible { outline: 2px solid var(--color-signal); outline-offset: 3px }`, `@media (prefers-reduced-motion: reduce)` zera animações.
- [ ] Step 4: `bun run build` → exit 0. Commit `feat: scaffold astro with theme tokens and a11y base`.

### Task 2: Theme switcher
**Files:** Create `src/lib/theme.ts`, `src/components/ThemeSwitcher.tsx`, `tests/theme.test.ts`; Modify `Base.astro` (inline script).
**Interfaces:** Produces `type Theme = 'lab' | 'editorial' | 'crt'`; `resolveTheme(stored: string | null, prefersDark: boolean): Theme`; `applyTheme(t: Theme, doc?: Document): void` (usa `startViewTransition` se existir, grava `localStorage['theme']`).
- [ ] Test: `resolveTheme(null,true)==='lab'`, `resolveTheme(null,false)==='editorial'`, `resolveTheme('crt',false)==='crt'`, `resolveTheme('xyz',true)==='lab'`; `applyTheme` sem `startViewTransition` seta `data-theme` sem lançar.
- [ ] Implement; ThemeSwitcher = 3 botões `aria-pressed` (rótulos "Escuro", "Claro", "Terminal"). CRT: scanlines `repeating-linear-gradient` a 4% de opacidade, desligadas em reduced-motion.
- [ ] `bun run test` PASS; build; commit `feat: three-theme switcher`.

### Task 3: Dados, Header, Hero e Presença
**Files:** Create `src/data/profile.ts`, `src/data/readings.ts`, `src/lib/clock.ts`, `src/components/{Header.astro,Hero.astro,PresenceWidget.tsx}`, `tests/clock.test.ts`, `tests/confidentiality.test.ts`.
**Interfaces:** Produces `profile: { name: 'Leandro Marques Gontijo Jersé'; shortName: 'Leandro Jersé'; role: 'AI Engineer · Finza'; email: 'leandrojerse@gmail.com'; city: 'Uberlândia-MG'; timeZone: 'America/Sao_Paulo'; status: string; links: { github; linkedin: 'https://www.linkedin.com/in/leandro-jerse/'; cv: '/media/curriculo-leandro-marques.pdf' } }`; `Reading = { id; value; label; window; detail: { problem; architecture; evidence } }`; `formatLocalTime(date: Date, tz: string): string` → `"HH:mm"`.
- [ ] Test clock: `formatLocalTime(new Date('2026-12-18T17:32:00Z'),'America/Sao_Paulo')==='14:32'`.
- [ ] Test confidentiality: varre `src/**` e `public/**/*.{txt,html,json}` e falha se achar algum nome proibido (Global Constraints).
- [ ] Readings exatos: `−90%` "custo mensal de um agente de cobrança" "jul–ago/2026" (≈US$ 9.000 → US$ 900; otimização de janela de contexto e fallbacks); `762` "atendimentos com mensagens" "set/2026" (volume, não conversão); `F1 0,72` "melhor detecção entre 9 sistemas" "TCC UFU 2026" (Faster R-CNN 0,7248 / YOLO11s 0,7185); `Menção honrosa` "NASA Space Apps" "2025" (FINSTREAM); `4º e 9º` "Biochallenge fase Sudeste" "2025"; `Gaiapus` "líder técnico, NASA Space Apps" "2026".
- [ ] Hero copy: "Construo agentes de IA que rodam em produção e meço quanto custam." + resumo 1 parágrafo + CTAs "Ver projetos" (#projetos), "Baixar currículo", "Mandar e-mail". Traço de sinal SVG animado uma vez (stroke-dashoffset) + `wdth` 75→100 no `h1`.
- [ ] Header: shortName, nav (Sobre, Projetos, Lab, Experiência, Arquivo), slot Ctrl+K, ThemeSwitcher; mobile: menu disclosure com tema dentro.
- [ ] Copiar `curriculo-leandro-marques.pdf` de `_ref_portifolio_antigo/assets` para `public/media/`.
- [ ] Tests PASS; build; commit `feat: header, hero and presence widget`.

### Task 4: Bento de leituras + Command Palette
**Files:** Create `src/components/{ReadingGrid.tsx,CommandPalette.tsx}`, `src/lib/commands.ts`, `src/lib/clipboard.ts`, `tests/commands.test.ts`, `tests/clipboard.test.ts`.
**Interfaces:** Produces `Command = { id; label; group: 'Navegar'|'Projetos'|'Ações'; run(ctx: CommandCtx): void }`; `filterCommands(cmds: Command[], q: string): Command[]` (case/acento-insensível, prefixo antes de substring); `copyText(t: string): Promise<'copied'|'fallback'>`; evento global `window.dispatchEvent(new CustomEvent('open-terminal'))` (consumido na Fase 3).
- [ ] Test `filterCommands(cmds,'cur')[0].id==='download-cv'`; `'tema'` lista 3 temas; `'eSCuro'` acha "Tema escuro" (acentos/caixa).
- [ ] Test `copyText` sem `navigator.clipboard` → `'fallback'`.
- [ ] ReadingGrid: grade 12 col (DESIGN §4), blocos com `m.div layoutId` expandem para mostrar problem/architecture/evidence; `button aria-expanded`; Esc recolhe.
- [ ] CommandPalette: `role="dialog" aria-modal`, combobox + listbox, Ctrl/Cmd+K e botão visível, Esc fecha e devolve foco; ações: navegar seções, abrir projetos (âncoras), copiar e-mail, baixar CV, 3 temas, abrir terminal.
- [ ] Tests PASS; build; screenshot rápido 1440/375 via Playwright para checar overflow; commit `feat: readings bento and command palette`; atualizar PROGRESS.md (Fase 2 ✓).
