/**
 * The balance bot's brain, shared by tools/sim-bot.ts (one stage, many runs) and tools/sim-zones.ts (every zone stage).
 * It plays whole runs of src/sim with no screen: kites crowds, dodges warning circles, spore orbs, wolf lanes, arrows and the
 * slimes' tells (a crouching slime's line, a swelling boom slime, a spat glob's landing ring),
 * grabs nearby gems, drinks a potion when hurt, and picks level-up cards with a simple priority. It is not a good player,
 * so read the numbers against each other (and against the targets in docs/03-stages-monsters.md), not as a promise.
 */
import { isClassId, type ClassId } from '../src/data/classes';
import { stageById, type StageDef } from '../src/data/stages';
import { ZONES, zoneStageById, type ZoneStage } from '../src/data/zones';
import type { PassiveId } from '../src/data/passives';
import type { FullStats, GearBaseId, RarityId } from '../src/data/gear';
import { sumStats, type GearItem } from '../src/sim/gear';
import type { Choice, Enemy } from '../src/sim/types';
import { World } from '../src/sim/world';

export { isClassId };
export type { ClassId };

const STEP_LIMIT = 60 * 60 * 20;

/** A stage by its map id (`slimeField`) or zone stage id (`meadow-7`). */
export function resolveStage(id: string): { stage: StageDef; recommendedLevel: number | null; zoneStage: ZoneStage | null } {
  const zs = zoneStageById(id);
  if (zs) return { stage: zs.def, recommendedLevel: zs.recommendedLevel, zoneStage: zs };
  return { stage: stageById(id), recommendedLevel: null, zoneStage: null };
}

/**
 * Steering: run from warning circles, poison, spore clouds, spore orbs, wolf lanes and arrows; keep a little room round
 * monsters (less round slow ones, which the hero has to walk up to to hit); otherwise walk toward the crowd, strafing once
 * close, and pick up gems when nothing is near.
 */
