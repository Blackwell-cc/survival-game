import type { DropTable } from './drops';
import type { MonsterId } from './monsters';
import { MUSHROOM_FOREST, SLIME_FIELD, type ObjectiveDef, type StageDef, type StageEvent, type StageSwarm, type StageTheme } from './stages';

/**
 * The world map's big zones and their ten stages each (docs/03-stages-monsters.md "แผนที่โลก: โซนใหญ่ → ด่านย่อย").
 * Each stage is a StageDef built from a map template (the slime field or the mushroom forest) plus a short spec below:
 * how long it lasts, what spawns, which theme (escort, defend, raid, wolves, boss), and how much tougher monsters are than
 * in stage 1 of the zone. Bosses stand at stages 5 and 10. Names are in the i18n files as `zstage.<zone>.<n>`.
 */

export type ZoneId = 'meadow' | 'mushroom' | 'graveyard' | 'rockValley' | 'brigandFort';

/** A stage's id: the zone and its number, e.g. 'meadow-3'. Used in saves and links. */
export type ZoneStageId = `${ZoneId}-${number}`;

/** Which symbol stands on a stage's node on the zone map (art/prompts/17-zone-map-meadow.md and 22-zone-map-mushroom.md, files `icon_stage_<key>.png`). */
export type StageIconKey = 'survive' | 'escort' | 'raid' | 'wolves' | 'defend' | 'slime' | 'boss' | 'mushroom' | 'bat' | 'queen';

export const STAGES_PER_ZONE = 10;
/** The mid-zone boss and the zone boss. */
export const MID_BOSS_STAGE = 5;
export const ZONE_BOSS_STAGE = 10;

export interface ZoneStage {
  id: ZoneStageId;
  zone: ZoneId;
  /** 1–10. */
  index: number;
  /** i18n key of the stage's name. */
  nameKey: string;
  theme: StageTheme;
  icon: StageIconKey;
  recommendedLevel: number;
  /** Where the node sits on the zone map's 320×200 grid. */
  node: { x: number; y: number };
  /** Normal run time in seconds (a boss stage: the short wave before the boss). */
  durationSec: number;
  /** Monsters that appear, for the stage info panel. */
  monsters: readonly MonsterId[];
  /** The boss, for stages 5 and 10. */
  boss: MonsterId | null;
  /** The drop table this stage pays from (src/data/drops.ts); the same id as `def.drops`. */
  dropId: string;
  /** What a typical win looks like (kills by monster, elites, chests), worked out from the spawn curve: the drop rates the info panel shows are based on it. */
  typical: DropTable['typical'];
  /** The run itself (what RunScene plays). */
  def: StageDef;
}

export interface ZoneDef {
  id: ZoneId;
  nameKey: string;
  /** Character level needed to enter (and the zone before it must be cleared). */
  unlockLevel: number;
  /** Levels the zone is meant for, shown on the world map. */
  levels: readonly [number, number];
  /** false: shown as locked, "coming soon". */
  ready: boolean;
  /** Where the zone's marker sits on the world map's 320×200 grid (art/prompts/11-world-map.md). */
  marker: { x: number; y: number };
  /** Picture of the zone map (public/assets/<key>.png), or null for a drawn stand-in. */
  mapArt: string | null;
  /** The zone before this one in the unlock chain. */
  after: ZoneId | null;
  /** Its ten stages (empty while the zone is "coming soon"). */
  stages: readonly ZoneStage[];
}

// ---------------------------------------------------------------------------------------------------------------
// Stage specs

