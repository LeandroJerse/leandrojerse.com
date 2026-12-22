import type { APIRoute } from "astro";
import { langParams, type Lang } from "../../i18n";
import { llmsFull } from "../../lib/knowledge/exports";

export const getStaticPaths = () => langParams.map(({ lang, param }) => ({ params: { lang: param }, props: { lang } }));

export const GET: APIRoute<{ lang: Lang }> = ({ props }) => new Response(llmsFull(props.lang), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
