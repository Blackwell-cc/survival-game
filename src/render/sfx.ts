import { loadSettings, onSettingsChange } from '../settings';

/**
 * Retro sound effects made in code with the Web Audio API: no sound files, nothing to license, and
 * every sound is our own. Each sound is a short recipe of beeps (oscillators) and hiss (filtered noise).
 * Swap in recorded sounds later by changing a recipe to play a buffer instead.
 */
export type SoundId =
  | 'hit'
  | 'pop'
  | 'gem'
  | 'heal'
  | 'hurt'
  | 'levelUp'
  | 'fanfare'
  | 'select'
  | 'boom'
  | 'slam'
  | 'boss'
  | 'victory'
  | 'defeat'
  | 'swing'
  | 'bash'
  | 'shout'
  | 'throw'
  | 'whoosh'
  | 'zap'
  | 'wave'
  | 'bolt'
  | 'dash'
  | 'shield'
  | 'blink'
  | 'alarm'
  | 'crit'
  | 'maxForm'
  | 'tick'
  | 'cardStop'
  | 'chestSpawn'
  | 'chest'
  | 'crate'
  | 'item'
  | 'potion'
  | 'denied';

const MUTE_KEY = 'upclass.muted';
const MASTER_VOLUME = 0.32;
/** Minimum milliseconds between two plays of the same sound, so big fights don't turn into noise. */
const MIN_GAP: Partial<Record<SoundId, number>> = {
  hit: 45,
  pop: 35,
  gem: 30,
  swing: 70,
  throw: 70,
  whoosh: 70,
  zap: 70,
  wave: 70,
  bolt: 70,
  bash: 90,
  hurt: 120,
  boom: 60,
  crit: 60,
  tick: 40,
  cardStop: 60,
  crate: 60,
  item: 60,
  denied: 200,
};

let context: AudioContext | null = null;
let output: GainNode | null = null;
let noise: AudioBuffer | null = null;
let muted = readMuted();
const lastPlayed = new Map<SoundId, number>();
let gemStreak = 0;
let lastGemAt = 0;

/** Browsers only allow sound after a tap or key press; call this from one. */
export function unlock(): void {
  const c = getContext();
  if (c && c.state === 'suspended') void c.resume();
}

export function isMuted(): boolean {
  return muted;
}

const muteListeners: (() => void)[] = [];

/** Called whenever the sound is switched on or off (the music follows the same switch). */
export function onMuteChange(listener: () => void): void {
  muteListeners.push(listener);
}

export function setMuted(value: boolean): void {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {
    // Not remembering the choice is acceptable.
  }
  for (const listener of muteListeners) listener();
}

// The settings slider changes the volume of sounds already set up, at once.
onSettingsChange((settings) => {
  if (output) output.gain.value = MASTER_VOLUME * settings.sfxVolume;
});

export function play(id: SoundId): void {
  if (muted) return;
  const c = getContext();
  if (!c || c.state !== 'running') return;
  const now = performance.now();
  const gap = MIN_GAP[id] ?? 0;
  if (now - (lastPlayed.get(id) ?? -Infinity) < gap) return;
  lastPlayed.set(id, now);
  RECIPES[id](c, now);
}

// ---------------------------------------------------------------- recipes

type Recipe = (c: AudioContext, nowMs: number) => void;

