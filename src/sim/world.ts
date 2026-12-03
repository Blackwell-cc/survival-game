import { CLASSES, CLASS_CHANGE_LEVEL, type ClassId } from '../data/classes';
import { ELITE, MONSTERS, type MonsterId } from '../data/monsters';
import { PASSIVES, type PassiveId } from '../data/passives';
import { SKILLS, skillStats } from '../data/skills';
import type { StageDef, StageEvent } from '../data/stages';
import { createBossBrain, updateBoss, type BossBrain } from './boss';
import { DT } from './constants';
import { SpatialGrid } from './grid';
import { rollChoices, xpToNext } from './progression';
import { Rng } from './rng';
import { fireSkill, updateStrikes } from './skills';
import type { Choice, Effect, Enemy, Hazard, Phase, Pickup, PickupKind, Player, Projectile, SimEvent, Strike } from './types';

const PLAYER_RADIUS = 13;
const BASE_PICKUP_RADIUS = 44;
/** Seconds the hero can't be hurt by touch after a hit. */
const HIT_SAFETY = 0.5;
/** Above this many gems on the ground, new EXP is added to existing gems instead. */
const MAX_PICKUPS = 350;
const HEART_CHANCE = 0.005;
const HEART_HEAL = 30;
/** Largest monster body; grid searches widen by this so big monsters are never missed. */
const MAX_ENEMY_RADIUS = 52;
const WIN_DELAY = 2;

export interface WorldOptions {
  stage: StageDef;
  seed: number;
  /** Distance from the hero where monsters appear: just outside the visible screen. */
  spawnRadius: number;
}

export interface RunSummary {
  won: boolean;
  time: number;
  kills: number;
  level: number;
  classId: ClassId;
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
  readonly pickups: Pickup[] = [];
  readonly hazards: Hazard[] = [];
  readonly strikes: Strike[] = [];
  effects: Effect[] = [];
  time = 0;
  phase: Phase = 'playing';
  kills = 0;
  choices: Choice[] = [];
  choiceKind: 'levelUp' | 'classChange' = 'levelUp';
  boss: BossBrain | null = null;
  spawnRadius: number;
  /** Movement wish from keyboard or joystick, length 0..1. */
  readonly input = { x: 0, y: 0 };

  private events: SimEvent[] = [];
  private readonly grid = new SpatialGrid(64, 40, 512);
  private readonly neighbours: number[] = [];
  private readonly searchBuffers: number[][] = [];
  private searchDepth = 0;
  private spawnCarry = 0;
  private nextStageEvent = 0;
  private nextEnemyId = 1;
  private enemyCount = 0;
  private bossSpawned = false;
  private winTimer = -1;
  private pendingLevels: number[] = [];
  private mergeCursor = 0;
  private puddleCarry = 0;

  constructor(options: WorldOptions) {
    this.stage = options.stage;
    this.rng = new Rng(options.seed);
    this.spawnRadius = options.spawnRadius;
    this.player = {
      x: 0, y: 0, prevX: 0, prevY: 0,
      classId: 'novice', level: 1, xp: 0, xpNext: xpToNext(1),
      hp: 0, maxHp: 0, speed: 0, armor: 0, damageMul: 1, cooldownMul: 1, areaMul: 1,
      pickupRadius: BASE_PICKUP_RADIUS, regen: 0, radius: PLAYER_RADIUS,
      faceX: 1, faceY: 0, moving: false, invulnerable: 0,
      buffTime: 0, buffDamage: 0, buffSpeed: 0,
      skills: [{ id: CLASSES.novice.starter, level: 1, timer: 0.5 }],
      passives: [],
    };
    this.recomputeStats();
  }

  // ---------------------------------------------------------------- main loop

  step(): void {
    if (this.phase !== 'playing') return;
    this.time += DT;
    this.rememberPositions();
    this.movePlayer();
    this.rebuildGrid();
    this.spawnMonsters();
    if (this.boss) updateBoss(this, this.boss);
    this.moveEnemies();
    this.useSkills();
    this.moveProjectiles();
    updateStrikes(this);
    this.updateHazards();
    this.touchPlayer();
    this.updatePickups();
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
    return { won: this.phase === 'won', time: this.time, kills: this.kills, level: p.level, classId: p.classId };
  }

