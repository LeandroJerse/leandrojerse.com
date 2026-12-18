import { describe, expect, it } from "vitest";
import { filterRepos, type Repo } from "../src/lib/archive";

const repos: Repo[] = [
  { name: "visem-sperm-tracking", description: "Detecção em vídeos", language: "Python", area: "IA e dados", fork: false, url: "https://github.com/x/a", homepage: null, updated: "2026-12-17" },
  { name: "MQTTProject", description: "Comunicação entre esp32", language: "C++", area: "Sistemas e IoT", fork: false, url: "https://github.com/x/b", homepage: null, updated: "2025-07-21" },
  { name: "welcome-dojo", description: null, language: null, area: "Sistemas e IoT", fork: true, url: "https://github.com/x/c", homepage: null, updated: "2025-09-24" },
];

describe("filterRepos", () => {
  it("searches name and description ignoring accents", () => expect(filterRepos(repos, { q: "deteccao" }).map((r) => r.name)).toEqual(["visem-sperm-tracking"]));
  it("filters by area and origin", () => {
    expect(filterRepos(repos, { area: "Sistemas e IoT", origin: "autorais" }).map((r) => r.name)).toEqual(["MQTTProject"]);
    expect(filterRepos(repos, { origin: "forks" }).map((r) => r.name)).toEqual(["welcome-dojo"]);
  });
  it("filters by language", () => expect(filterRepos(repos, { lang: "C++" })).toHaveLength(1));
  it("returns [] when nothing matches", () => expect(filterRepos(repos, { q: "zzz" })).toEqual([]));
  it("returns all with no filters", () => expect(filterRepos(repos, {})).toHaveLength(3));
});
