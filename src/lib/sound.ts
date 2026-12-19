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

/** Filtered noise burst; `from`→`to` sweeps the band for a swish or a crunch. */
function noise(start: number, dur: number, from: number, to: number, vol: number, q = 1.2): void {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = q;
  bp.frequency.setValueAtTime(from, start);
  bp.frequency.exponentialRampToValueAtTime(to, start + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(bp).connect(g).connect(ctx.destination);
  src.start(start);
}

/** Sword swing: a rising airy swish. */
export function playSlash(): void {
  const t = ready();
  if (t !== null) noise(t, 0.14, 900, 4200, 0.16, 1.4);
}

/** Bush cut: low leafy crunch plus a short tick. */
export function playCut(): void {
  const t = ready();
  if (t === null) return;
  noise(t, 0.12, 1800, 500, 0.2, 0.9);
  tone(196, t, 0.05, "square", 0.03);
}

/** Gem pickup: two bright quick notes, up a fifth. */
export function playGem(): void {
  const t = ready();
  if (t === null) return;
  tone(1567.98, t, 0.05, "square", 0.035);
  tone(2349.32, t + 0.05, 0.11, "square", 0.035);
}

/** Sword hits a monster: a short bright knock. */
export function playHit(): void {
  const t = ready();
  if (t === null) return;
  tone(660, t, 0.05, "square", 0.05);
  noise(t, 0.06, 3000, 1500, 0.12, 1.5);
}

/** Hero takes damage: a quick falling buzz. */
export function playHurt(): void {
  const t = ready();
  if (t === null) return;
  tone(330, t, 0.06, "square", 0.05);
  tone(220, t + 0.06, 0.1, "square", 0.05);
}

/** Chest fanfare: a climbing figure that lands on a held chord. */
export function playFanfare(): void {
  const t = ready();
  if (t === null) return;
  const climb = [392, 523.25, 587.33, 659.25, 783.99];
  climb.forEach((f, i) => tone(f, t + i * 0.09, 0.1, "square", 0.04));
  const land = t + climb.length * 0.09;
  for (const f of [1046.5, 783.99, 659.25]) tone(f, land, 0.7, "square", 0.028);
  tone(261.63, land, 0.7, "triangle", 0.07);
}

/** Four-note rising arpeggio for opening a chest or a place. */
export function playChest(): void {
  const t = ready();
  if (t === null) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.08, 0.12, "square", 0.04));
}
