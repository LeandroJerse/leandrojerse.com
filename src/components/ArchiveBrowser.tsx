import { useMemo, useState } from "react";
import { filterRepos, type Repo, type RepoFilter } from "../lib/archive";

export default function ArchiveBrowser({ repos }: { repos: Repo[] }) {
  const [f, setF] = useState<RepoFilter>({});
  const areas = useMemo(() => [...new Set(repos.map((r) => r.area))].sort(), [repos]);
  const langs = useMemo(() => [...new Set(repos.map((r) => r.language).filter((l): l is string => !!l))].sort(), [repos]);
  const list = filterRepos(repos, f);
  const set = (k: keyof RepoFilter, v: string) => setF((p) => ({ ...p, [k]: v || undefined }));
  const field = "rounded-[var(--radius-control)] w-full min-w-0 min-h-[46px] text-[16px] px-3 py-2 placeholder:text-muted placeholder:opacity-100";

  return (
    <div>
      <div className="archive-filters">
        <label className="grid gap-1 text-[15px]">Buscar<input type="search" className={field} value={f.q ?? ""} onChange={(e) => set("q", e.target.value)} placeholder="nome ou descrição" /></label>
        <label className="grid gap-1 text-[15px]">Área<select className={field} value={f.area ?? ""} onChange={(e) => set("area", e.target.value)}><option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label className="grid gap-1 text-[15px]">Origem<select className={field} value={f.origin ?? ""} onChange={(e) => set("origin", e.target.value)}><option value="">Todas</option><option value="autorais">Autorais</option><option value="forks">Forks</option></select></label>
        <label className="grid gap-1 text-[15px]">Linguagem<select className={field} value={f.lang ?? ""} onChange={(e) => set("lang", e.target.value)}><option value="">Todas</option>{langs.map((l) => <option key={l}>{l}</option>)}</select></label>
      </div>
      <p role="status" className="mt-5 text-[15px] text-muted">{list.length} de {repos.length} repositórios</p>
      {list.length === 0 ? (
        <div className="mt-4 rounded-[var(--radius-block)] bg-surface p-6">
          <p>Nenhum repositório com esses filtros.</p>
          <button type="button" onClick={() => setF({})} className="mural-btn mt-3">Limpar filtros</button>
        </div>
      ) : (
        <ul className="archive">
          {list.map((r) => (
            <li key={r.name}>
              <a href={r.url} target="_blank" rel="noopener" className="inv-link text-[18px]">{r.name}</a>
              {r.fork && <span className="ml-2 text-[14px] text-muted">fork</span>}
              <p className="mt-1 text-[16px]">{r.description ?? "Sem descrição no GitHub."}</p>
              <p className="mt-1 flex flex-wrap gap-x-4 text-[14px] text-muted">
                <span>{r.area}</span><span>{r.language ?? "sem linguagem"}</span><span>{r.updated}</span>
                {r.homepage && <a href={r.homepage} target="_blank" rel="noopener" className="text-signal">demo</a>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
