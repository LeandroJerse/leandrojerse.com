import { describe, expect, it, vi } from "vitest";
import { applyTheme, resolveTheme } from "../src/lib/theme";

describe("resolveTheme", () => {
  it("falls back to system preference", () => {
    expect(resolveTheme(null, true)).toBe("lab");
    expect(resolveTheme(null, false)).toBe("editorial");
  });
  it("keeps a valid stored theme", () => expect(resolveTheme("crt", false)).toBe("crt"));
  it("ignores an invalid stored theme", () => expect(resolveTheme("xyz", true)).toBe("lab"));
});

describe("applyTheme", () => {
  const fakeDoc = (withVT: boolean) => {
    const root = { dataset: {} as Record<string, string> };
    const doc: { documentElement: typeof root; startViewTransition?: (cb: () => void) => unknown } = { documentElement: root };
    if (withVT) doc.startViewTransition = vi.fn((cb: () => void) => { cb(); return {}; });
    return doc;
  };
  it("sets data-theme without startViewTransition", () => {
    const doc = fakeDoc(false);
    expect(() => applyTheme("crt", doc as unknown as Document)).not.toThrow();
    expect(doc.documentElement.dataset["theme"]).toBe("crt");
  });
  it("uses startViewTransition when available", () => {
    const doc = fakeDoc(true);
    applyTheme("editorial", doc as unknown as Document);
    expect(doc.startViewTransition).toHaveBeenCalledOnce();
    expect(doc.documentElement.dataset["theme"]).toBe("editorial");
  });
});
