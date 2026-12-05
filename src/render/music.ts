/**
 * Original, code-only chiptunes (4/4; no sampled or borrowed music).
 * title: D major, 96 BPM, 16 bars / 40 s. A (8) -> answering B (8).
 * field: G major, 126 BPM, 40 bars / 76.19 s. A -> B -> A' -> B' -> airy return,
 *        eight bars each. Rests, alternate bass/arp voicings and small drum fills
 *        leave room for SFX and keep a long play session from feeling static.
 * boss: E minor (B7 uses harmonic-minor D#), 144 BPM, 24 bars / 40 s.
 *       Insistent A (8) -> rising B (8) -> turnaround C (8).
 *
 * Editing: each SCORE row is [chord, melody]. Tokens are NOTE:eighth-notes;
 * '-' is a rest, '#'/'b' are accidentals. Every row must total 8 eighths.
 * Change the rows, CHORDS voicings, section order or BPM below to compose.
 * Bass, quiet offbeat arpeggios and noise drums are arranged in scheduleStep.
 * Integration: playMusic on scene changes, duckMusic on pause/level-up,
 * syncMusicMute after sfx.setMuted. This module also checks mute every tick.
 */
import { isMuted, onMuteChange } from './sfx';

export type TrackId = 'title' | 'field' | 'boss';

type Row = readonly [chord: keyof typeof CHORDS, melody: string];
interface Note { pitch: string; steps: number }
interface Bar { chord: keyof typeof CHORDS; notes: Map<number, Note> }
interface Score { bpm: number; bars: Bar[] }

// [bass root, bass fifth, three-note arpeggio]. No simultaneous chord stacks.
const CHORDS = {
  D: ['D2', 'A2', 'F#4', 'A4', 'D5'], Bm: ['B1', 'F#2', 'D4', 'F#4', 'B4'],
  G: ['G2', 'D3', 'B3', 'D4', 'G4'], A: ['A2', 'E3', 'C#4', 'E4', 'A4'],
  Em: ['E2', 'B2', 'G4', 'B4', 'E5'], C: ['C2', 'G2', 'E4', 'G4', 'C5'],
  Am: ['A1', 'E2', 'C4', 'E4', 'A4'], B7: ['B1', 'F#2', 'D#4', 'A4', 'B4'],
} as const;

