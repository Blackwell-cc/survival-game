import { ATK_PER_CHAR_LEVEL, CLASSES, CRIT_MULTIPLIER, HP_PER_CHAR_LEVEL, unlockedSkills, type ClassId } from '../data/classes';
import type { FullStats } from '../data/gear';
import { BIG_GEM_LEVELS, BOMB, BREAD_HEAL, LEAF_HEAL, CHEST, CHEST_LOOT, CRATE, CRATE_LOOT, POTION, type ChestKind, type ItemId } from '../data/items';
import { ELITE, MONSTERS, MONSTER_SIZE, type MonsterId } from '../data/monsters';
import { PASSIVES, type PassiveId } from '../data/passives';
import { MAX_FORM, MAX_SKILL_LEVEL, SKILLS, isAlwaysOn, type SkillId } from '../data/skills';
import { monsterArrivals, RED_WARN_SECONDS, swarmRateMul, type StageDef, type StageEvent } from '../data/stages';
import { updateArrows, type Arrow } from './archer';
import { updateGlobs, type Glob } from './slime';
import { createBossBrain, updateBoss, type BossBrain } from './boss';
import { personalPhase, steerEnemy } from './behaviour';
import { BOSS_STUN_SHARE, DT, GEM } from './constants';
import { SpatialGrid } from './grid';
import { ObstacleIndex, buildMap, objectiveClearZones } from './mapgen';
import { Objective } from './objectives';
import { MAX_CHAR_LEVEL } from './charLevel';
import { SLOT_LEVELS, rollChoices, slotsAt, xpToNext } from './progression';
import { Rng } from './rng';
import { RETRY, fireSkill, updateStrikes } from './skills';
import { updateFrostOrbit, type FrostOrbit } from './frostOrbit';
import type { Choice, Effect, Enemy, GemTier, Hazard, MapLayout, OwnedSkill, Phase, Pickup, PickupKind, Player, Projectile, Prop, SimEvent, Strike } from './types';
import type { LegendBoost } from '../data/prologue';

const PLAYER_RADIUS = 13;
const BASE_PICKUP_RADIUS = 44;
/** Seconds the hero can't be hurt by touch after a hit. */
const HIT_SAFETY = 0.5;
/** Seconds a manual skill press waits for its cooldown to end before it is dropped. */
const CAST_BUFFER = 0.3;
/** Above this many gems on the ground, new EXP is added to existing gems instead. */
const MAX_PICKUPS = 350;
const HEART_CHANCE = 0.005;
/** Largest monster body; grid searches widen by this so big monsters are never missed. */
const MAX_ENEMY_RADIUS = 52;
const WIN_DELAY = 2;
/** Chests are this big (for drawing and for the hero to touch). */
const CHEST_RADIUS = 18;
/** New crates keep at least this far from other props. */
const PROP_SPACING = 48;
/** Monsters bump into obstacles with this share of their body, so crowds flow round trees instead of piling up. */
const ENEMY_BODY = 0.8;
/** How hard a monster stuck against an obstacle slides sideways round it (share of its speed). */
const SLIDE = 0.6;
/** Spawn points are kept this clear of obstacles. */
const SPAWN_CLEARANCE = 16;
/** Highest in-run level the admin panel can set. */
const ADMIN_MAX_LEVEL = 99;
/** Rings may go this far over the stage's monster cap (see roomForMonsters; boss.ts has its own for minions). */
const RING_HEADROOM = 40;

export interface WorldOptions {
  stage: StageDef;
  seed: number;
  /** Distance from the hero where monsters appear: just outside the visible screen. */
  spawnRadius: number;
  classId: ClassId;
  /** Permanent character level from the save. */
  charLevel: number;
  /** Stats from the worn gear (src/sim/bag.ts gearStats); left out = none. */
  gear?: FullStats;
  /** Potions carried in from the village; left out = POTION.start. */
  potions?: number;
  /** The prologue's Hero of Legend (src/data/prologue.ts LEGEND_BOOST); left out = an ordinary hero. */
  legend?: LegendBoost;
}

export interface RunSummary {
  won: boolean;
  time: number;
  kills: number;
  level: number;
  classId: ClassId;
  /** Every point of EXP picked up this run (goes to the character level after the run). */
  xpCollected: number;
  /** A lost run: the wagon or farm fell, or too many crates were stolen, instead of the hero's HP running out. */
  failedBy: 'objective' | null;
  /** Hero HP left, 0–1 (stars on the zone map). */
  hpRatio: number;
  /** Wagon or farm HP left, or crates kept, 0–1; null without an objective. */
  objectiveRatio: number | null;
  /** What the run left behind, for the drops rolled afterwards (src/sim/loot.ts). */
  mapId: string;
  /** The drop table this run pays from: a zone stage's own table, else the map's. */
  dropId: string;
  /** The zone stage played (src/data/zones.ts), or null for the old single maps and test runs. */
  zoneStage: string | null;
  killsBy: Record<string, number>;
  elites: number;
  chests: number;
  /** Potions still carried at the end; they stay with the character. */
  potions: number;
}

/**
 * One run of the game, as plain data and rules. No drawing and no Phaser, so the same code can run on
 * a server later. Call `step()` TICK_RATE times per second; read the arrays to draw.
 */
export class World {
  readonly stage: StageDef;
  readonly rng: Rng;
  readonly player: Player;
  readonly enemies: Enemy[] = [];
  readonly projectiles: Projectile[] = [];
  /** Arrows shot by bandit archers (src/sim/archer.ts). */
  readonly arrows: Arrow[] = [];
  /** Goo spat by poison slimes and rained by King Slime (src/sim/slime.ts). */
  readonly globs: Glob[] = [];
  readonly pickups: Pickup[] = [];
  readonly hazards: Hazard[] = [];
  readonly strikes: Strike[] = [];
  /** Chests and breakable crates/barrels on the field. */
  readonly props: Prop[] = [];
  /** This run's map: edge, obstacles, scenery and landmarks (src/sim/mapgen.ts). */
  readonly map: MapLayout;
  private readonly blockers: ObstacleIndex;
  private readonly pushed = { x: 0, y: 0, nx: 0, ny: 0 };
  effects: Effect[] = [];
  /** The mage's Frost Orbit shards, while the hero has the skill (src/sim/frostOrbit.ts). */
  frost: FrostOrbit | null = null;
  time = 0;
  phase: Phase = 'playing';
  kills = 0;
  /** Run tallies for the drops rolled at the end (summary()). */
  killsBy: Record<string, number> = {};
  elitesKilled = 0;
  chestsOpened = 0;
  /** Stats from worn gear, added in recomputeStats. */
  private readonly gear: FullStats = { hp: 0, atk: 0, def: 0, speed: 0, crit: 0, cdr: 0, magnet: 0 };
  choices: Choice[] = [];
  xpCollected = 0;
  boss: BossBrain | null = null;
  /** The stage's side goal (wagon, farm or raid), or null on plain survival and boss stages. */
  readonly objective: Objective | null;
  /** true once the run was lost to the objective (src/sim/objectives.ts). */
  private failedByObjective = false;
  spawnRadius: number;
  /**
   * Half the visible area in world pixels round the hero (RunScene sets it from the screen; tests keep this guess). Magic
   * Bolt's max form bounces off its edges.
   */
  viewHalfW = 420;
  viewHalfH = 300;
  /** Movement wish from keyboard or joystick, length 0..1. */
  readonly input = { x: 0, y: 0 };
  /** true: slot skills fire on their own. false: they wait for requestCast (keys 1–5 / skill buttons). */
  autoCast = true;
  /** Admin panel (testing only): no damage reaches the hero. */
  godMode = false;
  /** The prologue's Hero of Legend: its number scale, harder and wider skills, the frost saw (src/data/prologue.ts). */
  readonly legend: LegendBoost | null;
  /** Manual presses waiting for their skill: a press just before the cooldown ends still counts. */
  private castQueue: { slot: number; wait: number }[] = [];

  private events: SimEvent[] = [];
  private readonly grid = new SpatialGrid(64, 40, 512);
  private readonly neighbours: number[] = [];
  private readonly searchBuffers: number[][] = [];
  private searchDepth = 0;
  private spawnCarry = 0;
  private nextStageEvent = 0;
  private nextSwarm = 0;
  /** The next Red Zone that has not been warned about yet, and the second the one going on ends (-1: none). */
  private nextWarn = 0;
  private redUntil = -1;
  private nextArrival = 0;
  private readonly arrivals: { at: number; monster: MonsterId }[];
  private nextEnemyId = 1;
  private enemyCount = 0;
  private bossSpawned = false;
  private winTimer = -1;
  private pendingLevels: number[] = [];
  private puddleCarry = 0;
  private nextPropId = 1;
  private propsPlaced = false;
  private nextWoodChest = CHEST.firstWood;
  private nextCrate = CRATE.every;

