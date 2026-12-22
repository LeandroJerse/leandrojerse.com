import { ui } from "./ui";

export const LANGS = ["pt", "en", "es"] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (v: unknown): v is Lang => (LANGS as readonly unknown[]).includes(v);
export const HTML_LANG: Record<Lang, string> = { pt: "pt-BR", en: "en", es: "es" };
export const LANG_NAME: Record<Lang, string> = { pt: "Português", en: "English", es: "Español" };

/** One reviewed résumé per language, built from the same content by tools/cv. */
export const CV: Record<Lang, string> = {
  pt: "/media/curriculo-leandro-marques.pdf",
  en: "/media/resume-leandro-marques-en.pdf",
  es: "/media/curriculum-leandro-marques-es.pdf",
};

/** Dictionary entry: the Portuguese source is the key, the value is [English, Spanish]. */
export type Dictionary = Readonly<Record<string, readonly [en: string, es: string]>>;
export type Vars = Readonly<Record<string, string | number>>;
export type Message = keyof typeof ui;

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m)) : s);

export function pick(dict: Dictionary, lang: Lang, source: string, vars?: Vars): string {
  const entry = Object.hasOwn(dict, source) ? dict[source] : undefined;
  return fill(lang === "pt" || !entry ? source : entry[lang === "en" ? 0 : 1], vars);
}

/** Interface text. Unknown messages are a type error, so nothing ships untranslated by accident. */
export const translator = (lang: Lang) => (source: Message, vars?: Vars): string => pick(ui, lang, source, vars);
export type Translate = ReturnType<typeof translator>;

/** Internal address in the given language. Anchors, files and external links stay as they are. */
export function path(lang: Lang, href: string): string {
  if (href === CV.pt) return CV[lang];
  if (lang === "pt" || !href.startsWith("/") || href.startsWith("/media/")) return href;
  return `/${lang}${href}`;
}

export function langOf(url: URL | string): Lang {
  const first = (typeof url === "string" ? url : url.pathname).split("/")[1];
  return first === "en" || first === "es" ? first : "pt";
}

/** The same page without its language prefix, always starting with "/". */
export const basePath = (pathname: string): string => pathname.replace(/^\/(en|es)(?=\/|$)/, "") || "/";

/** For [...lang] routes: Portuguese lives at the root. */
export const langParams = LANGS.map((lang) => ({ lang, param: lang === "pt" ? undefined : lang }));

/** Fields that code compares or follows; they are translated where they are shown, not in the data. */
const RAW = new Set(["slug", "id", "badge", "family", "area", "kind", "size", "action"]);

/** Deep copy of plain data with its text translated and its internal links moved to the language. */
export function localize<T>(dict: Dictionary, lang: Lang, value: T): T {
  if (lang === "pt") return value;
  const visit = (v: unknown, key?: string): unknown => {
    if (typeof v === "string") return key === "href" ? path(lang, v) : key && RAW.has(key) ? v : pick(dict, lang, v);
    if (Array.isArray(v)) return v.map((x) => visit(x));
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, visit(x, k)]));
    return v;
  };
  return visit(value) as T;
}

export const formatDecimal = (lang: Lang, n: number, digits: number): string => {
  const s = n.toFixed(digits);
  return lang === "en" ? s : s.replace(".", ",");
};