const TITLE_A: Row[] = [
  ['D', 'F#4:2 A4:1 E4:1 F#4:2 D4:2'],
  ['Bm', 'F#4:1 B4:2 A4:1 F#4:2 -:2'],
  ['G', 'G4:2 D5:1 B4:1 A4:2 G4:2'],
  ['A', 'E4:1 F#4:1 A4:3 -:1 E4:2'],
  ['D', 'F#4:1 A4:1 D5:2 E5:1 D5:1 A4:2'],
  ['Bm', 'B4:3 F#4:1 A4:2 F#4:2'],
  ['G', 'G4:1 B4:1 A4:2 G4:2 E4:2'],
  ['A', 'F#4:1 E4:1 C#4:2 E4:2 -:2'],
];
const TITLE_B: Row[] = [
  ['G', 'B4:2 A4:1 G4:1 D5:2 B4:2'],
  ['D', 'A4:1 F#4:1 E4:2 D4:3 -:1'],
  ['Em', 'G4:2 B4:1 D5:1 E5:2 B4:2'],
  ['A', 'C#5:3 B4:1 A4:2 -:2'],
  ['Bm', 'D5:2 F#5:1 E5:1 D5:2 B4:2'],
  ['G', 'B4:1 A4:1 G4:2 D5:1 B4:1 G4:2'],
  ['A', 'A4:2 E4:1 F#4:1 E4:2 C#4:2'],
  ['D', 'D4:2 F#4:1 A4:1 D5:2 -:2'],
];
const FIELD_A: Row[] = [
  ['G', 'B4:1 -:1 D5:1 A4:1 B4:2 G4:1 -:1'],
  ['D', 'A4:1 F#4:1 A4:2 D5:1 -:1 A4:2'],
  ['Em', 'B4:1 G4:1 E5:2 D5:1 B4:1 -:2'],
  ['C', 'G4:2 E4:1 G4:1 C5:1 B4:1 G4:2'],
  ['G', 'D5:1 B4:1 A4:1 -:1 G4:2 B4:1 D5:1'],
  ['Am', 'C5:1 A4:1 E5:2 C5:1 -:1 A4:2'],
  ['C', 'G4:1 C5:1 B4:2 G4:1 E4:1 G4:2'],
  ['D', 'F#4:1 A4:1 D5:1 E5:1 D5:2 -:2'],
];
const FIELD_B: Row[] = [
  ['C', 'E5:2 D5:1 G4:1 C5:1 -:1 E5:2'],
  ['G', 'D5:1 B4:1 G4:2 A4:1 B4:1 D5:2'],
  ['Am', 'E5:1 C5:1 A4:1 B4:1 C5:2 -:2'],
  ['D', 'A4:1 D5:2 F#5:1 E5:2 D5:2'],
  ['Bm', 'F#5:1 D5:1 B4:2 D5:1 E5:1 F#5:2'],
  ['Em', 'E5:2 B4:1 G4:1 B4:2 -:2'],
  ['C', 'C5:1 E5:1 D5:2 B4:1 G4:1 E4:2'],
  ['D', 'F#4:1 A4:1 E5:2 D5:2 -:2'],
];
const FIELD_A2: Row[] = [
  ['G', 'B4:1 D5:1 -:1 B4:1 A4:1 G4:1 D5:2'],
  ['D', 'F#4:1 A4:1 D5:2 A4:1 F#4:1 -:2'],
  ['Em', 'G4:1 B4:1 E5:1 D5:1 B4:2 G4:2'],
  ['C', 'E4:1 G4:2 C5:1 E5:2 D5:2'],
  ['G', 'D5:2 B4:1 A4:1 G4:1 -:1 B4:2'],
  ['Am', 'A4:1 C5:1 E5:1 G5:1 E5:2 C5:2'],
  ['C', 'E5:1 D5:1 C5:2 G4:1 E4:1 -:2'],
  ['D', 'A4:1 F#4:1 E4:1 A4:1 D5:2 -:2'],
];
const FIELD_B2: Row[] = [
  ['C', 'E5:1 G5:1 E5:2 D5:1 C5:1 -:2'],
  ['G', 'D5:1 B4:1 A4:2 B4:1 D5:1 G5:2'],
  ['Am', 'E5:2 C5:1 B4:1 A4:1 C5:1 E5:2'],
  ['D', 'F#5:1 E5:1 D5:2 A4:2 -:2'],
  ['Bm', 'B4:1 D5:1 F#5:2 E5:1 D5:1 B4:2'],
  ['Em', 'G4:1 B4:1 E5:2 D5:1 B4:1 -:2'],
  ['C', 'G4:1 C5:1 E5:1 D5:1 C5:2 G4:2'],
  ['D', 'A4:2 F#4:1 A4:1 E5:1 D5:1 -:2'],
];
const FIELD_RETURN: Row[] = [
  ['Em', 'B4:2 -:2 G4:2 E4:2'], ['C', 'G4:3 E4:1 -:2 G4:2'],
  ['G', 'B4:2 A4:2 G4:2 -:2'], ['D', 'F#4:2 A4:2 D5:2 -:2'],
  ['C', 'E5:2 D5:1 C5:1 G4:2 -:2'], ['Am', 'A4:2 C5:1 E5:1 C5:2 A4:2'],
  ['D', 'F#4:1 A4:1 D5:2 E5:1 D5:1 A4:2'], ['D', 'F#4:2 E4:1 F#4:1 A4:2 -:2'],
];
const BOSS_A: Row[] = [
  ['Em', 'E4:1 B4:1 G4:1 E4:1 F#4:1 G4:1 B4:2'],
  ['Em', 'E5:2 B4:1 G4:1 F#4:1 E4:1 -:2'],
  ['C', 'G4:1 E5:1 D5:1 C5:1 B4:2 G4:2'],
  ['B7', 'F#4:1 B4:1 D#5:2 F#5:1 D#5:1 B4:2'],
  ['Em', 'E5:1 B4:1 G4:1 B4:1 E5:2 F#5:2'],
  ['Am', 'E5:1 C5:1 A4:2 B4:1 C5:1 E5:2'],
  ['C', 'G5:1 E5:1 D5:1 C5:1 B4:2 G4:2'],
  ['B7', 'F#4:1 D#4:1 B3:1 F#4:1 B4:2 -:2'],
];
const BOSS_B: Row[] = [
  ['Am', 'A4:1 C5:1 E5:1 B4:1 C5:2 E5:2'],
  ['Em', 'G5:2 F#5:1 E5:1 B4:1 G4:1 E4:2'],
  ['C', 'E5:1 G5:1 B5:2 G5:1 E5:1 D5:2'],
  ['B7', 'F#5:1 D#5:1 B4:1 A4:1 F#4:2 B4:2'],
  ['Am', 'C5:1 E5:1 A5:2 G5:1 E5:1 C5:2'],
  ['C', 'G5:1 E5:1 D5:1 G5:1 E5:2 C5:2'],
  ['B7', 'D#5:1 F#5:1 A5:2 F#5:1 D#5:1 B4:2'],
  ['B7', 'A4:1 B4:1 D#5:1 F#5:1 D#5:2 -:2'],
];
const BOSS_C: Row[] = [
  ['Em', 'E5:2 -:1 B4:1 G4:1 E4:1 F#4:2'],
  ['C', 'G4:1 C5:1 E5:2 D5:1 C5:1 B4:2'],
  ['Am', 'A4:1 E5:1 C5:2 B4:1 A4:1 E4:2'],
  ['B7', 'D#4:1 F#4:1 B4:2 D#5:1 B4:1 -:2'],
  ['Em', 'E4:1 G4:1 B4:1 F#5:1 E5:2 B4:2'],
  ['C', 'G4:1 E5:1 C5:1 G4:1 E4:2 G4:2'],
  ['B7', 'F#4:1 A4:1 B4:1 D#5:1 F#5:1 D#5:1 B4:2'],
  ['B7', 'A4:1 F#4:1 D#4:2 B3:2 -:2'],
];

