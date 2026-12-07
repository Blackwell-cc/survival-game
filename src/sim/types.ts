import type { ClassId } from '../data/classes';
import type { ChestKind, CrateKind, ItemId } from '../data/items';
import type { DecorKind, LandmarkId } from '../data/maps';
import type { MonsterDef, MonsterId, PuddleKind } from '../data/monsters';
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
  /** Seconds until it fires again (0 = ready). */
  timer: number;
  /** Length of the last cooldown it started, in seconds, so the HUD can draw how far along it is. */
  cooldown: number;
}

export interface OwnedPassive {
  id: PassiveId;
  level: number;
}

/** A dash in progress (Charge): the hero slides and hits everything on the way once. */
export interface Dash {
  time: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  knockback: number;
  hitIds: number[];
  /** Charge's max form: a shockwave round the hero when the dash ends. */
  endBlast?: { damage: number; radius: number; knockback: number };
}

export interface Player extends Moving {
  classId: ClassId;
  /** Permanent character level (from the save); unlocks skills and adds base stats. */
  charLevel: number;
  /** In-run level. */
  level: number;
  xp: number;
  xpNext: number;
  hp: number;
  maxHp: number;
  speed: number;
  atk: number;
  def: number;
  crit: number;
  cooldownMul: number;
  areaMul: number;
  knockbackMul: number;
  pickupRadius: number;
  regen: number;
  /** In-run EXP from gems is multiplied by this (the Wisdom passive). */
  xpMul: number;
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
  /** Share of speed lost to a spore cloud, and seconds left on it (Mushroom Forest). */
  slow: number;
  slowTime: number;
  /** Mana Shield: damage it can still soak up, its starting size, and seconds left. */
  shield: number;
  shieldMax: number;
  shieldTime: number;
  /** Mana Shield's max form: the burst's damage when the shield breaks or runs out (0 = none). */
  shieldBurst: number;
  dash: Dash | null;
  /** Basic attack: always on, not in a slot. */
  basic: OwnedSkill;
  /** Skills in slots. */
  skills: OwnedSkill[];
  /** Skill slots open at the current in-run level. */
  slots: number;
  /** Class skills this character has unlocked (the pool for new-skill cards). */
  skillSet: SkillId[];
  passives: OwnedPassive[];
  /** Potion bottles carried, and seconds until the next one can be used (docs/06-items-economy.md). */
  potions: number;
  potionTimer: number;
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
  /** Seconds left standing dazed (Ground Slam). */
  stunTime: number;
  /**
   * Special-move state (src/sim/behaviour.ts): `act` 0 prowling, 1 crouching to lunge, 2 lunging, 3 catching its
   * breath; `actTime` seconds left in that step; `cool` seconds until it may start another; `dirX/dirY` the
   * locked lunge lane; `phase` a personal random offset so a pack doesn't move in step.
   */
  act: number;
  actTime: number;
  cool: number;
  dirX: number;
  dirY: number;
  phase: number;
  /** Raid bandit: index of the crate it carries, -1 while it looks for one (src/sim/objectives.ts). */
  goal: number;
}

export type ProjectileKind = 'bolt' | 'fireball' | 'wave' | 'lance';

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
  /** Share of speed a monster loses for a moment when hit (Ice Lance), 0 for none. */
  slow: number;
  /** Ids of monsters already hit, so piercing shots hit each monster once. */
  hitIds: number[];
  /** Max forms (src/data/skills.ts MAX_FORM): bounces off the screen edges left (Magic Bolt). */
  bounces?: number;
  /** A ring of fire after the blast (Fireball). */
  ring?: { radius: number; damage: number };
  /** Seconds each monster hit stands frozen (Ice Lance). */
  stun?: number;
  /** Turns back toward the hero when its life drops to this (Sword Wave); 0 once it has turned. */
  returnAt?: number;
}

export type PickupKind = 'gem' | 'heart' | ItemId;
/** EXP gem tiers: 0 small (blue), 1 mid (gold), 2 big (violet), 3 the legend gem (the prologue's rare top tier). */
export type GemTier = 0 | 1 | 2 | 3;

export interface Pickup extends Moving {
  alive: boolean;
  kind: PickupKind;
  value: number;
  /** An EXP gem's picture: 0 small, 1 mid, 2 big, 3 the legend gem (older code without it: by value). */
  tier?: GemTier;
  /** Flying toward the hero. */
  pulled: boolean;
  pullSpeed: number;
}

