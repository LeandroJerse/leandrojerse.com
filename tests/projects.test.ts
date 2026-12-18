import { describe, expect, it } from "vitest";
import { projects } from "../src/data/projects";

/** Every external link must come from the inventory (report.md) or the old portfolio. */
const ALLOW = [
  "https://github.com/LeandroJerse/visem-sperm-tracking",
  "https://leandrojerse.github.io/visem-sperm-tracking/",
  "https://github.com/LeandroJerse/visem-sperm-tracking/raw/apenasavaliacao-deteccao/apresentacao/apresentacao_defesa.pdf",
  "https://leandrojerse.github.io/tcc-deteccao-individuos/",
  "https://github.com/LeandroJerse/Gaiapus_nasa",
  "https://leandrojerse.github.io/gaiapus-warm-welcome/",
  "https://leandrojerse.github.io/gaiapus-warm-welcome/slides/Gaiapus-NASA-Space-Apps-7-slides.pdf",
  "https://github.com/LeandroJerse/sports-nutrition-harness",
  "https://stylai.shop",
  "https://github.com/LeandroJerse/stylai",
  "https://comando-facility-web.vercel.app",
  "https://leandrojerse.github.io/VR-CG/",
  "https://github.com/LeandroJerse/VR-CG",
  "https://leandrojerse.github.io/sumo-neuronio-apresentacao/",
  "https://github.com/LeandroJerse/sumo-neuronio-apresentacao",
  "https://github.com/LeandroJerse/FinStream",
  "https://github.com/LeandroJerse/FinStream_Nasa",
  "https://drive.google.com/drive/folders/1Svb9tGn2uLuBnoFUHAmx4cYg-GttnVIS",
  "https://github.com/LeandroJerse/Cadeira-de-Banho-tipo-3",
  "https://github.com/LeandroJerse/MQTTProject",
  "https://www.instagram.com/tadaridade_/",
];

describe("projects data", () => {
  it("has unique slugs", () => expect(new Set(projects.map((p) => p.slug)).size).toBe(projects.length));
  it("features exactly the five approved projects", () => {
    expect(projects.filter((p) => p.featured).map((p) => p.slug)).toEqual(["agente-cobranca", "tcc-visem", "gaiapus", "nutrition-harness", "stylai"]);
  });
  it("only links to inventory URLs over https", () => {
    for (const p of projects) for (const l of p.links) {
      expect(l.href.startsWith("https://")).toBe(true);
      expect(ALLOW).toContain(l.href);
    }
  });
  it("every project has problem, architecture and evidence", () => {
    for (const p of projects) {
      expect(p.problem.length).toBeGreaterThan(20);
      expect(p.architecture.length).toBeGreaterThan(20);
      expect(p.evidence.length).toBeGreaterThan(0);
    }
  });
});
