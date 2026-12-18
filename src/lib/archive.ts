export interface Repo {
  name: string;
  description: string | null;
  language: string | null;
  area: string;
  fork: boolean;
  url: string;
  homepage: string | null;
  updated: string;
}

export interface RepoFilter { q?: string; area?: string; origin?: "autorais" | "forks"; lang?: string }

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function filterRepos(repos: Repo[], f: RepoFilter): Repo[] {
  const q = f.q ? fold(f.q.trim()) : "";
  return repos.filter((r) =>
    (!q || fold(`${r.name} ${r.description ?? ""}`).includes(q)) &&
    (!f.area || r.area === f.area) &&
    (!f.origin || (f.origin === "forks") === r.fork) &&
    (!f.lang || r.language === f.lang),
  );
}
