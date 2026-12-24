import { afterEach, describe, expect, it, vi } from "vitest";
import { linkEvent, milestones, once, track } from "../src/lib/metrics";
import { profile } from "../src/data/profile";
import { CV, LANGS } from "../src/i18n";
import { createStory, reduce } from "../src/lib/world/story";

const HOME = "https://leandrojerse.com/";
afterEach(() => vi.unstubAllGlobals());

describe("link events", () => {
  it.each(LANGS)("résumé in %s", (lang) => expect(linkEvent(new URL(CV[lang], HOME).href, HOME)).toEqual({ name: "curriculo-baixado", data: { idioma: lang } }));
  it("ways to reach Leandro, without the address", () => {
    expect(linkEvent(`mailto:${profile.email}`, HOME)).toEqual({ name: "contato", data: { canal: "email" } });
    expect(linkEvent(profile.links.linkedin, HOME)).toEqual({ name: "contato", data: { canal: "linkedin" } });
    expect(linkEvent(profile.links.github, HOME)).toEqual({ name: "contato", data: { canal: "github" } });
  });
  it("other sites keep host and path only", () => expect(linkEvent("https://github.com/LeandroJerse/x/?a=1#b", HOME)).toEqual({ name: "link-externo", data: { destino: "github.com/LeandroJerse/x" } }));
  it("pages of the site are already page views", () => {
    expect(linkEvent(`${HOME}projetos/stylai`, HOME)).toBeNull();
    expect(linkEvent(`${HOME}#projetos`, HOME)).toBeNull();
    expect(linkEvent("not a url", HOME)).toBeNull();
  });
});

describe("game milestones", () => {
  it("the saved story is the starting point, not news", () => expect(milestones(null, reduce(createStory(), { type: "enter", room: 3 }))).toEqual([]));
  it("tells each new room and the end", () => {
    const a = createStory(), b = reduce(a, { type: "enter", room: 2 }), c = reduce(b, { type: "chest" });
    expect(milestones(a, b)).toEqual([{ name: "jogo-sala", data: { sala: 2 } }]);
    expect(milestones(b, reduce(b, { type: "enter", room: 1 }))).toEqual([]);
    expect(milestones(b, c)).toEqual([{ name: "jogo-concluido" }]);
    expect(milestones(c, createStory())).toEqual([]);
  });
});

describe("track", () => {
  it("does nothing when the script is blocked, and never breaks the page", () => {
    vi.stubGlobal("window", {});
    expect(() => track("paleta-aberta")).not.toThrow();
    vi.stubGlobal("window", { umami: { track: () => { throw new Error("blocked"); } } });
    expect(() => track("paleta-aberta")).not.toThrow();
  });
  it("sends once per page load when asked", () => {
    const sent = vi.fn();
    vi.stubGlobal("window", { umami: { track: sent } });
    once("capitulo", { id: "lab" }); once("capitulo", { id: "lab" }); once("capitulo", { id: "contato" });
    expect(sent.mock.calls).toEqual([["capitulo", { id: "lab" }], ["capitulo", { id: "contato" }]]);
  });
});