interface StageSpec {
  theme: StageTheme;
  icon: StageIconKey;
  node: readonly [number, number];
  /** Seconds the stage lasts; for boss stages, the wave before the boss. */
  duration: number;
  /** Monster weights: [from fraction of the duration, weights]. */
  mix: readonly (readonly [number, Partial<Record<MonsterId, number>>])[];
  /** Rings: [fraction of the duration, monster, count]. */
  rings?: readonly (readonly [number, MonsterId, number])[];
  /** Elites: [fraction of the duration, monster]. */
  elites?: readonly (readonly [number, MonsterId])[];
  /** Swarms: [from fraction, to fraction, spawn rate multiplier]. */
  swarms?: readonly (readonly [number, number, number])[];
  /** Spawn rate relative to a normal stage (raid stages are quieter so the hero can chase bandits). */
  rate?: number;
  /**
   * Difficulty scalar found with the balance bot (tools/tune-zones.ts): multiplies the spawn rate and the ring events' counts
   * (and a raid's bandits come 1/scale as far apart)
   * (1 = untouched). Boss stages tune the boss's HP with `bossHpMul` next to it.
   */
  scale?: number;
  /** How much of the per-stage growth in monster HP and touch damage (STEP) this stage keeps; found with the balance bot, 1 = all of it. */
  toughness?: number;
  objective?: ObjectiveDef;
  boss?: MonsterId;
  bossHpMul?: number;
  bossScale?: number;
  hpMulBy?: Partial<Record<MonsterId, number>>;
  dmgMulBy?: Partial<Record<MonsterId, number>>;
}

/** Spawn rate along a normal stage, as [fraction of the duration, spawns per second] (the slime field's own curve, squeezed). */
const RAMP: readonly (readonly [number, number])[] = [
  [0, 1.0],
  [0.12, 2.2],
  [0.4, 4.4],
  [0.75, 6.4],
  [1, 7.2],
];

/** How much harder than stage 1 of its zone each stage is: monster HP, touch damage and spawn rate, per stage step. */
const STEP = { hp: 0.1, damage: 0.05, rate: 0.05 };

function buildStage(template: StageDef, zone: ZoneId, index: number, spec: StageSpec, rateBase: number): StageDef {
  const step = index - 1;
  const d = spec.duration;
  const scale = spec.scale ?? 1;
  const tough = spec.toughness ?? 1;
  const rate = rateBase * (1 + STEP.rate * step) * (spec.rate ?? 1) * scale;
  const isBoss = spec.boss !== undefined;
  const spawnRate: [number, number][] = [];
  if (isBoss) {
    // A short wave that builds up, then a quiet field with the boss.
    spawnRate.push([0, 1.6 * rate], [d * 0.5, 4.2 * rate], [d - 4, 6.4 * rate], [d, 2 * rate], [d + 300, 4 * rate]);
  } else {
    for (const [f, r] of RAMP) spawnRate.push([Math.round(d * f), r * rate]);
  }
  const mix = spec.mix.map(([from, weights]) => ({ from: Math.round(d * from), weights }));
  const growth = 1 + 0.04 * step;
  const events: StageEvent[] = [
    ...(spec.rings ?? []).map(([f, monster, count]): StageEvent => ({ at: Math.round(d * f), kind: 'ring', monster, count: Math.max(3, Math.round(count * growth * scale)) })),
    ...(spec.elites ?? []).map(([f, monster]): StageEvent => ({ at: Math.round(d * f), kind: 'elite', monster })),
  ].sort((a, b) => a.at - b.at);
  const swarms: StageSwarm[] = (spec.swarms ?? []).map(([from, to, rateMul]) => ({ from: Math.round(d * from), to: Math.round(d * to), rateMul }));
  const id = `${zone}-${index}`;
  return {
    ...template,
    zoneStage: id,
    nameKey: `zstage.${zone}.${index}`,
    theme: spec.theme,
    bossAt: d,
    boss: spec.boss ?? template.boss,
    noBoss: !isBoss,
    winAt: isBoss || spec.objective?.kind === 'escort' ? undefined : d,
    // A raid's bandits come 1/scale as far apart (the same knob as the spawn rate, so one number tunes the stage).
    objective: spec.objective?.kind === 'raid' ? { ...spec.objective, every: spec.objective.every / scale } : spec.objective,
    spawnRate,
    mix,
    events,
    swarms,
    monsterHpMul: 1 + STEP.hp * step * tough,
    monsterDmgMul: 1 + STEP.damage * step * tough,
    hpMulBy: spec.hpMulBy,
    dmgMulBy: spec.dmgMulBy,
    bossHpMul: spec.bossHpMul,
    bossScale: spec.bossScale,
  };
}

