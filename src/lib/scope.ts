export interface WaveParams { freq: number; amp: number; noise: number; phase: number; samples: number }

/** Deterministic pseudo-noise in [-1, 1] (no Math.random, so SSR and tests are stable). */
function hashNoise(i: number, phase: number): number {
  const x = Math.sin(i * 12.9898 + Math.floor(phase * 8) * 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

/** Oscilloscope samples in [-1, 1]: sine of `freq` cycles across the screen plus scaled noise. */
export function sampleWave({ freq, amp, noise, phase, samples }: WaveParams): number[] {
  const out: number[] = [];
  for (let i = 0; i < samples; i++) {
    const t = samples === 1 ? 0 : i / (samples - 1);
    const y = amp * Math.sin(2 * Math.PI * freq * t + phase) + noise * 0.35 * hashNoise(i, phase);
    out.push(Math.max(-1, Math.min(1, y)));
  }
  return out;
}

const PAD = 4;
const fmt = (n: number) => String(Math.round(n * 10) / 10);

/** SVG path for samples inside a width×height viewBox with 4px vertical padding. */
export function wavePath(ys: number[], width: number, height: number): string {
  const mid = height / 2;
  const half = mid - PAD;
  return ys
    .map((y, i) => `${i ? "L" : "M"}${fmt((i / Math.max(1, ys.length - 1)) * width)} ${fmt(mid - y * half)}`)
    .join(" ");
}
