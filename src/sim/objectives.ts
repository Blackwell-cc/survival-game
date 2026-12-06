import { ELITE } from '../data/monsters';
import type { ObjectiveDef } from '../data/stages';
import { DT } from './constants';
import type { Steer } from './behaviour';
import type { Enemy } from './types';
import type { World } from './world';

/**
 * Stage themes on top of the survival run (docs/03-stages-monsters.md "แผนที่โลก"): escort a wagon, defend a farm,
 * stop a bandit raid. Pure rules, no Phaser; World owns one Objective per run and calls `update` every tick.
 * The pictures are drawn by src/render/objectiveFx.ts from the fields below.
 *
 * - escort: a wagon follows a path. Every normal monster gets a role when it appears: about 60% are "raiders" that walk
 *   to the wagon, stop beside it and hit it on a timer; the other 40% chase the hero as usual. Bosses always chase the
 *   hero. Many monsters at once block the wagon (it slows down). It arrives after `seconds` of free driving: that wins.
 *   HP 0 loses.
 * - defend: a fixed structure (farm, granary). Every normal monster is a raider; the hero has to intercept them. HP 0
 *   loses, the stage's timer (`winAt`, or `bossAt` when the stage ends with a boss) wins.
 * - Once the result is 'won' or 'lost' the wagon or farm takes no more damage and nobody aims at it any more.
 *   `result` flips to 'won' once; World.updateObjective reads it (a boss may follow).
 * - raid: crates stand in a camp. Bandits (monster 'bandit') run to the nearest free crate, grab it and run for the
 *   camp's edge. Kill the carrier and the crate goes back. Fewer than `needed` crates left loses; lasting until
 *   `winAt` with enough crates left wins.
 * - wolves has no objective (fast waves live in the stage's spawn data).
 */

/** Seconds between extra monsters that appear round the wagon or farm, so it is never safe to ignore. */
const PRESSURE_DEFAULT = 9;
/** The wagon drives at this share of its speed while two or more monsters hold it up. */
const BLOCKED_DEFAULT = 0.5;
/** A bandit carrying a crate has escaped this far from the camp. */
const FLEE_DEFAULT = 1000;

/**
 * The balance knobs of escort, defend and raid stages (a plain object so a test console can try other values).
 * - wagonShare / farmShare: the share of normal monsters that go for the wagon / the farm (the rest chase the hero).
 * - strikeEvery: seconds between one raider's blows once it stands at the target.
 * - strike / farmStrike: a blow's damage on the wagon / the farm as a share of the monster's touch damage (the farm is
 *   hit by every monster, not 60% of them, and is sturdier per blow). The touch damage here leaves out the horde's `might`
 *   (blowDamage). Round 8 (owner 2026-12-06): the first escort wagon barely took damage, so a slime's blow now costs it about
 *   0.05% and the balance bot ends meadow-3 with about 65% left; the farm in meadow-4 ends about 35% (it was about 45%).
 * - reachExtra: how far past the target's edge a monster can still hit it.
 */
export const TUNE = {
  pressureEvery: PRESSURE_DEFAULT,
  blockedSpeed: BLOCKED_DEFAULT,
  fleeDistance: FLEE_DEFAULT,
  raidGrowth: 8,
  wagonShare: 0.6,
  farmShare: 1,
  strikeEvery: 1,
  strike: 0.17,
  farmStrike: 0.04,
  reachExtra: 12,
};

