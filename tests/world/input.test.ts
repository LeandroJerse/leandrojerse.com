import { describe, expect, it } from "vitest";
import { keyToAction } from "../../src/lib/world/input";

describe("keyToAction", () => {
  it.each([["w", "up"], ["W", "up"], ["ArrowUp", "up"], ["a", "left"], ["ArrowLeft", "left"], ["s", "down"], ["ArrowDown", "down"], ["d", "right"], ["ArrowRight", "right"], [" ", "interact"], ["Enter", "interact"], ["x", "attack"], ["X", "attack"], ["j", "attack"]])("%s -> %s", (k, a) => {
    expect(keyToAction(k)).toBe(a);
  });
  it("leaves browser shortcuts alone", () => {
    expect(keyToAction("d", { ctrlKey: true })).toBeNull();
    expect(keyToAction("a", { metaKey: true })).toBeNull();
    expect(keyToAction("ArrowLeft", { altKey: true })).toBeNull();
  });
  it("ignores other keys, including Tab and Escape", () => {
    expect(keyToAction("Tab")).toBeNull();
    expect(keyToAction("Escape")).toBeNull();
    expect(keyToAction("q")).toBeNull();
  });
});
