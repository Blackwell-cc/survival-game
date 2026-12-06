import type { DropTable } from './drops';
import { MONSTERS, type MonsterId } from './monsters';
import { BREATHER_RATE, MUSHROOM_FOREST, SLIME_FIELD, type ObjectiveDef, type StageDef, type StageEvent, type StageSwarm, type StageTheme } from './stages';

/**
 * The world map's big zones and their ten stages each (docs/03-stages-monsters.md "แผนที่โลก: โซนใหญ่ → ด่านย่อย").
 * Each stage is a StageDef built from a map template (the slime field or the mushroom forest) plus a short spec below:
 * how long it lasts, what spawns, when its Red Zones come, which theme (escort, defend, raid, wolves, boss), and how much
 * tougher monsters are than in stage 1 of the zone. Every stage ends with a boss: a stage boss (src/sim/miniboss.ts) on most,
 * the zone's own bosses at stages 5 and 10. Names are in the i18n files as `zstage.<zone>.<n>`.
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
  /** Seconds until the boss arrives (the wave before the boss fight; the fight adds a minute or so). */
  durationSec: number;
  /** Monsters that appear, for the stage info panel. */
  monsters: readonly MonsterId[];
  /** The boss every stage ends with. */
  stageBoss: MonsterId;
  /** The zone's own boss, for stages 5 and 10 (the ones with the reward chest). */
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

/**
 * A Red Zone: a short, warned surge (the banner says "Red Zone in 6 s", the screen edge flashes red once when it starts, src/render/redZoneFx.ts).
 * It opens with a ring of monsters and maybe an elite pack, spawns `mul` times faster for `len` seconds, then the field is thin for a breather.
 */
interface RedSpec {
  /** Where it starts, as a fraction of the stage's duration. */
  at: number;
  /** How many seconds it lasts. */
  len: number;
  /** Spawn rate multiplier while it lasts. */
  mul: number;
  /** The ring that opens it: [monster, count]. */
  ring?: readonly [MonsterId, number];
  /** The elite pack that comes with it: [monster, how many]. */
  elites?: readonly [MonsterId, number];
}

interface StageSpec {
  theme: StageTheme;
  icon: StageIconKey;
  node: readonly [number, number];
  /** Seconds until the stage boss arrives; an escort stage's boss comes when the wagon does (`objective.seconds`, the same number). */
  duration: number;
  /** Monster weights: [from fraction of the duration, weights]. */
  mix: readonly (readonly [number, Partial<Record<MonsterId, number>>])[];
  /** Plain rings between the Red Zones: [fraction of the duration, monster, count]. */
  rings?: readonly (readonly [number, MonsterId, number])[];
  /** The opening wave: [monster, count] in a loose ring inside the screen a second after the start (C18), so a new player hits something straight away. The count is used as it is. */
  opening?: readonly [MonsterId, number];
  /** Lone elites between the Red Zones: [fraction of the duration, monster]. */
  elites?: readonly (readonly [number, MonsterId])[];
  /** The Red Zones: two or three a stage. */
  reds: readonly RedSpec[];
  /** Spawn rate relative to the zone's peak rate for this stage (by default THEME_RATE: escort, defend and raid stages are quieter, their raiders come on top). */
  rate?: number;
  objective?: ObjectiveDef;
  /** The boss this stage ends with: a stage boss (src/sim/miniboss.ts), or the zone's own boss on stages 5 and 10. */
  stageBoss: MonsterId;
  /** Stages 5 and 10: the zone's own boss (it has its own drop table with the reward chest). */
  boss?: MonsterId;
  bossScale?: number;
  hpMulBy?: Partial<Record<MonsterId, number>>;
  dmgMulBy?: Partial<Record<MonsterId, number>>;
}

/** Spawn rate along a stage, as [fraction of the duration, share of the stage's peak rate]: a quick start that builds to the boss. */
const RAMP: readonly (readonly [number, number])[] = [
  [0, 0.16],
  [0.12, 0.34],
  [0.4, 0.62],
  [0.8, 0.9],
  [1, 1],
];
/** The first two stages start thinner and build up more slowly, so a new player has time to learn to move and pick cards. */
const TUTORIAL_RAMP: readonly (readonly [number, number])[] = [
  [0, 0.08],
  [0.15, 0.22],
  [0.45, 0.55],
  [0.8, 0.85],
  [1, 1],
];

/**
 * The first stages teach the game (owner's playtest 2026-12-05: "the slimes hop in too fast, too few EXP gems, three minutes is too
 * short; let a new player learn first, then make later stages harder"). Monsters move slower, the field starts thin and builds slowly,
 * and more kills leave a gem. From stage 5 on a zone uses its own numbers.
 */
const EARLY: Record<string, { speed: number; gem: number; ramp?: readonly (readonly [number, number])[] }> = {
  'meadow-1': { speed: 0.82, gem: 0.75, ramp: TUTORIAL_RAMP },
  'meadow-2': { speed: 0.88, gem: 0.65, ramp: TUTORIAL_RAMP },
  'meadow-3': { speed: 0.92, gem: 0.6 },
  'meadow-4': { speed: 0.96, gem: 0.5 },
};