export function steer(world: World): void {
  const p = world.player;
  let ax = 0;
  let ay = 0;
  for (const fx of world.effects) {
    if (fx.kind !== 'telegraph') continue;
    const dx = p.x - fx.x;
    const dy = p.y - fx.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < fx.radius + 60) {
      ax += (dx / d) * 4;
      ay += (dy / d) * 4;
    }
  }
  for (const h of world.hazards) {
    if (h.kind === 'spore' || h.dps > 0 || (h.slow ?? 0) > 0) {
      const dx = p.x - h.x;
      const dy = p.y - h.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < h.radius + 30) {
        ax += (dx / d) * 2;
        ay += (dy / d) * 2;
      }
    }
  }
  for (const orb of world.boss?.queen?.orbs ?? []) {
    const dx = p.x - orb.x;
    const dy = p.y - orb.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 80) {
      ax += (dx / d) * 4;
      ay += (dy / d) * 4;
    }
  }
  // Arrows: step sideways, off the line, when one is coming within the next moment.
  for (const a of world.arrows) {
    const rx = p.x - a.x;
    const ry = p.y - a.y;
    const speed2 = a.vx * a.vx + a.vy * a.vy || 1;
    const t = (rx * a.vx + ry * a.vy) / speed2;
    if (t < 0 || t > 1.4) continue;
    const cross = (a.vx * ry - a.vy * rx) / Math.sqrt(speed2);
    if (Math.abs(cross) > 36) continue;
    const side = cross >= 0 ? 1 : -1;
    const len = Math.sqrt(speed2);
    // The line's unit normal is (-vy, vx) / len; `cross` is the hero's distance along it, so step the way it points.
    ax += (-a.vy / len) * side * 2.5;
    ay += (a.vx / len) * side * 2.5;
  }
  // A wolf or the Alpha crouching: leave the lane it points down.
  for (const e of world.enemies) {
    if (!e.alive || e.act !== 1 || e.def.ai?.kind !== 'wolf') continue;
    const rx = p.x - e.x;
    const ry = p.y - e.y;
    const along = rx * e.dirX + ry * e.dirY;
    if (along < 0 || along > 260) continue;
    const cross = rx * e.dirY - ry * e.dirX;
    if (Math.abs(cross) > 40) continue;
    const side = cross >= 0 ? 1 : -1;
    ax += e.dirY * side * 3;
    ay += -e.dirX * side * 3;
  }
  // Slimes (src/sim/slime.ts): leave a spat glob's landing ring, run from a swelling boom slime, step off a crouching slime's line.
  for (const g of world.globs) {
    // Only when it is about to land, and keep going the way the hero faces when it is right underfoot (no blind run).
    if (g.time - g.t > 0.55) continue;
    const dx = p.x - g.tx;
    const dy = p.y - g.ty;
    const d = Math.hypot(dx, dy);
    if (d >= g.splash + 20) continue;
    const ux = d > 4 ? dx / d : p.faceX;
    const uy = d > 4 ? dy / d : p.faceY;
    ax += ux * 2.5;
    ay += uy * 2.5;
  }
  for (const e of world.enemies) {
    const ai = e.def.ai;
    if (!e.alive || e.act !== 1 || ai?.kind !== 'slime' || !ai.attack) continue;
    const rx = p.x - e.x;
    const ry = p.y - e.y;
    if (ai.attack.kind === 'boom') {
      const d = Math.hypot(rx, ry) || 1;
      if (d < ai.attack.radius * Math.sqrt(e.scale) + 40) {
        ax += (rx / d) * 4;
        ay += (ry / d) * 4;
      }
      continue;
    }
    if (ai.attack.kind !== 'bump') continue;
    const along = rx * e.dirX + ry * e.dirY;
    if (along < 0 || along > ai.attack.leapSpeed * ai.attack.leapTime + 40) continue;
    const cross = rx * e.dirY - ry * e.dirX;
    if (Math.abs(cross) > 34) continue;
    const side = cross >= 0 ? 1 : -1;
    ax += e.dirY * side * 3;
    ay += -e.dirX * side * 3;
  }
  // A melee hero has to stand close to a boss to hurt it (the boss's own touch hurts, so just outside it); a caster stays well back.
  const bossMargin = p.classId === 'warrior' ? 32 : 90;
  let nearest = Infinity;
  let nearestSlow = false;
  let nx = 0;
  let ny = 0;
  let count = 0;
  // The push of the crowd's touch range, kept apart so a chase (a carrier getting away) can mostly ignore it.
  let pushX = 0;
  let pushY = 0;
  for (const e of world.enemies) {
    if (!e.alive || e.z > 10) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const touch = e.radius + p.radius + (e.def.boss ? bossMargin : e.speed < 60 ? 16 : 34);
    if (d < touch) {
      pushX -= (dx / d) * (1 + (touch - d) / 20);
      pushY -= (dy / d) * (1 + (touch - d) / 20);
    }
    if (d < 420) count++;
    if (d < nearest) {
      nearest = d;
      nearestSlow = e.speed < 60;
      nx = dx / d;
      ny = dy / d;
    }
  }
  // A bandit raid: the crates are what counts. Wait at the camp and meet the raiders as they come for it; run down a carrier
  // that is getting away; don't chase the rest across the map.
  const camp = world.objective?.def.kind === 'raid' ? world.objective.focus() : null;
  let hunt: Enemy | null = null;
  if (camp) {
    let bestScore = Infinity;
    for (const e of world.enemies) {
      if (!e.alive || e.def.ai?.kind !== 'raider') continue;
      const toMe = Math.hypot(e.x - p.x, e.y - p.y);
      const toCamp = Math.hypot(e.x - camp.x, e.y - camp.y);
      if (e.goal < 0 && toCamp > 380) continue;
      const score = toMe - (e.goal >= 0 ? 400 : 0);
      if (score < bestScore) {
        bestScore = score;
        hunt = e;
      }
    }
  }
  if (!hunt) {
    // Archers keep their distance and pelt the hero until someone goes after them: nearest one in bow range first.
    let bestArcher = 320;
    for (const e of world.enemies) {
      if (!e.alive || e.def.ai?.kind !== 'archer') continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < bestArcher) {
        bestArcher = d;
        hunt = e;
      }
    }
  }
  const carrier = hunt !== null && (hunt as Enemy).goal >= 0;
  const crowd = carrier ? 0.25 : 1;
  ax += pushX * crowd;
  ay += pushY * crowd;
  if (hunt && (carrier || Math.hypot(ax, ay) < 1.2)) {
    const hx = hunt.x - p.x;
    const hy = hunt.y - p.y;
    const hd = Math.hypot(hx, hy) || 1;
    if (hd > 45) {
      const w = carrier ? 3 : 1.6;
      ax += (hx / hd) * w;
      ay += (hy / hd) * w;
    }
  } else if (Math.hypot(ax, ay) < 0.5 && count > 0) {
    // Nothing pressing: walk up to the nearest monster until it is just in reach (the crowd's own push keeps the hero off
    // its touch), then circle it so the hero's hits keep landing.
    if (nearest > (nearestSlow ? 50 : 70)) {
      ax += nx;
      ay += ny;
    } else {
      ax += -ny;
      ay += nx;
    }
  }
  // Escort, defend and raid stages: the wagon, the farm or the camp is what counts, so drift back toward it when far away.
  const guard = world.objective?.focus() ?? null;
  if (guard) {
    const gx = guard.x - p.x;
    const gy = guard.y - p.y;
    const gd = Math.hypot(gx, gy) || 1;
    // A raid's camp holds the hero closer than a wagon road or a farm does.
    const slack = camp ? 120 : 260;
    if (gd > slack) {
      const pull = 1 + (gd - slack) / 200;
      ax += (gx / gd) * pull;
      ay += (gy / gd) * pull;
    }
  }
  if (Math.hypot(ax, ay) < 0.2) {
    let best = 400;
    for (const g of world.pickups) {
      const d = Math.hypot(g.x - p.x, g.y - p.y);
      if (d < best) {
        best = d;
        ax = (g.x - p.x) / d;
        ay = (g.y - p.y) / d;
      }
    }
  }
  const walk = world.map.walk;
  if (Math.abs(p.x) > walk * 0.8) ax -= Math.sign(p.x) * 2;
  if (Math.abs(p.y) > walk * 0.8) ay -= Math.sign(p.y) * 2;
  if (Math.hypot(ax, ay) < 0.2) {
    ax = -p.faceY || 0.3;
    ay = p.faceX || 0.3;
  }
  const len = Math.hypot(ax, ay) || 1;
  world.input.x = ax / len;
  world.input.y = ay / len;
}

