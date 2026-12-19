import { useState } from "react";
import type { StackItem } from "../data/stack";
import { playBlip } from "../lib/sound";

/** Engineering inventory: each tech is a slot; selecting it shows where it was used. */
export default function StackInventory({ items }: { items: StackItem[] }) {
  const [sel, setSel] = useState(items[0]?.name ?? "");
  const item = items.find((i) => i.name === sel) ?? items[0];

  return (
    <div className="mural-panel p-4 md:p-6">
      <ul className="inv-grid" aria-label="Tecnologias">
        {items.map((i) => (
          <li key={i.name}>
            <button
              type="button"
              aria-pressed={i.name === sel}
              aria-controls="inv-detail"
              onClick={() => { playBlip(); setSel(i.name); }}
              className="inv-slot"
            >
              {i.production && <span className="inv-gem" title="Usado em produção" aria-hidden="true" />}
              <span>{i.name}</span>
              <span className="inv-count" aria-label={`${i.usedIn.length} projetos`}>×{i.usedIn.length}</span>
            </button>
          </li>
        ))}
      </ul>
      {item && (
        <div id="inv-detail" aria-live="polite" className="inv-detail mt-5">
          <p className="panel-title">{item.name}</p>
          <p className="mt-1 text-[15px]">Usado em:</p>
          <ul className="mt-2 grid gap-1.5">
            {item.usedIn.map((u) => (
              <li key={u.slug}>
                <a className="inv-link" href={`/projetos/${u.slug}`}>{u.title}</a>
                {u.production && <span className="ml-2 font-[family-name:var(--font-epic)] text-[13px] text-signal">em produção</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
