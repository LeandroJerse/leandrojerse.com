import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const digest = (text: string | Buffer) => createHash("sha256").update(text).digest("hex");
const restricted = new Set(['ba2d0830e65eadb371708af3592703d68353b5566093002111df7c34f89c9ff0', 'dc1d53584b0c965184bab42582c62cc1b5445999d3297c264189fcdbfcaec6ab', 'c499f62bf2bf5d58ca9327069890c29f729d4bf543948f28497329530556ec5f', '971fc7ee9f32cd401e50f4e5a229f6507ba5c6f7920ec793da4d69f5492fbc18', '7aa1d78c877f8f97d588d6afa23a3d1ff5b2a1c12c0cec93daab37146a33609d']);
function containsRestrictedName(text: string): boolean {
  const words = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[a-z]+/g) ?? [];
  return words.some((word, i) => restricted.has(digest(word)) || restricted.has(digest(words.slice(i, i + 3).join(" "))));
}

/** After `bun run cv`, read the three PDFs before updating these hashes. */
it.each([
  ["curriculo-leandro-marques", "ebe136a86b2a0c9ae4ecd9a22dee9bb1e867100b52e68633c9285a86f47b222d"],
  ["resume-leandro-marques-en", "adc2ffdf9623defc75a69694bd193406117d113c2c38387e60429e8abad1cde1"],
  ["curriculum-leandro-marques-es", "849f59138e0e5acc6c789b33e07589adb0b1143213773052d124221f90dd6ed8"],
])("ships only the reviewed public resume: %s", (name, hash) => {
  expect(digest(readFileSync(`public/media/${name}.pdf`))).toBe(hash);
});
it("the resume source never mentions confidential internal names", () => {
  expect(walk("tools/cv").filter((f) => containsRestrictedName(readFileSync(f, "utf8")))).toEqual([]);
});
const TEXT = /\.(astro|tsx?|css|txt|html|json|md|svg)$/;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : TEXT.test(p) ? [p] : [];
  });
}

it("site sources never mention confidential internal names", () => {
  const hits = [...walk("src"), ...walk("public")].filter((f) => containsRestrictedName(readFileSync(f, "utf8")));
  expect(hits).toEqual([]);
});