function bars(rows: Row[]): Bar[] {
  return rows.map(([chord, melody]) => {
    const notes = new Map<number, Note>();
    let step = 0;
    for (const token of melody.split(' ')) {
      const [pitch, length] = token.split(':');
      const steps = Number(length);
      if (!Number.isInteger(steps) || steps < 1) throw new Error(`Invalid music token: ${token}`);
      if (pitch !== '-') notes.set(step, { pitch, steps });
      step += steps;
    }
    if (step !== 8) throw new Error(`Music bar must contain 8 eighths: ${melody}`);
    return { chord, notes };
  });
}

const SCORES: Record<TrackId, Score> = {
  title: { bpm: 96, bars: bars([...TITLE_A, ...TITLE_B]) },
  field: { bpm: 126, bars: bars([...FIELD_A, ...FIELD_B, ...FIELD_A2, ...FIELD_B2, ...FIELD_RETURN]) },
  boss: { bpm: 144, bars: bars([...BOSS_A, ...BOSS_B, ...BOSS_C]) },
};

const VOLUME_KEY = 'upclass.musicVolume';
// SFX master is 0.32; small voice gains plus this 0.12 ceiling keep music underneath it.
const MUSIC_GAIN = 0.12;
const LOOK_AHEAD = 0.15;
const TICK_MS = 25;
// Includes future scheduled voices. + master and at most two track buses = <=39 nodes.
const VOICE_NODE_BUDGET = 36;
interface Ramp { from: number; to: number; start: number; end: number }
interface Bus { node: GainNode; ramp: Ramp }
interface Voice { source: AudioScheduledSourceNode; nodes: AudioNode[]; release: () => void }
interface Session {
  id: TrackId;
  bus: Bus;
  step: number;
  nextTime: number;
  end: number;
  voices: Set<Voice>;
}

let context: AudioContext | null = null;
let output: Bus | null = null;
let noise: AudioBuffer | null = null;
let active: Session | null = null;
let retiring: Session | null = null;
let requested: TrackId | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let volume = readVolume();
let ducked = false;
let muted = isMuted();
let voiceNodes = 0;
let listening = false;

export function getMusicVolume(): number { return volume; }

export function setMusicVolume(v: number): void {
  if (!Number.isFinite(v)) return;
  volume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem(VOLUME_KEY, String(volume)); } catch { /* Storage may be disabled. */ }
  updateOutput();
}

export function duckMusic(on: boolean): void {
  ducked = on;
  updateOutput();
}

export function syncMusicMute(): void {
  muted = isMuted();
  updateOutput();
}
// The sound switch (M, pause menu, settings) mutes the music too.
onMuteChange(syncMusicMute);

export function playMusic(id: TrackId): void {
  requested = id;
  installListeners();
  // Repeated calls never reset the musical cursor, including while autoplay is blocked.
  if (active?.id !== id && ensureContext()) {
    if (retiring) dispose(retiring);
    retiring = active;
    const now = context!.currentTime;
    if (retiring) {
      retiring.end = now + 1;
      fade(retiring.bus, 0, 1);
    }
    active = { id, bus: makeBus(0), step: 0, nextTime: now + 0.03, end: Infinity, voices: new Set() };
    fade(active.bus, 1, 1);
    if (document.hidden && retiring) { dispose(retiring); retiring = null; }
  }
  wake();
}

