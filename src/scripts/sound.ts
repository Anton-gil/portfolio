// Short interface sounds synthesised with Web Audio, so there are no audio files to download.
// Browsers only allow audio after the visitor has interacted with the page, so nothing plays before that.

let ctx: AudioContext | null = null;
let enabled = true;
let unlocked = false;
let noiseBuffer: AudioBuffer | null = null;
let lastTick = 0;

for (const type of ['pointerdown', 'keydown'] as const) {
  addEventListener(type, () => (unlocked = true), { once: true, capture: true });
}

export function setSound(on: boolean): void {
  enabled = on;
}

function audio(): AudioContext | null {
  if (!enabled || !unlocked || typeof AudioContext === 'undefined') return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(a: AudioContext, type: OscillatorType, from: number, to: number, gain: number, dur: number) {
  const now = a.currentTime;
  const osc = a.createOscillator();
  const amp = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, now);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, now + dur);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(amp).connect(a.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

/** A burst of filtered noise: the "snap" part of a click. */
function snap(a: AudioContext, freq: number, gain: number, dur: number) {
  if (!noiseBuffer) {
    noiseBuffer = a.createBuffer(1, Math.ceil(a.sampleRate * 0.1), a.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const now = a.currentTime;
  const src = a.createBufferSource();
  const filter = a.createBiquadFilter();
  const amp = a.createGain();
  src.buffer = noiseBuffer;
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 1.4;
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(filter).connect(amp).connect(a.destination);
  src.start(now);
  src.stop(now + dur + 0.02);
}

/** Hovering something you can press. */
export function tick(): void {
  const a = audio();
  if (!a || a.currentTime - lastTick < 0.045) return;
  lastTick = a.currentTime;
  snap(a, 4200, 0.07, 0.025);
}

/** Pressing it. */
export function click(): void {
  const a = audio();
  if (!a) return;
  snap(a, 2600, 0.16, 0.04);
  tone(a, 'sine', 180, 70, 0.12, 0.07);
}

/** Something opening, or the mascot jumping. */
export function pop(): void {
  const a = audio();
  if (!a) return;
  tone(a, 'triangle', 300, 720, 0.06, 0.1);
}

/** A milestone reached: two quick rising notes. */
export function chime(): void {
  const a = audio();
  if (!a) return;
  tone(a, 'square', 784, 784, 0.035, 0.09);
  setTimeout(() => tone(a, 'square', 1175, 1175, 0.035, 0.16), 95);
}

/** The mascot being petted: a soft, rising two-note coo. */
export function coo(): void {
  const a = audio();
  if (!a) return;
  tone(a, 'sine', 520, 700, 0.05, 0.09);
  setTimeout(() => tone(a, 'sine', 680, 940, 0.045, 0.12), 80);
}

/** The mascot dancing: a short rising four-note tune. */
export function jingle(): void {
  const a = audio();
  if (!a) return;
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(a, 'square', f, f, 0.03, 0.12), i * 110));
}

/** The mascot landing after a fall. */
export function thud(): void {
  const a = audio();
  if (!a) return;
  tone(a, 'sine', 120, 55, 0.09, 0.1);
  snap(a, 600, 0.05, 0.05);
}
