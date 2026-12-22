import type { Lang } from "../../i18n";

const words = (s: string) => new Set(s.split(" "));
/** The commonest words of each language; the ones they share count for all who use them. */
const WORDS: Record<Lang, ReadonlySet<string>> = {
  pt: words("o os um uma você voce vc seu sua seus suas te não nao com em no na nos nas do da dos das de que por qual quais quem como onde quando quanto quantos quantas é eu foi fez já ja tem sabe usa usou sou meu minha me trabalho trabalha trabalhou projeto projetos experiência experiencia sobre oi olá ola obrigado obrigada fala faz são ao pelo pela deveria conta"),
  en: words("the is are was were do does did you your what which who how where when why have has had with of and in my me can could should tell about hello hi hey thanks thank i at to for from work worked job project projects experience know use used"),
  es: words("el los las un una usted tú tu tus te qué que cuál cual cuáles cuales quién quien cómo como dónde donde cuándo cuánto cuántos por es eres tienes tiene con de en del al y yo hola gracias proyecto proyectos experiencia trabajas trabajo hablas habla sabes sabe usas puedes mi me soy sobre hiciste fue has"),
};

/** The language of a short text by its commonest words; `fallback` when nothing stands out. */
export function languageOf(text: string, fallback: Lang): Lang {
  const said = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const n = (l: Lang) => said.filter((w) => WORDS[l].has(w)).length + (l === "es" && /[¿¡ñ]/.test(text) ? 3 : 0) + (l === "pt" && /[ãõçê]/.test(text) ? 1 : 0);
  const ranked = (["pt", "en", "es"] as const).map((l) => [l, n(l)] as const).sort((a, b) => b[1] - a[1]);
  return ranked[0]![1] > ranked[1]![1] ? ranked[0]![0] : fallback;
}