  constructor(options: WorldOptions) {
    this.stage = options.stage;
    this.legend = options.legend ?? null;
    this.rng = new Rng(options.seed);
    this.spawnRadius = options.spawnRadius;
    this.arrivals = monsterArrivals(options.stage);
    this.map = buildMap(options.stage.map, options.seed, objectiveClearZones(options.stage.objective));
    this.objective = options.stage.objective ? new Objective(options.stage.objective) : null;
    this.blockers = new ObstacleIndex(this.map.obstacles, this.map.half);
    const charLevel = Math.max(1, Math.floor(options.charLevel));
    this.player = {
      x: 0, y: 0, prevX: 0, prevY: 0,
      classId: options.classId, charLevel, level: 1, xp: 0, xpNext: xpToNext(1),
      hp: 0, maxHp: 0, speed: 0, atk: 0, def: 0, crit: 0, cooldownMul: 1, areaMul: 1, knockbackMul: 1,
      pickupRadius: BASE_PICKUP_RADIUS, regen: 0, xpMul: 1, radius: PLAYER_RADIUS,
      faceX: 1, faceY: 0, moving: false, invulnerable: 0,
      buffTime: 0, buffDamage: 0, buffSpeed: 0, slow: 0, slowTime: 0,
      shield: 0, shieldMax: 0, shieldTime: 0, shieldBurst: 0, dash: null,
      basic: { id: CLASSES[options.classId].basic, level: 1, timer: 0.5, cooldown: 0 },
      skills: [],
      slots: slotsAt(1),
      skillSet: unlockedSkills(options.classId, charLevel),
      passives: [],
      potions: Math.max(0, Math.min(POTION.max, Math.floor(options.potions ?? POTION.start))), potionTimer: 0,
    };
    if (options.gear) Object.assign(this.gear, options.gear);
    this.recomputeStats();
  }

  // ---------------------------------------------------------------- main loop

  step(): void {
    if (this.phase !== 'playing') return;
    this.time += DT;
    this.rememberPositions();
    this.movePlayer();
    this.rebuildGrid();
    this.dashHits();
    this.spawnMonsters();
    if (this.boss) updateBoss(this, this.boss);
    this.moveEnemies();
    this.updateObjective();
    this.useSkills();
    updateFrostOrbit(this);
    this.moveProjectiles();
    updateStrikes(this);
    updateArrows(this);
    updateGlobs(this);
    this.updateHazards();
    this.touchPlayer();
    this.updatePickups();
    this.updateProps();
    this.updateTimers();
    this.removeDead();
    this.checkEnd();
    if (this.phase === 'playing' && this.winTimer < 0 && this.pendingLevels.length > 0) this.openChoice();
  }

  /** Takes the events produced since the last call. */
  drainEvents(): SimEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  choose(index: number): void {
    const choice = this.choices[index];
    if (this.phase !== 'choosing' || !choice) return;
    this.applyChoice(choice);
    this.choices = [];
    this.phase = 'playing';
    if (this.pendingLevels.length > 0) this.openChoice();
  }

  summary(): RunSummary {
    const p = this.player;
    return {
      won: this.phase === 'won', time: this.time, kills: this.kills, level: p.level, classId: p.classId, xpCollected: this.xpCollected,
      failedBy: this.failedByObjective ? 'objective' : null,
      hpRatio: p.maxHp > 0 ? Math.max(0, Math.min(1, p.hp / p.maxHp)) : 0,
      objectiveRatio: this.objective ? this.objective.ratio() : null,
      mapId: this.stage.id, dropId: this.stage.drops ?? this.stage.id, zoneStage: this.stage.zoneStage ?? null, killsBy: { ...this.killsBy }, elites: this.elitesKilled, chests: this.chestsOpened, potions: p.potions,
    };
  }

  /** Testing shortcut: move the clock forward; stage events before that time are skipped. */
  skipTo(seconds: number): void {
    this.time = seconds;
    while (this.nextStageEvent < this.stage.events.length && this.stage.events[this.nextStageEvent].at < seconds) {
      this.nextStageEvent++;
    }
    while (this.nextSwarm < this.stage.swarms.length && this.stage.swarms[this.nextSwarm].from < seconds) this.nextSwarm++;
    while (this.nextWarn < this.stage.swarms.length && this.stage.swarms[this.nextWarn].from < seconds) this.nextWarn++;
    while (this.nextArrival < this.arrivals.length && this.arrivals[this.nextArrival].at < seconds) this.nextArrival++;
    // Jump the chest timer in one step (a loop here never ended for ?t=Infinity, review X5a #1).
    if (this.nextWoodChest < seconds) this.nextWoodChest += Math.ceil((seconds - this.nextWoodChest) / CHEST.woodEvery) * CHEST.woodEvery;
    this.nextCrate = Math.max(this.nextCrate, seconds + CRATE.every);
  }

  /**
   * How many more monsters the stage allows right now. Rings, elites and boss minions get a little
   * headroom over the normal cap so set pieces still happen, but never grow without limit (review X5a #7).
   */
  roomForMonsters(extra = 0): number {
    return Math.max(0, this.stage.maxMonsters + extra - this.enemyCount);
  }

  /** Testing shortcut: level up at once, taking random choices. */
  levelUpTo(level: number): void {
    level = Math.min(Math.floor(level), ADMIN_MAX_LEVEL);
    while (this.player.level < level) {
      this.gainXp(this.player.xpNext - this.player.xp);
      if (this.phase === 'playing') this.openChoice();
      while (this.phase === 'choosing') this.choose(this.rng.int(this.choices.length));
    }
  }

  // ---------------------------------------------------------------- admin panel (testing only)
  // Shortcuts for trying systems without playing a whole run. Normal play never calls these.

  /** Sets the in-run level at once, without level-up cards. Skill slots open as if the levels were earned. */
  adminSetLevel(level: number): void {
    const p = this.player;
    p.level = clamp(Math.floor(level), 1, ADMIN_MAX_LEVEL);
    p.xp = 0;
    p.xpNext = xpToNext(p.level);
    p.slots = Math.max(slotsAt(p.level), p.skills.length);
    this.pendingLevels = [];
  }

  /** One real level-up, so the normal level-up cards open. */
  adminLevelUpWithCards(): void {
    this.gainXp(this.player.xpNext - this.player.xp);
    if (this.phase === 'playing') this.openChoice();
  }

  /**
   * Gives, levels or removes (level 0) a class skill; the basic attack stays at level 1 or more.
   * Returns false when the skill is new and all slots are taken.
   */
  adminSetSkill(id: SkillId, level: number): boolean {
    const p = this.player;
    const lv = clamp(Math.floor(level), 0, MAX_SKILL_LEVEL);
    if (p.basic.id === id) {
      p.basic.level = Math.max(1, lv);
      return true;
    }
    const index = p.skills.findIndex((s) => s.id === id);
    if (index >= 0) {
      if (lv > 0) p.skills[index].level = lv;
      else {
        p.skills.splice(index, 1);
        this.castQueue = [];
      }
      return true;
    }
    if (lv === 0) return true;
    if (p.skills.length >= SLOT_LEVELS.length) return false;
    p.slots = Math.max(p.slots, p.skills.length + 1);
    p.skills.push({ id, level: lv, timer: 0.3, cooldown: 0 });
    return true;
  }

  /** Gives, levels or removes (level 0) a passive. */
  adminSetPassive(id: PassiveId, level: number): void {
    const p = this.player;
    const lv = clamp(Math.floor(level), 0, PASSIVES[id].maxLevel);
    const index = p.passives.findIndex((s) => s.id === id);
    if (index >= 0) {
      if (lv > 0) p.passives[index].level = lv;
      else p.passives.splice(index, 1);
    } else if (lv > 0) {
      p.passives.push({ id, level: lv });
    }
    this.recomputeStats();
  }

  /** Character level for this run only: changes stats and which class skills unlock. */
  adminSetCharLevel(level: number): void {
    const p = this.player;
    p.charLevel = clamp(Math.floor(level), 1, MAX_CHAR_LEVEL);
    p.skillSet = unlockedSkills(p.classId, p.charLevel);
    this.recomputeStats();
  }

  /** Puts a chest just ahead of the hero. */
  adminSpawnChest(kind: ChestKind): void {
    const p = this.player;
    const at = { x: p.x + p.faceX * 90, y: p.y + p.faceY * 90 };
    this.settle(at, CHEST_RADIUS);
    const chest = this.addChest(kind, at.x, at.y);
    if (kind === 'wood') this.emit({ type: 'chestSpawn', x: chest.x, y: chest.y });
  }

  /** Gives an item as if it came out of a chest. */
  adminGiveItem(item: ItemId): void {
    const p = this.player;
    this.dropItem(item, p.x + p.faceX * 40, p.y + p.faceY * 40 - 8, true);
  }

