import { describe, expect, it } from "vitest";
import { sampleWave, wavePath } from "../src/lib/scope";

const base = { freq: 3, amp: 0.8, noise: 0, phase: 0, samples: 120 };

describe("sampleWave", () => {
  it("returns the requested number of samples", () => expect(sampleWave(base)).toHaveLength(120));
  it("stays inside [-1, 1] even with max amp and noise", () => {
    for (const y of sampleWave({ ...base, amp: 1, noise: 1 })) expect(Math.abs(y)).toBeLessThanOrEqual(1);
  });
  it("is a clean sine when calibrated (noise 0)", () => {
    const ys = sampleWave({ ...base, freq: 1, amp: 1, samples: 5 });
    expect(ys.map((y) => Math.round(y * 1000) / 1000 + 0)).toEqual([0, 1, 0, -1, 0]);
  });
  it("is deterministic for the same inputs", () => {
    expect(sampleWave({ ...base, noise: 0.5 })).toEqual(sampleWave({ ...base, noise: 0.5 }));
  });
});

it("wavePath maps samples into the viewBox", () => {
  const d = wavePath([0, 1, -1], 200, 100);
  expect(d).toBe("M0 50 L100 4 L200 96");
});