/** Monsters that can show up in a stage, for the info panel: everything in the mix, the raiders, the boss. */
function monstersOf(spec: StageSpec): MonsterId[] {
  const found = new Set<MonsterId>();
  for (const [, weights] of spec.mix) for (const id of Object.keys(weights) as MonsterId[]) found.add(id);
  for (const [, id] of spec.elites ?? []) found.add(id);
  for (const [, id] of spec.rings ?? []) found.add(id);
  if (spec.objective?.kind === 'raid') found.add('bandit');
  return [...found];
}

/** Monsters spawned from second 0 to `until`, following the blended spawn curve. */
function spawnedBy(curve: StageDef['spawnRate'], until: number): number {
  let total = 0;
  for (let i = 0; i < curve.length - 1; i++) {
    const [t0, r0] = curve[i];
    const [t1, r1] = curve[i + 1];
    if (t0 >= until) break;
    const end = Math.min(t1, until);
    const rEnd = r0 + (r1 - r0) * ((end - t0) / Math.max(1, t1 - t0));
    total += ((r0 + rEnd) / 2) * (end - t0);
  }
  return total;
}

/** How many of the spawned monsters a hero in a won run actually kills (the rest are still walking in when it ends). */
const KILLED_SHARE = 0.8;

/**
 * What a typical win of a stage looks like, for the drop rates on the info panel: kills by monster from the spawn curve and the
 * mix, plus the ring events and the elites. Winning an escort ends when the wagon arrives; a boss stage adds about a minute of boss fight.
 */
function typicalOf(def: StageDef, spec: StageSpec): DropTable['typical'] {
  const isBoss = spec.boss !== undefined;
  const horizon = isBoss ? spec.duration + 60 : spec.objective?.kind === 'escort' ? spec.objective.seconds : spec.duration;
  const killsBy: Record<string, number> = {};
  const add = (monster: string, n: number) => {
    killsBy[monster] = (killsBy[monster] ?? 0) + n;
  };
  def.mix.forEach((entry, i) => {
    const from = entry.from;
    const to = Math.min(horizon, def.mix[i + 1]?.from ?? horizon);
    if (to <= from) return;
    const spawned = spawnedBy(def.spawnRate, to) - spawnedBy(def.spawnRate, from);
    const total = Object.values(entry.weights).reduce((sum, w) => sum + (w ?? 0), 0) || 1;
    for (const [monster, w] of Object.entries(entry.weights)) add(monster, (spawned * (w ?? 0)) / total);
  });
  let elites = 0;
  for (const event of def.events) {
    if (event.at > horizon) continue;
    if (event.kind === 'ring') add(event.monster, event.count);
    else elites++;
  }
  let kills = 0;
  for (const monster of Object.keys(killsBy)) {
    killsBy[monster] = Math.round(killsBy[monster] * KILLED_SHARE);
    kills += killsBy[monster];
  }
  return { killsBy, elites, chests: Math.max(1, Math.round(kills / 1000)) };
}

/**
 * Which drop table (src/data/drops.ts) each stage pays from, in stage order. Stage names: the wagon roads pay the Caravan Guard set
 * (the first one with the cloak as its own rare), the bandit stages the Meadow Bandit set, King Slime his slime weapons, the Bandit Chief his hat
 * and club; the plain stages starter gear. Boss stages (5 and 10) use boss tables, which is what gives the reward chest.
 */
const MEADOW_DROPS: readonly string[] = ['meadowField', 'meadowField', 'meadowCaravan', 'meadowField', 'slimeField', 'meadowField', 'meadowBandit', 'meadowCaravanNorth', 'meadowBandit', 'meadowChief'];
const MUSHROOM_DROPS: readonly string[] = ['mushroomField', 'mushroomField', 'mushroomField', 'mushroomField', 'mushroomAlpha', 'mushroomField', 'mushroomField', 'mushroomField', 'mushroomField', 'mushroomForest'];

