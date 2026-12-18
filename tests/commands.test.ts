import { describe, expect, it } from "vitest";
import { buildCommands, filterCommands } from "../src/lib/commands";

const cmds = buildCommands();

describe("filterCommands", () => {
  it("ranks prefix matches first", () => expect(filterCommands(cmds, "cur")[0]?.id).toBe("download-cv"));
  it("lists the three themes", () => {
    expect(filterCommands(cmds, "tema").map((c) => c.id)).toEqual(expect.arrayContaining(["theme-lab", "theme-editorial", "theme-crt"]));
  });
  it("ignores case and accents", () => expect(filterCommands(cmds, "eSCuro").map((c) => c.id)).toContain("theme-lab"));
  it("returns everything for an empty query", () => expect(filterCommands(cmds, "  ")).toHaveLength(cmds.length));
  it("has the required actions", () => {
    const ids = cmds.map((c) => c.id);
    for (const id of ["copy-email", "download-cv", "open-terminal", "go-projetos", "go-arquivo"]) expect(ids).toContain(id);
  });
});