/**
 * How big the hordes are (the owner's playtest after stages 5 and 10: "far too few monsters"). Per stage of a zone: the peak
 * spawn rate in monsters a second (just before the boss; a Red Zone doubles it for a while) and the most monsters alive at once.
 * The sim handles about 800 of them in well under a millisecond a tick (tools/perf-horde.ts); what limits the number is how the screen
 * draws them. How hard the horde hits is `might` of the stage's tuning below.
 */
const HORDE: Record<'meadow' | 'mushroom', { peak: readonly number[]; cap: readonly number[] }> = {
  meadow: { peak: [7, 9, 10, 12, 14, 15, 16, 17, 18, 20], cap: [140, 180, 220, 240, 280, 300, 320, 340, 360, 400] },
  mushroom: { peak: [18, 19, 20, 21, 23, 24, 25, 26, 28, 30], cap: [420, 440, 460, 480, 500, 520, 540, 560, 580, 600] },
};
/** Spawn rate of a theme relative to the peak: the wagon, the farm and the camp are attacked by their own raiders on top of this. */
const THEME_RATE: Record<StageTheme, number> = { survive: 1, boss: 1, bigBoss: 1, wolves: 1, escort: 0.6, defend: 0.6, raid: 0.65 };
/** The plain rings and Red Zone rings are this many times the spec's count (the specs were written for thin fields). */
const RING_MUL = 2.5;
/** The opening wave (StageSpec.opening): a second after the start, about half the spawn distance away, so it is on screen and reaches the hero in a few seconds. */
const OPENING_AT = 1;
const OPENING_NEAR = 0.5;

/**
 * The numbers found with the balance bot (tools/tune-zones.ts, results in docs/03-stages-monsters.md), so the bot wins about as
 * often as the targets there with the gear a player has at that stage (tools/bot-lib.ts: Loadout):
 *   scale     multiplies the spawn rate and the ring events' counts (and a raid's bandits come 1/scale as far apart); 1 = untouched.
 *   might     how hard each monster is: its touch damage times this, its HP times the square root of it. The horde is set by HORDE above
 *             and this is what the tuner changes, so a late stage is a crowd of monsters that each hit a little, not a thin field of brutes.
 *   toughness how much of the per-stage growth in monster HP and touch damage (STEP) the stage keeps; 1 = all of it, >1 = more.
 *   bossHpMul an extra multiplier on the stage boss's HP (BOSS_HP below); left out = 1.
 *   raidEvery  a bandit raid: its groups come this many times further apart (the crates are what a raid stage is about, not the horde).
 *   objectiveHp the wagon's or farm's HP multiplied (a long drive or a long defence needs a sturdier one than the spec's first guess).
 *             Round 8 (2026-12-06): a blow on the wagon or farm no longer follows `might` (src/sim/objectives.ts blowDamage), so the
 *             later stages' values were raised or lowered by strike / (might x old strike) to keep them about as hard as before.
 */
export interface StageTuning {
  scale: number;
  might?: number;
  toughness?: number;
  bossHpMul?: number;
  objectiveHp?: number;
  raidEvery?: number;
}
/**
 * Each stage boss's HP (owner 2026-12-06: "bosses die far too easily"). Set from how fast the balance bot hurts the boss at
 * that stage (scratch tool boss-dps, a smooth curve over the zone's ten stages) times a target fight length: meadow 1–2
 * about 35–40 s (the tutorial), later stage bosses 45–75 s, zone bosses 80–110 s, never lower than before. King Slime and the
 * Bandit Chief kept their old HP, which was already above that. Kept apart from `might`, so tuning the horde doesn't move it.
 */
export const BOSS_HP: Record<string, number> = {
  'meadow-1': 650, 'meadow-2': 810, 'meadow-3': 1000, 'meadow-4': 1220, 'meadow-5': 4730,
  'meadow-6': 1610, 'meadow-7': 1770, 'meadow-8': 2110, 'meadow-9': 2320, 'meadow-10': 33450,
  'mushroom-1': 5390, 'mushroom-2': 5700, 'mushroom-3': 6530, 'mushroom-4': 8140, 'mushroom-5': 10110,
  'mushroom-6': 8320, 'mushroom-7': 8790, 'mushroom-8': 9970, 'mushroom-9': 10540, 'mushroom-10': 16350,
};

