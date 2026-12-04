/** Player preferences kept between runs on this device: camera zoom, auto/manual skills, spinning level-up cards. */
export interface Settings {
  /** How many world pixels the camera shows across the short side of the screen (bigger = zoomed out). */
  viewSize: number;
  /** true: skills fire on their own. false: the player presses 1–4 or taps the skill buttons. */
  autoCast: boolean;
  /** true: level-up cards roll like a wheel before they stop. false: they show at once. */
  spinCards: boolean;
}

const KEY = 'upclass.settings.v1';
export const DEFAULT_SETTINGS: Settings = { viewSize: 560, autoCast: true, spinCards: true };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const data = JSON.parse(raw) as Partial<Settings>;
    return {
      viewSize: Number(data.viewSize) > 0 ? Number(data.viewSize) : DEFAULT_SETTINGS.viewSize,
      autoCast: typeof data.autoCast === 'boolean' ? data.autoCast : DEFAULT_SETTINGS.autoCast,
      spinCards: typeof data.spinCards === 'boolean' ? data.spinCards : DEFAULT_SETTINGS.spinCards,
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
