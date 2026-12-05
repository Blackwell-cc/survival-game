import type Phaser from 'phaser';

/**
 * The mage's painted skill effects (art/prompts/57-mage-skill-vfx.md, Codex N52 round 2, owner-approved 2026-12-05).
 * Every file is a frame sheet of square cells, painted at twice the world size (FX_ART_SCALE). `light` pieces are drawn
 * with added light (ADD blending), the rest normally. BootScene loads the files that exist; a renderer that finds a
 * texture missing draws its code stand-in instead, so a delivered PNG with the right name needs no code change.
 */

export interface MageFxSheet {
  key: string;
  cell: number;
  frames: number;
  light: boolean;
}

const sheet = (key: string, cell: number, frames: number, light: boolean): MageFxSheet => ({ key, cell, frames, light });

export const MAGE_FX = {
  // Magic bolt, the basic attack (N53 part B, Claude review 2026-12-06): violet, so drawn normally like the frost set.
  bolt: sheet('fx_bolt_8f', 64, 8, false),
  boltMax: sheet('fx_bolt_max_8f', 96, 8, false),
  boltHit: sheet('fx_bolt_hit_12f', 64, 12, false),
  // Casting light, frost
  castCircleFrost: sheet('fx_cast_circle_frost_1f', 128, 1, true),
  castOrbFrost: sheet('fx_cast_orb_frost_8f', 64, 8, true),
  castBurstFrost: sheet('fx_cast_burst_frost_12f', 192, 12, true),
  // Frost Orbit. The trail, aura, summon ring and top-level halo are drawn normally: added light turns their blue green over the grass.
  frostShard: sheet('fx_frost_shard_8f', 64, 8, false),
  frostShardBig: sheet('fx_frost_shard_big_8f', 96, 8, false),
  frostLance: sheet('fx_frost_lance_max_8f', 128, 8, false),
  frostTrail: sheet('fx_frost_trail_8f', 96, 8, false),
  frostAura: sheet('fx_frost_aura_8f', 192, 8, false),
  frostHalo: sheet('fx_frost_halo_max_8f', 256, 8, false),
  frostSummon: sheet('fx_frost_summon_12f', 192, 12, false),
  frostShatter: sheet('fx_frost_shatter_12f', 96, 12, false),
  frostFreeze: sheet('fx_frost_freeze_8f', 96, 8, false),
  frostSparkle: sheet('fx_frost_sparkle_6f', 48, 6, true),
} as const;

export type MageFxName = keyof typeof MAGE_FX;

/** The sheets are painted at 2 px per world pixel, like the 128 px hero sheets. */
export const FX_ART_SCALE = 0.5;

/** Loads the painted sheets that exist (a `present` set comes from `__PUBLIC_ASSETS__`). */
export function loadMageFx(scene: Phaser.Scene, present: ReadonlySet<string>): void {
  for (const fx of Object.values(MAGE_FX)) {
    if (present.has(`${fx.key}.png`)) scene.load.spritesheet(fx.key, `assets/${fx.key}.png`, { frameWidth: fx.cell, frameHeight: fx.cell });
  }
}
