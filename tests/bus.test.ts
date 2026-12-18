import { expect, it, vi } from "vitest";
import { emit, on } from "../src/lib/bus";

it("delivers typed payloads and unsubscribes", () => {
  const fn = vi.fn();
  const off = on("guardrail", fn);
  emit("guardrail", "b");
  off();
  emit("guardrail", "c");
  expect(fn).toHaveBeenCalledExactlyOnceWith("b");
});
