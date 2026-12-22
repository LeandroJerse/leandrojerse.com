/** `bun run art`: paints every sheet of the world into src/assets/world. Deterministic: same code, same bytes. */
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { Atlas, savePng, type Surface } from "./surface";
import { heroFrames } from "./hero";
import { creaturesAtlas } from "./creatures";
import { forest } from "./forest";
import { forge } from "./forge";
import { temple } from "./temple";
import { summit } from "./summit";
import { owlSheet } from "./archivist";
import { carpet, clearingAtlas, ground, mist, shafts } from "./clearing";

const OUT = "src/assets/world";
mkdirSync(OUT, { recursive: true });
const save = (name: string, s: Surface) => { savePng(s, `${OUT}/${name}.png`); console.log(`${name}.png ${s.w}x${s.h} ${(statSync(`${OUT}/${name}.png`).size / 1024).toFixed(0)} KB`); };
const saveAtlas = (name: string, a: Atlas) => { const { sheet, cells } = a.pack(); save(name, sheet); writeFileSync(`${OUT}/${name}.json`, JSON.stringify(cells)); };

const hero = new Atlas();
for (const f of heroFrames()) hero.add(f.name, f.s, 0, true);
saveAtlas("hero", hero);
save("clearing-ground-0", ground(0));
save("clearing-ground-1", ground(1));
save("clearing-carpet", carpet());
save("clearing-shafts", shafts());
save("clearing-mist", mist());
save("archivist", owlSheet());
saveAtlas("clearing", clearingAtlas());
saveAtlas("creatures", creaturesAtlas());
for (const [name, paint] of Object.entries({ forest, forge, temple, summit })) {
  const { grounds, atlas } = paint();
  for (const [n, g] of Object.entries(grounds)) save(n, g);
  saveAtlas(name, atlas);
}
