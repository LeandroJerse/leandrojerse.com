import { expect, it } from "vitest";
import { buildLlmsTxt } from "../src/lib/llms";
import { featured } from "../src/data/projects";
import { readings } from "../src/data/readings";

it("llms.txt mirrors profile, projects and readings", () => {
  const txt = buildLlmsTxt();
  expect(txt.startsWith("# Leandro Marques Gontijo Jersé")).toBe(true);
  expect(txt).toContain("leandrojerse@gmail.com");
  expect(txt).toContain("https://www.linkedin.com/in/leandro-jerse/");
  for (const p of featured) {
    expect(txt).toContain(p.title);
    for (const l of p.links) expect(txt).toContain(l.href);
  }
  for (const r of readings) expect(txt).toContain(r.value);
});