// Round 9 (2026-12-06): the Lv 5 max forms of round 8 made the hero stronger, so the later stages had drifted far easier than
// their targets (mushroom 5 with its gear 88-100% against 50%). `might` of meadow 4-10 and mushroom 1-10 was searched again
// (tools/tune-zones.ts, boss HP left as BOSS_HP sets it) and checked on other seeds; meadow 7's raid groups come further apart.
// Stages 1-3 and mushroom 7 kept their numbers. Tune again after the skills get levels 6-10 (task C19).
export const ZONE_TUNING: Record<string, StageTuning> = {
  'meadow-1': { scale: 1, might: 1.43 },
  'meadow-2': { scale: 1, might: 0.47 },
  'meadow-3': { scale: 1, might: 0.07, objectiveHp: 3.00 },
  'meadow-4': { scale: 1, might: 0.40 },
  'meadow-5': { scale: 1, might: 0.43 },
  'meadow-6': { scale: 1, might: 0.49 },
  'meadow-7': { scale: 1, might: 0.13, raidEvery: 3.00 },
  'meadow-8': { scale: 1, might: 0.30, objectiveHp: 9.00 },
  'meadow-9': { scale: 1, might: 0.25 },
  'meadow-10': { scale: 1, might: 0.44 },
  'mushroom-1': { scale: 1, might: 1.17 },
  'mushroom-2': { scale: 1, might: 1.21 },
  'mushroom-3': { scale: 1, might: 1.15, objectiveHp: 1.50 },
  'mushroom-4': { scale: 1, might: 2.48, objectiveHp: 1.00 },
  'mushroom-5': { scale: 1, might: 1.36 },
  'mushroom-6': { scale: 1, might: 1.04 },
  'mushroom-7': { scale: 1, might: 0.35, raidEvery: 2.48 },
  'mushroom-8': { scale: 1, might: 1.00, objectiveHp: 4.00 },
  'mushroom-9': { scale: 1, might: 0.94 },
  'mushroom-10': { scale: 1, might: 1.00 },
};

/** How much harder than stage 1 of its zone each stage is: monster HP, touch damage and spawn rate, per stage step. */
const STEP = { hp: 0.16, damage: 0.07 };

/**
 * How much a monster's HP grows every minute of a run (the maps' own rates, 0.18 and 0.05, were made for 9–10 minute maps and a hero
 * that levels fast): on stages this long and a hero that levels slowly, the balance bot found it was the biggest single reason the
 * late stages could not be won, so a stage's own ramp is the spawn curve and the Red Zones, and the HP creeps up gently.
 */
const HP_PER_MINUTE: Record<ZoneId, number> = { meadow: 0.07, mushroom: 0.03, graveyard: 0.05, rockValley: 0.05, brigandFort: 0.05 };

/** Once the boss is out, the wave drops to this share of its rate (the minions the boss calls are the main thing). */
const BOSS_FIELD = 0.35;
/** Seconds of thin field after a Red Zone. */
const BREATHER = 14;
/** The elite pack steps out this many seconds after its Red Zone begins. */
const ELITES_LATE = 3;

/** The objective with the tuning applied: a raid's bandits come 1/scale as far apart (the same knob as the spawn rate), a wagon or farm has more or less HP. */
function tunedObjective(objective: ObjectiveDef | undefined, scale: number, hpMul: number, raidEvery: number): ObjectiveDef | undefined {
  if (!objective) return undefined;
  if (objective.kind === 'raid') return { ...objective, every: (objective.every / scale) * raidEvery };
  return { ...objective, hp: Math.round(objective.hp * hpMul) };
}

function buildStage(template: StageDef, zone: ZoneId, index: number, spec: StageSpec): StageDef {
  const step = index - 1;
  const d = spec.duration;
  const tuning = ZONE_TUNING[`${zone}-${index}`] ?? { scale: 1 };
  const scale = tuning.scale;
  const tough = tuning.toughness ?? 1;
  const might = tuning.might ?? 1;
  const horde = HORDE[zone as 'meadow' | 'mushroom'];
  const peak = horde.peak[index - 1] * (spec.rate ?? THEME_RATE[spec.theme]) * scale;
  const early = EARLY[`${zone}-${index}`];
  const spawnRate: [number, number][] = (early?.ramp ?? RAMP).map(([f, r]) => [Math.round(d * f), r * peak]);
  const mix = spec.mix.map(([from, weights]) => ({ from: Math.round(d * from), weights }));
  const growth = 1 + 0.04 * step;
  const ring = (at: number, monster: MonsterId, count: number): StageEvent => ({ at, kind: 'ring', monster, count: Math.max(3, Math.round(count * RING_MUL * growth * scale)) });
  const events: StageEvent[] = [
    ...(spec.opening ? [{ at: OPENING_AT, kind: 'ring' as const, monster: spec.opening[0], count: spec.opening[1], near: OPENING_NEAR }] : []),
    ...(spec.rings ?? []).map(([f, monster, count]) => ring(Math.round(d * f), monster, count)),
    ...(spec.elites ?? []).map(([f, monster]): StageEvent => ({ at: Math.round(d * f), kind: 'elite', monster })),
  ];
  const swarms: StageSwarm[] = [];
  for (const red of spec.reds) {
    const from = Math.round(d * red.at);
    swarms.push({ from, to: from + red.len, rateMul: red.mul, red: true, breather: BREATHER });
    if (red.ring) events.push(ring(from, red.ring[0], red.ring[1]));
    // The elite pack shrinks with the stage's spawn scale like the ring does (never below one).
    if (red.elites) events.push({ at: from + ELITES_LATE, kind: 'elite', monster: red.elites[0], count: Math.max(1, Math.round(red.elites[1] * Math.min(1, scale))) });
  }
  events.sort((a, b) => a.at - b.at);
  swarms.sort((a, b) => a.from - b.from);
  const id = `${zone}-${index}`;
  const monsterHpMul = (1 + STEP.hp * step * tough) * Math.sqrt(might);
  // The boss's HP is BOSS_HP; StageDef keeps it as a multiplier on top of the stage's monster HP (src/sim/world.ts spawnEnemy).
  const bossHp = BOSS_HP[id];
  const bossHpMul = (bossHp ? bossHp / (MONSTERS[spec.stageBoss].hp * monsterHpMul) : 1) * (tuning.bossHpMul ?? 1);
  return {
    ...template,
    zoneStage: id,
    nameKey: `zstage.${zone}.${index}`,
    theme: spec.theme,
    bossAt: d,
    boss: spec.stageBoss,
    noBoss: false,
    bossOnObjective: spec.objective?.kind === 'escort',
    bossFieldMul: BOSS_FIELD,
    winAt: undefined,
    // A raid's bandits come 1/scale as far apart (the same knob as the spawn rate, so one number tunes the stage).
    objective: tunedObjective(spec.objective, scale, tuning.objectiveHp ?? 1, tuning.raidEvery ?? 1),
    hpPerMinute: HP_PER_MINUTE[zone],
    spawnRate,
    mix,
    events,
    swarms,
    maxMonsters: horde.cap[index - 1],
    monsterSpeedMul: early?.speed,
    gemChance: early?.gem,
    monsterHpMul,
    monsterDmgMul: (1 + STEP.damage * step * tough) * might,
    bossDmgMul: 1 + STEP.damage * step * tough,
    objectiveDmgMul: 1 + STEP.damage * step * tough,
    hpMulBy: spec.hpMulBy,
    dmgMulBy: spec.dmgMulBy,
    bossHpMul,
    bossScale: spec.bossScale,
  };
}

