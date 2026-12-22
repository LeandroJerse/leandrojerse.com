import { translator, type Lang, type Message } from "../../i18n";

/** Most skill names are the same in every language; the others are in the interface dictionary. */
export const skillLabel = (label: string, lang: Lang): string => translator(lang)(label as Message);
