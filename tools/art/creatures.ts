/** Original creatures. Hallucination: a porcelain mask that cannot agree with itself. Static: a stray signal. Dust moth: glass wings with borrowed eyes. */
import { Atlas, Surface, clamp, hash, hex, noise, pick, ramp, type RGB } from "./surface";

const SMOKE = ramp("#160d26", "#2b1644", "#4a2068", "#74308c", "#a94bb0");
const MASK = ramp("#8a6f92", "#cbb4cc", "#f2e4ee", "#ffffff");
const MAG = hex("#ff5cc0"), CYAN = hex("#6ff0ec"), INK = hex("#120a1e");

function hallucination(f: number): Surface {
  const src = new Surface(40, 44), sway = Math.sin((f / 4) * Math.PI * 2);
  for (let y = 6; y < 42; y++) { // a cloak of smoke that frays at the hem
    const k = (y - 6) / 36, w = 13 * Math.sin(Math.min(1, k * 1.7 + 0.18) * (Math.PI / 2)) * (1 - Math.max(0, k - 0.72) * 1.5);
    for (let x = -w; x <= w; x++) {
      if (k > 0.72 && noise((x + 20) / 2.2, y / 7 + f * 0.6, 3) < (k - 0.72) * 3) continue;
      const v = 2.3 - (x / w) * 1.2 - k * 1.1 + (noise(x / 3, y / 4 - f * 0.5, 5) - 0.5) * 2.6;
      src.set(20 + x + sway * k * 2.4, y, Math.abs(x) > w - 1.1 ? INK : pick(SMOKE, v));
    }
  }
  for (let y = -10; y <= 11; y++) for (let x = -8; x <= 8; x++) { // cracked mask
    const d = Math.hypot(x / 8.4, (y - (y > 0 ? 0 : 0)) / (y > 0 ? 11.4 : 9.6));
    if (d <= 1) src.set(20 + x, 18 + y, d > 0.88 ? INK : pick(MASK, 2.6 - x / 7 - y / 12));
  }
  const eye = (x: number, y: number, r: number, c: RGB) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i, j) <= r + 0.3) src.set(20 + x + i, 18 + y + j, INK); src.rect(20 + x, 18 + y - 1, 1, 2, c); src.set(20 + x + 1, 18 + y - 1, hex("#ffffff")); };
  eye(-4, -1, 2, MAG); eye(3, 1, 1, CYAN); eye(2, -5, 1, MAG);
  [[-2, 6], [-1, 6], [0, 7], [1, 7], [2, 6], [3, 5]].forEach(([x, y]) => src.set(20 + x!, 18 + y!, INK));
  for (let i = 0; i < 9; i++) src.set(20 + 1 + (i % 3 === 0 ? 1 : 0) - (i % 4 === 1 ? 1 : 0), 9 + i, i % 2 ? MAG : INK);
  // whole slices of the picture slip sideways, leaving coloured ghosts
  const g = new Surface(48, 44);
  for (let y = 0; y < 44; y++) {
    const band = Math.floor(y / 4), slip = hash(band, f, 9) > 0.7 ? (hash(band, f, 10) > 0.5 ? 3 : -3) : 0;
    for (let x = 0; x < 40; x++) { const a = src.alpha(x, y); if (!a) continue;
      if (slip) { g.set(4 + x - slip, y, slip > 0 ? MAG : CYAN, 0.75); } }
    for (let x = 0; x < 40; x++) { const a = src.alpha(x, y); if (!a) continue; const i = (y * 40 + x) * 4; g.set(4 + x + slip, y, [src.data[i]!, src.data[i + 1]!, src.data[i + 2]!], a); }
  }
  return g;
}