export function stopMusic(fadeMs = 800): void {
  requested = null;
  if (retiring) dispose(retiring);
  retiring = active;
  active = null;
  if (retiring && context) {
    const seconds = Number.isFinite(fadeMs) ? Math.max(0, fadeMs / 1000) : 0.8;
    retiring.end = context.currentTime + seconds;
    fade(retiring.bus, 0, seconds);
    if (seconds === 0 || document.hidden || context.state !== 'running') {
      dispose(retiring);
      retiring = null;
    }
  }
  if (!retiring) stopTimer();
}

function readVolume(): number {
  try {
    const saved = localStorage.getItem(VOLUME_KEY);
    if (saved !== null && saved.trim() !== '') {
      const parsed = Number(saved);
      if (Number.isFinite(parsed)) return Math.max(0, Math.min(1, parsed));
    }
  } catch { /* The default works without storage. */ }
  return 0.6;
}

function ensureContext(): boolean {
  if (context) return context.state !== 'closed';
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return false;
    context = new Ctor(); // Only reached from playMusic (or its pending first-gesture retry).
    output = makeBus(0);
    output.node.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
    const data = noise.getChannelData(0);
    let seed = 0x10cafe;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      data[i] = seed / 2147483648;
    }
    context.onstatechange = () => {
      if (context?.state === 'running') wake();
      else stopTimer();
    };
    updateOutput();
    return true;
  } catch {
    // Unsupported/blocked audio is silent; a later user gesture may retry creation.
    if (context) void context.close().catch(() => {});
    context = null;
    output = null;
    return false;
  }
}

function makeBus(value: number): Bus {
  const node = context!.createGain();
  node.gain.value = value;
  if (output) node.connect(output.node);
  return { node, ramp: { from: value, to: value, start: 0, end: 0 } };
}

function fade(bus: Bus, to: number, seconds: number): void {
  const now = context!.currentTime;
  const r = bus.ramp;
  const fraction = r.end <= r.start ? 1 : Math.max(0, Math.min(1, (now - r.start) / (r.end - r.start)));
  const from = r.from + (r.to - r.from) * fraction;
  // Track ramp values ourselves: works even without cancelAndHoldAtTime.
  bus.node.gain.cancelScheduledValues(now);
  bus.node.gain.setValueAtTime(from, now);
  bus.node.gain.linearRampToValueAtTime(to, now + seconds);
  bus.ramp = { from, to, start: now, end: now + seconds };
}

function updateOutput(): void {
  if (output) fade(output, muted ? 0 : MUSIC_GAIN * volume * (ducked ? 0.5 : 1), 0.025);
}

function installListeners(): void {
  if (listening) return;
  listening = true;
  const gesture = () => {
    if (!requested) return;
    if (!active) playMusic(requested);
    else wake();
  };
  document.addEventListener('pointerdown', gesture, true);
  document.addEventListener('touchend', gesture, true);
  document.addEventListener('keydown', gesture, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopTimer();
      if (retiring) { dispose(retiring); retiring = null; }
      if (active) {
        for (const voice of [...active.voices]) voice.release();
        active.nextTime = 0; // Keep the musical cursor, discard the old wall-clock deadline.
      }
    } else wake();
  });
}

function wake(): void {
  if (!context || document.hidden || (!active && !retiring)) return;
  if (context.state !== 'running') {
    // Call resume again inside each gesture, even if an earlier resume is pending.
    if (context.state !== 'closed') void context.resume().then(() => {
      if (context?.state === 'running') startTimer();
    }).catch(() => {});
    return;
  }
  startTimer();
}

function startTimer(): void {
  if (timer !== null || document.hidden || (!active && !retiring)) return;
  timer = setInterval(tick, TICK_MS);
  tick();
}

function stopTimer(): void {
  if (timer !== null) clearInterval(timer);
  timer = null;
}

function tick(): void {
  if (!context || context.state !== 'running' || document.hidden) { stopTimer(); return; }
  if (muted !== isMuted()) syncMusicMute();
  const now = context.currentTime;
  if (retiring && now >= retiring.end) { dispose(retiring); retiring = null; }
  // Foreground track gets first claim on the bounded voice budget during a crossfade.
  for (const session of [active, retiring]) {
    if (!session) continue;
    const score = SCORES[session.id];
    const stepSeconds = 30 / score.bpm;
    // A throttled tab or interrupted audio device must never replay a backlog.
    if (session.nextTime < now) session.nextTime = now + 0.02;
    while (session.nextTime < Math.min(now + LOOK_AHEAD, session.end)) {
      scheduleStep(session, session.nextTime, stepSeconds);
      session.step = (session.step + 1) % (score.bars.length * 8);
      session.nextTime += stepSeconds;
    }
  }
  if (!active && !retiring) stopTimer();
}