/** Something nothing can walk through: an oval centred at x,y with half sizes rx, ry. */
export interface Obstacle {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/** A piece of scenery to draw, standing with its foot at x,y. */
export interface Decor {
  kind: DecorKind;
  x: number;
  y: number;
  flip: boolean;
}

/** A landmark where it stands on this run's map, and where its chest goes. */
export interface Landmark {
  id: LandmarkId;
  x: number;
  y: number;
  chestX: number;
  chestY: number;
}

/** The map for one run, built from its MapDef and the run's seed (src/sim/mapgen.ts). */
export interface MapLayout {
  half: number;
  /** The hero and monsters stay within -walk..+walk on both axes. */
  walk: number;
  /** The camera never shows past -view..+view. */
  view: number;
  obstacles: Obstacle[];
  decor: Decor[];
  landmarks: Landmark[];
  /** Crates and barrels placed with the landmarks (the camp). */
  crateSpots: { x: number; y: number }[];
}

/** A chest or a breakable crate/barrel standing on the field. */
export type Prop =
  | { alive: boolean; id: number; type: 'chest'; kind: ChestKind; x: number; y: number; radius: number }
  | { alive: boolean; id: number; type: 'crate'; kind: CrateKind; x: number; y: number; radius: number };

export interface Hazard {
  alive: boolean;
  x: number;
  y: number;
  radius: number;
  dps: number;
  life: number;
  maxLife: number;
  /** What it is: a plain puddle when left out. Spore clouds and poison patches are drawn by src/render/forestFx.ts, slime goo by src/render/slimeFx.ts. */
  kind?: PuddleKind;
  /** Share of speed it takes from a hero standing in it. */
  slow?: number;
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
  /** The skill that called it down, so each lands with its own look (meteor, sky swords, lightning). */
  skill: SkillId;
  /** Lands on the hero wherever they are by then (the second spin or slam of a max form). */
  follow?: boolean;
  /** Drawn as the skill's ring, not a blast (a second spin or slam). */
  ring?: boolean;
  /** Seconds each monster hit is stunned. */
  stun?: number;
  /** Max form: fragments that land around it a moment later (Meteor). */
  shards?: number;
  /** Max form: monsters nearby the bolt arcs on to (Thunderstorm). */
  arcs?: number;
}

/** Visual-only records the renderer draws; the sim just counts their lifetime down. */
export type Effect =
  | { kind: 'arc'; skill: SkillId; x: number; y: number; angle: number; spread: number; radius: number; life: number; maxLife: number }
  | { kind: 'ring'; skill: SkillId; x: number; y: number; radius: number; life: number; maxLife: number }
  | { kind: 'chain'; points: number[]; life: number; maxLife: number }
  | { kind: 'blast'; x: number; y: number; radius: number; color: 'fire' | 'slime' | 'frost' | 'steel' | 'storm'; skill?: SkillId; landing?: boolean; life: number; maxLife: number }
  | { kind: 'dash'; skill: SkillId; x1: number; y1: number; x2: number; y2: number; life: number; maxLife: number }
  | { kind: 'telegraph'; x: number; y: number; radius: number; life: number; maxLife: number }
  /** Frost Orbit called shards (back) round the hero at x,y: `share` of the whole set (1 = a new or levelled-up set). */
  | { kind: 'frostSummon'; x: number; y: number; share: number; life: number; maxLife: number }
  /** A Frost Orbit shard broke on a monster at x,y; `big` for the Lv3+ crystals and the lances. */
  | { kind: 'frostShatter'; x: number; y: number; big: boolean; life: number; maxLife: number }
  /** A magic bolt (the mage's basic attack) hit a monster here. */
  | { kind: 'boltHit'; x: number; y: number; life: number; maxLife: number }
  /** Frost Orbit's top level: a lance froze the monster at x,y (`scale`: its drawing size) for `life` seconds. */
  | { kind: 'frostFreeze'; x: number; y: number; scale: number; life: number; maxLife: number }
  /** Fireball's max form: a ring of fire spreading out from the blast. */
  | { kind: 'fireRing'; x: number; y: number; radius: number; life: number; maxLife: number };

export type Choice =
  | { kind: 'skill'; id: SkillId; level: number }
  | { kind: 'passive'; id: PassiveId; level: number }
  /** Nothing left to learn or level: one more potion. */
  | { kind: 'potion' };

export type Phase = 'playing' | 'choosing' | 'won' | 'lost';

/** One-off happenings the renderer reacts to (numbers, shakes, banners). Drained every frame. */
export type SimEvent =
  | { type: 'damage'; x: number; y: number; amount: number; target: 'enemy' | 'player'; crit?: boolean }
  | { type: 'kill'; x: number; y: number; scale: number; monster: MonsterId }
  | { type: 'shake'; strength: number; duration: number }
  | { type: 'bossSpawn' }
  /** The boss dropped below half HP and got meaner (Mushroom Queen). */
  | { type: 'bossAngry' }
  /** A swarm (red stretch of the progress bar) begins. */
  | { type: 'swarm' }
  /** A Red Zone (zone stages): the warning `secs` before it, its start (`secs` = how long it lasts) and its end. */
  | { type: 'redZone'; phase: 'warn' | 'start' | 'end'; secs: number }
  /** A new kind of monster starts to appear. */
  | { type: 'monsterArrive'; monster: MonsterId }
  | { type: 'bossDown' }
  /** `heal`: HP the pickup restored (0 for most kinds). */
  | { type: 'pickup'; kind: PickupKind; heal: number }
  /** A skill went off (the renderer picks a sound for it). */
  | { type: 'cast'; skill: SkillId }
  /** Something heavy landed: a meteor, or the boss (big). */
  | { type: 'impact'; big: boolean }
  /** A wooden chest appeared somewhere off screen. */
  | { type: 'chestSpawn'; x: number; y: number }
  | { type: 'chestOpen'; x: number; y: number; kind: ChestKind }
  | { type: 'crateBreak'; x: number; y: number; kind: CrateKind }
  /** A bomb went off around the hero, reaching `radius`. */
  | { type: 'bomb'; x: number; y: number; radius: number }
  /** A potion was drunk (from the slot, or straight away when the bag was full). */
  | { type: 'potion' }
  /** Something happened to the stage's objective: a bandit grabbed a crate, got away, or was stopped; the wagon or farm fell; the wagon arrived. */
  | { type: 'objective'; what: 'grab' | 'stolen' | 'saved' | 'failed' | 'done' | 'half' | 'low'; x: number; y: number }
  /** A stage without a boss was won by lasting to the end or by its objective. */
  | { type: 'stageClear' }
  /** Slime goo hit the ground (a spat glob landing, a boom slime bursting): the renderer splashes it (src/render/slimeFx.ts). */
  | { type: 'splat'; x: number; y: number; radius: number; tint: SlimeTint };

/** The colours of slime goo: green (and the King), purple poison, teal sticky goo, the boom slime's orange. */
export type SlimeTint = 'green' | 'toxic' | 'goo' | 'boom';
