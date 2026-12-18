import { expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const FORBIDDEN = /valentina|f[aá]tima|hyperflow|torre de controle|sentinela/i;
const TEXT = /\.(astro|tsx?|css|txt|html|json|md|svg)$/;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : TEXT.test(p) ? [p] : [];
  });
}

it("site sources never mention confidential internal names", () => {
  const hits = [...walk("src"), ...walk("public")].filter((f) => FORBIDDEN.test(readFileSync(f, "utf8")));
  expect(hits).toEqual([]);
});