  /** Puts a ring of crates and barrels around the hero. */
  adminSpawnCrates(): void {
    const p = this.player;
    for (let k = 0; k < 6; k++) {
      const angle = (k / 6) * Math.PI * 2;
      const kind = k % 2 === 0 ? 'crate' : 'barrel';
      this.props.push({ alive: true, id: this.nextPropId++, type: 'crate', kind, x: p.x + Math.cos(angle) * 110, y: p.y + Math.sin(angle) * 110, radius: CRATE.radius });
    }
  }

  adminHeal(): void {
    this.player.hp = this.player.maxHp;
  }

  /** Defeats every monster on the field except the boss; they drop their EXP as usual. */
  adminKillAll(): void {
    for (const e of this.enemies) if (e.alive && !e.def.boss) this.killEnemy(e);
  }

  /** Seconds when the next swarm starts, or null when none are left. */
  adminNextSwarmAt(): number | null {
    return this.stage.swarms[this.nextSwarm]?.from ?? null;
  }

  /** Jumps the clock forward (never back); stage events in between are skipped. */
  adminJumpTo(seconds: number): void {
    if (seconds > this.time) this.skipTo(seconds);
  }

  // ---------------------------------------------------------------- helpers used by skills and the boss

  emit(event: SimEvent): void {
    this.events.push(event);
  }

  addEffect(effect: Effect): void {
    this.effects.push(effect);
  }

  /** Calls `visit` for every living monster whose body overlaps the circle. */
  forEachEnemyNear(x: number, y: number, radius: number, visit: (enemy: Enemy) => void): void {
    const buffer = (this.searchBuffers[this.searchDepth] ??= []);
    this.searchDepth++;
    const count = this.grid.query(x, y, radius + MAX_ENEMY_RADIUS, buffer);
    for (let k = 0; k < count; k++) {
      const e = this.enemies[buffer[k]];
      if (!e.alive) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const reach = radius + e.radius;
      if (dx * dx + dy * dy <= reach * reach) visit(e);
    }
    this.searchDepth--;
  }

  nearestEnemy(x: number, y: number, maxDistance: number, exclude?: readonly Enemy[]): Enemy | null {
    let best: Enemy | null = null;
    let bestDist = Infinity;
    this.forEachEnemyNear(x, y, maxDistance, (e) => {
      if (e.z > 10 || exclude?.includes(e)) return;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    });
    return best;
  }

  randomEnemiesNear(x: number, y: number, radius: number, count: number): Enemy[] {
    const found: Enemy[] = [];
    this.forEachEnemyNear(x, y, radius, (e) => found.push(e));
    return this.rng.shuffle(found).slice(0, count);
  }

  /** The hero hits a monster: rolls a critical and applies the class's knockback perk. */
  damageEnemy(e: Enemy, amount: number, fromX: number, fromY: number, knockback: number): void {
    if (!e.alive) return;
    const p = this.player;
    const crit = this.rng.chance(p.crit);
    const damage = crit ? amount * CRIT_MULTIPLIER : amount;
    e.hp -= damage;
    e.flash = 0.12;
    this.emit({ type: 'damage', x: e.x, y: e.y - e.radius * e.scale * 1.6 - e.z, amount: damage, target: 'enemy', crit });
    if (knockback > 0) this.pushEnemy(e, fromX, fromY, knockback * p.knockbackMul);
    if (e.hp <= 0) this.killEnemy(e);
  }

  /** Stuns a monster for `seconds` (bosses for only a share of it); a longer stun already on it stays. */
  stunEnemy(e: Enemy, seconds: number): void {
    e.stunTime = Math.max(e.stunTime, seconds * (e.def.boss ? BOSS_STUN_SHARE : 1));
  }

  pushEnemy(e: Enemy, fromX: number, fromY: number, force: number): void {
    const dx = e.x - fromX;
    const dy = e.y - fromY;
    const dist = Math.hypot(dx, dy) || 1;
    const strength = force * (1 - e.knockResist);
    e.vx += (dx / dist) * strength;
    e.vy += (dy / dist) * strength;
  }

  hurtPlayer(amount: number): void {
    const p = this.player;
    if (p.invulnerable > 0 || p.dash || this.phase !== 'playing' || this.winTimer >= 0) return;
    const damage = this.takeDamage(Math.max(1, amount * this.defenseFactor()));
    p.invulnerable = HIT_SAFETY;
    if (damage > 0) {
      this.emit({ type: 'damage', x: p.x, y: p.y - 60, amount: damage, target: 'player' });
      this.emit({ type: 'shake', strength: 0.004, duration: 100 });
    }
  }

  /** Share of damage that gets through DEF: DEF 20 lets 83% through. */
  private defenseFactor(): number {
    const def = Math.max(0, this.player.def);
    return 100 / (def + 100);
  }

  /** Takes damage from the shield first, then HP. Returns what reached HP. */
  private takeDamage(amount: number): number {
    if (this.godMode) return 0;
    const p = this.player;
    if (p.shield > 0) {
      const soaked = Math.min(p.shield, amount);
      p.shield -= soaked;
      amount -= soaked;
    }
    p.hp -= amount;
    return amount;
  }

  /** The nearest point to x,y that is inside the map and clear of obstacles (for things that appear: sprouts, packs). */
  clearSpot(x: number, y: number): { x: number; y: number } {
    const point = { x, y };
    this.settle(point, SPAWN_CLEARANCE);
    return point;
  }

  spawnEnemy(id: MonsterId, x: number, y: number, elite = false): Enemy {
    const def = MONSTERS[id];
    const stage = this.stage;
    const growth = def.boss ? 1 : 1 + stage.hpPerMinute * (this.time / 60);
    // Zone stages (src/data/zones.ts) scale monsters up or down along a zone's ten stages.
    const hpMul = (stage.monsterHpMul ?? 1) * (stage.hpMulBy?.[id] ?? 1) * (def.boss ? stage.bossHpMul ?? 1 : 1);
    const dmgMul = ((def.boss ? stage.bossDmgMul : undefined) ?? stage.monsterDmgMul ?? 1) * (stage.dmgMulBy?.[id] ?? 1);
    const hp = Math.round(def.hp * growth * hpMul * (elite ? ELITE.hp : 1));
    const scale = (elite ? ELITE.scale : 1) * (def.boss ? stage.bossScale ?? 1 : MONSTER_SIZE);
    const enemyId = this.nextEnemyId++;
    const phase = personalPhase(enemyId);
    const enemy: Enemy = {
      alive: true,
      id: enemyId,
      def,
      elite,
      x, y, prevX: x, prevY: y,
      hp, maxHp: hp,
      radius: def.radius * scale,
      speed: def.speed * (elite ? ELITE.speed : 1) * (stage.monsterSpeedMul ?? 1) * this.rng.range(0.9, 1.1),
      damage: def.damage * dmgMul * (elite ? ELITE.damage : 1),
      xp: def.xp * (elite ? ELITE.xp : 1),
      knockResist: elite ? Math.max(def.knockResist, ELITE.knockResist) : def.knockResist,
      scale,
      vx: 0, vy: 0, z: 0, flash: 0, slow: 0, slowTime: 0, stunTime: 0,
      // Special moves (src/sim/behaviour.ts): a wolf waits a moment before its first lunge, so a pack doesn't lunge as one.
      act: 0, actTime: 0, cool: def.ai?.kind === 'wolf' ? 0.6 + phase * 2.4 : 0, dirX: 0, dirY: 0, phase, goal: -1,
    };
    this.enemies.push(enemy);
    this.enemyCount++;
    return enemy;
  }

  // ---------------------------------------------------------------- step parts

  private rememberPositions(): void {
    const p = this.player;
    p.prevX = p.x;
    p.prevY = p.y;
    for (const e of this.enemies) {
      e.prevX = e.x;
      e.prevY = e.y;
    }
    for (const b of this.projectiles) {
      b.prevX = b.x;
      b.prevY = b.y;
    }
    for (const g of this.pickups) {
      g.prevX = g.x;
      g.prevY = g.y;
    }
  }

  private movePlayer(): void {
    const p = this.player;
    if (p.dash) {
      // Charge: slide along; dashHits() does the hits once the monster grid is rebuilt.
      p.moving = true;
      p.x += p.dash.vx * DT;
      p.y += p.dash.vy * DT;
      this.settle(p, p.radius);
      return;
    }
    let ix = this.input.x;
    let iy = this.input.y;
    const length = Math.hypot(ix, iy);
    if (length > 1) {
      ix /= length;
      iy /= length;
    }
    p.moving = length > 0.05;
    if (p.moving) {
      const l = Math.hypot(ix, iy);
      p.faceX = ix / l;
      p.faceY = iy / l;
    }
    const speed = p.speed * (p.buffTime > 0 ? 1 + p.buffSpeed : 1) * (p.slowTime > 0 ? 1 - p.slow : 1);
    p.x += ix * speed * DT;
    p.y += iy * speed * DT;
    // Also catches a Blink that landed in a tree or past the edge last tick.
    this.settle(p, p.radius);
  }