function stray(f: number): Surface {
  const g = new Surface(28, 28), R = ramp("#1b1030", "#3d2070", "#6a3fae", "#9d78e0", "#d8c8ff");
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
    const a = Math.atan2(y, x), r = 7.2 + Math.sin(a * 7 + f * 1.6) * 1.8 * hash(Math.floor(a * 3 + 9), f, 2);
    const d = Math.hypot(x, y) / r; if (d <= 1) g.set(14 + x, 15 + y, d > 0.86 ? R[0]! : pick(R, 2.7 - (x + y) / 7));
  }
  g.rect(11, 12, 6, 6, INK); g.rect(12 + (f % 2), 13, 3, 3, f % 3 ? CYAN : MAG); g.set(13 + (f % 2), 13, hex("#ffffff"));
  for (let i = 0; i < 6; i++) { g.set(10 - Math.floor(i / 2), 7 - i, R[0]!); g.set(18 + Math.floor(i / 2), 7 - i, R[0]!); }
  g.rect(6, 1, 3, 2, MAG); g.rect(19, 1, 3, 2, CYAN);
  return g;
}

function moth(f: number): Surface {
  const g = new Surface(40, 32), L = ramp("#141c48", "#26397f", "#3f63b8", "#79a6e0", "#cfe6fa"), beat = [1, 0.75, 0.45, 0.75][f]!;
  for (const s of [-1, 1]) for (let y = 0; y < 30; y++) for (let x = 0; x < 17; x++) {
    const X = x / beat, up = Math.hypot((X - 8.5) / 8.2, (y - 10) / (8.6 - X * 0.12)), lo = Math.hypot((X - 6) / 5.6, (y - 20) / 6), d = Math.min(up, lo);
    if (d > 1 || X > 17) continue;
    let c = pick(L, 2.6 - (y - 10) / 9 + (noise(X / 3, y / 3, 8) - 0.5) * 1.6);
    if (d > 0.84) c = L[0]!; else { const e = Math.hypot(X - 10, y - 10); if (e < 4.4) c = e < 1.4 ? INK : e < 2.6 ? hex("#7fe3dc") : e < 3.5 ? hex("#fff3cf") : hex("#d79a35"); }
    g.set(20 + s * (x + 2), y, c);
  }
  for (let y = 0; y < 17; y++) { const w = y < 4 ? 2 : y > 12 ? 1 : 2; for (let x = -w; x <= w; x++) g.set(20 + x, 7 + y, Math.abs(x) === w ? INK : y % 3 === 0 ? hex("#d79a35") : hex("#fff0c4")); }
  g.set(19, 9, INK); g.set(21, 9, INK); for (let i = 0; i < 5; i++) { g.set(18 - i, 6 - Math.floor(i * 0.8), hex("#d79a35")); g.set(22 + i, 6 - Math.floor(i * 0.8), hex("#d79a35")); }
  return g;
}

/** What a healed creature leaves behind: a calm light. */
const wisp = (f: number): Surface => {
  const g = new Surface(16, 20);
  for (let y = -7; y <= 7; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x / 4.6, (y - (y < 0 ? 0 : 0)) / (y < 0 ? 7 : 4.6)) + (y < 0 ? Math.abs(x + Math.sin(y / 2 + f)) * 0.06 : 0); if (d < 1) g.set(8 + x, 11 + y, pick(ramp("#3fb8b0", "#8ff0dc", "#e6fff4", "#ffffff"), (1 - d) * 4), clamp(0.6 + (1 - d))); }
  g.set(7, 12, hex("#1f5a60")); g.set(10, 12, hex("#1f5a60"));
  return g;
};
const flash = (s: Surface): Surface => { const g = new Surface(s.w, s.h); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.alpha(x, y) > 0) g.set(x, y, hex("#fff4fb")); return g; };

export function creaturesAtlas(): Atlas {
  const a = new Atlas();
  for (let f = 0; f < 4; f++) { a.add(`boss${f}`, hallucination(f), 0, true); a.add(`stray${f}`, stray(f), 0, true); a.add(`moth${f}`, moth(f), 0, true); a.add(`wisp${f}`, wisp(f), 0, true); }
  a.add("boss-hit", flash(hallucination(0)), 0, true); a.add("stray-hit", flash(stray(0)), 0, true); a.add("moth-hit", flash(moth(0)), 0, true);
  return a;
}
