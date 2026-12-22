import type { APIRoute } from "astro";
import { answer, parseAsked, provider } from "../../lib/persona/answer";
import type { Reply } from "../../lib/persona/check";
import { introduction } from "../../lib/persona/introduction";
import { createLimit, sameSite } from "../../lib/persona/limit";
import { isHint } from "../../lib/knowledge/hints";

// The only page of the site that runs on a server; everything else is a file.
export const prerender = false;

const DAY = 24 * 3_600_000;
const burst = createLimit(8, 10 * 60_000), daily = createLimit(25, DAY), everyone = createLimit(200, DAY);
/** Answers to the suggested questions only: what a visitor types is never kept. */
const ready = new Map<string, Reply>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export const POST: APIRoute = async ({ request }) => {
  if (!sameSite(request.headers) || !request.headers.get("content-type")?.startsWith("application/json")) return json({ error: "origin" }, 403);
  const text = await request.text();
  if (text.length > 8_000) return json({ error: "size" }, 413);
  let body: unknown = null;
  try { body = JSON.parse(text); } catch { /* refused below */ }
  const asked = parseAsked(body);
  if (!asked) return json({ error: "question" }, 400);

  const intro = introduction(asked.question, asked.lang);
  if (intro) return json(intro);

  const by = provider(process.env, request.headers.get("x-vercel-oidc-token"));
  if (!by) return json({ error: "unavailable" }, 503);
  const key = asked.history.length === 0 && isHint(asked.question, asked.lang) ? `${asked.lang}:${asked.question}` : null;
  const known = key && ready.get(key);
  if (known) return json(known);
  const ip = request.headers.get("x-real-ip") ?? "unknown";
  if (!burst(ip) || !daily(ip) || !everyone("all")) return json({ error: "limit" }, 429);

  const started = Date.now(), out = await answer(asked, by);
  // figures only: neither the question nor the answer is ever written down
  console.log(JSON.stringify({ at: "ask", model: by.model, lang: asked.lang, ms: Date.now() - started, ...(out.ok ? { ok: true, ...out.tokens } : { ok: false, reason: out.reason, status: out.status, type: out.type }) }));
  if (out.ok && key) ready.set(key, out.reply);
  return out.ok ? json(out.reply) : json({ error: out.reason, status: out.status, type: out.type }, 502);
};
