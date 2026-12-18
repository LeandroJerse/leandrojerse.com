const KEY = "sound";
let ctx: AudioContext | null = null;

export function isSoundEnabled(): boolean {
  try { return globalThis.localStorage?.getItem(KEY) === "on"; } catch { return false; }
}

export function setSoundEnabled(on: boolean): void {
  try { globalThis.localStorage?.setItem(KEY, on ? "on" : "off"); } catch { /* storage blocked */ }
}

/** Short filtered mechanical click, synthesized. No-op unless the visitor opted in. */
export function playClick(pitch = 1): void {
  if (!isSoundEnabled() || typeof AudioContext === "undefined") return;
  ctx ??= new AudioContext();
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.025);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 4;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2400 * pitch;
  bp.Q.value = 3;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.18, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
  src.connect(bp).connect(gain).connect(ctx.destination);
  src.start(t);
}
