import { describe, expect, it } from "vitest";
import { keyToAction } from "../../src/lib/world/input";

describe("keyToAction", () => {
  it.each([["w", "up"], ["W", "up"], ["ArrowUp", "up"], ["a", "left"], ["ArrowLeft", "left"], ["s", "down"], ["ArrowDown", "down"], ["d", "right"], ["ArrowRight", "right"], [" ", "interact"], ["Enter", "interact"], ["x", "attack"], ["X", "attack"], ["j", "attack"]])("%s -> %s", (k, a) => {
    expect(keyToAction(k)).toBe(a);
  });
  it("ignores other keys, including Tab and Escape", () => {
    expect(keyToAction("Tab")).toBeNull();
    expect(keyToAction("Escape")).toBeNull();
    expect(keyToAction("q")).toBeNull();
  });
});