const RECIPES: Record<SoundId, Recipe> = {
  hit: (c) => {
    const p = vary();
    tone(c, { type: 'square', from: 260 * p, to: 130 * p, duration: 0.05, volume: 0.06 });
    hiss(c, { filter: 'highpass', from: 2200, duration: 0.03, volume: 0.04 });
  },
  pop: (c) => {
    const p = vary();
    tone(c, { type: 'sine', from: 540 * p, to: 170 * p, duration: 0.08, volume: 0.1 });
  },
  gem: (c, nowMs) => {
    // Quick pickups climb in pitch, which makes sweeping up a gem trail feel great.
    gemStreak = nowMs - lastGemAt < 350 ? Math.min(gemStreak + 1, 14) : 0;
    lastGemAt = nowMs;
    const base = 880 * 2 ** (gemStreak / 12);
    tone(c, { type: 'triangle', from: base, to: base * 1.5, duration: 0.06, volume: 0.08 });
  },
  heal: (c) => {
    tone(c, { type: 'sine', from: 520, to: 1040, duration: 0.18, volume: 0.12 });
    tone(c, { type: 'sine', from: 780, to: 1560, duration: 0.18, volume: 0.08, start: 0.08 });
  },
  hurt: (c) => {
    tone(c, { type: 'sawtooth', from: 210, to: 70, duration: 0.18, volume: 0.12 });
    hiss(c, { filter: 'lowpass', from: 900, duration: 0.12, volume: 0.1 });
  },
  levelUp: (c) => notes(c, [523, 659, 784, 1047], 'square', 0.07, 0.1, 0.07),
  fanfare: (c) => {
    notes(c, [392, 523, 659, 784, 1047], 'square', 0.08, 0.1, 0.07);
    tone(c, { type: 'triangle', from: 1319, to: 1319, duration: 0.45, volume: 0.1, start: 0.42 });
  },
  select: (c) => tone(c, { type: 'square', from: 660, to: 880, duration: 0.05, volume: 0.05 }),
  boom: (c) => {
    hiss(c, { filter: 'lowpass', from: 1400, to: 150, duration: 0.35, volume: 0.28 });
    tone(c, { type: 'sine', from: 130, to: 40, duration: 0.3, volume: 0.22 });
  },
  slam: (c) => {
    hiss(c, { filter: 'lowpass', from: 900, to: 80, duration: 0.6, volume: 0.4 });
    tone(c, { type: 'sine', from: 95, to: 30, duration: 0.5, volume: 0.35 });
  },
  boss: (c) => {
    tone(c, { type: 'square', from: 110, to: 82, duration: 0.9, volume: 0.1 });
    tone(c, { type: 'sawtooth', from: 55, to: 41, duration: 1.0, volume: 0.08 });
    hiss(c, { filter: 'lowpass', from: 400, to: 120, duration: 1.0, volume: 0.14 });
  },
  victory: (c) => {
    notes(c, [523, 659, 784, 1047], 'square', 0.1, 0.09, 0.09);
    notes(c, [784, 1047, 1319], 'triangle', 0.16, 0.11, 0.2, 0.42);
  },
  defeat: (c) => notes(c, [392, 330, 262, 196], 'triangle', 0.17, 0.12, 0.22),
  swing: (c) => hiss(c, { filter: 'bandpass', from: 1800 * vary(), to: 700, duration: 0.08, volume: 0.07, q: 0.8 }),
  bash: (c) => {
    hiss(c, { filter: 'lowpass', from: 1500, to: 300, duration: 0.1, volume: 0.14 });
    tone(c, { type: 'square', from: 150, to: 80, duration: 0.08, volume: 0.07 });
  },
  shout: (c) => {
    tone(c, { type: 'sawtooth', from: 220, to: 330, duration: 0.25, volume: 0.07 });
    tone(c, { type: 'square', from: 165, to: 247, duration: 0.25, volume: 0.05 });
  },
  throw: (c) => {
    hiss(c, { filter: 'highpass', from: 3000, duration: 0.04, volume: 0.05 });
    tone(c, { type: 'triangle', from: 600 * vary(), to: 900, duration: 0.04, volume: 0.04 });
  },
  whoosh: (c) => hiss(c, { filter: 'bandpass', from: 600, to: 1600, duration: 0.18, volume: 0.1, q: 1.2 }),
  zap: (c) => {
    hiss(c, { filter: 'highpass', from: 2500, duration: 0.12, volume: 0.1 });
    tone(c, { type: 'square', from: 1400, to: 300, duration: 0.1, volume: 0.05 });
  },
  wave: (c) => {
    hiss(c, { filter: 'bandpass', from: 2500, to: 900, duration: 0.15, volume: 0.08 });
    tone(c, { type: 'sine', from: 900, to: 500, duration: 0.12, volume: 0.04 });
  },
  bolt: (c) => tone(c, { type: 'triangle', from: 1100 * vary(), to: 700, duration: 0.06, volume: 0.04 }),
  dash: (c) => {
    hiss(c, { filter: 'bandpass', from: 400, to: 1200, duration: 0.22, volume: 0.14, q: 0.9 });
    tone(c, { type: 'square', from: 120, to: 200, duration: 0.15, volume: 0.05 });
  },
  shield: (c) => {
    tone(c, { type: 'sine', from: 440, to: 880, duration: 0.3, volume: 0.09 });
    tone(c, { type: 'triangle', from: 660, to: 1320, duration: 0.3, volume: 0.05, start: 0.05 });
  },
  alarm: (c) => notes(c, [440, 330, 440, 330], 'square', 0.09, 0.08, 0.08),
  /** A sharp "tink" on top of the hit sound when a critical lands. */
  crit: (c) => {
    tone(c, { type: 'square', from: 1300 * vary(), to: 1900, duration: 0.05, volume: 0.05 });
    hiss(c, { filter: 'highpass', from: 3500, duration: 0.06, volume: 0.06 });
  },
  /** A skill reached its top level. */
  maxForm: (c) => {
    notes(c, [784, 988, 1175, 1568], 'triangle', 0.06, 0.12, 0.12);
    tone(c, { type: 'square', from: 1568, to: 2093, duration: 0.5, volume: 0.05, start: 0.24 });
    hiss(c, { filter: 'highpass', from: 4000, duration: 0.5, volume: 0.05, start: 0.2 });
  },
  /** A level-up card rolls past one face. */
  tick: (c) => tone(c, { type: 'square', from: 1700 * vary(), to: 1300, duration: 0.025, volume: 0.035 }),
  /** A level-up card lands. */
  cardStop: (c) => {
    tone(c, { type: 'sine', from: 330, to: 660, duration: 0.1, volume: 0.1 });
    tone(c, { type: 'triangle', from: 990 * vary(), to: 990, duration: 0.14, volume: 0.05, start: 0.03 });
    hiss(c, { filter: 'lowpass', from: 1400, to: 300, duration: 0.06, volume: 0.06 });
  },
  /** A wooden chest appeared somewhere: a bright little chime. */
  chestSpawn: (c) => notes(c, [1047, 1319, 1568], 'triangle', 0.07, 0.08, 0.1),
  /** A chest opens: a wooden thunk, then a rising sparkle. */
  chest: (c) => {
    tone(c, { type: 'square', from: 180, to: 120, duration: 0.07, volume: 0.08 });
    notes(c, [784, 988, 1175, 1568], 'triangle', 0.05, 0.08, 0.1, 0.06);
    hiss(c, { filter: 'highpass', from: 4000, duration: 0.35, volume: 0.04, start: 0.1 });
  },
  /** A crate or barrel breaks: a dry wooden crack. */
  crate: (c) => {
    hiss(c, { filter: 'bandpass', from: 1200 * vary(), to: 500, duration: 0.12, volume: 0.16, q: 1.5 });
    tone(c, { type: 'square', from: 220 * vary(), to: 90, duration: 0.07, volume: 0.06 });
  },
  /** A special item reaches the hero. */
  item: (c) => {
    tone(c, { type: 'triangle', from: 988, to: 1319, duration: 0.08, volume: 0.08 });
    tone(c, { type: 'triangle', from: 1319, to: 1760, duration: 0.1, volume: 0.07, start: 0.07 });
  },
  /** Drinking a potion: a gulp and a soft rising shimmer. */
  potion: (c) => {
    tone(c, { type: 'sine', from: 300, to: 180, duration: 0.08, volume: 0.1 });
    tone(c, { type: 'sine', from: 520, to: 1040, duration: 0.25, volume: 0.1, start: 0.08 });
    tone(c, { type: 'sine', from: 780, to: 1560, duration: 0.25, volume: 0.06, start: 0.14 });
  },
  /** A press that can't work right now (no potion, still cooling down). */
  denied: (c) => tone(c, { type: 'square', from: 180, to: 150, duration: 0.08, volume: 0.05 }),
  blink: (c) => {
    tone(c, { type: 'sine', from: 1600, to: 400, duration: 0.12, volume: 0.07 });
    hiss(c, { filter: 'highpass', from: 4000, duration: 0.1, volume: 0.05 });
  },
};

