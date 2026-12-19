import { describe, expect, it, vi } from "vitest";
import { applyTheme, resolveTheme } from "../src/lib/theme";

describe("resolveTheme", () => {
  it("defaults to day, whatever the system preference", () => {
    expect(resolveTheme(null, true)).toBe("day");
    expect(resolveTheme(null, false)).toBe("day");
  });
  it("keeps a valid stored theme", () => expect(resolveTheme("night", false)).toBe("night"));
  it("ignores an invalid or retired stored theme", () => {
    expect(resolveTheme("xyz", true)).toBe("day");
    expect(resolveTheme("crt", true)).toBe("day");
  });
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
    expect(() => applyTheme("night", doc as unknown as Document)).not.toThrow();
    expect(doc.documentElement.dataset["theme"]).toBe("night");
  });
  it("switches synchronously even when view transitions exist (a live canvas stalls the snapshot)", () => {
    const doc = fakeDoc(true);
    applyTheme("day", doc as unknown as Document);
    expect(doc.startViewTransition).not.toHaveBeenCalled();
    expect(doc.documentElement.dataset["theme"]).toBe("day");
  });
});
