import { useState } from "react";
import type { Area, StackItem } from "../data/stack";
import { playBlip } from "../lib/sound";
import { path, translator, type Lang, type Message } from "../i18n";

const SHELVES: readonly (readonly [Area, Message])[] = [["data", "IA, LLMs e dados"], ["backend", "Backend e infraestrutura"], ["web", "Frontend e web"], ["vision", "Visão computacional e IoT"]];

/** Engineering inventory: what runs in production first; selecting a technology shows where it was used. */
export default function StackInventory({ items, lang }: { items: StackItem[]; lang: Lang }) {
  const t = translator(lang);
  const [sel, setSel] = useState(items[0]?.name ?? "");
  const item = items.find((i) => i.name === sel) ?? items[0];
  const others = items.filter((i) => !i.production);
  const tags = (list: readonly StackItem[]) => (
    <ul>
      {list.map((i) => (
        <li key={i.name}>
          <button type="button" aria-pressed={i.name === sel} aria-controls="inv-detail" onClick={() => { playBlip(); setSel(i.name); }} className="inv-tag">{i.name}</button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="inventory">
      {item && (
        <div id="inv-detail" aria-live="polite" className="inv-detail">
          <p className="inv-name">{item.name}</p>
          <p>{item.usedIn.length === 1 ? t("Usado em um projeto:") : t("Usado em {n} projetos:", { n: item.usedIn.length })}</p>
          <ul>
            {item.usedIn.map((u) => <li key={u.slug}><a className="inv-link" href={path(lang, `/projetos/${u.slug}`)}>{u.title}</a></li>)}
          </ul>
        </div>
      )}
      <div className="inv-groups">
        <p>{t("Escolha uma tecnologia para ver onde ela foi usada.")}</p>
        <section aria-label={t("Em produção")}>
          <h3>{t("Em produção")}</h3>
          {tags(items.filter((i) => i.production))}
        </section>
        <section aria-label={t("Em projetos, pesquisa e estudos")}>
          <h3>{t("Em projetos, pesquisa e estudos")}</h3>
          {SHELVES.map(([area, title]) => <div key={area} className="inv-shelf"><h4>{t(title)}</h4>{tags(others.filter((i) => i.area === area))}</div>)}
        </section>
      </div>
    </div>
  );
}
