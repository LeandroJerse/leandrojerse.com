import type { RoomId } from "../map";
import heroCells from "../../../assets/world/hero.json";
import creatureCells from "../../../assets/world/creatures.json";
import clearingCells from "../../../assets/world/clearing.json";
import forestCells from "../../../assets/world/forest.json";
import forgeCells from "../../../assets/world/forge.json";
import templeCells from "../../../assets/world/temple.json";
import summitCells from "../../../assets/world/summit.json";

export interface Cell { x: number; y: number; w: number; h: number; ox: number; oy: number; foot: number }
export type Cells = Readonly<Record<string, Cell>>;
export interface Sheet { img: HTMLImageElement; cells: Cells }
export type Pair = [HTMLImageElement, HTMLImageElement];
export interface RoomSheet extends Sheet { ground: Pair; /** Day and night skies, when the room has one. */ sky?: Pair }
export interface Assets {
  hero: Sheet;
  creatures: Sheet;
  /** Also holds the shared items: sparks, crystals, lanterns, sun shafts and mist. */
  clearing: Sheet & { ground: Pair; carpet: HTMLImageElement; shafts: HTMLImageElement; mist: HTMLImageElement };
}

const urls = import.meta.glob<string>("../../../assets/world/*.png", { query: "?url", import: "default", eager: true });

async function image(name: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = urls[`../../../assets/world/${name}.png`]!;
  // decode() may reject on phones short of memory even when the picture is fine: a loaded picture is enough
  await img.decode().catch(() => (img.complete && img.naturalWidth ? undefined : new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = () => fail(new Error(name)); if (img.complete) (img.naturalWidth ? ok : fail)(); })));
  return img;
}
const pair = async (a: string, b: string): Promise<Pair> => [await image(a), await image(b)];

/** Everything is painted offline by `bun run art` (tools/art). */
export async function loadAssets(): Promise<Assets> {
  const [hero, creatures, atlas, ground, carpet, shafts, mist] = await Promise.all([
    image("hero"), image("creatures"), image("clearing"), pair("clearing-ground-0", "clearing-ground-1"), image("clearing-carpet"), image("clearing-shafts"), image("clearing-mist"),
  ]);
  return { hero: { img: hero, cells: heroCells }, creatures: { img: creatures, cells: creatureCells }, clearing: { img: atlas, cells: clearingCells, ground, carpet, shafts, mist } };
}

export type PaintedRoom = Exclude<RoomId, 1>;
const ROOM_ART: Record<PaintedRoom, { name: string; cells: Cells }> = {
  2: { name: "forest", cells: forestCells }, 3: { name: "forge", cells: forgeCells }, 4: { name: "temple", cells: templeCells }, 5: { name: "summit", cells: summitCells },
};
const loading = new Map<PaintedRoom, Promise<RoomSheet>>();
/** Each room is fetched once, when it is needed or when the page is idle. A failed download may be tried again. */
export function loadRoom(id: PaintedRoom): Promise<RoomSheet> {
  const hit = loading.get(id);
  if (hit) return hit;
  const { name, cells } = ROOM_ART[id];
  const job = Promise.all([image(name), pair(`${name}-ground-0`, `${name}-ground-1`), id === 5 ? pair("summit-sky-day", "summit-sky-night") : null])
    .then(([img, ground, sky]): RoomSheet => ({ img, cells, ground, ...(sky ? { sky } : {}) }));
  job.catch(() => loading.delete(id));
  loading.set(id, job);
  return job;
}

/** Draw a cell at its own place in the room (dx/dy shift it), or a sprite cell at a point. */
export function blit(ctx: CanvasRenderingContext2D, s: Sheet, name: string, dx = 0, dy = 0): void {
  const c = s.cells[name];
  if (c) ctx.drawImage(s.img, c.x, c.y, c.w, c.h, Math.round(c.ox + dx), Math.round(c.oy + dy), c.w, c.h);
}
