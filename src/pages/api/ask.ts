import type { APIRoute } from "astro";
import { answer, parseAsked } from "../../lib/persona/answer";
import { createLimit } from "../../lib/persona/limit";

// The only page of the site that runs on a server; everything else is a file.
export const prerender = false;

const perVisitor = createLimit(15, 10 * 60_000), everyone = createLimit(400, 24 * 3_600_000);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export const POST: APIRoute = async ({ request }) => {
  const from = request.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return json({ error: "origin" }, 403);
  const text = await request.text();
  if (text.length > 8_000) return json({ error: "size" }, 413);
  let body: unknown = null;
  try { body = JSON.parse(text); } catch { /* refused below */ }
  const asked = parseAsked(body);
  if (!asked) return json({ error: "question" }, 400);

  const token = process.env["AI_GATEWAY_API_KEY"] || request.headers.get("x-vercel-oidc-token") || process.env["VERCEL_OIDC_TOKEN"];
  if (!token) return json({ error: "unavailable" }, 503);
  if (!perVisitor(request.headers.get("x-real-ip") ?? "unknown") || !everyone("all")) return json({ error: "limit" }, 429);

  const started = Date.now(), out = await answer(asked, token);
  // figures only: neither the question nor the answer is ever written down
  console.log(JSON.stringify({ at: "ask", lang: asked.lang, ms: Date.now() - started, ...(out.ok ? { ok: true, ...out.tokens } : { ok: false, reason: out.reason, status: out.status, type: out.type }) }));
  return out.ok ? json(out.reply) : json({ error: out.reason, status: out.status, type: out.type }, 502);
};
