/** Player preferences kept between runs on this device: auto/manual skills, spinning level-up cards, tips. */
export interface Settings {
  /** true: skills fire on their own. false: the player presses 1–5 or taps the skill buttons. */
  autoCast: boolean;
  /** true: level-up cards roll like a wheel before they stop. false: they show at once. */
  spinCards: boolean;
  /** true: first-run tips show (src/render/tips.ts). */
  tips: boolean;
}

const KEY = 'upclass.settings.v1';
export const DEFAULT_SETTINGS: Settings = { autoCast: true, spinCards: true, tips: true };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const data = JSON.parse(raw) as Partial<Settings>;
    return {
      autoCast: typeof data.autoCast === 'boolean' ? data.autoCast : DEFAULT_SETTINGS.autoCast,
      spinCards: typeof data.spinCards === 'boolean' ? data.spinCards : DEFAULT_SETTINGS.spinCards,
      tips: typeof data.tips === 'boolean' ? data.tips : DEFAULT_SETTINGS.tips,
    };
  } catch {
    // Blocked or broken storage: use the defaults.
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(change: Partial<Settings>): Settings {
  const next = { ...loadSettings(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Not saving is acceptable; the choice still applies to this run.
  }
  return next;
}