/** Monsters that can show up in a stage, for the info panel: everything in the mix, the rings and elites, the raiders (not the boss). */
function monstersOf(spec: StageSpec): MonsterId[] {
  const found = new Set<MonsterId>();
  for (const [, weights] of spec.mix) for (const id of Object.keys(weights) as MonsterId[]) found.add(id);
  for (const [, id] of spec.elites ?? []) found.add(id);
  for (const [, id] of spec.rings ?? []) found.add(id);
  for (const red of spec.reds) {
    if (red.ring) found.add(red.ring[0]);
    if (red.elites) found.add(red.elites[0]);
  }
  if (spec.objective?.kind === 'raid') found.add('bandit');
  found.delete(spec.stageBoss);
  return [...found];
}

/** The spawn rate the curve gives at this second (the blend World.baseSpawnRate does). */
function rateAt(curve: StageDef['spawnRate'], seconds: number): number {
  if (seconds <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    if (seconds <= curve[i][0]) {
      const [t0, r0] = curve[i - 1];
      const [t1, r1] = curve[i];
      return r0 + ((r1 - r0) * (seconds - t0)) / Math.max(1, t1 - t0);
    }
  }
  return curve[curve.length - 1][1];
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
 * mix, plus the Red Zones' extra spawns (and the breathers' missing ones), the ring events and the elites. The fight with the
 * stage boss comes after the wave and adds little.
 */
