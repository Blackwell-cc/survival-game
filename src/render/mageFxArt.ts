import type Phaser from 'phaser';

/**
 * The mage's painted skill effects (art/prompts/57-mage-skill-vfx.md, Codex N52 round 2 and N53, approved 2026-12-05/06),
 * played by src/render/frostOrbitFx.ts (Frost Orbit, bolt hits) and src/render/paintedFx.ts (the rest).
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
  // Fireball (N52b, owner-approved): orange bodies drawn normally, only the soft glow and embers as added light.
  fireball: sheet('fx_fireball_8f', 128, 8, false),
  fireballMax: sheet('fx_fireball_max_8f', 160, 8, false),
  fireExplode: sheet('fx_fireball_explode_14f', 256, 14, false),
  fireExplodeMax: sheet('fx_fireball_max_explode_16f', 256, 16, false),
  fireSmoke: sheet('fx_fire_smoke_8f', 128, 8, false),
  fireGlow: sheet('fx_fire_glow_8f', 128, 8, true),
  fireEmber: sheet('fx_fire_ember_6f', 48, 6, true),
  fireGround: sheet('fx_fire_ground_8f', 128, 8, false),
  fireScorch: sheet('fx_fire_scorch_1f', 128, 1, false),
  castCircleFire: sheet('fx_cast_circle_fire_1f', 128, 1, true),
  castOrbFire: sheet('fx_cast_orb_fire_8f', 64, 8, true),
  castBurstFire: sheet('fx_cast_burst_fire_12f', 192, 12, true),
  // N53 (Claude review 2026-12-06): violet and blue pieces drawn normally so they keep their colour over grass; gold and
  // yellow light, the fire warning ring and the storm's gold bolt as added light.
  castOrbArcane: sheet('fx_cast_orb_arcane_8f', 64, 8, false),
  castOrbStorm: sheet('fx_cast_orb_storm_8f', 64, 8, true),
  sparkHit: sheet('fx_spark_hit_12f', 64, 12, true),
  sparkHitMax: sheet('fx_spark_hit_max_12f', 96, 12, false),
  meteor: sheet('fx_meteor_8f', 128, 8, false),
  meteorMax: sheet('fx_meteor_max_8f', 192, 8, false),
  meteorTarget: sheet('fx_meteor_target_1f', 256, 1, true),
  meteorImpact: sheet('fx_meteor_impact_12f', 256, 12, false),
  meteorImpactMax: sheet('fx_meteor_max_impact_16f', 256, 16, false),
  meteorCrater: sheet('fx_meteor_crater_1f', 128, 1, false),
  shieldBubble: sheet('fx_shield_bubble_8f', 192, 8, false),
  shieldMax: sheet('fx_shield_max_8f', 192, 8, false),
  shieldBreak: sheet('fx_shield_break_12f', 192, 12, false),
  blinkOut: sheet('fx_blink_out_12f', 128, 12, false),
  blinkIn: sheet('fx_blink_in_12f', 128, 12, false),
  blinkGhost: sheet('fx_blink_ghost_max_12f', 128, 12, false),
  iceLance: sheet('fx_icelance_8f', 128, 8, false),
  iceLanceMax: sheet('fx_icelance_max_8f', 192, 8, false),
  iceLanceTrail: sheet('fx_icelance_trail_1f', 64, 1, false),
  stormCloud: sheet('fx_storm_cloud_8f', 160, 8, false),
  stormStrike: sheet('fx_storm_strike_12f', 256, 12, true),
  stormStrikeMax: sheet('fx_storm_strike_max_12f', 256, 12, false),
  // Moments for every class: the level-up ring under the feet and the pillar of light when a skill reaches its top level.
  levelUpRing: sheet('fx_levelup_ring_12f', 192, 12, false),
  maxFormPillar: sheet('fx_maxform_pillar_12f', 256, 12, false),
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