function makeStages(template: StageDef, zone: ZoneId, levels: readonly number[], rateBase: number, specs: readonly StageSpec[], drops: readonly string[]): ZoneStage[] {
  return specs.map((spec, i) => {
    const index = i + 1;
    const def = { ...buildStage(template, zone, index, spec, rateBase), drops: drops[i] };
    return {
      id: `${zone}-${index}` as ZoneStageId,
      zone,
      index,
      nameKey: `zstage.${zone}.${index}`,
      theme: spec.theme,
      icon: spec.icon,
      recommendedLevel: levels[i],
      node: { x: spec.node[0], y: spec.node[1] },
      durationSec: spec.duration,
      monsters: monstersOf(spec),
      boss: spec.boss ?? null,
      dropId: drops[i],
      typical: typicalOf(def, spec),
      def,
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Zone 1: Dawn Meadow (Lv 1–10)

/** Wagon roads: a few gentle bends, starting just beside the hero. Different roads for stage 3 and stage 8. */
const ROAD_EAST: readonly (readonly [number, number])[] = [
  [-560, 140], [-120, 60], [380, 260], [980, 200], [1500, -40], [2100, -180], [2700, -60], [3300, 220],
];
const ROAD_NORTH: readonly (readonly [number, number])[] = [
  [-120, 460], [140, 160], [-200, -140], [160, -520], [640, -900], [320, -1300], [-280, -1640], [-180, -2100], [320, -2500],
];

const MEADOW_SPECS: readonly StageSpec[] = [
  // 1 Slime Meadow: the friendly first stage.
  {
    theme: 'survive', icon: 'slime', node: [44, 168], duration: 240,
    mix: [[0, { slimeGreen: 1 }]],
    rings: [[0.35, 'slimeGreen', 16]], elites: [[0.6, 'slimeGreen']], swarms: [[0.35, 0.42, 2]], rate: 0.45,
  },
  // 2 Flower Field: poison slimes join.
  {
    theme: 'survive', icon: 'slime', node: [88, 146], duration: 300,
    mix: [[0, { slimeGreen: 1 }], [0.3, { slimeGreen: 3, slimePoison: 1 }]],
    rings: [[0.3, 'slimeGreen', 14], [0.65, 'slimePoison', 14]], elites: [[0.5, 'slimePoison']], swarms: [[0.3, 0.37, 2], [0.65, 0.72, 2]], rate: 0.4,
  },
  // 3 Wagon Road: escort.
  {
    theme: 'escort', icon: 'escort', node: [132, 168], duration: 270,
    mix: [[0, { slimeGreen: 3, slimePoison: 1 }]],
    rings: [[0.4, 'slimeGreen', 14]], elites: [[0.65, 'slimeGreen']], swarms: [[0.5, 0.58, 1.8]], rate: 0.42,
    objective: { kind: 'escort', path: ROAD_EAST, hp: 780, seconds: 270 },
  },
  // 4 Windmill Farm: defend.
  {
    theme: 'defend', icon: 'defend', node: [172, 142], duration: 300,
    mix: [[0, { slimeGreen: 2, slimePoison: 1 }]],
    rings: [[0.3, 'slimeGreen', 18], [0.7, 'slimePoison', 22]], elites: [[0.45, 'slimeGreen'], [0.8, 'slimePoison']], swarms: [[0.3, 0.37, 2], [0.7, 0.78, 2]], rate: 0.42,
    objective: { kind: 'defend', at: [0, -250], hp: 2160 },
  },
  // 5 King Slime's Lair: a short wave, then the boss.
  {
    theme: 'boss', icon: 'boss', node: [214, 168], duration: 100,
    mix: [[0, { slimeGreen: 3, slimePoison: 1 }]],
    rings: [[0.5, 'slimeGreen', 18]], elites: [[0.7, 'slimePoison']],
    boss: 'kingSlime', bossHpMul: 4.4,
  },
  // 6 Forest Edge: wolves in fast waves. Gentler wolves than the mushroom forest's (they meet a hero of level 6).
  {
    theme: 'wolves', icon: 'wolves', node: [262, 134], duration: 270,
    mix: [[0, { slimeGreen: 2, wolf: 2 }], [0.3, { slimeGreen: 1, wolf: 3 }]],
    rings: [[0.3, 'wolf', 8], [0.6, 'wolf', 10], [0.85, 'wolf', 12]], elites: [[0.5, 'wolf']],
    swarms: [[0.2, 0.28, 2], [0.45, 0.53, 2.2], [0.7, 0.78, 2.4]],
    hpMulBy: { wolf: 0.45 }, dmgMulBy: { wolf: 0.6 }, rate: 0.9,
  },
  // 7 Camp Site: a bandit raid on the camp's crates.
  {
    theme: 'raid', icon: 'raid', node: [222, 104], duration: 300,
    mix: [[0, { slimeGreen: 3, banditArcher: 1 }], [0.4, { slimeGreen: 2, wolf: 1, banditArcher: 1 }]],
    rings: [[0.5, 'slimeGreen', 12]], elites: [[0.7, 'slimeGreen']], rate: 0.5, scale: 0.57,
    hpMulBy: { wolf: 0.45 }, dmgMulBy: { wolf: 0.6 },
    objective: { kind: 'raid', camp: [0, -110], crates: 10, needed: 3, firstAt: 14, every: 26, groupMin: 1, groupMax: 2 },
  },
  // 8 North Wagon Road: escort again, with bandits and wolves in the way.
  {
    theme: 'escort', icon: 'escort', node: [170, 86], duration: 330,
    mix: [[0, { bandit: 2, slimeGreen: 1, banditArcher: 1 }], [0.4, { bandit: 2, wolf: 2, banditArcher: 1 }]],
    rings: [[0.35, 'bandit', 10], [0.7, 'wolf', 8]], elites: [[0.55, 'bandit']], swarms: [[0.35, 0.42, 1.8], [0.7, 0.77, 2]], rate: 0.5, scale: 0.5, toughness: 0.55,
    hpMulBy: { wolf: 0.45 }, dmgMulBy: { wolf: 0.6 },
    objective: { kind: 'escort', path: ROAD_NORTH, hp: 930, seconds: 330 },
  },
  // 9 Bandit Camp: plain survival against bandits and their archers (src/sim/archer.ts).
  {
    theme: 'survive', icon: 'raid', node: [116, 64], duration: 360,
    mix: [[0, { bandit: 3, slimeGreen: 1, banditArcher: 1 }], [0.4, { bandit: 3, wolf: 1, banditArcher: 2 }]],
    rings: [[0.25, 'bandit', 16], [0.55, 'bandit', 20], [0.85, 'wolf', 10]], elites: [[0.4, 'bandit'], [0.75, 'bandit']],
    swarms: [[0.25, 0.31, 2], [0.55, 0.62, 2.1], [0.85, 0.92, 2.2]],
    hpMulBy: { wolf: 0.45 }, dmgMulBy: { wolf: 0.6 }, scale: 0.5, toughness: 0.15,
  },
  // 10 Bandit Chief's Fort: the big boss.
  // The Bandit Chief (src/sim/chief.ts): stomps, slams his club and calls his gang.
  {
    theme: 'bigBoss', icon: 'boss', node: [184, 32], duration: 120,
    mix: [[0, { bandit: 2, slimeGreen: 2, banditArcher: 1 }], [0.5, { bandit: 3, slimePoison: 1, wolf: 1, banditArcher: 1 }]],
    rings: [[0.4, 'bandit', 18]], elites: [[0.6, 'bandit']],
    hpMulBy: { wolf: 0.45 }, dmgMulBy: { wolf: 0.6 },
    boss: 'banditChief', bossHpMul: 1.6, scale: 0.5, toughness: 0.41,
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Zone 2: Mushroom Forest (Lv 10–20)

const FOREST_ROAD_A: readonly (readonly [number, number])[] = [
  [-520, 200], [-60, 100], [420, 320], [900, 120], [1400, -120], [1900, 40], [2500, 320], [3100, 160],
];
const FOREST_ROAD_B: readonly (readonly [number, number])[] = [
  [140, 460], [-160, 180], [220, -120], [-120, -480], [420, -820], [60, -1220], [-380, -1580], [-60, -2000], [380, -2400],
];

const MUSHROOM_SPECS: readonly StageSpec[] = [
  // 1 Mushroom Edge
  {
    theme: 'survive', icon: 'mushroom', node: [40, 170], duration: 270,
    mix: [[0, { mushroom: 1 }], [0.3, { mushroom: 3, bat: 1 }]],
    rings: [[0.35, 'mushroom', 14]], elites: [[0.6, 'mushroom']], swarms: [[0.35, 0.42, 2]],
  },
  // 2 Bat Hollow
  {
    theme: 'survive', icon: 'bat', node: [92, 150], duration: 300,
    mix: [[0, { mushroom: 2, bat: 2 }], [0.4, { mushroom: 2, bat: 3 }]],
    rings: [[0.3, 'bat', 18], [0.65, 'bat', 22]], elites: [[0.5, 'bat']], swarms: [[0.3, 0.37, 2], [0.65, 0.72, 2]],
  },
  // 3 Forest Cart Track: escort
  {
    theme: 'escort', icon: 'escort', node: [140, 172], duration: 300,
    mix: [[0, { mushroom: 3, bat: 2 }]],
    rings: [[0.4, 'mushroom', 14]], elites: [[0.65, 'mushroom']], swarms: [[0.5, 0.58, 1.8]], rate: 0.42,
    objective: { kind: 'escort', path: FOREST_ROAD_A, hp: 1600, seconds: 300 },
  },
  // 4 Glow Garden: defend
  {
    theme: 'defend', icon: 'defend', node: [186, 146], duration: 300,
    mix: [[0, { mushroom: 3, bat: 2 }]],
    rings: [[0.3, 'mushroom', 16], [0.7, 'bat', 22]], elites: [[0.45, 'mushroom'], [0.8, 'bat']], swarms: [[0.3, 0.37, 2], [0.7, 0.78, 2]], rate: 0.42,
    objective: { kind: 'defend', at: [0, -260], hp: 3600 },
  },
  // 5 Wolf Alpha's Den: mid-zone boss.
  // The Wolf Alpha (src/sim/alpha.ts): charges down a marked lane and howls to call the pack.
  {
    theme: 'boss', icon: 'boss', node: [236, 168], duration: 110,
    mix: [[0, { mushroom: 3, bat: 2 }]],
    rings: [[0.5, 'bat', 16]], elites: [[0.7, 'mushroom']],
    boss: 'wolfAlpha', bossHpMul: 2.2,
  },
  // 6 Wolf Glade: fast waves
  {
    theme: 'wolves', icon: 'wolves', node: [276, 126], duration: 300,
    mix: [[0, { mushroom: 1, wolf: 2 }], [0.3, { bat: 1, wolf: 3 }]],
    rings: [[0.3, 'wolf', 8], [0.6, 'wolf', 10], [0.85, 'wolf', 12]], elites: [[0.5, 'wolf']],
    swarms: [[0.2, 0.28, 2], [0.45, 0.53, 2.2], [0.7, 0.78, 2.4]], rate: 0.9, scale: 0.59,
  },
  // 7 Abandoned Hut: bandit raid
  {
    theme: 'raid', icon: 'raid', node: [226, 98], duration: 320,
    mix: [[0, { mushroom: 2, bat: 1 }], [0.4, { mushroom: 2, bat: 1, wolf: 1 }]],
    rings: [[0.5, 'mushroom', 12]], elites: [[0.7, 'mushroom']], rate: 0.5, scale: 0.65,
    objective: { kind: 'raid', camp: [0, -110], crates: 10, needed: 3, firstAt: 14, every: 28, groupMin: 1, groupMax: 2 },
  },
  // 8 Dark Cart Track: escort with wolves
  {
    theme: 'escort', icon: 'escort', node: [170, 80], duration: 340,
    mix: [[0, { wolf: 2, bat: 2 }], [0.4, { wolf: 3, bat: 2, mushroom: 1 }]],
    rings: [[0.35, 'wolf', 8], [0.7, 'bat', 22]], elites: [[0.55, 'wolf']], swarms: [[0.35, 0.42, 1.8], [0.7, 0.77, 2]], rate: 0.5,
    objective: { kind: 'escort', path: FOREST_ROAD_B, hp: 2000, seconds: 340 },
  },
  // 9 Giant Mushroom Glade
  {
    theme: 'survive', icon: 'mushroom', node: [112, 58], duration: 360,
    mix: [[0, { mushroom: 2, bat: 2, wolf: 1 }], [0.5, { mushroom: 2, bat: 2, wolf: 3 }]],
    rings: [[0.25, 'mushroom', 20], [0.55, 'bat', 28], [0.85, 'wolf', 10]], elites: [[0.4, 'mushroom'], [0.75, 'wolf']],
    swarms: [[0.25, 0.31, 2], [0.55, 0.62, 2.1], [0.85, 0.92, 2.2]],
    scale: 0.5, toughness: 0.55,
  },
  // 10 Mushroom Queen's Court
  {
    theme: 'bigBoss', icon: 'queen', node: [186, 30], duration: 150,
    mix: [[0, { mushroom: 3, bat: 2 }], [0.5, { mushroom: 2, bat: 2, wolf: 2 }]],
    rings: [[0.4, 'mushroom', 18]], elites: [[0.6, 'wolf']],
    boss: 'mushroomQueen', bossHpMul: 0.5, scale: 0.5, toughness: 0.35,
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Zones

const MEADOW_STAGES = makeStages(SLIME_FIELD, 'meadow', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 1, MEADOW_SPECS, MEADOW_DROPS);
const MUSHROOM_STAGES = makeStages(MUSHROOM_FOREST, 'mushroom', [10, 11, 12, 13, 14, 15, 16, 17, 18, 19], 1.1, MUSHROOM_SPECS, MUSHROOM_DROPS);

/** The zones in world-map order. Positions are on the world map's 320×200 grid (art/prompts/11-world-map.md). */
export const ZONES: readonly ZoneDef[] = [
  { id: 'meadow', nameKey: 'zone.meadow', unlockLevel: 1, levels: [1, 10], ready: true, marker: { x: 105, y: 128 }, mapArt: 'ui_zonemap_meadow', after: null, stages: MEADOW_STAGES },
  { id: 'mushroom', nameKey: 'zone.mushroom', unlockLevel: 10, levels: [10, 20], ready: true, marker: { x: 222, y: 112 }, mapArt: 'ui_zonemap_mushroom', after: 'meadow', stages: MUSHROOM_STAGES },
  { id: 'graveyard', nameKey: 'zone.graveyard', unlockLevel: 20, levels: [20, 35], ready: false, marker: { x: 68, y: 72 }, mapArt: null, after: 'mushroom', stages: [] },
  { id: 'rockValley', nameKey: 'zone.rockValley', unlockLevel: 35, levels: [35, 50], ready: false, marker: { x: 172, y: 52 }, mapArt: null, after: 'graveyard', stages: [] },
  { id: 'brigandFort', nameKey: 'zone.brigandFort', unlockLevel: 50, levels: [50, 70], ready: false, marker: { x: 272, y: 38 }, mapArt: null, after: 'rockValley', stages: [] },
];

/** The world map and zone map pictures are drawn on this grid, then scaled up. */
export const MAP_GRID = { w: 320, h: 200 } as const;

export function zoneById(id: unknown): ZoneDef | null {
  return ZONES.find((z) => z.id === id) ?? null;
}

const STAGE_INDEX = new Map<string, ZoneStage>();
for (const zone of ZONES) for (const stage of zone.stages) STAGE_INDEX.set(stage.id, stage);

export function isZoneStageId(value: unknown): value is ZoneStageId {
  return typeof value === 'string' && STAGE_INDEX.has(value);
}

export function zoneStageById(id: unknown): ZoneStage | null {
  return typeof id === 'string' ? STAGE_INDEX.get(id) ?? null : null;
}

/** The stage that comes after this one in its zone, or null after the last. */
export function nextZoneStage(stage: ZoneStage): ZoneStage | null {
  const zone = zoneById(stage.zone);
  return zone?.stages[stage.index] ?? null;
}

/** Stages that appear in the stage info panel's monster list: all but the boss. */
export function regularMonsters(stage: ZoneStage): MonsterId[] {
  return stage.monsters.filter((m) => m !== stage.boss);
}
