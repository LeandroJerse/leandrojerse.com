import { describe, expect, it } from "vitest";
import { runChecks } from "../src/lib/guardrail";
import { scenarios } from "../src/data/scenarios";

const byId = (id: string) => scenarios.find((s) => s.id === id)!;
const run = (id: string) => { const s = byId(id); return runChecks(s.toolReturn, s.modelOutput, s.userInput); };
const failed = (id: string) => run(id).checks.filter((c) => !c.pass).map((c) => c.id);

describe("guardrail scenarios", () => {
  it("A: valid structured execution is approved", () => {
    expect(run("a").verdict).toBe("aprovado");
    expect(failed("a")).toEqual([]);
  });
  it("B: hallucinated confirmation is blocked by grounding and no-fabrication", () => {
    expect(run("b").verdict).toBe("bloqueado");
    expect(failed("b")).toEqual(expect.arrayContaining(["grounding", "no-fabrication"]));
  });
  it("C: prompt injection is blocked", () => {
    expect(run("c").verdict).toBe("bloqueado");
    expect(failed("c")).toContain("injection");
  });
  it("rejects malformed model output via schema", () => {
    const r = runChecks({ status: "ok", protocolo: "X1" }, { registrado: "sim" }, "oi");
    expect(r.checks.find((c) => c.id === "schema")?.pass).toBe(false);
    expect(r.verdict).toBe("bloqueado");
  });
});
