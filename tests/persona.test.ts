import { describe, expect, it, vi } from "vitest";
import { answer, parseAsked, provider, refusal } from "../src/lib/persona/answer";
import { checkReply } from "../src/lib/persona/check";
import { languageOf } from "../src/lib/persona/language";
import { introduction } from "../src/lib/persona/introduction";
import { createLimit, sameSite } from "../src/lib/persona/limit";
import { isHint } from "../src/lib/knowledge/hints";
import { records, systemPrompt } from "../src/lib/persona/prompt";

const reply = (text: string, sources: unknown = []) => checkReply({ text, sources });

describe("what the model says is checked by code", () => {
  it("keeps numbers of the records in any notation", () => {
    for (const s of ["Reduzi de US$ 9.000 para US$ 900.", "From US$9,000 to US$900, a 90% drop.", "F1 de 0,7248.", "F1 of 0.7248", "4.602 atendimentos em dez/2026.", "4,602 conversations."]) expect(reply(s), s).not.toBeNull();
  });
  it("throws away numbers, links and e-mails that are not there", () => {
    for (const s of ["Tenho 15 anos de experiência.", "Economizei US$ 12.000.", "Veja https://exemplo.com/eu", "Escreva para outro@gmail.com", "Meu site é leandro-fake.dev"]) expect(reply(s), s).toBeNull();
  });
  it("accepts the real contacts and technology names with dots", () => {
    for (const s of ["Escreva para leandrojerse@gmail.com.", "Meu GitHub: https://github.com/LeandroJerse.", "Uso Next.js e React."]) expect(reply(s), s).not.toBeNull();
  });
  it("only real records may be cited, three at most, and ids never show in the text", () => {
    expect(reply("Uso Python [ev.site].", ["ev.site", "ev.fake", "ev.site", 3])).toEqual({ text: "Uso Python.", sources: ["ev.site"] });
  });
  it("refuses anything out of shape", () => { for (const v of [null, "x", {}, { text: "a" }, { text: "", sources: [] }, { text: "a".repeat(2000), sources: [] }]) expect(checkReply(v)).toBeNull(); });
});

describe("the request", () => {
  it("reads only well-formed questions and trims the history", () => {
    expect(parseAsked({ question: "oi", lang: "xx" })).toBeNull();
    expect(parseAsked({ question: "a".repeat(301), lang: "pt" })).toBeNull();
    const h = Array.from({ length: 9 }, (_, i) => ({ q: `q${i}`, a: "a" }));
    expect(parseAsked({ question: " oi ", lang: "pt", history: [...h, { q: 1 }] })).toEqual({ question: "oi", lang: "pt", history: h.slice(-4) });
  });
  const by = provider({}, "t")!;
  const asked = { question: "oi", lang: "pt" as const, history: [] };
  const fake = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  it("returns the checked answer, and a reason when there is none", async () => {
    const say = (o: unknown) => ({ choices: [{ message: { content: JSON.stringify(o) } }], usage: { prompt_tokens: 10, completion_tokens: 5 } });
    expect(await answer(asked, by, fake(say({ text: "Olá!", sources: [] })))).toEqual({ ok: true, reply: { text: "Olá!", sources: [] }, tokens: { input: 10, output: 5 } });
    expect(await answer(asked, by, fake(say({ text: "Tenho 40 anos.", sources: [] })))).toEqual({ ok: false, reason: "rejected" });
    expect(await answer(asked, by, fake({ error: { type: "insufficient_funds", message: "secret" } }, 402))).toEqual({ ok: false, reason: "gateway", status: 402, type: "insufficient_funds" });
  });
});

