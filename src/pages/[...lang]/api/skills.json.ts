import type { APIRoute } from "astro";
import { langParams, type Lang } from "../../../i18n";
import { json, skillsApi } from "../../../lib/knowledge/exports";

export const getStaticPaths = () => langParams.map(({ lang, param }) => ({ params: { lang: param }, props: { lang } }));

export const GET: APIRoute<{ lang: Lang }> = ({ props }) => json(skillsApi(props.lang));
