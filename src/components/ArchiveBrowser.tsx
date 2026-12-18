import { useMemo, useState } from "react";
import { filterRepos, type Repo, type RepoFilter } from "../lib/archive";

export default function ArchiveBrowser({ repos }: { repos: Repo[] }) {
  const [f, setF] = useState<RepoFilter>({});
  const areas = useMemo(() => [...new Set(repos.map((r) => r.area))].sort(), [repos]);
  const langs = useMemo(() => [...new Set(repos.map((r) => r.language).filter((l): l is string => !!l))].sort(), [repos]);
  const list = filterRepos(repos, f);
  const set = (k: keyof RepoFilter, v: string) => setF((p) => ({ ...p, [k]: v || undefined }));
  const field = "rounded-[var(--radius-control)] border border-muted/40 bg-surface px-3 py-2 placeholder:text-muted placeholder:opacity-100";

  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-1 text-[13px]">Buscar<input type="search" className={field} value={f.q ?? ""} onChange={(e) => set("q", e.target.value)} placeholder="nome ou descrição" /></label>
        <label className="grid gap-1 text-[13px]">Área<select className={field} value={f.area ?? ""} onChange={(e) => set("area", e.target.value)}><option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label className="grid gap-1 text-[13px]">Origem<select className={field} value={f.origin ?? ""} onChange={(e) => set("origin", e.target.value)}><option value="">Todas</option><option value="autorais">Autorais</option><option value="forks">Forks</option></select></label>
        <label className="grid gap-1 text-[13px]">Linguagem<select className={field} value={f.lang ?? ""} onChange={(e) => set("lang", e.target.value)}><option value="">Todas</option>{langs.map((l) => <option key={l}>{l}</option>)}</select></label>
      </div>
      <p role="status" className="mt-4 font-mono text-[12px] text-muted">{list.length} de {repos.length} repositórios</p>
      {list.length === 0 ? (
        <div className="mt-4 rounded-[var(--radius-block)] bg-surface p-6">
          <p>Nenhum repositório com esses filtros.</p>
          <button type="button" onClick={() => setF({})} className="mt-3 rounded-[var(--radius-control)] bg-signal px-3 py-2 font-bold text-bg">Limpar filtros</button>
        </div>
      ) : (
        <ul className="mt-3 grid gap-2 md:grid-cols-2 lg:grid-cols-3">
          {list.map((r) => (
            <li key={r.name} className="rounded-[var(--radius-block)] bg-surface p-4">
              <a href={r.url} target="_blank" rel="noopener" className="font-bold hover:text-signal">{r.name}</a>
              {r.fork && <span className="ml-2 font-mono text-[11px] text-muted">fork</span>}
              <p className="mt-1 text-[14px] text-muted">{r.description ?? "Sem descrição no GitHub."}</p>
              <p className="mt-2 flex flex-wrap gap-x-3 font-mono text-[11.5px] text-muted">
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
