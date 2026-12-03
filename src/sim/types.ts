import type { ClassId } from '../data/classes';
import type { MonsterDef } from '../data/monsters';
import type { PassiveId } from '../data/passives';
import type { SkillId } from '../data/skills';

/** Things that move keep last tick's position so the renderer can draw smoothly between ticks. */
export interface Moving {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
}

export interface OwnedSkill {
  id: SkillId;
  level: number;
  /** Seconds until it fires again. */
  timer: number;
}

export interface OwnedPassive {
  id: PassiveId;
  level: number;
}

export interface Player extends Moving {
  classId: ClassId;
  level: number;
  xp: number;
  xpNext: number;
  hp: number;
  maxHp: number;
  speed: number;
  armor: number;
  damageMul: number;
  cooldownMul: number;
  areaMul: number;
  pickupRadius: number;
  regen: number;
  radius: number;
  /** Unit vector of the last direction moved. */
  faceX: number;
  faceY: number;
  moving: boolean;
  /** Seconds of safety left after being hit. */
  invulnerable: number;
  /** Seconds of War Cry left, and what it gives. */
  buffTime: number;
  buffDamage: number;
  buffSpeed: number;
  skills: OwnedSkill[];
  passives: OwnedPassive[];
}

export interface Enemy extends Moving {
  alive: boolean;
  /** Unique per spawn, so a reused slot is never mistaken for the monster that used it before. */
  id: number;
  def: MonsterDef;
  elite: boolean;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  damage: number;
  xp: number;
  knockResist: number;
  /** Drawing size multiplier (elites are bigger). */
  scale: number;
  /** Knockback velocity, fades every tick. */
  vx: number;
  vy: number;
  /** Height above the ground (the boss's jump). */
  z: number;
  /** Seconds of white hit-flash left. */
  flash: number;
  /** Speed lost to frost, and for how long. */
  slow: number;
  slowTime: number;
}

export type ProjectileKind = 'stone' | 'fireball' | 'wave';

export interface Projectile extends Moving {
  alive: boolean;
  kind: ProjectileKind;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  /** Monsters it can still pass through; it disappears below zero. */
  pierce: number;
  life: number;
  splash: number;
  knockback: number;
  /** Ids of monsters already hit, so piercing shots hit each monster once. */
  hitIds: number[];
}

export type PickupKind = 'gem' | 'heart';

export interface Pickup extends Moving {
  alive: boolean;
  kind: PickupKind;
  value: number;
  /** Flying toward the hero. */
  pulled: boolean;
  pullSpeed: number;
}

export interface Hazard {
  alive: boolean;
  x: number;
  y: number;
  radius: number;
  dps: number;
  life: number;
  maxLife: number;
}

/** A meteor (or other strike) that lands after a warning. */
export interface Strike {
  x: number;
  y: number;
  radius: number;
  damage: number;
  knockback: number;
  timer: number;
  delay: number;
}

/** Visual-only records the renderer draws; the sim just counts their lifetime down. */
export type Effect =
  | { kind: 'arc'; skill: SkillId; x: number; y: number; angle: number; spread: number; radius: number; life: number; maxLife: number }
  | { kind: 'ring'; skill: SkillId; x: number; y: number; radius: number; life: number; maxLife: number }
  | { kind: 'chain'; points: number[]; life: number; maxLife: number }
  | { kind: 'blast'; x: number; y: number; radius: number; color: 'fire' | 'slime'; life: number; maxLife: number }
  | { kind: 'telegraph'; x: number; y: number; radius: number; life: number; maxLife: number };

export type Choice =
  | { kind: 'skill'; id: SkillId; level: number }
  | { kind: 'passive'; id: PassiveId; level: number }
  | { kind: 'class'; id: ClassId }
  | { kind: 'heal' };

export type Phase = 'playing' | 'choosing' | 'won' | 'lost';

/** One-off happenings the renderer reacts to (numbers, shakes, banners). Drained every frame. */
export type SimEvent =
  | { type: 'damage'; x: number; y: number; amount: number; target: 'enemy' | 'player' }
  | { type: 'kill'; x: number; y: number; scale: number }
  | { type: 'shake'; strength: number; duration: number }
  | { type: 'bossSpawn' }
  | { type: 'bossDown' }
  | { type: 'classChange'; classId: ClassId }
  | { type: 'pickup'; kind: PickupKind }
  /** A skill went off (the renderer picks a sound for it). */
  | { type: 'cast'; skill: SkillId }
  /** Something heavy landed: a meteor, or the boss (big). */
  | { type: 'impact'; big: boolean };