// ---------------------------------------------------------------- building blocks

function getContext(): AudioContext | null {
  if (context) return context;
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    output = context.createGain();
    output.gain.value = MASTER_VOLUME * loadSettings().sfxVolume;
    // A compressor keeps many overlapping sounds from clipping.
    const compressor = context.createDynamicsCompressor();
    output.connect(compressor);
    compressor.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  } catch {
    context = null;
  }
  return context;
}

interface ToneOptions {
  type: OscillatorType;
  from: number;
  to: number;
  duration: number;
  volume: number;
  start?: number;
}

function tone(c: AudioContext, o: ToneOptions): void {
  if (!output) return;
  const t0 = c.currentTime + (o.start ?? 0);
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.from, t0);
  if (o.to !== o.from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + o.duration);
  envelope(gain, t0, o.duration, o.volume);
  osc.connect(gain).connect(output);
  osc.start(t0);
  osc.stop(t0 + o.duration + 0.02);
}

interface HissOptions {
  filter: BiquadFilterType;
  from: number;
  to?: number;
  duration: number;
  volume: number;
  q?: number;
  start?: number;
}

function hiss(c: AudioContext, o: HissOptions): void {
  if (!output || !noise) return;
  const t0 = c.currentTime + (o.start ?? 0);
  const source = c.createBufferSource();
  source.buffer = noise;
  const filter = c.createBiquadFilter();
  filter.type = o.filter;
  filter.frequency.setValueAtTime(o.from, t0);
  if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, t0 + o.duration);
  filter.Q.value = o.q ?? 1;
  const gain = c.createGain();
  envelope(gain, t0, o.duration, o.volume);
  source.connect(filter).connect(gain).connect(output);
  source.start(t0, Math.random() * 0.5);
  source.stop(t0 + o.duration + 0.02);
}

function notes(c: AudioContext, freqs: number[], type: OscillatorType, step: number, volume: number, length: number, start = 0): void {
  freqs.forEach((f, i) => tone(c, { type, from: f, to: f, duration: length, volume, start: start + i * step }));
}

function envelope(gain: GainNode, t0: number, duration: number, volume: number): void {
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
}

/** Small random pitch change so repeated sounds don't feel robotic. */
function vary(): number {
  return 0.92 + Math.random() * 0.16;
}

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}
