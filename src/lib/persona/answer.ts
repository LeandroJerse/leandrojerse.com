import { MAX_QUESTION } from "../knowledge/limits";
import { isLang, type Lang } from "../../i18n";
import { checkReply, type Reply } from "./check";
import { languageOf } from "./language";
import { REPLY_SCHEMA, systemPrompt } from "./prompt";

export const MODEL = "anthropic/claude-haiku-5.5";
const GATEWAY = "https://ai-gateway.vercel.sh/v1/chat/completions";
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
export async function answer(asked: Asked, token: string, send: typeof fetch = fetch): Promise<Outcome> {
  const signal = AbortSignal.timeout(TIMEOUT_MS), first = await attempt(asked, token, send, signal);
  return !first.ok && first.reason === "rejected" ? attempt(asked, token, send, signal) : first;
}

/** One question to the model through Vercel's AI Gateway. Whatever goes wrong, the page still has the rules to answer with. */
async function attempt(asked: Asked, token: string, send: typeof fetch, signal: AbortSignal): Promise<Outcome> {
  try {
    const res = await send(GATEWAY, {
      method: "POST",
      signal,
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 500,
        reasoning: { enabled: false },
        providerOptions: { gateway: { caching: "auto" } },
        response_format: { type: "json_schema", json_schema: { name: "reply", schema: REPLY_SCHEMA } },
        messages: [
          { role: "system", content: systemPrompt(asked.lang) },
          ...asked.history.flatMap((t) => [{ role: "user", content: t.q }, { role: "assistant", content: JSON.stringify({ text: t.a, sources: [] }) }]),
          { role: "user", content: asked.question },
        ],
      }),
    });
    if (!res.ok) {
      // the kind of refusal (credit, model, sign-in), never its message
      const type = await res.json().then((b: { error?: { type?: unknown } }) => b.error?.type, () => undefined);
      return { ok: false, reason: "gateway", status: res.status, ...(typeof type === "string" ? { type: type.slice(0, 60) } : {}) };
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