/**
 * Escort and defend stages: a player who really guards the wagon or farm (src/sim/objectives.ts makes about 60% of the monsters
 * on an escort stage, and all of them on a defend stage, walk up to it and hit it). Called after `steer`: heads for the
 * raider nearest to the hero among those at the target, and stays within ~150 px of it. Without this the bot just fights
 * whatever is near and loses these stages, as a careless player would.
 */
export function guardTarget(world: World): void {
  const objective = world.objective;
  const t = objective?.target;
  if (!objective || !t) return;
  const p = world.player;
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  for (const e of world.enemies) {
    if (!e.alive || e.z > 10 || !objective.isRaider(e)) continue;
    if (Math.hypot(e.x - t.x, e.y - t.y) > t.radius + 150) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      best = e;
    }
  }
  const away = Math.hypot(t.x - p.x, t.y - p.y);
  let ax = world.input.x;
  let ay = world.input.y;
  if (best && bestDist > 50) {
    ax += ((best.x - p.x) / bestDist) * 1.4;
    ay += ((best.y - p.y) / bestDist) * 1.4;
  } else if (best) {
    ax += (-(best.y - p.y) / bestDist) * 0.8;
    ay += ((best.x - p.x) / bestDist) * 0.8;
  }
  if (away > 150) {
    ax += ((t.x - p.x) / away) * (1 + (away - 150) / 150);
    ay += ((t.y - p.y) / away) * (1 + (away - 150) / 150);
  }
  const len = Math.hypot(ax, ay) || 1;
  world.input.x = ax / len;
  world.input.y = ay / len;
}

