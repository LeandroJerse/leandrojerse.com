import { pick, type Lang, type Vars } from "../../i18n";
import { worldText } from "../../i18n/world";
import { ROOMS, ROOM_IDS, type RoomId } from "./map";

/**
 * The chronicle over five rooms. Pure state machine: deeds only move forward.
 * Being in a room, having its passage open, solving it and seeing it restored are separate facts,
 * so jumping around with the room map never fakes progress and never locks anybody out.
 */
export type StoryEvent =
  | { type: "enter"; room: RoomId }
  | { type: "discover" }
  | { type: "slime"; id: number }
  | { type: "forge" }
  | { type: "temple" }
  | { type: "tower" }
  | { type: "chest" }
  | { type: "restart" };

export interface Story {
  room: RoomId;
  visited: RoomId[];
  /** The ancestral tree of the Clareira was awakened. */
  discovered: boolean;
  /** Ids of the guardians defeated in the Bosque do Ruído. */
  slain: number[];
  forgeLit: boolean;
  altars: { temple: boolean; tower: boolean };
  chestOpen: boolean;
}

/** Ids (spawn index) of the guardians that hold the Bosque's passage. */
export const BOSS_IDS: readonly number[] = ROOMS[2].monsters.flatMap((m, id) => (m.boss ? [id] : []));
export const SLIMES_TO_CLEAR = BOSS_IDS.length;

export function createStory(): Story {
  return { room: 1, visited: [1], discovered: false, slain: [], forgeLit: false, altars: { temple: false, tower: false }, chestOpen: false };
}

export function reduce(s: Story, e: StoryEvent): Story {
  switch (e.type) {
    case "restart": return createStory();
    case "enter": return { ...s, room: e.room, visited: s.visited.includes(e.room) ? s.visited : [...s.visited, e.room].sort((a, b) => a - b) };
    case "discover": return s.discovered ? s : { ...s, discovered: true };
    case "slime": return !BOSS_IDS.includes(e.id) || s.slain.includes(e.id) ? s : { ...s, slain: [...s.slain, e.id].sort((a, b) => a - b) };
    case "forge": return s.forgeLit ? s : { ...s, forgeLit: true };
    case "temple":
    case "tower": return s.altars[e.type] ? s : { ...s, altars: { ...s.altars, [e.type]: true } };
    case "chest": return s.chestOpen ? s : { ...s, chestOpen: true };
  }
}

/** Both altars of the temple were awakened. */
export const isExplorer = (s: Story): boolean => s.altars.temple && s.altars.tower;

/** The room's own challenge was solved (visiting is not solving). */
export function solved(s: Story, r: RoomId): boolean {
  switch (r) {
    case 1: return s.discovered;
    case 2: return s.slain.length >= SLIMES_TO_CLEAR;
    case 3: return s.forgeLit;
    case 4: return s.altars.temple || s.altars.tower;
    case 5: return s.chestOpen;
  }
}

/** How far the place has healed: 0 as found, 1 partly, 2 fully. Rendering and the mural derive from this. */
export function restoration(s: Story, r: RoomId): 0 | 1 | 2 {
  switch (r) {
    case 1: return s.chestOpen ? 2 : s.discovered ? 1 : 0;
    case 2: return solved(s, 2) ? 2 : s.slain.length ? 1 : 0;
    case 3: return s.forgeLit ? 2 : 0;
    case 4: return isExplorer(s) ? 2 : solved(s, 4) ? 1 : 0;
    case 5: return s.chestOpen ? 2 : 0;
  }
}

export const journeyDone = (s: Story): boolean => ROOM_IDS.every((r) => solved(s, r));

/** Rooms whose gate is open: by the room's own deed, or because the room behind it was already reached. */
export function gatesOpen(s: Story): RoomId[] {
  const reached = (r: RoomId) => s.visited.includes(r);
  const open: RoomId[] = [];
  if (solved(s, 2) || reached(3)) open.push(2);
  if (solved(s, 3) || reached(4)) open.push(3);
  if (solved(s, 4) || reached(5)) open.push(4);
  return open;
}