  /** Radius of the frost aura around the hero, or 0 without it (the renderer draws it). */
  auraRadius(): number {
    const owned = this.player.skills.find((s) => SKILLS[s.id].kind === 'aura');
    return owned ? skillStats(SKILLS[owned.id], owned.level).radius * this.player.areaMul : 0;
  }

  /** Testing shortcut: move the clock forward; stage events before that time are skipped. */
  skipTo(seconds: number): void {
    this.time = seconds;
    while (this.nextStageEvent < this.stage.events.length && this.stage.events[this.nextStageEvent].at < seconds) {
      this.nextStageEvent++;
    }
  }

  /** Testing shortcut: level up at once, taking random choices. */
  levelUpTo(level: number): void {
    while (this.player.level < level) {
      this.gainXp(this.player.xpNext - this.player.xp);
      if (this.phase === 'playing') this.openChoice();
      while (this.phase === 'choosing') this.choose(this.rng.int(this.choices.length));
    }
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

  damageEnemy(e: Enemy, amount: number, fromX: number, fromY: number, knockback: number): void {
    if (!e.alive) return;
    e.hp -= amount;
    e.flash = 0.12;
    this.emit({ type: 'damage', x: e.x, y: e.y - e.radius * e.scale * 1.6 - e.z, amount, target: 'enemy' });
    if (knockback > 0) this.pushEnemy(e, fromX, fromY, knockback);
    if (e.hp <= 0) this.killEnemy(e);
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
    if (p.invulnerable > 0 || this.phase !== 'playing' || this.winTimer >= 0) return;
    const damage = Math.max(1, amount - p.armor);
    p.hp -= damage;
    p.invulnerable = HIT_SAFETY;
    this.emit({ type: 'damage', x: p.x, y: p.y - 60, amount: damage, target: 'player' });
    this.emit({ type: 'shake', strength: 0.004, duration: 100 });
  }

  spawnEnemy(id: MonsterId, x: number, y: number, elite = false): Enemy {
    const def = MONSTERS[id];
    const growth = def.boss ? 1 : 1 + this.stage.hpPerMinute * (this.time / 60);
    const hp = Math.round(def.hp * growth * (elite ? ELITE.hp : 1));
    const scale = elite ? ELITE.scale : 1;
    const enemy: Enemy = {
      alive: true,
      id: this.nextEnemyId++,
      def,
      elite,
      x, y, prevX: x, prevY: y,
      hp, maxHp: hp,
      radius: def.radius * scale,
      speed: def.speed * (elite ? ELITE.speed : 1) * this.rng.range(0.9, 1.1),
      damage: def.damage * (elite ? ELITE.damage : 1),
      xp: def.xp * (elite ? ELITE.xp : 1),
      knockResist: elite ? Math.max(def.knockResist, ELITE.knockResist) : def.knockResist,
      scale,
      vx: 0, vy: 0, z: 0, flash: 0, slow: 0, slowTime: 0,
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
    const speed = p.speed * (p.buffTime > 0 ? 1 + p.buffSpeed : 1);
    p.x += ix * speed * DT;
    p.y += iy * speed * DT;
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
    while (this.nextStageEvent < stage.events.length && stage.events[this.nextStageEvent].at <= this.time) {
      this.runStageEvent(stage.events[this.nextStageEvent++]);
    }
    if (this.winTimer >= 0) return;
    if (!this.bossSpawned && this.time >= stage.bossAt) this.spawnBoss();

    this.spawnCarry += this.spawnRate() * DT;
    while (this.spawnCarry >= 1) {
      this.spawnCarry -= 1;
      if (this.enemyCount >= stage.maxMonsters) continue;
      const angle = this.rng.range(0, Math.PI * 2);
      const dist = this.spawnRadius + this.rng.range(0, 60);
      this.spawnEnemy(this.pickMonster(), this.player.x + Math.cos(angle) * dist, this.player.y + Math.sin(angle) * dist);
    }
  }

  private spawnRate(): number {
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
    let roll = this.rng.next() * total;
    for (const [id, w] of entries) {
      roll -= w;
      if (roll < 0) return id;
    }
    return entries[0][0];
  }

  private runStageEvent(event: StageEvent): void {
    const p = this.player;
    if (event.kind === 'ring') {
      for (let i = 0; i < event.count; i++) {
        const angle = (i / event.count) * Math.PI * 2;
        this.spawnEnemy(event.monster, p.x + Math.cos(angle) * this.spawnRadius, p.y + Math.sin(angle) * this.spawnRadius);
      }
    } else {
      const angle = this.rng.range(0, Math.PI * 2);
      this.spawnEnemy(event.monster, p.x + Math.cos(angle) * this.spawnRadius, p.y + Math.sin(angle) * this.spawnRadius, true);
    }
  }

  private spawnBoss(): void {
    this.bossSpawned = true;
    const p = this.player;
    const angle = Math.atan2(p.faceY, p.faceX);
    const boss = this.spawnEnemy(this.stage.boss, p.x + Math.cos(angle) * this.spawnRadius, p.y + Math.sin(angle) * this.spawnRadius);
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

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (!e.def.boss && dist > this.spawnRadius * 1.8) {
        this.bringBack(e);
        continue;
      }
      const speed = e.speed * (1 - e.slow);
      let mx = (dx / dist) * speed * DT + e.vx * DT;
      let my = (dy / dist) * speed * DT + e.vy * DT;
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
      e.x += mx;
      e.y += my;
    }
  }

  /** Monsters left far behind reappear ahead of the hero, so the pressure stays on. */
  private bringBack(e: Enemy): void {
    const p = this.player;
    const angle = Math.atan2(p.faceY, p.faceX) + this.rng.range(-1.2, 1.2);
    const dist = this.spawnRadius + this.rng.range(0, 40);
    e.x = e.prevX = p.x + Math.cos(angle) * dist;
    e.y = e.prevY = p.y + Math.sin(angle) * dist;
    e.vx = e.vy = 0;
  }

  private useSkills(): void {
    for (const skill of this.player.skills) {
      skill.timer -= DT;
      if (skill.timer > 0) continue;
      skill.timer = Math.max(0.05, skill.timer + fireSkill(this, skill));
    }
  }

  private moveProjectiles(): void {
    for (const b of this.projectiles) {
      if (!b.alive) continue;
      b.x += b.vx * DT;
      b.y += b.vy * DT;
      b.life -= DT;
      if (b.life <= 0) {
        b.alive = false;
        continue;
      }
      this.forEachEnemyNear(b.x, b.y, b.radius, (e) => {
        if (!b.alive || e.z > 10 || b.hitIds.includes(e.id)) return;
        if (b.splash > 0) {
          b.alive = false;
          this.forEachEnemyNear(b.x, b.y, b.splash, (s) => this.damageEnemy(s, b.damage, b.x, b.y, b.knockback));
          this.addEffect({ kind: 'blast', x: b.x, y: b.y, radius: b.splash, color: 'fire', life: 0.22, maxLife: 0.22 });
          return;
        }
        b.hitIds.push(e.id);
        this.damageEnemy(e, b.damage, b.x - b.vx, b.y - b.vy, b.knockback);
        b.pierce--;
        if (b.pierce < 0) b.alive = false;
      });
    }
  }

  private updateHazards(): void {
    const p = this.player;
    for (const h of this.hazards) {
      h.life -= DT;
      if (h.life <= 0) {
        h.alive = false;
        continue;
      }
      if (this.winTimer >= 0 || Math.hypot(p.x - h.x, p.y - h.y) > h.radius + p.radius * 0.5) continue;
      p.hp -= h.dps * DT;
      this.puddleCarry += h.dps * DT;
    }
    if (this.puddleCarry >= 3) {
      const amount = Math.floor(this.puddleCarry);
      this.puddleCarry -= amount;
      this.emit({ type: 'damage', x: p.x, y: p.y - 60, amount, target: 'player' });
    }
  }

  private touchPlayer(): void {
    const p = this.player;
    if (p.invulnerable > 0) return;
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
    if (p.buffTime > 0) p.buffTime -= DT;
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
  }

  private checkEnd(): void {
    if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.phase = 'lost';
      return;
    }
    if (this.winTimer >= 0) {
      this.winTimer -= DT;
      if (this.winTimer <= 0) this.phase = 'won';
    }
  }

