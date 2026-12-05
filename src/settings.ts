/**
 * Player preferences kept on this device (docs/07-ui.md "หน้าตั้งค่า"). Music volume and mute live in
 * src/render/music.ts and src/render/sfx.ts, which had them first; everything else is here.
 */

/** Graphics quality: how many particles and soft glows a fight draws, and whether monsters and props cast shadows. */
export type Quality = 'low' | 'medium' | 'high';

export interface Settings {
  /** true: skills fire on their own. false: the player presses 1–5 or taps the skill buttons. */
  autoCast: boolean;
  /** true: level-up cards roll like a wheel before they stop. false: they show at once. */
  spinCards: boolean;
  /** true: first-run tips show (src/render/tips.ts). */
  tips: boolean;
  /** Sound effects volume 0..1 (multiplies the sfx master volume). */
  sfxVolume: number;
  quality: Quality;
  /** The camera shakes on big hits, bombs and boss slams. */
  shake: boolean;
  /** Floating damage numbers in a run. */
  damageNumbers: boolean;
  /** The game asks for full screen on the first tap after it loads (browsers need a tap to allow it). */
  fullscreen: boolean;
}

const KEY = 'upclass.settings.v1';
export const DEFAULT_SETTINGS: Settings = {
  autoCast: true,
  spinCards: true,
  tips: true,
  sfxVolume: 1,
  quality: 'high',
  shake: true,
  damageNumbers: true,
  fullscreen: false,
};

const QUALITIES: readonly Quality[] = ['low', 'medium', 'high'];

const bool = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);

/** The last saved choices, so they still apply when storage is blocked. */
let memory: Settings | null = null;

export function loadSettings(): Settings {
  if (memory) return { ...memory };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const data = JSON.parse(raw) as Partial<Settings>;
    const d = DEFAULT_SETTINGS;
    return {
      autoCast: bool(data.autoCast, d.autoCast),
      spinCards: bool(data.spinCards, d.spinCards),
      tips: bool(data.tips, d.tips),
      sfxVolume: typeof data.sfxVolume === 'number' && Number.isFinite(data.sfxVolume) ? Math.min(1, Math.max(0, data.sfxVolume)) : d.sfxVolume,
      quality: QUALITIES.includes(data.quality as Quality) ? (data.quality as Quality) : d.quality,
      shake: bool(data.shake, d.shake),
      damageNumbers: bool(data.damageNumbers, d.damageNumbers),
      fullscreen: bool(data.fullscreen, d.fullscreen),
    };
  } catch {
    // Blocked or broken storage: use the defaults.
    return { ...DEFAULT_SETTINGS };
  }
}

const listeners: ((settings: Settings) => void)[] = [];

/** Called after every saved change, so open screens can apply it at once (the sfx volume, for one). */
export function onSettingsChange(listener: (settings: Settings) => void): () => void {
  listeners.push(listener);
  return () => {
    const i = listeners.indexOf(listener);
    if (i >= 0) listeners.splice(i, 1);
  };
}

export function saveSettings(change: Partial<Settings>): Settings {
  const next = { ...loadSettings(), ...change };
  memory = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Not saving is acceptable; the choice still applies to this run.
  }
  for (const listener of listeners) listener(next);
  return next;
}
