import { afterEach, expect, it, vi } from "vitest";
import { isSoundEnabled, playClick, setSoundEnabled } from "../src/lib/sound";

afterEach(() => vi.unstubAllGlobals());

const memStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

it("is off by default and never creates an AudioContext while off", () => {
  vi.stubGlobal("localStorage", memStorage());
  const Ctor = vi.fn();
  vi.stubGlobal("AudioContext", Ctor);
  expect(isSoundEnabled()).toBe(false);
  playClick();
  expect(Ctor).not.toHaveBeenCalled();
});

it("persists the opt-in", () => {
  vi.stubGlobal("localStorage", memStorage());
  setSoundEnabled(true);
  expect(isSoundEnabled()).toBe(true);
});

it("game sounds stay silent while sound is off", async () => {
  vi.stubGlobal("localStorage", memStorage());
  const Ctor = vi.fn();
  vi.stubGlobal("AudioContext", Ctor);
  const s = await import("../src/lib/sound");
  s.playSlash(); s.playCut(); s.playGem(); s.playBlip(); s.playFanfare(); s.playHit(); s.playHurt();
  expect(Ctor).not.toHaveBeenCalled();
});