  /** Keeps a body inside the map's edge and out of every obstacle. */
  private settle(body: { x: number; y: number }, radius: number): void {
    const w = this.map.walk;
    this.blockers.pushOut(clamp(body.x, -w, w), clamp(body.y, -w, w), radius, this.pushed);
    body.x = clamp(this.pushed.x, -w, w);
    body.y = clamp(this.pushed.y, -w, w);
  }

  /**
   * A spawn point `dist` from the hero, inside the map and clear of obstacles: in a random direction, or
   * within `spread` of `base`. Near a corner, where no direction fits, the nearest point inside the map.
   */
  private pointAround(dist: number, base?: number, spread = Math.PI): { x: number; y: number } {
    const p = this.player;
    const w = this.map.walk - 10;
    let angle = 0;
    for (let tries = 0; tries < 10; tries++) {
      angle = base === undefined ? this.rng.range(0, Math.PI * 2) : base + this.rng.range(-spread, spread);
      const x = p.x + Math.cos(angle) * dist;
      const y = p.y + Math.sin(angle) * dist;
      if (Math.abs(x) <= w && Math.abs(y) <= w && !this.blockers.blocked(x, y, SPAWN_CLEARANCE)) return { x, y };
    }
    const point = { x: p.x + Math.cos(angle) * dist, y: p.y + Math.sin(angle) * dist };
    this.settle(point, SPAWN_CLEARANCE);
    return point;
  }

  /** Charge: hits each monster on the way once, then counts the dash down. */
  private dashHits(): void {
    const p = this.player;
    const dash = p.dash;
    if (!dash) return;
    this.forEachEnemyNear(p.x, p.y, dash.radius, (e) => {
      if (e.z > 10 || dash.hitIds.includes(e.id)) return;
      dash.hitIds.push(e.id);
      this.damageEnemy(e, dash.damage, p.x - dash.vx, p.y - dash.vy, dash.knockback);
    });
    this.hitPropsCircle(p.x, p.y, dash.radius);
    dash.time -= DT;
    if (dash.time > 0) return;
    p.dash = null;
    // Charge's max form: the rush ends in a shockwave.
    const blast = dash.endBlast;
    if (!blast) return;
    this.forEachEnemyNear(p.x, p.y, blast.radius, (e) => this.damageEnemy(e, blast.damage, p.x, p.y, blast.knockback));
    this.hitPropsCircle(p.x, p.y, blast.radius);
    this.addEffect({ kind: 'blast', x: p.x, y: p.y, radius: blast.radius, color: 'steel', skill: 'charge', life: 0.3, maxLife: 0.3 });
    this.emit({ type: 'shake', strength: 0.005, duration: 140 });
    this.emit({ type: 'impact', big: false });
  }

