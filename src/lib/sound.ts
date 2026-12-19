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

/** 8-bit tone: square or triangle oscillator with a short envelope. No-op unless opted in. */
function tone(freq: number, start: number, dur: number, type: OscillatorType = "square", vol = 0.05): void {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(vol, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(start);
  o.stop(start + dur + 0.02);
}

function ready(): number | null {
  if (!isSoundEnabled() || typeof AudioContext === "undefined") return null;
  ctx ??= new AudioContext();
  return ctx.currentTime;
}

export function playStep(): void {
  const t = ready();
  if (t !== null) tone(110, t, 0.04, "triangle", 0.06);
}

export function playBlip(): void {
  const t = ready();
  if (t !== null) tone(880, t, 0.025, "square", 0.025);
}

/** Four-note rising arpeggio for opening a chest or a place. */
export function playChest(): void {
  const t = ready();
  if (t === null) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.08, 0.12, "square", 0.04));
}