/** The mission line for the room the hero is in. When the way is already open, the deed is offered, never demanded. */
export function objective(s: Story, lang: Lang = "pt"): string {
  const t = (source: keyof typeof worldText, vars?: Vars) => pick(worldText, lang, source, vars);
  const open = gatesOpen(s).includes(s.room);
  switch (s.room) {
    case 1: return s.chestOpen ? t("A Clareira floresceu. Visite o mundo que você restaurou.")
      : s.discovered ? t("A trilha despertou: siga para o leste até o Bosque do Ruído.")
      : t("Toque a árvore ancestral para despertar a Clareira, ou siga a trilha para o leste.");
    case 2: return solved(s, 2) ? t("O Bosque está em paz: siga para o leste até a Forja em Chamas.")
      : t(open ? "A passagem já está aberta. Para curar o Bosque, desfaça as Alucinações ({n}/{total})." : "Desfaça as Alucinações ({n}/{total}) para abrir a passagem.", { n: s.slain.length, total: SLIMES_TO_CLEAR });
    case 3: return s.forgeLit ? t("As chamas se acalmaram: o portal norte leva ao Templo da Visão.")
      : open ? t("O portal norte já está aberto. Para estabilizar a Forja, acione o altar.") : t("Acione o Altar da Forja para acalmar as chamas.");
    case 4: return isExplorer(s) ? t("Os dois altares brilham: suba ao Cume do Futuro.")
      : solved(s, 4) ? t("A escadaria abriu: suba ao Cume do Futuro. Ou desperte o outro altar.")
      : open ? t("A escadaria já está aberta. Para iluminar o Templo, desperte um dos altares.") : t("Ative o Altar da Visão ou o Altar das Estrelas para destrancar a escadaria.");
    case 5: return s.chestOpen ? t("Crônica concluída! Volte à Clareira e veja o que mudou.") : t("Abra o Baú Dourado no topo do Cume.");
  }
}

/* ---------- persistence ---------- */

export const STORY_KEY = "lj-story-v3";
const OLD_KEY = "lj-story-v2";
const isRoom = (v: unknown): v is RoomId => typeof v === "number" && (ROOM_IDS as readonly number[]).includes(v);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Read any saved value, field by field; whatever is missing or malformed falls back to a fresh journey. */
export function parseStory(raw: unknown): Story {
  const base = createStory();
  if (!isObj(raw)) return base;
  const visited = Array.isArray(raw["visited"]) ? [...new Set([1 as RoomId, ...raw["visited"].filter(isRoom)])].sort((a, b) => a - b) : base.visited;
  const room = isRoom(raw["room"]) ? raw["room"] : 1;
  const slain = raw["slain"];
  const altars = isObj(raw["altars"]) ? raw["altars"] : {};
  return {
    room,
    visited: visited.includes(room) ? visited : [...visited, room].sort((a, b) => a - b),
    discovered: raw["discovered"] === true,
    // v2 stored only how many had fallen; v3 stores which ones
    slain: typeof slain === "number" ? BOSS_IDS.slice(0, Math.max(0, Math.floor(slain))) : Array.isArray(slain) ? BOSS_IDS.filter((id) => slain.includes(id)) : [],
    forgeLit: raw["forgeLit"] === true,
    altars: { temple: altars["temple"] === true, tower: altars["tower"] === true },
    chestOpen: raw["chestOpen"] === true,
  };
}

export function loadStory(): Story {
  try {
    const raw = localStorage.getItem(STORY_KEY) ?? localStorage.getItem(OLD_KEY);
    return raw ? parseStory(JSON.parse(raw)) : createStory();
  } catch { return createStory(); }
}

export function saveStory(s: Story): void {
  try {
    localStorage.setItem(STORY_KEY, JSON.stringify(s));
    localStorage.removeItem(OLD_KEY);
  } catch { /* private mode: progress lives only in memory */ }
}
