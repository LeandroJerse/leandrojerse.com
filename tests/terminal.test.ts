import { describe, expect, it } from "vitest";
import { complete, runCommand } from "../src/lib/terminal";

describe("runCommand", () => {
  it("switches theme", () => {
    expect(runCommand("tema noite").effects).toEqual([{ type: "theme", theme: "night" }]);
    expect(runCommand("tema dia").effects).toEqual([{ type: "theme", theme: "day" }]);
    expect(runCommand("tema escuro").effects).toEqual([{ type: "theme", theme: "night" }]);
  });
  it("is case-insensitive", () => expect(runCommand("TEMA ESCURO").effects).toEqual([{ type: "theme", theme: "night" }]));
  it("fires guardrail scenarios", () => expect(runCommand("guardrail c").effects).toEqual([{ type: "guardrail", scenario: "c" }]));
  it("opens a project", () => expect(runCommand("abrir tcc-visem").effects).toEqual([{ type: "open-project", slug: "tcc-visem" }]));
  it("rejects unknown projects with guidance", () => {
    const r = runCommand("abrir xyz");
    expect(r.effects).toEqual([]);
    expect(r.lines.join(" ")).toMatch(/projetos/);
  });
  it("toggles sound", () => expect(runCommand("som on").effects).toEqual([{ type: "sound", on: true }]));
  it("no longer knows the retired calibrar command", () => expect(runCommand("calibrar").lines.join(" ")).toMatch(/não encontrado/));
  it("clears", () => expect(runCommand("clear").effects).toEqual([{ type: "clear" }]));
  it("answers unknown commands without throwing", () => {
    expect(runCommand("rm -rf /").lines).toEqual(["Comando não encontrado: rm. Digite help."]);
  });
  it("ignores empty input", () => expect(runCommand("   ")).toEqual({ lines: [], effects: [] }));
  it("help lists every command", () => {
    const text = runCommand("help").lines.join("\n");
    for (const c of ["whoami", "stack", "projetos", "contato", "tema", "guardrail", "abrir", "som", "clear"]) expect(text).toContain(c);
  });
});

describe("complete", () => {
  it("completes command names", () => expect(complete("ab")).toEqual(["abrir"]));
  it("completes arguments", () => expect(complete("abrir tcc")).toEqual(["abrir tcc-visem"]));
  it("completes theme names", () => expect(complete("tema n")).toEqual(["tema noite"]));
});
