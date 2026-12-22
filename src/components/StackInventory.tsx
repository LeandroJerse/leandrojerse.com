import { useState } from "react";
import type { StackItem } from "../data/stack";
import { playBlip } from "../lib/sound";

/** Engineering inventory: what runs in production first; selecting a technology shows where it was used. */
export default function StackInventory({ items }: { items: StackItem[] }) {
  const [sel, setSel] = useState(items[0]?.name ?? "");
  const item = items.find((i) => i.name === sel) ?? items[0];
  const groups = [
    { title: "Em produção", list: items.filter((i) => i.production) },
    { title: "Em projetos, pesquisa e estudos", list: items.filter((i) => !i.production) },
  ];

  return (
    <div className="inventory">
      {item && (
        <div id="inv-detail" aria-live="polite" className="inv-detail">
          <p className="inv-name">{item.name}</p>
          <p>{item.usedIn.length === 1 ? "Usado em um projeto:" : `Usado em ${item.usedIn.length} projetos:`}</p>
          <ul>
            {item.usedIn.map((u) => <li key={u.slug}><a className="inv-link" href={`/projetos/${u.slug}`}>{u.title}</a></li>)}
          </ul>
        </div>
      )}
      <div className="inv-groups">
        <p>Escolha uma tecnologia para ver onde ela foi usada.</p>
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
