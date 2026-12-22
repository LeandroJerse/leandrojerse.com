import { useState } from "react";
import type { StackItem } from "../data/stack";
import { playBlip } from "../lib/sound";
import { path, translator, type Lang } from "../i18n";

/** Engineering inventory: what runs in production first; selecting a technology shows where it was used. */
export default function StackInventory({ items, lang }: { items: StackItem[]; lang: Lang }) {
  const t = translator(lang);
  const [sel, setSel] = useState(items[0]?.name ?? "");
  const item = items.find((i) => i.name === sel) ?? items[0];
  const groups = [
    { title: t("Em produção"), list: items.filter((i) => i.production) },
    { title: t("Em projetos, pesquisa e estudos"), list: items.filter((i) => !i.production) },
  ];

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
        {groups.map((g) => (
          <section key={g.title} aria-label={g.title}>
            <h3>{g.title}</h3>
            <ul>
              {g.list.map((i) => (
                <li key={i.name}>
                  <button type="button" aria-pressed={i.name === sel} aria-controls="inv-detail" onClick={() => { playBlip(); setSel(i.name); }} className="inv-tag">{i.name}</button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