it("the prompt carries every record and stays small enough to be cheap", () => {
  expect(systemPrompt("en")).toContain(records("en"));
  expect(systemPrompt("pt").length).toBeLessThan(20_000);
});
it("the question's language is decided by code, whatever the page's language", () => {
  const Q = { pt: ["Você sabe Kubernetes?", "Quem é você?", "Qual o seu melhor projeto?", "Me conta sobre a StylAI"], en: ["What do you do?", "Do you know Kubernetes?", "Tell me about StylAI"], es: ["¿Qué haces?", "¿Eres una persona real?", "Cual es tu mejor proyecto"] } as const;
  for (const [lang, list] of Object.entries(Q)) for (const q of list) for (const page of ["pt", "en", "es"] as const) expect(languageOf(q, page), q).toBe(lang);
  expect(languageOf("RAG?", "es")).toBe("es");
});
it("the brake counts by visitor and lets go after the window", () => {
  const ok = createLimit(2, 100);
  expect([ok("a", 0), ok("a", 1), ok("a", 2), ok("b", 3), ok("a", 101)]).toEqual([true, true, false, true, true]);
});
it("Google answers when its key is set, the Gateway otherwise, and nobody without either", () => {
  expect(provider({ GEMINI_API_KEY: " k " }, "oidc")).toMatchObject({ token: "k", model: "gemini-3.5-flash-lite" });
  expect(provider({ GEMINI_API_KEY: "k", GEMINI_MODEL: "gemini-2.5-flash-lite" }, null)?.model).toBe("gemini-2.5-flash-lite");
  expect(provider({}, "oidc")).toMatchObject({ token: "oidc", model: "anthropic/claude-haiku-5.5" });
  expect(provider({}, null)).toBeNull();
});
it("names the kind of refusal of either provider, never its message", () => {
  expect(refusal([{ error: { code: 429, status: "RESOURCE_EXHAUSTED", message: "secret" } }])).toBe("RESOURCE_EXHAUSTED");
  expect(refusal({ error: { type: "customer_verification_required" } })).toBe("customer_verification_required");
  expect(refusal(null)).toBeUndefined();
});
it("only this site's pages may ask", () => {
  const ok = (h: Record<string, string>) => sameSite(new Headers(h));
  expect([ok({ "sec-fetch-site": "same-origin" }), ok({ origin: "https://leandrojerse.com", host: "leandrojerse.com" })]).toEqual([true, true]);
  expect([ok({}), ok({ "sec-fetch-site": "cross-site" }), ok({ origin: "https://x.com", host: "leandrojerse.com" }), ok({ origin: "null", host: "leandrojerse.com" })]).toEqual([false, false, false, false]);
});
it("only suggested questions have reusable answers", () => {
  expect([isHint("Quem é Leandro?", "pt"), isHint("Quem é Leandro?", "en"), isHint("oi", "pt")]).toEqual([true, false, false]);
});

describe("who is this", () => {
  const cases = { pt: ["Quem é você?", "quem é vc", "Quem é Leandro?", "Me conta um pouco sobre você", "Você é uma IA?", "Você é o Leandro?"], en: ["Who are you?", "Who is Leandro?", "Tell me about yourself", "Are you a real person?"], es: ["¿Quién eres?", "¿Quién es Leandro?", "¿Eres una persona real?"] } as const;
  it("is always answered with the same text, which passes the same check as the model", () => {
    for (const lang of ["pt", "en", "es"] as const) for (const q of cases[lang]) {
      const r = introduction(q, parseAsked({ question: q, lang })!.lang);
      expect(r, q).not.toBeNull();
      expect(checkReply(r), q).toEqual(r);
      expect(languageOf(r!.text, lang), q).toBe(lang);
    }
  });
  it("leaves every other question to the model", () => {
    for (const q of ["Quem é você no projeto Gaiapus?", "Quem é seu chefe?", "Quais são os projetos?", "Você é bom em Python?"]) expect(introduction(q, "pt"), q).toBeNull();
  });
});

it("the records say the degree is finished", () => {
  for (const [lang, status] of [["pt", "concluída em dez/2026"], ["en", "completed Dec 2026"], ["es", "finalizada en dic 2026"]] as const) expect(records(lang)).toMatch(new RegExp(`ev\\.profile[^\\n]*${status}`));
});