  private rebuildGrid(): void {
    this.grid.reset(this.player.x, this.player.y, this.enemies.length);
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.alive) this.grid.insert(i, e.x, e.y);
    }
  }

  private spawnMonsters(): void {
    const stage = this.stage;
    // Nothing new arrives once the stage is won (the short victory pause before the results).
    if (this.winTimer >= 0) return;
    while (this.nextStageEvent < stage.events.length && stage.events[this.nextStageEvent].at <= this.time) {
      this.runStageEvent(stage.events[this.nextStageEvent++]);
    }
    while (this.nextWarn < stage.swarms.length && stage.swarms[this.nextWarn].from - RED_WARN_SECONDS <= this.time) {
      const warned = stage.swarms[this.nextWarn++];
      if (warned.red && warned.from > this.time) this.emit({ type: 'redZone', phase: 'warn', secs: Math.max(1, Math.ceil(warned.from - this.time)) });
    }
    while (this.nextSwarm < stage.swarms.length && stage.swarms[this.nextSwarm].from <= this.time) {
      const swarm = stage.swarms[this.nextSwarm++];
      if (swarm.red) {
        this.redUntil = swarm.to;
        this.emit({ type: 'redZone', phase: 'start', secs: Math.round(swarm.to - swarm.from) });
      } else {
        this.emit({ type: 'swarm' });
      }
    }
    if (this.redUntil >= 0 && this.time >= this.redUntil) {
      this.redUntil = -1;
      this.emit({ type: 'redZone', phase: 'end', secs: 0 });
    }
    while (this.nextArrival < this.arrivals.length && this.arrivals[this.nextArrival].at <= this.time) {
      this.emit({ type: 'monsterArrive', monster: this.arrivals[this.nextArrival++].monster });
    }
    if (!this.bossSpawned && !stage.noBoss && !stage.bossOnObjective && this.time >= stage.bossAt) this.spawnBoss();

    this.spawnCarry += this.spawnRate() * DT;
    while (this.spawnCarry >= 1) {
      this.spawnCarry -= 1;
      if (this.enemyCount >= stage.maxMonsters) continue;
      const at = this.pointAround(this.spawnRadius + this.rng.range(0, 60));
      // A pack uses up several spawns' worth of budget at once, so wolves don't make the field denser than other monsters.
      this.spawnCarry -= this.spawnGroup(this.pickMonster(), at.x, at.y) - 1;
    }
  }

  /** Spawns one monster, or a whole pack of them round x,y for monsters that come in packs. Returns how many. */
  private spawnGroup(id: MonsterId, x: number, y: number): number {
    const pack = MONSTERS[id].pack;
    if (!pack) {
      this.spawnEnemy(id, x, y);
      return 1;
    }
    const count = pack.min + this.rng.int(pack.max - pack.min + 1);
    for (let k = 0; k < count; k++) {
      const angle = this.rng.range(0, Math.PI * 2);
      const dist = k === 0 ? 0 : this.rng.range(pack.spread * 0.35, pack.spread);
      const at = this.clearSpot(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist);
      this.spawnEnemy(id, at.x, at.y);
    }
    return count;
  }

  private spawnRate(): number {
    const field = this.bossSpawned ? this.stage.bossFieldMul ?? 1 : 1;
    return this.baseSpawnRate() * swarmRateMul(this.stage, this.time) * field;
  }

  private baseSpawnRate(): number {
    const keys = this.stage.spawnRate;
    if (this.time <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, r1] = keys[i];
      if (this.time <= t1) {
        const [t0, r0] = keys[i - 1];
        return r0 + ((r1 - r0) * (this.time - t0)) / (t1 - t0);
      }
    }
    return keys[keys.length - 1][1];
  }

  private pickMonster(): MonsterId {
    let weights = this.stage.mix[0].weights;
    for (const entry of this.stage.mix) if (entry.from <= this.time) weights = entry.weights;
    const entries = Object.entries(weights) as [MonsterId, number][];
    const total = entries.reduce((sum, [, w]) => sum + w, 0);
    // A monster with a `maxAlive` (the archers) that is already at its limit is swapped for another pick, up to a few tries.
    for (let attempt = 0; attempt < 4; attempt++) {
      let roll = this.rng.next() * total;
      let picked = entries[0][0];
      for (const [id, w] of entries) {
        roll -= w;
        if (roll < 0) {
          picked = id;
          break;
        }
      }
      const cap = MONSTERS[picked].maxAlive;
      if (cap === undefined || this.countAlive(picked) < cap) return picked;
    }
    return entries.find(([id]) => MONSTERS[id].maxAlive === undefined)?.[0] ?? entries[0][0];
  }

  private countAlive(id: MonsterId): number {
    let n = 0;
    for (const e of this.enemies) if (e.alive && e.def.id === id) n++;
    return n;
  }

  private runStageEvent(event: StageEvent): void {
    const p = this.player;
    if (event.kind === 'ring') {
      // Near the edge, the part of the ring outside the map steps out of the forest instead.
      const count = Math.min(event.count, this.roomForMonsters(RING_HEADROOM));
      for (let i = 0; i < count; i++) {
        let angle = (i / event.count) * Math.PI * 2;
        let dist = this.spawnRadius;
        // A ring inside the screen is loosened a little, so it reads as a crowd hopping in, not a drawn circle.
        if (event.near) {
          angle += this.rng.range(-0.25, 0.25);
          dist *= event.near * this.rng.range(0.85, 1.15);
        }
        const at = { x: p.x + Math.cos(angle) * dist, y: p.y + Math.sin(angle) * dist };
        this.settle(at, SPAWN_CLEARANCE);
        this.spawnEnemy(event.monster, at.x, at.y);
      }
    } else {
      // An elite pack arrives together, spread round the hero.
      const count = Math.min(event.count ?? 1, Math.max(1, this.roomForMonsters(RING_HEADROOM)));
      const first = this.rng.range(0, Math.PI * 2);
      for (let i = 0; i < count; i++) {
        const at = this.pointAround(this.spawnRadius, first + (i / count) * Math.PI * 2, count > 1 ? 0.5 : undefined);
        this.spawnEnemy(event.monster, at.x, at.y, true);
      }
    }
  }

  private spawnBoss(): void {
    this.bossSpawned = true;
    const p = this.player;
    const at = this.pointAround(this.spawnRadius, Math.atan2(p.faceY, p.faceX), 1.2);
    const boss = this.spawnEnemy(this.stage.boss, at.x, at.y);
    this.boss = createBossBrain(boss);
    this.emit({ type: 'bossSpawn' });
  }

  private moveEnemies(): void {
    const p = this.player;
    const boss = this.boss?.enemy.alive ? this.boss.enemy : null;
    const bossBusy = this.boss !== null && this.boss.state !== 'chase';
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.alive) continue;
      if (e.flash > 0) e.flash -= DT;
      if (e.slowTime > 0) {
        e.slowTime -= DT;
        if (e.slowTime <= 0) e.slow = 0;
      }
      if (e === boss && bossBusy) continue;
      if (e.stunTime > 0) {
        // Dazed: no chasing, but knockback still slides it.
        e.stunTime -= DT;
        e.act = 0;
        e.x += e.vx * DT;
        e.y += e.vy * DT;
        e.vx *= 0.82;
        e.vy *= 0.82;
        this.settle(e, e.radius * ENEMY_BODY);
        continue;
      }

      // Escort and defend stages: raiders (about 60% of the monsters on an escort stage, all of them on a defend stage)
      // go for the wagon or farm instead of the hero, stop beside it and hit it (src/sim/objectives.ts).
      const aim = this.objective?.aimFor(e) ?? null;
      const dx = (aim ? aim.x : p.x) - e.x;
      const dy = (aim ? aim.y : p.y) - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const raider = e.def.ai?.kind === 'raider' && this.objective?.def.kind === 'raid';
      if (!e.def.boss && !aim && !raider && dist > this.spawnRadius * 1.8) {
        this.bringBack(e);
        continue;
      }
      // Bats, wolves, raiders: their own heading and speed (src/sim/behaviour.ts); everyone else walks straight at the hero.
      const steer = e.def.ai ? steerEnemy(this, e, dx, dy, dist) : null;
      // Beside the wagon or farm: stand still and hit it (the blows are timed in objectives.ts).
      const holding = aim !== null && dist < aim.radius + e.radius * 0.5;
      const speed = e.speed * (1 - e.slow) * (steer ? steer.speedMul : 1) * (holding ? 0 : 1);
      let mx = (steer ? steer.dirX : dx / dist) * speed * DT + e.vx * DT;
      let my = (steer ? steer.dirY : dy / dist) * speed * DT + e.vy * DT;
      e.vx *= 0.82;
      e.vy *= 0.82;

      if (e !== boss) {
        // Gentle push away from neighbours so the swarm spreads into a crowd instead of one blob.
        const found = this.grid.query(e.x, e.y, e.radius + 24, this.neighbours);
        let checked = 0;
        for (let k = 0; k < found && checked < 10; k++) {
          const j = this.neighbours[k];
          if (j === i) continue;
          const o = this.enemies[j];
          if (!o.alive || o === boss) continue;
          checked++;
          const ox = e.x - o.x;
          const oy = e.y - o.y;
          const min = (e.radius + o.radius) * 0.8;
          const d2 = ox * ox + oy * oy;
          if (d2 >= min * min) continue;
          const d = Math.sqrt(d2);
          if (d < 0.01) {
            mx += this.rng.range(-1, 1);
            my += this.rng.range(-1, 1);
            continue;
          }
          const push = (min - d) * 0.7 * (o.radius / (e.radius + o.radius));
          mx += (ox / d) * push;
          my += (oy / d) * push;
        }
        if (boss && boss.z < 10) {
          const ox = e.x - boss.x;
          const oy = e.y - boss.y;
          const d = Math.hypot(ox, oy) || 1;
          const min = e.radius + boss.radius * 0.85;
          if (d < min) {
            mx += (ox / d) * (min - d) * 0.5;
            my += (oy / d) * (min - d) * 0.5;
          }
        }
      }
      if (e.z > 10) {
        // In the air (the boss's jump): over everything.
        e.x += mx;
        e.y += my;
        continue;
      }
      if (steer?.fly) {
        // Bats fly over trees and rocks; only the map's edge stops them.
        const w = this.map.walk;
        e.x = clamp(e.x + mx, -w, w);
        e.y = clamp(e.y + my, -w, w);
        continue;
      }
      this.moveRound(e, mx, my, dx, dy, speed);
    }
  }

  /**
   * Moves a monster and keeps it out of obstacles. One that bumps into a tree or rock also slides
   * sideways round it, towards the side the hero is on, so it never stalls behind it (no path finding).
   */
  private moveRound(e: Enemy, mx: number, my: number, toX: number, toY: number, speed: number): void {
    const radius = e.radius * ENEMY_BODY;
    const w = this.map.walk;
    const hit = this.pushed;
    this.blockers.pushOut(clamp(e.x + mx, -w, w), clamp(e.y + my, -w, w), radius, hit);
    let x = hit.x;
    let y = hit.y;
    if (hit.nx !== 0 || hit.ny !== 0) {
      const tx = -hit.ny;
      const ty = hit.nx;
      const along = tx * toX + ty * toY;
      // Straight on, both ways round are as good: each monster keeps its own side, so they don't jitter.
      const side = along > 4 ? 1 : along < -4 ? -1 : e.id % 2 === 0 ? 1 : -1;
      this.blockers.pushOut(x + tx * side * speed * SLIDE * DT, y + ty * side * speed * SLIDE * DT, radius, hit);
      x = hit.x;
      y = hit.y;
    }
    e.x = clamp(x, -w, w);
    e.y = clamp(y, -w, w);
  }

  /** Monsters left far behind reappear ahead of the hero, so the pressure stays on. */
  private bringBack(e: Enemy): void {
    const p = this.player;
    const at = this.pointAround(this.spawnRadius + this.rng.range(0, 40), Math.atan2(p.faceY, p.faceX), 1.2);
    e.x = e.prevX = at.x;
    e.y = e.prevY = at.y;
    e.vx = e.vy = 0;
  }

  private useSkills(): void {
    const p = this.player;
    this.tickSkill(p.basic, true);
    // Spinning Blades and a top-level Frost Orbit work all the time, so they stay automatic in manual mode too.
    for (const skill of p.skills) this.tickSkill(skill, this.autoCast || isAlwaysOn(SKILLS[skill.id].kind, skill.level));
    if (this.autoCast) {
      this.castQueue.length = 0;
      return;
    }
    let write = 0;
    for (const press of this.castQueue) {
      const skill = p.skills[press.slot];
      if (skill && skill.timer <= 0) {
        const cooldown = fireSkill(this, skill, true);
        if (cooldown !== null) {
          skill.timer = skill.cooldown = cooldown;
          continue;
        }
      }
      press.wait -= DT;
      if (skill && press.wait > 0) this.castQueue[write++] = press;
    }
    this.castQueue.length = write;
  }

  /** Counts a skill down; automatic ones fire when ready, manual ones wait at 0 for the button. */
  private tickSkill(skill: OwnedSkill, auto: boolean): void {
    skill.timer -= DT;
    if (skill.timer > 0) return;
    if (!auto) {
      skill.timer = 0;
      return;
    }
    const cooldown = fireSkill(this, skill);
    if (cooldown === null) {
      skill.timer = RETRY;
      return;
    }
    skill.cooldown = cooldown;
    skill.timer = Math.max(0.05, skill.timer + cooldown);
  }

  /** Manual mode: asks for the skill in slot 0–4 (keys 1–5) to fire on the next tick, if it is ready. */
  requestCast(slot: number): void {
    if (slot < 0 || slot >= SLOT_LEVELS.length) return;
    const waiting = this.castQueue.find((press) => press.slot === slot);
    if (waiting) waiting.wait = CAST_BUFFER;
    else this.castQueue.push({ slot, wait: CAST_BUFFER });
  }

  /** Drinks a potion (Q or the potion slot) if there is one, it is ready and the hero is hurt. Returns whether it did. */
  usePotion(): boolean {
    const p = this.player;
    if (this.phase !== 'playing' || p.potions <= 0 || p.potionTimer > 0 || p.hp <= 0 || p.hp >= p.maxHp) return false;
    p.potions--;
    p.potionTimer = POTION.cooldown;
    this.drinkPotion();
    return true;
  }

  private drinkPotion(): void {
    const p = this.player;
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * POTION.heal);
    this.emit({ type: 'potion' });
  }

  /** One more bottle; with a full bag it is drunk straight away instead of being lost. */
  private gainPotion(): void {
    const p = this.player;
    if (p.potions < POTION.max) p.potions++;
    else this.drinkPotion();
  }

  private moveProjectiles(): void {
    const p = this.player;
    for (const b of this.projectiles) {
      if (!b.alive) continue;
      b.x += b.vx * DT;
      b.y += b.vy * DT;
      b.life -= DT;
      if (b.life <= 0) {
        b.alive = false;
        continue;
      }
      // Max forms: Magic Bolt bounces off the screen edges (and may hit everything again); Sword Wave turns back.
      if (b.bounces && b.bounces > 0) this.bounceOffView(b);
      if (b.returnAt && b.life <= b.returnAt) {
        const speed = Math.hypot(b.vx, b.vy);
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        const len = Math.hypot(dx, dy) || 1;
        b.vx = (dx / len) * speed;
        b.vy = (dy / len) * speed;
        b.returnAt = 0;
        b.hitIds.length = 0;
      }
      this.forEachEnemyNear(b.x, b.y, b.radius, (e) => {
        if (!b.alive || e.z > 10 || b.hitIds.includes(e.id)) return;
        if (b.splash > 0) {
          b.alive = false;
          this.forEachEnemyNear(b.x, b.y, b.splash, (s) => this.damageEnemy(s, b.damage, b.x, b.y, b.knockback));
          this.addEffect({ kind: 'blast', x: b.x, y: b.y, radius: b.splash, color: 'fire', skill: 'fireball', life: 0.22, maxLife: 0.22 });
          if (b.ring) this.fireRing(b.x, b.y, b.splash, b.ring.radius, b.ring.damage, b.knockback);
          return;
        }
        b.hitIds.push(e.id);
        this.damageEnemy(e, b.damage, b.x - b.vx, b.y - b.vy, b.knockback);
        if (b.kind === 'bolt') this.addEffect({ kind: 'boltHit', x: b.x, y: b.y, life: 0.4, maxLife: 0.4 });
        if (b.slow > 0) {
          e.slow = Math.max(e.slow, b.slow);
          e.slowTime = Math.max(e.slowTime, 1.5);
        }
        if (b.stun) {
          this.stunEnemy(e, b.stun);
          this.addEffect({ kind: 'frostFreeze', x: e.x, y: e.y, scale: e.scale, life: b.stun, maxLife: b.stun });
        }
        b.pierce--;
        if (b.pierce < 0) b.alive = false;
      });
      if (b.alive) this.hitPropsCircle(b.x, b.y, b.radius);
    }
  }

  /** Magic Bolt's max form: a bolt leaving the visible area turns back in, like a ball off a wall. */
  private bounceOffView(b: Projectile): void {
    const p = this.player;
    let bounced = false;
    if ((b.x < p.x - this.viewHalfW && b.vx < 0) || (b.x > p.x + this.viewHalfW && b.vx > 0)) {
      b.vx = -b.vx;
      bounced = true;
    }
    if ((b.y < p.y - this.viewHalfH && b.vy < 0) || (b.y > p.y + this.viewHalfH && b.vy > 0)) {
      b.vy = -b.vy;
      bounced = true;
    }
    if (!bounced) return;
    b.bounces = (b.bounces ?? 1) - 1;
    b.hitIds.length = 0;
    this.addEffect({ kind: 'boltHit', x: b.x, y: b.y, life: 0.4, maxLife: 0.4 });
  }

  /** Fireball's max form: a ring of fire burns the monsters between the blast's edge and `radius`. */
  private fireRing(x: number, y: number, inner: number, radius: number, damage: number, knockback: number): void {
    this.forEachEnemyNear(x, y, radius, (e) => {
      if (Math.hypot(e.x - x, e.y - y) <= inner) return;
      this.damageEnemy(e, damage, x, y, knockback);
    });
    this.hitPropsCircle(x, y, radius);
    this.addEffect({ kind: 'fireRing', x, y, radius, life: 0.45, maxLife: 0.45 });
    this.emit({ type: 'shake', strength: 0.003, duration: 110 });
  }

  private updateHazards(): void {
    const p = this.player;
    for (const h of this.hazards) {
      h.life -= DT;
      if (h.life <= 0) {
        h.alive = false;
        continue;
      }
      if (this.winTimer >= 0 || p.dash || Math.hypot(p.x - h.x, p.y - h.y) > h.radius + p.radius * 0.5) continue;
      if (h.slow) {
        // A spore cloud drags at the hero's feet for a moment after they step out.
        p.slow = Math.max(p.slow, h.slow);
        p.slowTime = 0.35;
      }
      this.puddleCarry += this.takeDamage(h.dps * DT * this.defenseFactor());
    }
    if (this.puddleCarry >= 3) {
      const amount = Math.floor(this.puddleCarry);
      this.puddleCarry -= amount;
      this.emit({ type: 'damage', x: p.x, y: p.y - 60, amount, target: 'player' });
    }
  }

  private touchPlayer(): void {
    const p = this.player;
    if (p.invulnerable > 0 || p.dash) return;
    let hitBy: Enemy | null = null;
    this.forEachEnemyNear(p.x, p.y, p.radius, (e) => {
      if (!hitBy && e.z < 10) hitBy = e;
    });
    if (hitBy) this.hurtPlayer((hitBy as Enemy).damage);
  }

  private updatePickups(): void {
    const p = this.player;
    for (const g of this.pickups) {
      if (!g.alive) continue;
      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const dist = Math.hypot(dx, dy);
      if (!g.pulled && dist < p.pickupRadius) {
        g.pulled = true;
        g.pullSpeed = 80;
      }
      if (!g.pulled) continue;
      g.pullSpeed = Math.min(g.pullSpeed + 900 * DT, 700);
      const move = g.pullSpeed * DT;
      if (dist <= move + p.radius) {
        g.alive = false;
        this.collect(g);
      } else {
        g.x += (dx / dist) * move;
        g.y += (dy / dist) * move;
      }
    }
  }

  private updateTimers(): void {
    const p = this.player;
    if (p.invulnerable > 0) p.invulnerable -= DT;
    if (p.potionTimer > 0) p.potionTimer = Math.max(0, p.potionTimer - DT);
    if (p.buffTime > 0) p.buffTime -= DT;
    if (p.slowTime > 0) {
      p.slowTime -= DT;
      if (p.slowTime <= 0) p.slow = 0;
    }
    if (p.shieldTime > 0) {
      p.shieldTime -= DT;
      if (p.shieldTime <= 0) p.shield = 0;
    }
    // Mana Shield's max form: the bubble bursts when it breaks or runs out.
    if (p.shieldBurst > 0 && p.shield <= 0) {
      const burst = MAX_FORM.manaShield;
      const damage = p.shieldBurst;
      p.shieldBurst = 0;
      this.forEachEnemyNear(p.x, p.y, burst.radius, (e) => this.damageEnemy(e, damage, p.x, p.y, burst.knockback));
      this.hitPropsCircle(p.x, p.y, burst.radius);
      this.addEffect({ kind: 'ring', skill: 'manaShield', x: p.x, y: p.y, radius: burst.radius * 1.6, life: 0.4, maxLife: 0.4 });
      this.addEffect({ kind: 'blast', x: p.x, y: p.y, radius: burst.radius * 0.7, color: 'storm', skill: 'manaShield', life: 0.3, maxLife: 0.3 });
      this.emit({ type: 'shake', strength: 0.005, duration: 140 });
      this.emit({ type: 'impact', big: true });
    }
    if (p.regen > 0 && p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + p.regen * DT);
    let write = 0;
    for (const effect of this.effects) {
      effect.life -= DT;
      if (effect.life > 0) this.effects[write++] = effect;
    }
    this.effects.length = write;
  }

  private removeDead(): void {
    compact(this.enemies);
    compact(this.projectiles);
    compact(this.pickups);
    compact(this.hazards);
    compact(this.props);
  }

  private checkEnd(): void {
    if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.phase = 'lost';
      return;
    }
    if (this.winTimer < 0 && this.stage.winAt !== undefined && this.time >= this.stage.winAt) this.stageCleared();
    if (this.winTimer >= 0) {
      this.winTimer -= DT;
      if (this.winTimer <= 0) this.phase = 'won';
    }
  }

  // ---------------------------------------------------------------- deaths, pickups, levels

  private killEnemy(e: Enemy): void {
    e.alive = false;
    this.kills++;
    this.killsBy[e.def.id] = (this.killsBy[e.def.id] ?? 0) + 1;
    if (e.elite && !e.def.boss) this.elitesKilled++;
    this.enemyCount--;
    this.emit({ type: 'kill', x: e.x, y: e.y, scale: e.scale * (e.def.boss ? 3 : 1), monster: e.def.id });
    this.dropGem(e);
    if (e.elite && !e.def.boss && !this.stage.noProps) this.addChest('gold', e.x, e.y);
    else if (this.rng.chance(HEART_CHANCE)) this.dropPickup('heart', e.x + 12, e.y, LEAF_HEAL);
    const puddle = e.def.puddle;
    if (puddle) {
      this.hazards.push({
        alive: true, x: e.x, y: e.y, radius: puddle.radius * e.scale, dps: puddle.dps, life: puddle.life, maxLife: puddle.life,
        kind: puddle.kind, slow: puddle.slow,
      });
    }
    if (this.boss && e === this.boss.enemy) this.bossDown();
  }

  /**
   * The objective's verdict: a lost wagon, farm or raid ends the run. A delivered wagon brings out the stage boss; a farm that
   * outlasted the clock is safe from then on while the boss (which comes out on the same clock) is fought; only a stage without a
   * boss is won on the spot.
   */
  private updateObjective(): void {
    const objective = this.objective;
    if (!objective || this.winTimer >= 0) return;
    objective.update(this);
    if (objective.result === 'lost') {
      this.failedByObjective = true;
      this.phase = 'lost';
    } else if (objective.result === 'won') {
      if (this.stage.noBoss) this.stageCleared();
      else if (this.stage.bossOnObjective && !this.bossSpawned) this.spawnBoss();
    }
  }

  /** A stage with no boss is won: monsters pop, gems fly to the hero, then the win screen (like bossDown). */
  private stageCleared(): void {
    if (this.winTimer >= 0) return;
    this.winTimer = WIN_DELAY;
    this.emit({ type: 'stageClear' });
    this.emit({ type: 'shake', strength: 0.01, duration: 400 });
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.alive = false;
      this.enemyCount--;
      this.emit({ type: 'kill', x: e.x, y: e.y, scale: e.scale, monster: e.def.id });
    }
    for (const g of this.pickups) g.pulled = true;
  }

  /** Takes a monster off the field without a kill (a bandit that got away). */
  removeEnemy(e: Enemy): void {
    if (!e.alive) return;
    e.alive = false;
    this.enemyCount--;
  }

  /** A few of the stage's normal monsters appear `dist` px round x, y (objectives keep pressure on the wagon or farm). */
  spawnMixAround(x: number, y: number, dist: number, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.enemyCount >= this.stage.maxMonsters) return;
      const angle = this.rng.range(0, Math.PI * 2);
      const at = this.clearSpot(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist);
      this.spawnGroup(this.pickMonster(), at.x, at.y);
    }
  }

  private bossDown(): void {
    this.winTimer = WIN_DELAY;
    this.emit({ type: 'bossDown' });
    this.emit({ type: 'shake', strength: 0.015, duration: 500 });
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.alive = false;
      this.enemyCount--;
      this.emit({ type: 'kill', x: e.x, y: e.y, scale: e.scale, monster: e.def.id });
    }
    for (const g of this.pickups) g.pulled = true;
  }

  /**
   * The EXP a kill leaves: elites and bosses always a big gem worth their EXP; a normal monster only sometimes (`GEM.dropChance`),
   * and then mostly the small gem, now and then a mid one, very rarely a big one.
   */
  private dropGem(e: Enemy): void {
    if (e.elite || e.def.boss) {
      this.dropPickup('gem', e.x, e.y, e.xp, this.stage.legendGems ? 3 : 2);
      return;
    }
    if (this.stage.legendGems) {
      // The prologue: only the rare top-tier legend gem, a whole kill's EXP.
      if (this.rng.chance(this.stage.gemChance ?? GEM.dropChance)) this.dropPickup('gem', e.x, e.y, e.xp * GEM.bigValue, 3);
      return;
    }
    if (!this.rng.chance(this.stage.gemChance ?? GEM.dropChance)) return;
    const roll = this.rng.next();
    if (roll < GEM.bigChance) this.dropPickup('gem', e.x, e.y, e.xp * GEM.bigValue, 2);
    else if (roll < GEM.bigChance + GEM.midChance) this.dropPickup('gem', e.x, e.y, e.xp * GEM.midValue, 1);
    else this.dropPickup('gem', e.x, e.y, e.xp, 0);
  }

  private dropPickup(kind: PickupKind, x: number, y: number, value: number, tier?: GemTier): void {
    this.blockers.pushOut(x, y, 6, this.pushed);
    x = this.pushed.x;
    y = this.pushed.y;
    if (kind === 'gem' && this.pickups.length >= MAX_PICKUPS) {
      // Too many gems: move the gem farthest from the hero to this spot and add the new EXP to it,
      // so EXP keeps appearing where the fighting is instead of piling onto gems the hero left behind.
      const p = this.player;
      let far: Pickup | null = null;
      let farDist = -1;
      for (const g of this.pickups) {
        if (!g.alive || g.pulled || g.kind !== 'gem') continue;
        const d2 = (g.x - p.x) ** 2 + (g.y - p.y) ** 2;
        if (d2 > farDist) { farDist = d2; far = g; }
      }
      if (far) {
        far.value += value;
        far.x = far.prevX = x;
        far.y = far.prevY = y;
        return;
      }
    }
    this.pickups.push({ alive: true, kind, value, tier, x, y, prevX: x, prevY: y, pulled: this.winTimer >= 0, pullSpeed: 0 });
  }

  private collect(g: Pickup): void {
    const p = this.player;
    const hpBefore = p.hp;
    switch (g.kind) {
      case 'gem':
      case 'bigGem':
        this.xpCollected += g.value;
        // Wisdom (passive) speeds up in-run levels only: xpCollected, which feeds character EXP, stays the gem's value.
        this.gainXp(g.value * p.xpMul);
        break;
      case 'heart':
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * g.value);
        break;
      case 'bread':
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * BREAD_HEAL);
        break;
      case 'potion':
        this.gainPotion();
        break;
      case 'magnet':
        // Every gem on the field flies to the hero.
        for (const o of this.pickups) {
          if (!o.alive || o.pulled || o.kind !== 'gem') continue;
          o.pulled = true;
          o.pullSpeed = 150;
        }
        break;
      case 'bomb':
        this.bomb();
        break;
    }
    this.emit({ type: 'pickup', kind: g.kind, heal: p.hp - hpBefore });
  }

  /** An item on the ground. `burst`: it pops out (of a chest) and flies straight to the hero. */
  private dropItem(item: ItemId, x: number, y: number, burst: boolean): void {
    const value = item === 'bigGem' ? Math.round(this.player.xpNext * BIG_GEM_LEVELS) : 0;
    this.pickups.push({ alive: true, kind: item, value, x, y, prevX: x, prevY: y, pulled: burst || this.winTimer >= 0, pullSpeed: burst ? -170 : 0 });
  }

  /** The bomb: wipes out the normal monsters on screen, takes a share of elite and boss HP, and breaks crates. */
  private bomb(): void {
    const p = this.player;
    const radius = this.spawnRadius;
    this.forEachEnemyNear(p.x, p.y, radius, (e) => {
      if (e.def.boss) this.hurtEnemyFlat(e, e.maxHp * BOMB.boss);
      else if (e.elite) this.hurtEnemyFlat(e, e.maxHp * BOMB.elite);
      else this.killEnemy(e);
    });
    this.hitPropsCircle(p.x, p.y, radius);
    this.emit({ type: 'bomb', x: p.x, y: p.y, radius });
    this.emit({ type: 'shake', strength: 0.012, duration: 380 });
    this.emit({ type: 'impact', big: true });
  }

  /** Damage that ignores criticals and knockback (the bomb). */
  private hurtEnemyFlat(e: Enemy, amount: number): void {
    if (!e.alive) return;
    e.hp -= amount;
    e.flash = 0.12;
    this.emit({ type: 'damage', x: e.x, y: e.y - e.radius * e.scale * 1.6 - e.z, amount, target: 'enemy' });
    if (e.hp <= 0) this.killEnemy(e);
  }

  // ---------------------------------------------------------------- chests and crates

  /** Breaks crates and barrels whose body touches the circle. Every damaging skill calls this. */
  hitPropsCircle(x: number, y: number, radius: number): void {
    for (const prop of this.props) {
      if (!prop.alive || prop.type !== 'crate') continue;
      const reach = radius + prop.radius;
      if ((prop.x - x) ** 2 + (prop.y - y) ** 2 <= reach * reach) this.breakCrate(prop);
    }
  }

  /** Breaks crates and barrels inside a swing (a slice of circle around x,y facing `angle`, `spread` wide). */
  hitPropsArc(x: number, y: number, radius: number, angle: number, spread: number): void {
    for (const prop of this.props) {
      if (!prop.alive || prop.type !== 'crate') continue;
      const dx = prop.x - x;
      const dy = prop.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist > radius + prop.radius) continue;
      const off = Math.abs(wrapAngle(Math.atan2(dy, dx) - angle));
      if (dist < prop.radius + this.player.radius || off <= spread / 2 + prop.radius / Math.max(dist, 1)) this.breakCrate(prop);
    }
  }

  private breakCrate(prop: Prop): void {
    prop.alive = false;
    const loot = pickWeighted(CRATE_LOOT, this.rng.next());
    if (loot === 'gem') this.dropPickup('gem', prop.x, prop.y, CRATE.gemXp);
    else if (loot === 'bread') this.dropItem('bread', prop.x, prop.y, false);
    this.emit({ type: 'crateBreak', x: prop.x, y: prop.y, kind: prop.type === 'crate' ? prop.kind : 'crate' });
  }

  private addChest(kind: ChestKind, x: number, y: number): Prop {
    const chest: Prop = { alive: true, id: this.nextPropId++, type: 'chest', kind, x, y, radius: CHEST_RADIUS };
    this.props.push(chest);
    return chest;
  }

  /** Opens a chest the hero touched: its items pop out and fly to the hero. */
  private openChest(chest: Prop & { type: 'chest' }): void {
    chest.alive = false;
    this.chestsOpened++;
    const count = CHEST.items[chest.kind];
    for (let k = 0; k < count; k++) {
      const item = pickWeighted(CHEST_LOOT[chest.kind], this.rng.next());
      const angle = -Math.PI / 2 + (k - (count - 1) / 2) * 0.9;
      const x = chest.x + Math.cos(angle) * 10;
      const y = chest.y - 8 + Math.sin(angle) * 10;
      if (item === 'gems') this.dropGemPile(x, y);
      else this.dropItem(item, x, y, true);
    }
    this.emit({ type: 'chestOpen', x: chest.x, y: chest.y, kind: chest.kind });
  }

  /** The chest's common result: a few EXP gems that pop out and fly to the hero. */
  private dropGemPile(x: number, y: number): void {
    const { count, share } = CHEST.gemPile;
    const value = Math.max(1, Math.round(this.player.xpNext * share));
    for (let k = 0; k < count; k++) {
      const angle = (k / count) * Math.PI * 2;
      const gx = x + Math.cos(angle) * 12;
      const gy = y + Math.sin(angle) * 8;
      this.pickups.push({ alive: true, kind: 'gem', value, x: gx, y: gy, prevX: gx, prevY: gy, pulled: true, pullSpeed: -170 - k * 15 });
    }
  }

  /** A random spot on the map at least `away` from the hero, clear of obstacles and other props; null when none is found. */
  private mapSpot(away: number): { x: number; y: number } | null {
    const p = this.player;
    const w = this.map.walk - 40;
    for (let tries = 0; tries < 20; tries++) {
      const x = this.rng.range(-w, w);
      const y = this.rng.range(-w, w);
      if ((x - p.x) ** 2 + (y - p.y) ** 2 < away * away || this.blockers.blocked(x, y, CRATE.radius + 6)) continue;
      if (this.props.some((o) => o.alive && (o.x - x) ** 2 + (o.y - y) ** 2 < PROP_SPACING * PROP_SPACING)) continue;
      return { x: Math.round(x), y: Math.round(y) };
    }
    return null;
  }

  private placeCrate(x: number, y: number): void {
    const kind = this.rng.chance(0.5) ? 'crate' : 'barrel';
    this.props.push({ alive: true, id: this.nextPropId++, type: 'crate', kind, x, y, radius: CRATE.radius });
  }

  /** A new wooden chest at a landmark that has none waiting, preferably one out of sight. */
  private spawnWoodChest(): void {
    const p = this.player;
    const waiting = (x: number, y: number) => this.props.some((o) => o.alive && o.type === 'chest' && o.x === x && o.y === y);
    const free = this.map.landmarks.filter((l) => !waiting(l.chestX, l.chestY));
    const away = free.filter((l) => Math.hypot(l.chestX - p.x, l.chestY - p.y) > this.spawnRadius * 0.8);
    const pool = away.length > 0 ? away : free;
    if (pool.length === 0) return;
    const spot = this.rng.pick(pool);
    this.addChest('wood', spot.chestX, spot.chestY);
    this.emit({ type: 'chestSpawn', x: spot.chestX, y: spot.chestY });
  }

  /** Places the starting crates, brings new chests and crates over time, opens chests and breaks crates the hero touches. */
  private updateProps(): void {
    const p = this.player;
    if (this.stage.noProps) return;
    if (!this.propsPlaced) {
      this.propsPlaced = true;
      for (const spot of this.map.crateSpots) this.placeCrate(spot.x, spot.y);
      for (let i = 0; i < CRATE.start; i++) {
        const spot = this.mapSpot(CRATE.startAway);
        if (spot) this.placeCrate(spot.x, spot.y);
      }
    }
    if (this.winTimer < 0) {
      if (this.time >= this.nextWoodChest) {
        this.nextWoodChest += CHEST.woodEvery;
        const waiting = this.props.filter((o) => o.alive && o.type === 'chest' && o.kind === 'wood').length;
        if (waiting < CHEST.maxWood) this.spawnWoodChest();
      }
      if (this.time >= this.nextCrate) {
        this.nextCrate = this.time + CRATE.every;
        if (this.props.filter((o) => o.alive && o.type === 'crate').length < CRATE.max) {
          // Out of sight, so crates never pop up in front of the player.
          const spot = this.mapSpot(this.spawnRadius);
          if (spot) this.placeCrate(spot.x, spot.y);
        }
      }
    }
    for (const prop of this.props) {
      if (!prop.alive) continue;
      const dist = Math.hypot(prop.x - p.x, prop.y - p.y);
      if (prop.type === 'crate') {
        // Any skill breaks crates; walking into one does too, so every class can open them (the mage's bolts only aim at monsters).
        if (dist <= p.radius + prop.radius) this.breakCrate(prop);
      } else if (dist <= p.radius + CHEST.reach) {
        this.openChest(prop);
      }
    }
  }

  private gainXp(amount: number): void {
    const p = this.player;
    if (this.stage.noLevelUps) {
      // The legend has nothing left to learn: the bar fills and stays full.
      p.xp = Math.min(p.xpNext, p.xp + amount);
      return;
    }
    p.xp += amount;
    while (p.xp >= p.xpNext) {
      p.xp -= p.xpNext;
      p.level++;
      p.xpNext = xpToNext(p.level);
      this.pendingLevels.push(p.level);
    }
  }

  private openChoice(): void {
    const level = this.pendingLevels.shift();
    if (level === undefined) return;
    const p = this.player;
    p.slots = Math.max(p.slots, slotsAt(level));
    this.choices = rollChoices(p, this.rng);
    this.phase = 'choosing';
  }

  private applyChoice(choice: Choice): void {
    const p = this.player;
    switch (choice.kind) {
      case 'skill': {
        const owned = p.basic.id === choice.id ? p.basic : p.skills.find((s) => s.id === choice.id);
        if (owned) owned.level = choice.level;
        else if (p.skills.length < p.slots) p.skills.push({ id: choice.id, level: 1, timer: 0.3, cooldown: 0 });
        break;
      }
      case 'passive': {
        const owned = p.passives.find((s) => s.id === choice.id);
        if (owned) owned.level = choice.level;
        else p.passives.push({ id: choice.id, level: 1 });
        this.recomputeStats();
        break;
      }
      case 'potion':
        this.gainPotion();
        break;
    }
  }

  private recomputeStats(): void {
    const p = this.player;
    const c = CLASSES[p.classId];
    const bonus = (id: PassiveId) => (p.passives.find((s) => s.id === id)?.level ?? 0) * PASSIVES[id].perLevel;
    const grow = p.charLevel - 1;
    const oldMax = p.maxHp;
    const g = this.gear; // worn gear (docs/06-items-economy.md): flat HP, ATK, DEF and speed; shares for crit, cooldown and magnet
    p.maxHp = Math.round(c.maxHp * (1 + HP_PER_CHAR_LEVEL * grow)) + bonus('vitality') + g.hp;
    p.speed = (c.speed + g.speed) * (1 + bonus('swift'));
    p.atk = (c.atk * (1 + ATK_PER_CHAR_LEVEL * grow) + g.atk) * (1 + bonus('power'));
    p.def = c.def + g.def + bonus('guard');
    p.crit = c.crit + g.crit + bonus('focus');
    p.cooldownMul = (1 - Math.min(0.75, c.cdr + g.cdr)) * (1 - bonus('haste'));
    p.areaMul = c.areaMul * (1 + bonus('reach'));
    p.knockbackMul = c.knockbackMul;
    p.pickupRadius = BASE_PICKUP_RADIUS * (1 + bonus('magnet') + g.magnet);
    p.regen = bonus('regen');
    p.xpMul = 1 + bonus('wisdom');
    const legend = this.legend;
    if (legend) {
      // The legend's number scale (both sides of the fight are scaled, src/data/prologue.ts), then its harder, wider skills.
      p.maxHp = Math.round(p.maxHp * legend.numbers);
      p.atk *= legend.numbers * legend.damage;
      p.areaMul *= legend.area;
    }
    if (p.maxHp > oldMax) p.hp += p.maxHp - oldMax;
    p.hp = Math.min(p.hp, p.maxHp);
  }
}

/** Drops dead entries in place, keeping order. */
function compact<T extends { alive: boolean }>(items: T[]): void {
  let write = 0;
  for (const item of items) if (item.alive) items[write++] = item;
  items.length = write;
}

/** Picks an entry by weight; `roll` is a random number in [0, 1). */
function pickWeighted<T>(table: readonly { item: T; weight: number }[], roll: number): T {
  const total = table.reduce((sum, entry) => sum + entry.weight, 0);
  let left = roll * total;
  for (const entry of table) {
    left -= entry.weight;
    if (left < 0) return entry.item;
  }
  return table[table.length - 1].item;
}

function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
