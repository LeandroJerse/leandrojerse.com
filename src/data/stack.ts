import type { Project } from "./projects";

export interface StackItem {
  name: string;
  /** True when at least one project using it runs in production. */
  production: boolean;
  usedIn: { slug: string; title: string; production: boolean }[];
}

/** Inventory derived from the projects' stacks, so it can never claim a tool no project used. */
export function stackInventory(projects: readonly Project[]): StackItem[] {
  const map = new Map<string, StackItem>();
  for (const p of projects) {
    const production = p.badge === "Em produção";
    for (const name of p.stack) {
      const item = map.get(name) ?? { name, production: false, usedIn: [] };
      item.usedIn.push({ slug: p.slug, title: p.title, production });
      item.production ||= production;
      map.set(name, item);
    }
  }
  const order = projects.flatMap((p) => p.stack);
  return [...map.values()].sort((a, b) => b.usedIn.length - a.usedIn.length || order.indexOf(a.name) - order.indexOf(b.name));
}
