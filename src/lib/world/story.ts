import { ROOMS, ROOM_IDS, type RoomId } from "./map";

/**
 * "A Crônica do Engenheiro" over five rooms. Pure state machine: progress only moves forward,
 * and every gate also opens once the room behind it was reached, so nobody gets locked out.
 */
export type StoryEvent =
  | { type: "enter"; room: RoomId }
  | { type: "cut" }
  | { type: "slime" }
  | { type: "forge" }
  | { type: "temple" }
  | { type: "tower" }
  | { type: "chest" }
  | { type: "restart" };

export interface Story {
  room: RoomId;
  visited: RoomId[];
  cut: boolean;
  /** Hallucination slimes defeated in the Bosque do Ruído. */
  slain: number;
  forgeLit: boolean;
  altars: { temple: boolean; tower: boolean };
  explorer: boolean;
  chestOpen: boolean;
}

/** Hallucination slimes that guard the bridge. */
export const SLIMES_TO_CLEAR = ROOMS[2].monsters.filter((m) => m.boss).length;

export function createStory(): Story {
  return { room: 1, visited: [1], cut: false, slain: 0, forgeLit: false, altars: { temple: false, tower: false }, explorer: false, chestOpen: false };
}

export function reduce(s: Story, e: StoryEvent): Story {
  switch (e.type) {
    case "restart": return createStory();
    case "enter": return { ...s, room: e.room, visited: s.visited.includes(e.room) ? s.visited : [...s.visited, e.room].sort() };
    case "cut": return s.cut ? s : { ...s, cut: true };
    case "slime": return { ...s, slain: Math.min(SLIMES_TO_CLEAR, s.slain + 1) };
    case "forge": return s.forgeLit ? s : { ...s, forgeLit: true };
    case "temple":
    case "tower": {
      const altars = { ...s.altars, [e.type]: true };
      return { ...s, altars, explorer: altars.temple && altars.tower };
    }
    case "chest": return s.chestOpen ? s : { ...s, chestOpen: true };
  }
}

/** Rooms whose gate is open: by the room's own deed, or because the room behind it was already reached. */
export function gatesOpen(s: Story): RoomId[] {
  const reached = (r: RoomId) => s.visited.includes(r);
  const open: RoomId[] = [];
  if (s.slain >= SLIMES_TO_CLEAR || reached(3)) open.push(2);
  if (s.forgeLit || reached(4)) open.push(3);
  if (s.altars.temple || s.altars.tower || reached(5)) open.push(4);
  return open;
}

/** The mission line for the room the hero is in. */
export function objective(s: Story): string {
  switch (s.room) {
    case 1: return "Siga a trilha para o leste até o Bosque do Ruído. Teste a espada num arbusto.";
    case 2: return s.slain >= SLIMES_TO_CLEAR || gatesOpen(s).includes(2)
      ? "A passagem está livre: siga para o leste até a Forja em Chamas."
      : `Corte o mato e derrote os Slimes da Alucinação (${s.slain}/${SLIMES_TO_CLEAR}) para abrir a passagem.`;
    case 3: return s.forgeLit ? "As chamas se acalmaram: o portal norte leva ao Templo da Visão." : "Acione o Altar da Forja para acalmar as chamas.";
    case 4: return s.altars.temple || s.altars.tower
      ? `A escadaria abriu: suba ao Cume do Futuro.${s.explorer ? "" : " Ou visite o outro altar."}`
      : "Ative o Altar da Visão ou o Altar das Estrelas para destrancar a escadaria.";
    case 5: return s.chestOpen ? "Crônica concluída! Jogue de novo quando quiser." : "Abra o Baú Dourado no topo do Cume.";
  }
}

const KEY = "lj-story-v2";
const isRoom = (v: unknown): v is RoomId => typeof v === "number" && (ROOM_IDS as readonly number[]).includes(v);

export function loadStory(): Story {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return createStory();
    const s = JSON.parse(raw) as Partial<Story>;
    const base = createStory();
    const visited = Array.isArray(s.visited) ? s.visited.filter(isRoom) : base.visited;
    return {
      ...base,
      ...s,
      room: isRoom(s.room) ? s.room : 1,
      visited: visited.length ? visited : base.visited,
      slain: typeof s.slain === "number" ? Math.max(0, Math.min(SLIMES_TO_CLEAR, s.slain)) : 0,
      altars: { ...base.altars, ...s.altars },
    };
  } catch { return createStory(); }
}

export function saveStory(s: Story): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: progress lives only in memory */ }
}
