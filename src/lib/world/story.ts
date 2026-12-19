/**
 * "A Crônica do Engenheiro": a short four-act story over the overworld.
 * Pure state machine. Acts only move forward, and every place works out of order, so nobody gets stuck.
 */
export type Act = 0 | 1 | 2 | 3 | 4;
export type StoryEvent = "cut" | "hallucination" | "forge" | "continue" | "temple" | "tower" | "chest" | "restart";

export interface Story {
  act: Act;
  forgeLit: boolean;
  visited: { temple: boolean; tower: boolean };
  explorer: boolean;
}

export function createStory(): Story {
  return { act: 0, forgeLit: false, visited: { temple: false, tower: false }, explorer: false };
}

const atLeast = (s: Story, act: Act): Story => (s.act >= act ? s : { ...s, act });

export function reduce(s: Story, e: StoryEvent): Story {
  switch (e) {
    case "restart": return createStory();
    case "cut": return atLeast(s, 1);
    case "hallucination":
    case "forge": return { ...atLeast(s, 1), forgeLit: true };
    case "continue": return atLeast(s, 2);
    case "temple":
    case "tower": {
      const visited = { ...s.visited, [e]: true };
      return { ...atLeast(s, 3), visited, explorer: visited.temple && visited.tower };
    }
    case "chest": return atLeast(s, 4);
  }
}

export function objective(s: Story): string {
  switch (s.act) {
    case 0: return "Corte o mato alto com a espada para abrir caminho até a Forja.";
    case 1: return s.forgeLit ? "Fale com a Forja dos Agentes e continue a jornada." : "Derrote a Alucinação diante da Forja dos Agentes.";
    case 2: return "Visite o Templo da Visão ou a Torre das Estrelas para destrancar o Baú do Futuro.";
    case 3: return "Abra o Baú do Futuro.";
    case 4: return "Crônica concluída! Reinicie quando quiser.";
  }
}

const KEY = "lj-story";

export function loadStory(): Story {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return createStory();
    const s = JSON.parse(raw) as Partial<Story>;
    const base = createStory();
    const act = typeof s.act === "number" && s.act >= 0 && s.act <= 4 ? (s.act as Act) : 0;
    return { ...base, ...s, act, visited: { ...base.visited, ...s.visited } };
  } catch { return createStory(); }
}

export function saveStory(s: Story): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: progress lives only in memory */ }
}
