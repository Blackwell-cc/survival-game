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
 * - escort: a wagon follows a path. Monsters near it chew on it. Many monsters at once block it (it slows down).
 *   It arrives after `seconds` of free driving: that wins. HP 0 loses.
 * - defend: a fixed farm. Same chewing; HP 0 loses, the stage's `winAt` timer wins.
 * - raid: crates stand in a camp. Bandits (monster 'bandit') run to the nearest free crate, grab it and run for the
 *   camp's edge. Kill the carrier and the crate goes back. Fewer than `needed` crates left loses; lasting until
 *   `winAt` with enough crates left wins.
 * - wolves has no objective (fast waves live in the stage's spawn data).
 */

/** Damage per second one monster does to the wagon or farm, as a share of its touch damage. */
const CHEW_DEFAULT = 0.2;
/**
 * Monsters this close to the wagon or farm turn to it (a third of them keep chasing the hero). Kept small on purpose:
 * a big pull draws the swarm away from the hero, who then neither levels nor protects it (tested with a bot).
 */
const AGGRO_DEFAULT = 24;
/** Seconds between extra monsters that appear round the wagon or farm, so it is never safe to ignore. */
const PRESSURE_DEFAULT = 9;
/** The wagon drives at this share of its speed while two or more monsters hold it up. */
const BLOCKED_DEFAULT = 0.5;
/** A bandit carrying a crate has escaped this far from the camp. */
const FLEE_DEFAULT = 1000;

/** The balance knobs of escort, defend and raid stages (a plain object so a test console can try other values). */
export const TUNE = { chew: CHEW_DEFAULT, aggro: AGGRO_DEFAULT, pressureEvery: PRESSURE_DEFAULT, blockedSpeed: BLOCKED_DEFAULT, fleeDistance: FLEE_DEFAULT, raidGrowth: 8 };

/** A bandit grabs a crate when this close. */
const GRAB_RANGE = 26;
/** Bandits appear this far from the camp. */
const RAID_SPAWN_DISTANCE = 660;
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
  /** Seconds of red flash left after a bite. */
  hit: number;
  /** The wagon is rolling (draws its walk frames). */
  moving: boolean;
  /** 1 facing right, -1 left. */
  face: 1 | -1;
}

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

  private readonly path: readonly (readonly [number, number])[];
  private readonly speed: number;
  private segment = 0;
  private pressure = 2;
  private nextRaid = 0;
  private raids = 0;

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

  /** Where a monster should go instead of the hero: the wagon or farm when it is close, null to chase the hero. */
  aimFor(e: Enemy): ObjectiveTarget | null {
    const t = this.target;
    if (!t || this.result !== 'running' || e.def.boss || e.id % 3 === 0) return null;
    const dx = t.x - e.x;
    const dy = t.y - e.y;
    return dx * dx + dy * dy <= TUNE.aggro * TUNE.aggro ? t : null;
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

    let dps = 0;
    let near = 0;
    world.forEachEnemyNear(t.x, t.y, t.radius, (e) => {
      if (e.z > 10 || e.def.ai?.kind === 'raider') return;
      near++;
      dps += e.damage * TUNE.chew;
    });
    if (dps > 0) {
      t.hp -= dps * DT;
      t.hit = 0.18;
    }
    if (t.hp <= 0) {
      t.hp = 0;
      this.result = 'lost';
      world.emit({ type: 'objective', what: 'failed', x: t.x, y: t.y });
      return;
    }

    if (def.kind === 'escort') this.drive(world, near);

    this.pressure -= DT;
    if (this.pressure <= 0) {
      this.pressure = TUNE.pressureEvery;
      world.spawnMixAround(t.x, t.y, world.spawnRadius + 40, 1 + Math.floor(world.time / 100));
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
      const count = def.groupMin + world.rng.int(def.groupMax - def.groupMin + 1) + Math.floor(this.raids / TUNE.raidGrowth);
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