function typicalOf(def: StageDef, spec: StageSpec): DropTable['typical'] {
  const horizon = spec.duration;
  const killsBy: Record<string, number> = {};
  const add = (monster: string, n: number) => {
    killsBy[monster] = (killsBy[monster] ?? 0) + n;
  };
  const weightsAt = (seconds: number) => {
    let weights = def.mix[0].weights;
    for (const entry of def.mix) if (entry.from <= seconds) weights = entry.weights;
    return weights;
  };
  const addSpawns = (seconds: number, n: number) => {
    const weights = weightsAt(seconds);
    const total = Object.values(weights).reduce((sum, w) => sum + (w ?? 0), 0) || 1;
    for (const [monster, w] of Object.entries(weights)) add(monster, (n * (w ?? 0)) / total);
  };
  def.mix.forEach((entry, i) => {
    const from = entry.from;
    const to = Math.min(horizon, def.mix[i + 1]?.from ?? horizon);
    if (to <= from) return;
    addSpawns(from, spawnedBy(def.spawnRate, to) - spawnedBy(def.spawnRate, from));
  });
  for (const swarm of def.swarms) {
    if (swarm.from >= horizon) continue;
    const mid = (swarm.from + swarm.to) / 2;
    addSpawns(swarm.from, (swarm.rateMul - 1) * rateAt(def.spawnRate, mid) * (swarm.to - swarm.from));
    if (swarm.breather) addSpawns(swarm.to, (BREATHER_RATE - 1) * rateAt(def.spawnRate, swarm.to + swarm.breather / 2) * swarm.breather);
  }
  let elites = 0;
  for (const event of def.events) {
    if (event.at > horizon) continue;
    if (event.kind === 'ring') add(event.monster, event.count);
    else elites += event.count ?? 1;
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

function makeStages(template: StageDef, zone: ZoneId, levels: readonly number[], specs: readonly StageSpec[], drops: readonly string[]): ZoneStage[] {
  return specs.map((spec, i) => {
    const index = i + 1;
    const def = { ...buildStage(template, zone, index, spec), drops: drops[i] };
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
      stageBoss: spec.stageBoss,
      boss: spec.boss ?? null,
      dropId: drops[i],
      typical: typicalOf(def, spec),
      def,
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Zone 1: Dawn Meadow (Lv 1–10)

type Road = readonly (readonly [number, number])[];

/** A longer drive: the road stretched from its first point by `scale` and given S-bends worth `wind` of each leg's length. */
function longRoad(path: Road, scale: number, wind: number): Road {
  const [x0, y0] = path[0];
  const pts = path.map(([x, y]) => [x0 + (x - x0) * scale, y0 + (y - y0) * scale] as const);
  const out: [number, number][] = [[pts[0][0], pts[0][1]]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.hypot(dx, dy) || 1;
    const side = (i % 2 ? 1 : -1) * wind * length;
    const nx = (-dy / length) * side;
    const ny = (dx / length) * side;
    out.push([ax + dx / 3 + nx, ay + dy / 3 + ny], [ax + (dx * 2) / 3 - nx, ay + (dy * 2) / 3 - ny], [bx, by]);
  }
  return out;
}

/** Wagon roads: a few gentle bends, starting just beside the hero. Different roads for stage 3 and stage 8. */
const ROAD_EAST: Road = [
  [-560, 140], [-120, 60], [380, 260], [980, 200], [1500, -40], [2100, -180], [2700, -60], [3300, 220],
];
const ROAD_NORTH: Road = longRoad([
  [-120, 460], [140, 160], [-200, -140], [160, -520], [640, -900], [320, -1300], [-280, -1640], [-180, -2100], [320, -2500],
], 1, 0.2);

const MEADOW_SPECS: readonly StageSpec[] = [
  // 1 Slime Meadow: the friendly first stage that teaches the game: the boss at 4:30, about five minutes with the fight.
  // Two gentle Red Zones, then a breather before the boss.
  {
    theme: 'survive', icon: 'slime', node: [44, 168], duration: 270, stageBoss: 'bigSlime',
    mix: [[0, { slimeGreen: 1 }]],
    opening: ['slimeGreen', 10],
    elites: [[0.55, 'slimeGreen']],
    reds: [
      { at: 0.38, len: 28, mul: 1.7, ring: ['slimeGreen', 10] },
      { at: 0.72, len: 34, mul: 2, ring: ['slimeGreen', 14], elites: ['slimeGreen', 1] },
    ],
  },
  // 2 Flower Field: poison slimes join. The boss at 5:00.
  {
    theme: 'survive', icon: 'slime', node: [88, 146], duration: 300, stageBoss: 'toxicSlime',
    mix: [[0, { slimeGreen: 1 }], [0.3, { slimeGreen: 3, slimePoison: 1 }]],
    opening: ['slimeGreen', 10],
    elites: [[0.5, 'slimePoison']],
    reds: [
      { at: 0.35, len: 32, mul: 1.9, ring: ['slimeGreen', 12] },
      { at: 0.7, len: 36, mul: 2.1, ring: ['slimePoison', 14], elites: ['slimePoison', 1] },
    ],
  },
  // 3 Wagon Road: escort. The Road Warden meets the wagon at the end of the road. Sticky slimes join a third of the way in.
  {
    theme: 'escort', icon: 'escort', node: [132, 168], duration: 330, stageBoss: 'wardenSlime',
    mix: [[0, { slimeGreen: 3, slimePoison: 1 }], [0.35, { slimeGreen: 3, slimePoison: 1, slimeSticky: 1 }]],
    elites: [[0.45, 'slimeGreen']],
    reds: [
      { at: 0.3, len: 34, mul: 1.8, ring: ['slimeGreen', 12] },
      { at: 0.55, len: 38, mul: 2, ring: ['slimePoison', 12], elites: ['slimeGreen', 1] },
      { at: 0.8, len: 40, mul: 2, ring: ['slimeGreen', 16], elites: ['slimePoison', 1] },
    ],
    objective: { kind: 'escort', path: ROAD_EAST, hp: 950, seconds: 330 },
  },
  // 4 Windmill Farm: defend. The Glutton wants the farm's harvest. Boom slimes arrive at 40%.
  {
    theme: 'defend', icon: 'defend', node: [172, 142], duration: 360, stageBoss: 'gluttonSlime',
    mix: [[0, { slimeGreen: 2, slimePoison: 1, slimeSticky: 1 }], [0.4, { slimeGreen: 2, slimePoison: 1, slimeSticky: 1, slimeBoom: 1 }]],
    elites: [[0.4, 'slimeGreen']],
    reds: [
      { at: 0.25, len: 36, mul: 2, ring: ['slimeGreen', 16] },
      { at: 0.5, len: 40, mul: 2.1, ring: ['slimePoison', 18], elites: ['slimeGreen', 1] },
      { at: 0.78, len: 44, mul: 2.2, ring: ['slimePoison', 22], elites: ['slimePoison', 2] },
    ],
    objective: { kind: 'defend', at: [0, -250], hp: 2600 },
  },
  // 5 King Slime's Lair: a long wave, then the zone's first big boss.
  {
    theme: 'boss', icon: 'boss', node: [214, 168], duration: 600, stageBoss: 'kingSlime', boss: 'kingSlime',
    mix: [[0, { slimeGreen: 3, slimePoison: 1, slimeSticky: 1 }], [0.5, { slimeGreen: 2, slimePoison: 2, slimeSticky: 1, slimeBoom: 1 }]],
    elites: [[0.35, 'slimePoison']],
    reds: [
      { at: 0.2, len: 40, mul: 2, ring: ['slimeGreen', 18] },
      { at: 0.5, len: 46, mul: 2.2, ring: ['slimePoison', 20], elites: ['slimeGreen', 2] },
      { at: 0.78, len: 52, mul: 2.4, ring: ['slimeGreen', 26], elites: ['slimePoison', 2] },
    ],
  },
  // 6 Forest Edge: wolves in fast waves. A little gentler than the mushroom forest's wolves (they meet a hero of level 6).
  {
    theme: 'wolves', icon: 'wolves', node: [262, 134], duration: 540, stageBoss: 'bristleWolf',
    mix: [[0, { slimeGreen: 2, wolf: 2 }], [0.3, { slimeGreen: 1, wolf: 3 }]],
    elites: [[0.38, 'wolf']],
    reds: [
      { at: 0.25, len: 40, mul: 2, ring: ['wolf', 8] },
      { at: 0.5, len: 46, mul: 2.2, ring: ['wolf', 10], elites: ['wolf', 1] },
      { at: 0.78, len: 52, mul: 2.4, ring: ['wolf', 12], elites: ['wolf', 2] },
    ],
    hpMulBy: { wolf: 0.6 }, dmgMulBy: { wolf: 0.75 },
  },
  // 7 Camp Site: a bandit raid on the camp's crates, then the Bandit Captain.
  {
    theme: 'raid', icon: 'raid', node: [222, 104], duration: 540, stageBoss: 'banditCaptain',
    mix: [[0, { slimeGreen: 3, banditArcher: 1 }], [0.4, { slimeGreen: 2, wolf: 1, banditArcher: 1 }]],
    elites: [[0.42, 'slimeGreen']],
    reds: [
      { at: 0.3, len: 40, mul: 2, ring: ['slimeGreen', 14] },
      { at: 0.55, len: 46, mul: 2.1, ring: ['slimeGreen', 16], elites: ['slimeGreen', 1] },
      { at: 0.8, len: 50, mul: 2.2, ring: ['wolf', 8], elites: ['slimeGreen', 2] },
    ],
    hpMulBy: { wolf: 0.6 }, dmgMulBy: { wolf: 0.75 },
    objective: { kind: 'raid', camp: [0, -110], crates: 10, needed: 3, firstAt: 14, every: 34, groupMin: 1, groupMax: 2 },
  },
  // 8 North Wagon Road: escort again, with bandits and wolves in the way, and the Ambusher at the end.
  {
    theme: 'escort', icon: 'escort', node: [170, 86], duration: 420, stageBoss: 'banditAmbusher',
    mix: [[0, { bandit: 2, slimeGreen: 1, banditArcher: 1 }], [0.4, { bandit: 2, wolf: 2, banditArcher: 1 }]],
    elites: [[0.42, 'bandit']],
    reds: [
      { at: 0.3, len: 36, mul: 1.8, ring: ['bandit', 10] },
      { at: 0.55, len: 42, mul: 2, ring: ['wolf', 8], elites: ['bandit', 1] },
      { at: 0.8, len: 46, mul: 2.1, ring: ['bandit', 12], elites: ['bandit', 2] },
    ],
    hpMulBy: { wolf: 0.6 }, dmgMulBy: { wolf: 0.75 },
    objective: { kind: 'escort', path: ROAD_NORTH, hp: 1500, seconds: 420 },
  },
  // 9 Bandit Camp: plain survival against bandits and their archers (src/sim/archer.ts); the Brute guards the camp.
  {
    theme: 'survive', icon: 'raid', node: [116, 64], duration: 540, stageBoss: 'banditBrute',
    mix: [[0, { bandit: 3, slimeGreen: 1, banditArcher: 1 }], [0.4, { bandit: 3, wolf: 1, banditArcher: 2 }]],
    elites: [[0.38, 'bandit']],
    reds: [
      { at: 0.25, len: 42, mul: 2, ring: ['bandit', 16] },
      { at: 0.5, len: 48, mul: 2.1, ring: ['bandit', 20], elites: ['bandit', 2] },
      { at: 0.78, len: 54, mul: 2.2, ring: ['wolf', 10], elites: ['bandit', 3] },
    ],
    hpMulBy: { wolf: 0.6 }, dmgMulBy: { wolf: 0.75 },
  },
  // 10 Bandit Chief's Fort: the big boss.
  // The Bandit Chief (src/sim/chief.ts): stomps, slams his club and calls his gang.
  {
    theme: 'bigBoss', icon: 'boss', node: [184, 32], duration: 660, stageBoss: 'banditChief', boss: 'banditChief',
    mix: [[0, { bandit: 2, slimeGreen: 2, banditArcher: 1 }], [0.5, { bandit: 3, slimePoison: 1, wolf: 1, banditArcher: 1 }]],
    elites: [[0.35, 'bandit']],
    reds: [
      { at: 0.2, len: 44, mul: 2, ring: ['bandit', 16] },
      { at: 0.5, len: 52, mul: 2.2, ring: ['bandit', 20], elites: ['bandit', 2] },
      { at: 0.8, len: 60, mul: 2.4, ring: ['wolf', 12], elites: ['bandit', 3] },
    ],
    hpMulBy: { wolf: 0.6 }, dmgMulBy: { wolf: 0.75 },
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Zone 2: Mushroom Forest (Lv 10–20)

const FOREST_ROAD_A: Road = longRoad([
  [-520, 200], [-60, 100], [420, 320], [900, 120], [1400, -120], [1900, 40], [2500, 320], [3100, 160],
], 1.15, 0.2);
const FOREST_ROAD_B: Road = longRoad([
  [140, 460], [-160, 180], [220, -120], [-120, -480], [420, -820], [60, -1220], [-380, -1580], [-60, -2000], [380, -2400],
], 1.2, 0.2);

const MUSHROOM_SPECS: readonly StageSpec[] = [
  // 1 Mushroom Edge: the Elder Mushroom.
  {
    theme: 'survive', icon: 'mushroom', node: [40, 170], duration: 420, stageBoss: 'elderMushroom',
    mix: [[0, { mushroom: 1 }], [0.3, { mushroom: 3, bat: 1 }]],
    elites: [[0.38, 'mushroom']],
    reds: [
      { at: 0.25, len: 36, mul: 2, ring: ['mushroom', 12] },
      { at: 0.5, len: 42, mul: 2.1, ring: ['mushroom', 14], elites: ['mushroom', 1] },
      { at: 0.78, len: 46, mul: 2.2, ring: ['bat', 14], elites: ['mushroom', 1] },
    ],
  },
  // 2 Bat Hollow: the Bat Matriarch.
  {
    theme: 'survive', icon: 'bat', node: [92, 150], duration: 480, stageBoss: 'batMatriarch',
    mix: [[0, { mushroom: 2, bat: 2 }], [0.4, { mushroom: 2, bat: 3 }]],
    elites: [[0.38, 'bat']],
    reds: [
      { at: 0.25, len: 38, mul: 2, ring: ['bat', 16] },
      { at: 0.5, len: 44, mul: 2.1, ring: ['bat', 18], elites: ['bat', 1] },
      { at: 0.78, len: 48, mul: 2.2, ring: ['bat', 22], elites: ['mushroom', 2] },
    ],
  },
  // 3 Forest Cart Track: escort, and the Spore Keeper waits at the end.
  {
    theme: 'escort', icon: 'escort', node: [140, 172], duration: 540, stageBoss: 'sporekeeper',
    mix: [[0, { mushroom: 3, bat: 2 }]],
    elites: [[0.42, 'mushroom']],
    reds: [
      { at: 0.3, len: 38, mul: 1.8, ring: ['mushroom', 12] },
      { at: 0.55, len: 44, mul: 2, ring: ['bat', 14], elites: ['mushroom', 1] },
      { at: 0.8, len: 48, mul: 2, ring: ['mushroom', 16], elites: ['bat', 2] },
    ],
    objective: { kind: 'escort', path: FOREST_ROAD_A, hp: 2900, seconds: 540 },
  },
  // 4 Glow Garden: defend; the Glow Guardian.
  {
    theme: 'defend', icon: 'defend', node: [186, 146], duration: 540, stageBoss: 'glowGuardian',
    mix: [[0, { mushroom: 3, bat: 2 }]],
    elites: [[0.4, 'mushroom']],
    reds: [
      { at: 0.25, len: 40, mul: 2, ring: ['mushroom', 14] },
      { at: 0.5, len: 46, mul: 2.1, ring: ['bat', 18], elites: ['mushroom', 1] },
      { at: 0.78, len: 50, mul: 2.2, ring: ['bat', 22], elites: ['mushroom', 2] },
    ],
    objective: { kind: 'defend', at: [0, -260], hp: 6500 },
  },
  // 5 Wolf Alpha's Den: mid-zone boss.
  // The Wolf Alpha (src/sim/alpha.ts): charges down a marked lane and howls to call the pack.
  {
    theme: 'boss', icon: 'boss', node: [236, 168], duration: 660, stageBoss: 'wolfAlpha', boss: 'wolfAlpha',
    mix: [[0, { mushroom: 3, bat: 2 }], [0.5, { mushroom: 2, bat: 2, wolf: 1 }]],
    elites: [[0.35, 'mushroom']],
    reds: [
      { at: 0.2, len: 42, mul: 2, ring: ['mushroom', 14] },
      { at: 0.5, len: 50, mul: 2.2, ring: ['bat', 18], elites: ['mushroom', 2] },
      { at: 0.78, len: 56, mul: 2.3, ring: ['wolf', 8], elites: ['wolf', 1] },
    ],
  },
  // 6 Wolf Glade: fast waves; the Shadow Wolf.
  {
    theme: 'wolves', icon: 'wolves', node: [276, 126], duration: 540, stageBoss: 'shadowWolf',
    mix: [[0, { mushroom: 1, wolf: 2 }], [0.3, { bat: 1, wolf: 3 }]],
    elites: [[0.38, 'wolf']],
    reds: [
      { at: 0.25, len: 42, mul: 2.1, ring: ['wolf', 8] },
      { at: 0.5, len: 48, mul: 2.2, ring: ['wolf', 10], elites: ['wolf', 1] },
      { at: 0.78, len: 54, mul: 2.4, ring: ['wolf', 12], elites: ['wolf', 2] },
    ],
  },
  // 7 Abandoned Hut: bandit raid; the Nightwing.
  {
    theme: 'raid', icon: 'raid', node: [226, 98], duration: 600, stageBoss: 'nightwing',
    mix: [[0, { mushroom: 2, bat: 1 }], [0.4, { mushroom: 2, bat: 1, wolf: 1 }]],
    elites: [[0.42, 'mushroom']],
    reds: [
      { at: 0.3, len: 40, mul: 2, ring: ['mushroom', 12] },
      { at: 0.55, len: 46, mul: 2.1, ring: ['bat', 14], elites: ['mushroom', 1] },
      { at: 0.8, len: 52, mul: 2.2, ring: ['wolf', 8], elites: ['mushroom', 2] },
    ],
    objective: { kind: 'raid', camp: [0, -110], crates: 10, needed: 3, firstAt: 14, every: 36, groupMin: 1, groupMax: 2 },
  },
  // 8 Dark Cart Track: escort with wolves, led by the Pack Master.
  {
    theme: 'escort', icon: 'escort', node: [170, 80], duration: 480, stageBoss: 'packmaster',
    mix: [[0, { wolf: 2, bat: 2 }], [0.4, { wolf: 3, bat: 2, mushroom: 1 }]],
    elites: [[0.42, 'wolf']],
    reds: [
      { at: 0.3, len: 38, mul: 1.8, ring: ['wolf', 8] },
      { at: 0.55, len: 44, mul: 2, ring: ['bat', 20], elites: ['wolf', 1] },
      { at: 0.8, len: 48, mul: 2.1, ring: ['wolf', 10], elites: ['wolf', 2] },
    ],
    objective: { kind: 'escort', path: FOREST_ROAD_B, hp: 3900, seconds: 480 },
  },
  // 9 Giant Mushroom Glade: the Giant Mushroom.
  {
    theme: 'survive', icon: 'mushroom', node: [112, 58], duration: 660, stageBoss: 'giantMushroom',
    mix: [[0, { mushroom: 2, bat: 2, wolf: 1 }], [0.5, { mushroom: 2, bat: 2, wolf: 3 }]],
    elites: [[0.38, 'mushroom']],
    reds: [
      { at: 0.25, len: 44, mul: 2, ring: ['mushroom', 18] },
      { at: 0.5, len: 52, mul: 2.1, ring: ['bat', 24], elites: ['mushroom', 2] },
      { at: 0.78, len: 58, mul: 2.2, ring: ['wolf', 10], elites: ['wolf', 2] },
    ],
  },
  // 10 Mushroom Queen's Court
  {
    theme: 'bigBoss', icon: 'queen', node: [186, 30], duration: 780, stageBoss: 'mushroomQueen', boss: 'mushroomQueen',
    mix: [[0, { mushroom: 3, bat: 2 }], [0.5, { mushroom: 2, bat: 2, wolf: 2 }]],
    elites: [[0.35, 'mushroom']],
    reds: [
      { at: 0.2, len: 46, mul: 2, ring: ['mushroom', 16] },
      { at: 0.5, len: 54, mul: 2.2, ring: ['bat', 22], elites: ['mushroom', 2] },
      { at: 0.8, len: 60, mul: 2.4, ring: ['wolf', 12], elites: ['wolf', 3] },
    ],
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Zones

const MEADOW_STAGES = makeStages(SLIME_FIELD, 'meadow', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], MEADOW_SPECS, MEADOW_DROPS);
const MUSHROOM_STAGES = makeStages(MUSHROOM_FOREST, 'mushroom', [10, 11, 12, 13, 14, 15, 16, 17, 18, 19], MUSHROOM_SPECS, MUSHROOM_DROPS);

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
  return stage.monsters.filter((m) => m !== stage.stageBoss);
}
