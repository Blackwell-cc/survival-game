/**
 * Character looks picked at character creation. Only ids live here (they go in the save); the colors
 * and pixel work that draw them are in src/render/heroStyle.ts. 'default' keeps the class art's own look.
 */
export const HAIR_STYLES = ['default', 'ponytail', 'long'] as const;
export const FACES = ['default', 'blush', 'freckles', 'bandage'] as const;
export const SKIN_TONES = ['default', 'porcelain', 'light', 'tan', 'brown', 'deep'] as const;
export const HAIR_COLORS = ['default', 'black', 'brown', 'blonde', 'red', 'silver', 'blue', 'pink', 'green'] as const;
export const EYE_COLORS = ['default', 'brown', 'blue', 'green', 'amber', 'violet', 'red'] as const;

export type HairStyle = (typeof HAIR_STYLES)[number];
export type Face = (typeof FACES)[number];
export type SkinTone = (typeof SKIN_TONES)[number];
export type HairColor = (typeof HAIR_COLORS)[number];
export type EyeColor = (typeof EYE_COLORS)[number];

export interface Appearance {
  hairStyle: HairStyle;
  face: Face;
  skin: SkinTone;
  hairColor: HairColor;
  eyeColor: EyeColor;
}

export type AppearanceKey = keyof Appearance;

/** Every choice, in the order the creation screen shows them. */
export const APPEARANCE_OPTIONS: { [K in AppearanceKey]: readonly Appearance[K][] } = {
  hairStyle: HAIR_STYLES,
  face: FACES,
  skin: SKIN_TONES,
  hairColor: HAIR_COLORS,
  eyeColor: EYE_COLORS,
};

export const APPEARANCE_KEYS = Object.keys(APPEARANCE_OPTIONS) as AppearanceKey[];

export const DEFAULT_APPEARANCE: Appearance = {
  hairStyle: 'default',
  face: 'default',
  skin: 'default',
  hairColor: 'default',
  eyeColor: 'default',
};

/** Reads an appearance from saved data, replacing anything unknown with the default. */
export function cleanAppearance(value: unknown): Appearance {
  const source = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const result = { ...DEFAULT_APPEARANCE } as Record<AppearanceKey, string>;
  for (const key of APPEARANCE_KEYS) {
    const options = APPEARANCE_OPTIONS[key] as readonly string[];
    const picked = source[key];
    if (typeof picked === 'string' && options.includes(picked)) result[key] = picked;
  }
  return result as unknown as Appearance;
}

/** Stable short text for an appearance, used to name its textures. */
export function appearanceId(look: Appearance): string {
  return APPEARANCE_KEYS.map((key) => (APPEARANCE_OPTIONS[key] as readonly string[]).indexOf(look[key])).join('');
}
