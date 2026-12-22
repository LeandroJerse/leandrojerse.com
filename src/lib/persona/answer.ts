import { MAX_QUESTION } from "../knowledge/limits";
import { isLang, type Lang } from "../../i18n";
import { checkReply, type Reply } from "./check";
import { languageOf } from "./language";
import { REPLY_SCHEMA, systemPrompt } from "./prompt";

/** Who answers: both speak the same chat format, and differ only in the address, the model and how thinking is kept short. */
export interface Provider { url: string; token: string; model: string; extra: Record<string, unknown> }

/** Google with Leandro's own key when there is one; otherwise Vercel's AI Gateway, which signs in by itself on Vercel. */
export function provider(env: Readonly<Record<string, string | undefined>>, oidc: string | null): Provider | null {
  const gemini = env["GEMINI_API_KEY"]?.trim();
  // thinking counts as output here and cannot be switched off, so the limit leaves room for it
  if (gemini) return { url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", token: gemini, model: env["GEMINI_MODEL"]?.trim() || "gemini-3.5-flash-lite", extra: { reasoning_effort: "low", max_tokens: 2000 } };
  const token = env["AI_GATEWAY_API_KEY"] || oidc || env["VERCEL_OIDC_TOKEN"];
  return token ? { url: "https://ai-gateway.vercel.sh/v1/chat/completions", token, model: "anthropic/claude-haiku-5.5", extra: { reasoning: { enabled: false }, max_tokens: 500, providerOptions: { gateway: { caching: "auto" } } } } : null;
}

/** The kind of refusal (credit, model, key), never its message. Google wraps the error in a list. */
export function refusal(body: unknown): string | undefined {
  const error = ((Array.isArray(body) ? body[0] : body) as { error?: { type?: unknown; status?: unknown } } | null)?.error;
  const kind = error?.type ?? error?.status;
  return typeof kind === "string" ? kind.slice(0, 60) : undefined;
}

const TIMEOUT_MS = 12_000;
const TURNS = 4;

export interface Turn { q: string; a: string }
export interface Asked { question: string; lang: Lang; history: Turn[] }

/** Read an untrusted body, field by field. */
export function parseAsked(body: unknown): Asked | null {
  if (typeof body !== "object" || body === null) return null;
  const { question, lang, history } = body as Record<string, unknown>;
  if (typeof question !== "string" || !question.trim() || question.length > MAX_QUESTION || !isLang(lang)) return null;
  const turns = (Array.isArray(history) ? history : []).flatMap((h: unknown) => {
    const { q, a } = (typeof h === "object" && h !== null ? h : {}) as Record<string, unknown>;
    return typeof q === "string" && typeof a === "string" && q && a ? [{ q: q.slice(0, MAX_QUESTION), a: a.slice(0, 600) }] : [];
  });
  return { question: question.trim(), lang: languageOf(question, lang), history: turns.slice(-TURNS) };
}

export type Outcome = { ok: true; reply: Reply; tokens: { input: number; output: number } } | { ok: false; reason: "gateway" | "rejected" | "timeout"; status?: number; type?: string };

/** Asks again once when the checks refuse the first answer: a second try is cheap and usually passes. */
export async function answer(asked: Asked, by: Provider, send: typeof fetch = fetch): Promise<Outcome> {
  const signal = AbortSignal.timeout(TIMEOUT_MS), first = await attempt(asked, by, send, signal);
  return !first.ok && first.reason === "rejected" ? attempt(asked, by, send, signal) : first;
}

/** One question to the model. Whatever goes wrong, the page still has the rules to answer with. */
async function attempt(asked: Asked, by: Provider, send: typeof fetch, signal: AbortSignal): Promise<Outcome> {
  try {
    const res = await send(by.url, {
      method: "POST",
      signal,
      headers: { authorization: `Bearer ${by.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: by.model,
        ...by.extra,
        response_format: { type: "json_schema", json_schema: { name: "reply", schema: REPLY_SCHEMA } },
        messages: [
          { role: "system", content: systemPrompt(asked.lang) },
          ...asked.history.flatMap((t) => [{ role: "user", content: t.q }, { role: "assistant", content: JSON.stringify({ text: t.a, sources: [] }) }]),
          { role: "user", content: asked.question },
        ],
      }),
    });
    if (!res.ok) {
      const type = refusal(await res.json().catch(() => null));
      return { ok: false, reason: "gateway", status: res.status, ...(type ? { type } : {}) };
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } };
    let raw: unknown = null;
    try { raw = JSON.parse(data.choices?.[0]?.message?.content ?? "null"); } catch { /* rejected below */ }
    const checked = checkReply(raw), reply = checked && languageOf(checked.text, asked.lang) === asked.lang ? checked : null;
    return reply ? { ok: true, reply, tokens: { input: data.usage?.prompt_tokens ?? 0, output: data.usage?.completion_tokens ?? 0 } } : { ok: false, reason: "rejected" };
  } catch (e) {
    return { ok: false, reason: e instanceof Error && e.name === "TimeoutError" ? "timeout" : "gateway" };
  }
}
