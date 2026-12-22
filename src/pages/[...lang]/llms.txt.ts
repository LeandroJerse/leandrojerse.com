import type { APIRoute } from "astro";
import { langParams, type Lang } from "../../i18n";
import { buildLlmsTxt } from "../../lib/llms";

export const getStaticPaths = () => langParams.map(({ lang, param }) => ({ params: { lang: param }, props: { lang } }));

export const GET: APIRoute<{ lang: Lang }> = ({ props }) => new Response(buildLlmsTxt(props.lang), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