/** Passives in the order a sensible player takes them: damage and toughness first. */
const PASSIVE_ORDER: readonly PassiveId[] = ['power', 'vitality', 'haste', 'reach', 'guard', 'focus', 'swift', 'regen', 'wisdom', 'magnet'];

/** The card a sensible player takes: a new skill while a slot is free, then upgrades to what they own, then passives by use. */
export function pickCard(world: World): number {
  const p = world.player;
  const choices: readonly Choice[] = world.choices;
  const owned = (id: string) => id === p.basic.id || p.skills.some((s) => s.id === id);
  let best = 0;
  let bestScore = -Infinity;
  choices.forEach((c, i) => {
    let score = 0;
    if (c.kind === 'skill') score = owned(c.id) ? 60 + c.level : 100;
    else if (c.kind === 'passive') score = 80 - PASSIVE_ORDER.indexOf(c.id) * 4 - (c.level - 1) * 3;
    else score = 10;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

export interface Result {
  won: boolean;
  time: number;
  level: number;
  kills: number;
  bossHpRatio: number;
  bossReachedAt: number;
  minHpRatio: number;
  failedBy: 'objective' | null;
  objectiveRatio: number | null;
  /** The most monsters on the field at once, and the average over the second half of the wave (before the boss). */
  peakMonsters: number;
  avgMonsters: number;
}

export interface PlayOptions {
  stage: StageDef;
  seed: number;
  classId: ClassId;
  charLevel: number;
  /** Stats of the worn gear (kitFor); left out = no gear. */
  gear?: FullStats;
  /** Called after each step when set (the CLI's TRACE and DEBUG output). */
  onStep?: (world: World, hpBefore: number, i: number) => void;
}

export function play(opts: PlayOptions): Result {
  const world = new World({ stage: opts.stage, seed: opts.seed, spawnRadius: 600, classId: opts.classId, charLevel: opts.charLevel, gear: opts.gear });
  world.autoCast = true;
  let minHp = 1;
  let bossReachedAt = -1;
  let bossHp = 1;
  let peakMonsters = 0;
  let sumMonsters = 0;
  let samples = 0;
  for (let i = 0; i < STEP_LIMIT && (world.phase === 'playing' || world.phase === 'choosing'); i++) {
    if (world.phase === 'choosing') {
      world.choose(pickCard(world));
      continue;
    }
    if (i % 3 === 0) {
      steer(world);
      guardTarget(world);
      if (world.player.hp < world.player.maxHp * 0.45) world.usePotion();
    }
    const hpBefore = world.player.hp;
    world.step();
    opts.onStep?.(world, hpBefore, i);
    minHp = Math.min(minHp, world.player.hp / world.player.maxHp);
    peakMonsters = Math.max(peakMonsters, world.enemyCount);
    if (!world.boss && world.time >= opts.stage.bossAt * 0.5) {
      sumMonsters += world.enemyCount;
      samples++;
    }
    if (world.boss && bossReachedAt < 0) bossReachedAt = world.time;
    if (world.boss) bossHp = Math.max(0, world.boss.enemy.hp / world.boss.enemy.maxHp);
  }
  const s = world.summary();
  return { won: s.won, time: s.time, level: s.level, kills: s.kills, bossHpRatio: bossHp, bossReachedAt, minHpRatio: minHp, failedBy: s.failedBy, objectiveRatio: s.objectiveRatio, peakMonsters, avgMonsters: samples ? sumMonsters / samples : 0 };
}

/**
 * HPSTEP=0.06 DMGSTEP=0.03 in the environment tries other per-stage toughness growth (monster HP and touch damage rise by
 * that much for each stage after the first) without editing src/data/zones.ts. Call once per stage before playing it.
 */
export function applyEnvSteps(stage: ZoneStage): void {
  const def = stage.def as unknown as { monsterHpMul?: number; monsterDmgMul?: number };
  if (process.env.HPSTEP !== undefined) def.monsterHpMul = 1 + Number(process.env.HPSTEP) * (stage.index - 1);
  if (process.env.DMGSTEP !== undefined) def.monsterDmgMul = 1 + Number(process.env.DMGSTEP) * (stage.index - 1);
  // MIGHT=0.3 makes every monster that much "mightier" on top of the stage's own number (touch damage times it, HP times its square root).
  if (process.env.MIGHT !== undefined) {
    const m = Number(process.env.MIGHT) || 1;
    def.monsterHpMul = (def.monsterHpMul ?? 1) * Math.sqrt(m);
    def.monsterDmgMul = (def.monsterDmgMul ?? 1) * m;
  }
}

/**
 * What gear the bot wears (the GEAR environment variable of the tools):
 *   none     nothing at all (a new character).
 *   plain    the meadow's plain set for the class (Common/Good pieces, tier 1, +3 on average) with plain legs and a ring: what a
 *            player has after farming the first stages for a while.
 *   special  the zone's next step up: on a meadow stage the meadow's special set (Rare, tier 1, +5); on a mushroom stage the
 *            mushroom's plain set (Good, tier 2, +3). What a player has after farming the zone and the one before it.
 * (kit and -1/+1: the older "typical player" kit of `kitFor`, still used by tools/sim-bot.ts.)
 */
export type Loadout = 'none' | 'plain' | 'special';
export const LOADOUTS: readonly Loadout[] = ['none', 'plain', 'special'];
export function isLoadout(value: unknown): value is Loadout {
  return value === 'none' || value === 'plain' || value === 'special';
}

/**
 * The win rate the balance bot should reach on each stage with a character at the stage's recommended level, for each loadout
 * (the targets of docs/03-stages-monsters.md). The owner's playtest said: a character with no gear should find the late stages
 * hard enough to go back and farm items first; the zone's own gear should make them about even.
 */
const WIN_TARGETS: Record<Loadout, Record<string, readonly number[]>> = {
  none: {
    meadow: [0.85, 0.8, 0.72, 0.55, 0.3, 0.38, 0.33, 0.27, 0.22, 0.1],
    mushroom: [0.14, 0.13, 0.12, 0.11, 0.08, 0.09, 0.08, 0.07, 0.06, 0.04],
  },
  plain: {
    meadow: [0.97, 0.95, 0.92, 0.85, 0.6, 0.68, 0.62, 0.58, 0.52, 0.45],
    mushroom: [0.55, 0.52, 0.48, 0.4, 0.3, 0.28, 0.25, 0.22, 0.2, 0.16],
  },
  special: {
    meadow: [0.99, 0.98, 0.97, 0.94, 0.8, 0.85, 0.82, 0.8, 0.78, 0.75],
    mushroom: [0.85, 0.8, 0.72, 0.62, 0.5, 0.5, 0.46, 0.42, 0.38, 0.35],
  },
};

/** The loadout each stage's own balance is tuned for (tools/tune-zones.ts): the one a player is likely to wear there. */
export function primaryLoadout(stage: ZoneStage): Loadout {
  if (stage.zone === 'meadow') return stage.index === 10 ? 'plain' : 'none';
  return stage.index <= 4 ? 'plain' : 'special';
}

export function targetFor(stage: ZoneStage, loadout: Loadout = primaryLoadout(stage)): number {
  return WIN_TARGETS[loadout][stage.zone]?.[stage.index - 1] ?? 0.5;
}

/** Piece lists per loadout step and class: the five class pieces, then legs and a ring. */
const SET_KITS: Record<'meadowPlain' | 'meadowSpecial' | 'mushroomPlain', Record<ClassId, readonly GearBaseId[]>> = {
  meadowPlain: {
    warrior: ['swordIron', 'shieldWood', 'helmIron', 'armorIron', 'bootsIron', 'greavesIron', 'ringGuardian'],
    mage: ['wandOak', 'spellbook', 'hatCloth', 'robeCloth', 'bootsApprentice', 'pantsCloth', 'ringRuby'],
  },
  meadowSpecial: {
    warrior: ['swordKnight', 'shieldTower', 'helmCaravan', 'armorCaravan', 'bootsCaravan', 'greavesPlate', 'ringSun'],
    mage: ['wandCrystal', 'tomeArcane', 'hatWizard', 'robeArcane', 'bootsSage', 'pantsTraveler', 'ringEmerald'],
  },
  mushroomPlain: {
    warrior: ['swordFang', 'shieldHide', 'helmHide', 'armorHide', 'bootsHide', 'greavesMoss', 'ringSapphire'],
    mage: ['wandTwig', 'spellbookMoss', 'capMushroom', 'robeMoss', 'bootsMoss', 'pantsRanger', 'ringBat'],
  },
};

/** The stats of a loadout at a zone stage (no random extra stats on the pieces, so a real player's gear is a little stronger; set bonuses count). */
export function loadoutStats(stage: ZoneStage, classId: ClassId, loadout: Loadout): FullStats | undefined {
  if (loadout === 'none') return undefined;
  const mushroom = stage.zone === 'mushroom';
  const spec =
    loadout === 'plain'
      ? { kit: SET_KITS.meadowPlain, tier: 1, rarity: 'good' as RarityId, plus: 3 }
      : mushroom
        ? { kit: SET_KITS.mushroomPlain, tier: 2, rarity: 'good' as RarityId, plus: 3 }
        : { kit: SET_KITS.meadowSpecial, tier: 1, rarity: 'rare' as RarityId, plus: 5 };
  const items: GearItem[] = spec.kit[classId].map((base, i) => ({ id: `kit${i}`, base, tier: spec.tier, rarity: spec.rarity, plus: spec.plus, subs: [] }));
  return sumStats(items);
}

/**
 * The gear for a run: GEAR=none|plain|special picks a loadout, GEAR=primary the stage's own (tools/tune-zones.ts), and GEAR left out
 * or any number the older typical-player kit (kitFor).
 */
export function gearFor(stage: ZoneStage, classId: ClassId): FullStats | undefined {
  const mode = process.env.GEAR ?? 'none';
  if (isLoadout(mode)) return loadoutStats(stage, classId, mode);
  if (mode === 'primary') return loadoutStats(stage, classId, primaryLoadout(stage));
  return kitFor(stage, classId);
}

/** The pieces a class wears, in the order a player fills the slots: weapon, left hand, head, body, then legs, feet, ring. */
const KIT_PIECES: Record<ClassId, readonly GearBaseId[]> = {
  warrior: ['swordIron', 'shieldWood', 'helmIron', 'armorIron', 'greavesIron', 'bootsIron', 'ringRuby'],
  mage: ['wandOak', 'spellbook', 'hatCloth', 'robeCloth', 'pantsCloth', 'bootsLeather', 'ringRuby'],
};

const NEXT_RARITY: Record<RarityId, RarityId> = { common: 'good', good: 'rare', rare: 'epic', epic: 'legendary', legendary: 'legendary' };

/**
 * The gear a typical player wears at a zone stage: the starter set at the first stages, then legs and boots, then a ring;
 * rarity and enhancement climb with the stage, and each zone's gear is one tier up and one rarity better than the last's.
 * The pieces carry no random extra stats (so a real player's gear is a little stronger), and no set bonuses.
 * GEAR=none in the environment plays with no gear at all; GEAR=-1 or GEAR=+1 takes the kit of a stage earlier or later.
 */
export function kitFor(stage: ZoneStage, classId: ClassId): FullStats | undefined {
  const shift = Number(process.env.GEAR ?? 0) || 0;
  const n = Math.max(1, Math.min(10, stage.index + shift));
  const zoneNo = Math.max(1, ZONES.findIndex((z) => z.id === stage.zone) + 1);
  const pieces = n <= 2 ? 4 : n <= 4 ? 6 : 7;
  let rarity: RarityId = n <= 2 ? 'common' : n <= 6 ? 'good' : 'rare';
  for (let z = 1; z < zoneNo; z++) rarity = NEXT_RARITY[rarity];
  const plus = Math.floor((n - 1) / 2);
  const items: GearItem[] = KIT_PIECES[classId].slice(0, pieces).map((base, i) => ({ id: `kit${i}`, base, tier: zoneNo, rarity, plus, subs: [] }));
  return sumStats(items);
}
