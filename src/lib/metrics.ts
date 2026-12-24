import { profile } from "../data/profile";
import { CV, LANGS, type Lang } from "../i18n";
import type { Story } from "./world/story";

/** Umami Cloud: public id, no cookies. The script only works on these hosts, so local visits are never counted. */
export const UMAMI = { id: "c38c9b0f-448d-4035-ab26-21de0481a78c", src: "https://cloud.umami.is/script.js", domains: "leandrojerse.com,www.leandrojerse.com" } as const;

/** Everything the site counts besides page views. Nothing a visitor types may ever enter here. */
export interface Metrics {
  "curriculo-baixado": { idioma: Lang };
  contato: { canal: "email" | "email-copiado" | "linkedin" | "github" };
  "link-externo": { destino: string };
  capitulo: { id: string };
  "jogo-iniciado": undefined;
  "jogo-sala": { sala: number };
  "jogo-concluido": undefined;
  /** `sugestao` is one of the site's own example questions; a typed question is only "digitada". */
  "coruja-pergunta": { resposta: "ia" | "regras" | "limite"; sugestao: string };
  "vaga-comparada": { exemplo: "sim" | "nao" };
  "escudo-cenario": { cenario: string };
  "paleta-aberta": undefined;
}
type Name = keyof Metrics;
type Args<K extends Name> = Metrics[K] extends undefined ? [name: K] : [name: K, data: Metrics[K]];
export type MetricEvent = { [K in Name]: Metrics[K] extends undefined ? { name: K } : { name: K; data: Metrics[K] } }[Name];

interface Umami { track(name: string, data?: object): unknown }

function send(name: Name, data?: object): void {
  try { (window as Window & { umami?: Umami }).umami?.track(name, data); } catch { /* counting must never break the page */ }
}
export function track<K extends Name>(...[name, data]: Args<K>): void { send(name, data); }
export function trackEvent(e: MetricEvent): void { send(e.name, "data" in e ? e.data : undefined); }

const seen = new Set<string>();
/** At most once per page load. */
export function once<K extends Name>(...[name, data]: Args<K>): void {
  const key = `${name}:${JSON.stringify(data)}`;
  if (seen.has(key)) return;
  seen.add(key);
  send(name, data);
}

const bare = (u: URL) => `${u.host}${u.pathname}`.replace(/\/$/, "");

/** What following a link means, or null when it only leads to another page of the site. */
export function linkEvent(href: string, here: string): MetricEvent | null {
  let url: URL;
  try { url = new URL(href); } catch { return null; }
  if (url.protocol === "mailto:") return { name: "contato", data: { canal: "email" } };
  if (!url.protocol.startsWith("http")) return null;
  if (url.origin === new URL(here).origin) {
    const idioma = LANGS.find((l) => CV[l] === url.pathname);
    return idioma ? { name: "curriculo-baixado", data: { idioma } } : null;
  }
  const destino = bare(url);
  if (destino === bare(new URL(profile.links.linkedin))) return { name: "contato", data: { canal: "linkedin" } };
  if (destino === bare(new URL(profile.links.github))) return { name: "contato", data: { canal: "github" } };
  return { name: "link-externo", data: { destino } };
}

/** News between two states of the game. The first state is what was saved, so it tells nothing. */
export function milestones(before: Story | null, now: Story): MetricEvent[] {
  if (!before) return [];
  const rooms = now.visited.filter((r) => !before.visited.includes(r)).map((sala): MetricEvent => ({ name: "jogo-sala", data: { sala } }));
  return now.chestOpen && !before.chestOpen ? [...rooms, { name: "jogo-concluido" }] : rooms;
}

const READ_MS = 1500;
/** Links from anywhere on the page, and the chapters that stayed in the middle of the screen long enough to be read. */
export function watchPage(): void {
  document.addEventListener("click", (e) => {
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
    const event = a && linkEvent(a.href, location.href);
    if (event) trackEvent(event);
  }, true);
  const timers = new Map<Element, number>();
  const io = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      window.clearTimeout(timers.get(target));
      if (isIntersecting) timers.set(target, window.setTimeout(() => { once("capitulo", { id: target.id }); io.unobserve(target); }, READ_MS));
    }
  }, { rootMargin: "-50% 0px -50% 0px" });
  document.querySelectorAll("#prologo, .chapter[id], #contato").forEach((s) => io.observe(s));
}
