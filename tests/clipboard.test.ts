import { afterEach, expect, it, vi } from "vitest";
import { copyText } from "../src/lib/clipboard";

afterEach(() => vi.unstubAllGlobals());

it("falls back when the Clipboard API is missing", async () => {
  vi.stubGlobal("navigator", {});
  expect(await copyText("a@b.c")).toBe("fallback");
});
it("falls back when writeText rejects", async () => {
  vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.reject(new Error("denied")) } });
  expect(await copyText("a@b.c")).toBe("fallback");
});
it("reports copied on success", async () => {
  vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.resolve() } });
  expect(await copyText("a@b.c")).toBe("copied");
});