function scheduleStep(session: Session, time: number, eighth: number): void {
  const barIndex = Math.floor(session.step / 8);
  const step = session.step % 8;
  const bar = SCORES[session.id].bars[barIndex];
  const chord = CHORDS[bar.chord];
  const note = bar.notes.get(step);
  const airy = session.id === 'field' && barIndex >= 32;
  if (note) tone(session, note.pitch, 'square', time, note.steps * eighth * 0.82, airy ? 0.03 : 0.04);

  const bassSteps = session.id === 'title' || airy ? [0, 4] : [0, 3, 4, 6];
  if (bassSteps.includes(step)) {
    tone(session, chord[step >= 4 ? 1 : 0], 'triangle', time, eighth * (step === 0 ? 1.5 : 0.7), 0.045);
  }
  if (step === 0 || (!airy && session.id !== 'title' && step === 3)) drum(session, 'kick', time);
  if (step === 4 || (session.id === 'boss' && barIndex % 4 === 3 && step === 7)) drum(session, 'snare', time);
  if (!airy && (step % 2 === 0 || (session.id === 'boss' && barIndex % 2 === 1))) {
    drum(session, 'hat', time, step % 2 === 1 ? 0.55 : 1);
  }
  // Quiet accompaniment last: optional notes give way before melody/bass/drums.
  if (step % 2 === 1 && (!airy || step === 5) && !(barIndex % 8 === 7 && step === 7)) {
    const inversion = Math.floor(barIndex / 8) % 3;
    const pitch = chord[2 + ((Math.floor(step / 2) + inversion) % 3)];
    tone(session, pitch, 'triangle', time, eighth * 0.6, 0.016);
  }
}

function frequency(pitch: string): number {
  const match = /^([A-G])([#b]?)([0-8])$/.exec(pitch);
  if (!match) throw new Error(`Invalid music pitch: ${pitch}`);
  const semitone = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[match[1] as 'C'];
  const midi = (Number(match[3]) + 1) * 12 + semitone + (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

function tone(session: Session, pitch: string, type: OscillatorType, time: number, duration: number, level: number): void {
  if (!context || voiceNodes + 2 > VOICE_NODE_BUDGET) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency(pitch), time);
  if (type === 'square') {
    // Subtle +/-4 cent vibrato, automated on the audio clock; no extra LFO nodes.
    for (let offset = 0.06; offset < duration; offset += 0.04) {
      osc.detune.linearRampToValueAtTime(Math.sin((offset - 0.06) * Math.PI * 10) * 4, time + offset);
    }
  }
  envelope(gain, time, duration, level);
  osc.connect(gain).connect(session.bus.node);
  ownVoice(session, osc, [osc, gain], time, duration);
}

function drum(session: Session, kind: 'kick' | 'snare' | 'hat', time: number, accent = 1): void {
  if (!context || !noise || voiceNodes + 3 > VOICE_NODE_BUDGET) return;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = noise;
  const duration = kind === 'kick' ? 0.12 : kind === 'snare' ? 0.09 : 0.025;
  filter.type = kind === 'hat' ? 'highpass' : kind === 'kick' ? 'lowpass' : 'bandpass';
  filter.Q.value = kind === 'kick' ? 7 : 0.8;
  filter.frequency.setValueAtTime(kind === 'kick' ? 170 : kind === 'snare' ? 1600 : 6500, time);
  if (kind === 'kick') filter.frequency.exponentialRampToValueAtTime(45, time + duration);
  envelope(gain, time, duration, (kind === 'hat' ? 0.018 : 0.04) * accent);
  source.connect(filter).connect(gain).connect(session.bus.node);
  ownVoice(session, source, [source, filter, gain], time, duration);
}

function envelope(gain: GainNode, time: number, duration: number, level: number): void {
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(level, time + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.00001, time + duration);
  gain.gain.linearRampToValueAtTime(0, time + duration + 0.006);
}

function ownVoice(session: Session, source: AudioScheduledSourceNode, nodes: AudioNode[], time: number, duration: number): void {
  let released = false;
  const voice: Voice = { source, nodes, release: () => {
    if (released) return;
    released = true;
    source.onended = null;
    try { source.stop(); } catch { /* Already ended. */ }
    for (const node of nodes) node.disconnect();
    session.voices.delete(voice);
    voiceNodes -= nodes.length;
  } };
  voiceNodes += nodes.length;
  session.voices.add(voice);
  source.onended = voice.release;
  source.start(time);
  source.stop(time + duration + 0.01);
}

function dispose(session: Session): void {
  for (const voice of [...session.voices]) voice.release();
  session.bus.node.disconnect();
}
