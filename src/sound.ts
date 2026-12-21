/**
 * Tiny Web Audio sound engine — no audio files, no network.
 *
 * Sounds are synthesized on the fly (a few oscillators and gain envelopes),
 * so the whole module adds no download weight. The browser only allows audio
 * after the user's first interaction, which every sound here follows.
 * Preference lives in localStorage under "origen-sound"; on by default, with
 * a toggle in Settings.
 */

const STORAGE_KEY = "origen-sound";

let context: AudioContext | null = null;
let enabled: boolean | null = null;

function preference(): boolean {
  if (enabled !== null) return enabled;
  try {
    enabled = localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    enabled = true;
  }
  return enabled;
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    /* Storage is optional; the in-page preference still applies. */
  }
}

export function soundEnabled(): boolean {
  return preference();
}

function audio(): AudioContext | null {
  if (!preference()) return null;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    return context.state === "running" ? context : null;
  } catch {
    return null;
  }
}

interface Tone {
  type: OscillatorType;
  from: number;
  to?: number;
  /** Seconds. */
  duration: number;
  /** Peak volume 0–1; kept low for subtlety. */
  gain: number;
  /** Seconds of silence before the tone begins. */
  delay?: number;
}

function play(tones: Tone[]): void {
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const tone of tones) {
    const osc = ctx.createOscillator();
    const envelope = ctx.createGain();
    const start = now + (tone.delay ?? 0);
    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.from, start);
    if (tone.to !== undefined)
      osc.frequency.exponentialRampToValueAtTime(tone.to, start + tone.duration);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(tone.gain, start + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + tone.duration);
    osc.connect(envelope).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + tone.duration + 0.02);
  }
}

/** Soft short tick for taps — a quick filtered blip, like a quiet keyboard. */
export function playClick(): void {
  play([{ type: "triangle", from: 2400, to: 900, duration: 0.05, gain: 0.045 }]);
}

/** Gentle two-note pop for a completed action, like an iOS confirmation. */
export function playPop(): void {
  play([
    { type: "sine", from: 520, to: 760, duration: 0.09, gain: 0.06 },
    { type: "sine", from: 780, to: 1180, duration: 0.11, gain: 0.05, delay: 0.07 },
  ]);
}