/** A fixed number between 0 and 1 for a monster id (an integer hash, so the role never changes and uses no random draw). */
export function roleRoll(id: number, salt = 0): number {
  let h = Math.imul(id + 0x9e3779b9 + salt * 0x632be5ab, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** A bandit grabs a crate when this close. */
const GRAB_RANGE = 26;
/** Bandits appear this far from the camp. */
const RAID_SPAWN_DISTANCE = 660;
/** Raid waves may go this far over the stage's monster cap. */
const RAID_HEADROOM = 30;
const WAGON_RADIUS = 46;
const FARM_RADIUS = 40;

/** The wagon or the farm: something with HP that monsters attack. */
export interface ObjectiveTarget {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  hp: number;
  maxHp: number;
  radius: number;
  /** Seconds of red flash left after a blow. */
  hit: number;
  /** The wagon is rolling (draws its walk frames). */
  moving: boolean;
  /** 1 facing right, -1 left. */
  face: 1 | -1;
}

/** One blow on the wagon or farm: where the monster stood, for the sparks the picture draws. `seq` counts up. */
export interface Strike {
  x: number;
  y: number;
  seq: number;
}

/** Strikes kept for the picture to catch up on (it reads those newer than the last `seq` it saw). */
const STRIKES_KEPT = 24;

/** A crate in the raid camp. */
export interface RaidCrate {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  /** false once a bandit got away with it. */
  alive: boolean;
  /** Id of the bandit carrying it, or 0. */
  carrier: number;
}

export type ObjectiveResult = 'running' | 'won' | 'lost';

const RAID_STEER: Steer = { dirX: 0, dirY: 0, speedMul: 1, fly: false };

/** What a bandit does this tick (called from steerEnemy): its raid heading, or null to chase the hero. */
export function raiderOr(world: World, e: Enemy): Steer | null {
  return world.objective?.steerRaider(world, e) ?? null;
}

export class Objective {
  readonly def: ObjectiveDef;
  result: ObjectiveResult = 'running';
  /** Escort and defend. */
  target: ObjectiveTarget | null = null;
  /** Raid. */
  readonly crates: RaidCrate[] = [];
  /** Raid: crates carried off for good. */
  stolen = 0;
  /** Escort: 0 at the start, 1 at the end of the path. */
  progress = 0;
  /** Escort and defend: the latest blows on the target (newest last), for sparks and the sound. */
  readonly strikes: Strike[] = [];
  /** Total blows so far (the `seq` of the newest strike). */
  strikeCount = 0;

  private readonly path: readonly (readonly [number, number])[];
  private readonly speed: number;
  private segment = 0;
  private pressure = 2;
  private nextRaid = 0;
  private raids = 0;
  /** Monster id → the world time of its next blow on the target. */
  private readonly nextBlow = new Map<number, number>();
  private pruneAt = 5;
  private warnedHalf = false;
  private warnedLow = false;

  constructor(def: ObjectiveDef) {
    this.def = def;
    if (def.kind === 'escort') {
      this.path = def.path;
      let length = 0;
      for (let i = 1; i < def.path.length; i++) length += Math.hypot(def.path[i][0] - def.path[i - 1][0], def.path[i][1] - def.path[i - 1][1]);
      this.speed = length / Math.max(30, def.seconds);
      const [x, y] = def.path[0];
      this.target = { x, y, prevX: x, prevY: y, hp: def.hp, maxHp: def.hp, radius: WAGON_RADIUS, hit: 0, moving: false, face: 1 };
    } else {
      this.path = [];
      this.speed = 0;
      if (def.kind === 'defend') {
        const [x, y] = def.at;
        this.target = { x, y, prevX: x, prevY: y, hp: def.hp, maxHp: def.hp, radius: FARM_RADIUS, hit: 0, moving: false, face: 1 };
      } else {
        const [cx, cy] = def.camp;
        for (let i = 0; i < def.crates; i++) {
          const angle = (i / def.crates) * Math.PI * 2 + 0.4;
          const ring = i % 2 === 0 ? 130 : 190;
          const x = cx + Math.cos(angle) * ring;
          const y = cy + Math.sin(angle) * ring * 0.8;
          this.crates.push({ homeX: x, homeY: y, x, y, alive: true, carrier: 0 });
        }
        this.nextRaid = def.firstAt;
      }
    }
  }

  /** Crates still in the camp or in a bandit's hands. */
  get cratesLeft(): number {
    let n = 0;
    for (const c of this.crates) if (c.alive) n++;
    return n;
  }

  /** How well the objective stands, 0–1: the wagon's or farm's HP, or the share of crates kept. */
  ratio(): number {
    if (this.target) return this.target.maxHp > 0 ? Math.max(0, this.target.hp / this.target.maxHp) : 0;
    return this.crates.length > 0 ? this.cratesLeft / this.crates.length : 1;
  }

  /** Where the pictures put the compass arrow for "go here": the wagon, the farm, or the camp's middle. */
  focus(): { x: number; y: number } {
    if (this.target) return this.target;
    if (this.def.kind === 'raid') return { x: this.def.camp[0], y: this.def.camp[1] };
    return { x: 0, y: 0 };
  }

  update(world: World): void {
    if (this.result !== 'running') return;
    const def = this.def;
    if (def.kind === 'raid') this.updateRaid(world, def);
    else this.updateTarget(world, def);
  }

  /**
   * Is this monster a raider, one that goes for the wagon or farm instead of the hero? Decided once by its id (about
   * `TUNE.wagonShare` of them on an escort stage, `TUNE.farmShare` on a defend stage); bosses always chase the hero.
   */
  isRaider(e: Enemy): boolean {
    if (e.def.boss) return false;
    const share = this.def.kind === 'defend' ? TUNE.farmShare : TUNE.wagonShare;
    return share >= 1 || roleRoll(e.id) < share;
  }

  /** Where a monster should go instead of the hero: the wagon or farm for a raider, null to chase the hero (or once the stage is decided). */
  aimFor(e: Enemy): ObjectiveTarget | null {
    const t = this.target;
    if (!t || this.result !== 'running' || !this.isRaider(e)) return null;
    return t;
  }

  /** A bandit's heading in a raid, or null to walk at the hero like anyone else (outside a raid they are plain chasers). */
  steerRaider(world: World, e: Enemy): Steer | null {
    const def = this.def;
    if (def.kind !== 'raid' || this.result !== 'running') return null;
    const flee = e.def.ai?.kind === 'raider' ? e.def.ai.fleeSpeed : 1.2;
    if (e.goal >= 0) {
      // Carrying a crate: straight away from the camp, over the bushes.
      const fx = e.x - def.camp[0];
      const fy = e.y - def.camp[1];
      const len = Math.hypot(fx, fy) || 1;
      RAID_STEER.dirX = fx / len;
      RAID_STEER.dirY = fy / len;
      RAID_STEER.speedMul = flee;
      RAID_STEER.fly = true;
      return RAID_STEER;
    }
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < this.crates.length; i++) {
      const c = this.crates[i];
      if (!c.alive || c.carrier !== 0) continue;
      const d = (c.x - e.x) ** 2 + (c.y - e.y) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    if (best < 0) return null;
    const c = this.crates[best];
    const dist = Math.sqrt(bestDist) || 1;
    if (dist < GRAB_RANGE) {
      c.carrier = e.id;
      e.goal = best;
      world.emit({ type: 'objective', what: 'grab', x: c.x, y: c.y });
    }
    RAID_STEER.dirX = (c.x - e.x) / dist;
    RAID_STEER.dirY = (c.y - e.y) / dist;
    RAID_STEER.speedMul = 1;
    RAID_STEER.fly = false;
    return RAID_STEER;
  }

  // ---------------------------------------------------------------- escort and defend

  private updateTarget(world: World, def: Extract<ObjectiveDef, { kind: 'escort' | 'defend' }>): void {
    const t = this.target;
    if (!t) return;
    t.prevX = t.x;
    t.prevY = t.y;
    if (t.hit > 0) t.hit -= DT;

    // Anyone standing on the wagon holds it up; raiders that have reached it also hit it, one blow each per `strikeEvery`.
    let near = 0;
    world.forEachEnemyNear(t.x, t.y, t.radius, (e) => {
      if (e.z <= 10) near++;
    });
    this.blows(world, t);
    this.prune(world.time);
    if (t.hp <= 0) {
      t.hp = 0;
      this.result = 'lost';
      world.emit({ type: 'objective', what: 'failed', x: t.x, y: t.y });
      return;
    }
    this.warn(world, t);

    // A farm that outlasted the stage's clock is saved (the wagon is won on arrival, in drive()).
    if (def.kind === 'defend') {
      const until = world.stage.winAt ?? world.stage.bossAt;
      if (world.time >= until) {
        this.result = 'won';
        world.emit({ type: 'objective', what: 'done', x: t.x, y: t.y });
        return;
      }
    }

    if (def.kind === 'escort') this.drive(world, near);

    this.pressure -= DT;
    if (this.pressure <= 0) {
      this.pressure = TUNE.pressureEvery;
      world.spawnMixAround(t.x, t.y, world.spawnRadius + 40, 1 + Math.floor(world.time / 100));
    }
  }

  /**
   * One raider's blow before the strike share: the monster's own touch damage, the elite bonus and the stage's
   * `objectiveDmgMul`, but not the horde's `might` (that only scales how hard the horde hits the hero).
   */
  private blowDamage(world: World, e: Enemy): number {
    const stage = world.stage;
    const mul = stage.objectiveDmgMul ?? stage.monsterDmgMul ?? 1;
    return e.def.damage * mul * (stage.dmgMulBy?.[e.def.id] ?? 1) * (e.elite ? ELITE.damage : 1);
  }

  /** Raiders standing at the target hit it, each on its own timer (the first blow comes a moment after it arrives). */
  private blows(world: World, t: ObjectiveTarget): void {
    const share = this.def.kind === 'defend' ? TUNE.farmStrike : TUNE.strike;
    world.forEachEnemyNear(t.x, t.y, t.radius + TUNE.reachExtra, (e) => {
      if (e.z > 10 || e.stunTime > 0 || !this.isRaider(e)) return;
      const due = this.nextBlow.get(e.id);
      if (due === undefined) {
        this.nextBlow.set(e.id, world.time + TUNE.strikeEvery * (0.25 + 0.75 * roleRoll(e.id, 1)));
        return;
      }
      if (world.time < due) return;
      this.nextBlow.set(e.id, world.time + TUNE.strikeEvery);
      t.hp -= this.blowDamage(world, e) * share;
      t.hit = 0.18;
      this.strikes.push({ x: e.x, y: e.y, seq: ++this.strikeCount });
      if (this.strikes.length > STRIKES_KEPT) this.strikes.shift();
    });
  }

  /** Forgets the timers of monsters that are long gone. */
  private prune(time: number): void {
    if (time < this.pruneAt) return;
    this.pruneAt = time + 5;
    for (const [id, due] of this.nextBlow) if (due < time - 3) this.nextBlow.delete(id);
  }

  /** One warning each when the wagon or farm falls to half and to a quarter of its HP. */
  private warn(world: World, t: ObjectiveTarget): void {
    const ratio = t.maxHp > 0 ? t.hp / t.maxHp : 0;
    if (!this.warnedHalf && ratio <= 0.5) {
      this.warnedHalf = true;
      world.emit({ type: 'objective', what: 'half', x: t.x, y: t.y });
    }
    if (!this.warnedLow && ratio <= 0.25) {
      this.warnedLow = true;
      world.emit({ type: 'objective', what: 'low', x: t.x, y: t.y });
    }
  }

  private drive(world: World, near: number): void {
    const t = this.target;
    if (!t) return;
    let move = this.speed * (near >= 2 ? TUNE.blockedSpeed : 1) * DT;
    t.moving = move > 0 && near < 2;
    while (move > 0 && this.segment < this.path.length - 1) {
      const [tx, ty] = this.path[this.segment + 1];
      const dx = tx - t.x;
      const dy = ty - t.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= move) {
        t.x = tx;
        t.y = ty;
        this.segment++;
        move -= dist;
      } else {
        t.x += (dx / dist) * move;
        t.y += (dy / dist) * move;
        if (Math.abs(dx) > 0.5) t.face = dx >= 0 ? 1 : -1;
        move = 0;
      }
    }
    this.progress = this.pathProgress();
    if (this.segment >= this.path.length - 1) {
      this.progress = 1;
      t.moving = false;
      this.result = 'won';
      world.emit({ type: 'objective', what: 'done', x: t.x, y: t.y });
    }
  }

  private pathProgress(): number {
    const t = this.target;
    if (!t || this.path.length < 2) return 0;
    let total = 0;
    let done = 0;
    for (let i = 1; i < this.path.length; i++) {
      const len = Math.hypot(this.path[i][0] - this.path[i - 1][0], this.path[i][1] - this.path[i - 1][1]);
      total += len;
      if (i <= this.segment) done += len;
      else if (i === this.segment + 1) done += Math.hypot(t.x - this.path[i - 1][0], t.y - this.path[i - 1][1]);
    }
    return total > 0 ? Math.min(1, done / total) : 0;
  }

  // ---------------------------------------------------------------- raid

  private updateRaid(world: World, def: Extract<ObjectiveDef, { kind: 'raid' }>): void {
    // Carriers: follow, escape or drop.
    for (let i = 0; i < this.crates.length; i++) {
      const c = this.crates[i];
      if (!c.alive || c.carrier === 0) continue;
      const bandit = world.enemies.find((e) => e.id === c.carrier && e.alive);
      if (!bandit) {
        // The bandit was beaten: the crate goes back where it belongs.
        c.carrier = 0;
        c.x = c.homeX;
        c.y = c.homeY;
        world.emit({ type: 'objective', what: 'saved', x: c.x, y: c.y });
        continue;
      }
      c.x = bandit.x;
      c.y = bandit.y - 12;
      if (Math.hypot(bandit.x - def.camp[0], bandit.y - def.camp[1]) >= TUNE.fleeDistance) {
        c.alive = false;
        c.carrier = 0;
        this.stolen++;
        world.removeEnemy(bandit);
        world.emit({ type: 'objective', what: 'stolen', x: bandit.x, y: bandit.y });
      }
    }
    if (this.cratesLeft < def.needed) {
      this.result = 'lost';
      world.emit({ type: 'objective', what: 'failed', x: def.camp[0], y: def.camp[1] });
      return;
    }
    // Raid waves: more bandits, a little faster, as the clock runs.
    if (world.time >= this.nextRaid) {
      // The waves grow, but never past the stage's monster cap (with the same headroom as boss minions).
      const want = def.groupMin + world.rng.int(def.groupMax - def.groupMin + 1) + Math.floor(this.raids / TUNE.raidGrowth);
      const count = Math.min(want, world.roomForMonsters(RAID_HEADROOM));
      for (let k = 0; k < count; k++) {
        const angle = world.rng.range(0, Math.PI * 2);
        const at = world.clearSpot(def.camp[0] + Math.cos(angle) * RAID_SPAWN_DISTANCE, def.camp[1] + Math.sin(angle) * RAID_SPAWN_DISTANCE);
        world.spawnEnemy('bandit', at.x, at.y);
      }
      this.raids++;
      this.nextRaid = world.time + Math.max(7, def.every * Math.pow(0.95, this.raids));
    }
  }
}
