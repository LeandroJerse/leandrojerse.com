import type { Project } from "./projects";

/** Shelves of the inventory, in reading order. */
export const AREAS = {
  data: ["TensorFlow", "Keras", "MLP", "scikit-learn (SVM)", "NASA GPM IMERG", "Neo4j"],
  backend: ["SQLite", "Supabase", "Prisma", "Zod", "Bun test", "Playwright"],
  web: ["TypeScript", "JavaScript", "React", "Next.js 16", "Vite", "Tailwind 4", "TanStack Query", "MapLibre GL", "three.js", "KaTeX"],
  vision: ["OpenCV", "YOLO11s", "PyTorch", "Faster R-CNN", "A-Frame", "MindAR", "GLB", "ESP32", "MQTT", "AWS IoT", "C++"],
} as const satisfies Record<string, readonly string[]>;
export type Area = keyof typeof AREAS;

/** Versions of one tool are one item on the shelf. */
const SAME_TOOL: Readonly<Record<string, string>> = { "React 19": "React" };
export const toolName = (name: string): string => SAME_TOOL[name] ?? name;
const areaOf = (name: string): Area | undefined => (Object.keys(AREAS) as Area[]).find((a) => (AREAS[a] as readonly string[]).includes(name));

export interface StackItem {
  name: string;
  /** Shelf of a tool that is not in production. */
  area?: Area | undefined;
  /** True when at least one project using it runs in production. */
  production: boolean;
  usedIn: { slug: string; title: string; production: boolean }[];
}

/** Inventory derived from the projects' stacks, so it can never claim a tool no project used. */
export function stackInventory(projects: readonly Project[]): StackItem[] {
  const map = new Map<string, StackItem>();
  for (const p of projects) {
    const production = p.badge === "Em produção";
    for (const name of new Set(p.stack.map(toolName))) {
      const item = map.get(name) ?? { name, area: areaOf(name), production: false, usedIn: [] };
      item.usedIn.push({ slug: p.slug, title: p.title, production });
      item.production ||= production;
      map.set(name, item);
    }
  }
  const order = projects.flatMap((p) => p.stack.map(toolName));
  return [...map.values()].sort((a, b) => b.usedIn.length - a.usedIn.length || order.indexOf(a.name) - order.indexOf(b.name));
}