  // ---------------------------------------------------------------- deaths, pickups, levels

  private killEnemy(e: Enemy): void {
    e.alive = false;
    this.kills++;
    this.enemyCount--;
    this.emit({ type: 'kill', x: e.x, y: e.y, scale: e.scale * (e.def.boss ? 3 : 1) });
    this.dropPickup('gem', e.x, e.y, e.xp);
    if (e.elite || this.rng.chance(HEART_CHANCE)) this.dropPickup('heart', e.x + 12, e.y, HEART_HEAL);
    const puddle = e.def.puddle;
    if (puddle) {
      this.hazards.push({ alive: true, x: e.x, y: e.y, radius: puddle.radius * e.scale, dps: puddle.dps, life: puddle.life, maxLife: puddle.life });
    }
    if (this.boss && e === this.boss.enemy) this.bossDown();
  }

  private bossDown(): void {
    this.winTimer = WIN_DELAY;
    this.emit({ type: 'bossDown' });
    this.emit({ type: 'shake', strength: 0.015, duration: 500 });
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.alive = false;
      this.enemyCount--;
      this.emit({ type: 'kill', x: e.x, y: e.y, scale: e.scale });
    }
    for (const g of this.pickups) g.pulled = true;
  }

  private dropPickup(kind: PickupKind, x: number, y: number, value: number): void {
    if (kind === 'gem' && this.pickups.length >= MAX_PICKUPS) {
      for (let tries = 0; tries < this.pickups.length; tries++) {
        const g = this.pickups[this.mergeCursor++ % this.pickups.length];
        if (g.alive && g.kind === 'gem') {
          g.value += value;
          return;
        }
      }
    }
    this.pickups.push({ alive: true, kind, value, x, y, prevX: x, prevY: y, pulled: this.winTimer >= 0, pullSpeed: 0 });
  }

  private collect(g: Pickup): void {
    const p = this.player;
    if (g.kind === 'heart') p.hp = Math.min(p.maxHp, p.hp + g.value);
    else this.gainXp(g.value);
    this.emit({ type: 'pickup', kind: g.kind });
  }

  private gainXp(amount: number): void {
    const p = this.player;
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
    const next = CLASSES[p.classId].next;
    if (level >= CLASS_CHANGE_LEVEL && next.length > 0) {
      this.choiceKind = 'classChange';
      this.choices = next.map((id) => ({ kind: 'class', id }));
    } else {
      this.choiceKind = 'levelUp';
      this.choices = rollChoices(p, this.rng);
    }
    this.phase = 'choosing';
  }

  private applyChoice(choice: Choice): void {
    const p = this.player;
    switch (choice.kind) {
      case 'skill': {
        const owned = p.skills.find((s) => s.id === choice.id);
        if (owned) owned.level = choice.level;
        else p.skills.push({ id: choice.id, level: 1, timer: 0.3 });
        break;
      }
      case 'passive': {
        const owned = p.passives.find((s) => s.id === choice.id);
        if (owned) owned.level = choice.level;
        else p.passives.push({ id: choice.id, level: 1 });
        this.recomputeStats();
        break;
      }
      case 'class': {
        p.classId = choice.id;
        const starter = CLASSES[choice.id].starter;
        if (!p.skills.some((s) => s.id === starter)) p.skills.push({ id: starter, level: 1, timer: 0.3 });
        this.recomputeStats();
        p.hp = p.maxHp; // a class change is a big moment: start it fresh
        this.emit({ type: 'classChange', classId: choice.id });
        break;
      }
      case 'heal':
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3);
        break;
    }
  }

  private recomputeStats(): void {
    const p = this.player;
    const c = CLASSES[p.classId];
    const bonus = (id: PassiveId) => (p.passives.find((s) => s.id === id)?.level ?? 0) * PASSIVES[id].perLevel;
    const oldMax = p.maxHp;
    p.maxHp = c.maxHp + bonus('vitality');
    p.speed = c.speed * (1 + bonus('swift'));
    p.armor = c.armor;
    p.damageMul = c.damageMul * (1 + bonus('power'));
    p.cooldownMul = c.cooldownMul * (1 - bonus('haste'));
    p.areaMul = c.areaMul * (1 + bonus('reach'));
    p.pickupRadius = BASE_PICKUP_RADIUS * (1 + bonus('magnet'));
    p.regen = bonus('regen');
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
