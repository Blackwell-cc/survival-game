import Phaser from 'phaser';
import type { ClassId } from '../data/classes';
import type { SkillId } from '../data/skills';
import { orbitBlades } from '../sim/skills';
import type { Effect, Enemy } from '../sim/types';
import type { World } from '../sim/world';
import { MONSTER_LOOK, type HeroLook, type MonsterLook } from './looks';

/**
 * The prologue's art from Codex N54 (art/prompts/61, docs/art-previews/n54-*-runtime.json): the legendary Warrior and Mage
 * bodies with their aura layers, the four lair guards with their own effects, and the legend versions of every skill.
 * Loaded only when the prologue starts (loadPrologueArt), so the normal game's boot stays as light as before.
 * Measured points come from vite.config.ts (__N54_POINTS__); a missing point falls back to the cell's centre.
 */

type Pair = [number, number];
interface BodyPoint { grip?: Pair; tip?: Pair; palm?: Pair; emitter?: Pair; release?: boolean }
interface SkillSheet { skill: SkillId; part: string; cell: number; origin?: Pair; scale: number; mode: string; loop: boolean }

const POINTS = typeof __N54_POINTS__ === 'undefined' ? {} : __N54_POINTS__;
const LEGEND_POINTS = (POINTS.legend ?? {}) as Record<string, Record<string, BodyPoint[]>>;
const MINION_POINTS = (POINTS.minions ?? {}) as Record<string, Record<string, Record<string, Pair>[]>>;
const SKILL_SHEETS = (POINTS.skills ?? {}) as Record<string, SkillSheet>;

/** The legend bodies: 256 px cells, ground at (128, 192), drawn at half size (body 75 world px, like HERO5). */
const BODY_CELL = 256;
const BODY_GROUND: Pair = [128, 192];
const BODY_SCALE = 0.5;
/** The guards: 256 px cells, ground at (128, 224), half size. */
const LAIR_GROUND: Pair = [128, 224];
const LAIR_SCALE = 0.5;
/** Codex's inspection clock for every N54 effect is 140 ms a frame. */
const FX_FPS = 1000 / 140;

type BodyPose = 'idle' | 'run' | 'attack' | 'cast' | 'hurt' | 'death';
const BODY_SHEETS: readonly { pose: BodyPose; frames: number; fps: number; once?: boolean }[] = [
  { pose: 'idle', frames: 2, fps: 2 },
  { pose: 'run', frames: 4, fps: 6.25 },
  { pose: 'attack', frames: 6, fps: 15, once: true },
  { pose: 'cast', frames: 6, fps: 15, once: true },
  { pose: 'hurt', frames: 2, fps: 10, once: true },
  { pose: 'death', frames: 6, fps: 10, once: true },
];
const LEGEND_CLASSES: readonly ClassId[] = ['warrior', 'mage'];

function bodyKey(classId: ClassId, pose: BodyPose, frames: number): string {
  return `hero_${classId}_legendary_${pose}_${frames}f`;
}

/** The guards' kinds as their files name them. */
const LAIR_KINDS = ['axe', 'brute', 'caster', 'mounted'] as const;
type LairKind = (typeof LAIR_KINDS)[number];

/** Every non-skill sheet: key and frame size. */
const AURA = {
  groundFire: { key: 'fx_legend_ground_circle_4f', cell: 256, origin: [128, 136] as Pair },
  dragonSpirit: { key: 'fx_legend_warrior_dragon_spirit_4f', cell: 256, origin: [128, 248] as Pair },
  weaponFlame: { key: 'fx_legend_warrior_weapon_flame_4f', cell: 128, origin: [64, 64] as Pair },
  halo: { key: 'fx_legend_mage_halo_ribbons_4f', cell: 256, origin: [128, 240] as Pair },
  crystals: { key: 'fx_legend_mage_crystals_4f', cell: 256, origin: [128, 230] as Pair },
  book: { key: 'fx_legend_mage_book_4f', cell: 128, origin: [64, 64] as Pair },
  staffFlame: { key: 'fx_legend_mage_staff_flame_4f', cell: 128, origin: [64, 84] as Pair },
  embers: { key: 'fx_legend_embers_4f', cell: 256, origin: [128, 228] as Pair },
};
type AuraSheet = (typeof AURA)[keyof typeof AURA];

const LAIR_FX = {
  axePlume: { key: 'fx_lair_axe_plume_4f', cell: 96, origin: [48, 82] as Pair, anchor: 'plumeCrest' },
  axeStrike: { key: 'fx_lair_axe_strike_4f', cell: 128, origin: [24, 64] as Pair, anchor: 'emitter' },
  bruteTorch: { key: 'fx_lair_brute_torch_4f', cell: 64, origin: [32, 54] as Pair, anchor: 'torchCup' },
  brutePunch: { key: 'fx_lair_brute_punch_4f', cell: 128, origin: [48, 64] as Pair, anchor: 'knuckleEmitter' },
  casterBrazier: { key: 'fx_lair_caster_brazier_flame_4f', cell: 64, origin: [32, 56] as Pair, anchor: 'brazierAperture' },
  casterPalm: { key: 'fx_lair_caster_palm_flame_4f', cell: 48, origin: [24, 42] as Pair, anchor: 'freePalm' },
  casterBolt: { key: 'fx_lair_caster_projectile_4f', cell: 128, origin: [88, 64] as Pair, anchor: 'freePalm' },
  hoofWake: { key: 'fx_lair_mounted_hoof_wake_4f', cell: 96, origin: [48, 64] as Pair, anchor: 'hoofImpactPairMidpoint' },
};
type LairFx = (typeof LAIR_FX)[keyof typeof LAIR_FX];

/** Every file the prologue loads, with its frame size. */
function prologueFiles(): { key: string; cell: number }[] {
  const files: { key: string; cell: number }[] = [];
  for (const classId of LEGEND_CLASSES) for (const s of BODY_SHEETS) files.push({ key: bodyKey(classId, s.pose, s.frames), cell: BODY_CELL });
  for (const kind of LAIR_KINDS) {
    files.push({ key: `mon_lair_${kind}_idle_2f`, cell: 256 }, { key: `mon_lair_${kind}_move_4f`, cell: 256 }, { key: `mon_lair_${kind}_attack_4f`, cell: 256 });
  }
  for (const a of [...Object.values(AURA), ...Object.values(LAIR_FX)]) files.push({ key: a.key, cell: a.cell });
  for (const [key, sheet] of Object.entries(SKILL_SHEETS)) files.push({ key, cell: sheet.cell || 256 });
  return files;
}

/**
 * Loads the prologue's sheets that exist in public/assets (and not loaded yet), then makes the legend bodies'
 * animations. Resolves when everything is ready; a missing file just leaves its effect out.
 */
export function loadPrologueArt(scene: Phaser.Scene): Promise<void> {
  const present = new Set(typeof __PUBLIC_ASSETS__ === 'undefined' ? [] : __PUBLIC_ASSETS__);
  // Our own files, so a loader batch that was already running (and its COMPLETE) cannot start the run early.
  const pending = new Set<string>();
  for (const { key, cell } of prologueFiles()) {
    if (!present.has(`${key}.png`) || scene.textures.exists(key)) continue;
    scene.load.spritesheet(key, `assets/${key}.png`, { frameWidth: cell, frameHeight: cell });
    pending.add(key);
  }
  return new Promise((resolve) => {
    const load = scene.load;
    const finish = (): void => {
      load.off(Phaser.Loader.Events.FILE_COMPLETE, settle);
      load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, failed);
      load.off(Phaser.Loader.Events.COMPLETE, finish);
      makeBodyAnims(scene);
      resolve();
    };
    const settle = (key: string): void => {
      if (pending.delete(key) && pending.size === 0) finish();
    };
    const failed = (file: Phaser.Loader.File): void => settle(file.key);
    if (pending.size === 0) {
      finish();
      return;
    }
    load.on(Phaser.Loader.Events.FILE_COMPLETE, settle);
    load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, failed);
    // The batch ending still settles it, whatever a file reported (a file that never reports would hang the button).
    load.once(Phaser.Loader.Events.COMPLETE, finish);
    load.start();
  });
}

function makeBodyAnims(scene: Phaser.Scene): void {
  for (const classId of LEGEND_CLASSES) {
    for (const s of BODY_SHEETS) {
      const key = bodyKey(classId, s.pose, s.frames);
      if (!scene.textures.exists(key) || scene.anims.exists(key)) continue;
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, { start: 0, end: s.frames - 1 }), frameRate: s.fps, repeat: s.once ? 0 : -1 });
    }
  }
}

/** The legend's body for a class (the Warrior's for classes without one), or null when its sheets did not load. */
export function legendLook(scene: Phaser.Scene, classId: ClassId): HeroLook | null {
  const id: ClassId = LEGEND_CLASSES.includes(classId) ? classId : 'warrior';
  const keys = Object.fromEntries(BODY_SHEETS.map((s) => [s.pose, bodyKey(id, s.pose, s.frames)])) as Record<BodyPose, string>;
  if (!Object.values(keys).every((key) => scene.anims.exists(key))) return null;
  return { ...keys, tint: null, scale: BODY_SCALE, originY: (BODY_GROUND[1]) / BODY_CELL, height: 84 };
}

/** The class whose legend body a run shows. */
export function legendClass(classId: ClassId): ClassId {
  return LEGEND_CLASSES.includes(classId) ? classId : 'warrior';
}

// ---------------------------------------------------------------- the guards' poses

/** Which of a guard's sheets shows now and its frame: idle when standing, the attack sheet while winding up and striking. */
export function lairPose(e: Enemy, look: MonsterLook, clock: number): { key: string; frame: number; pose: 'idle' | 'move' | 'attack' } {
  const ai = e.def.ai;
  if (look.attack && ai && (ai.kind === 'wolf' || ai.kind === 'archer') && (e.act === 1 || e.act === 2)) {
    const length = e.act === 1 ? ai.windup : ai.kind === 'wolf' ? ai.lungeTime : ai.recover;
    const half = e.actTime > length / 2;
    return { key: look.attack, frame: e.act === 1 ? (half ? 0 : 1) : half ? 2 : 3, pose: 'attack' };
  }
  const still = Math.hypot(e.x - e.prevX, e.y - e.prevY) < 0.05;
  if (still && look.idle) return { key: look.idle, frame: Math.floor(clock * 2.5 + e.id * 0.37) % 2, pose: 'idle' };
  return { key: look.key, frame: Math.floor(clock * look.fps + e.id * 0.37) % look.frames, pose: 'move' };
}

function lairKind(e: Enemy): LairKind | null {
  switch (e.def.id) {
    case 'lairAxe':
      return 'axe';
    case 'lairBrute':
      return 'brute';
    case 'lairCaster':
      return 'caster';
    case 'lairMounted':
      return 'mounted';
    default:
      return null;
  }
}

// ---------------------------------------------------------------- the legend effects

interface Play {
  image: Phaser.GameObjects.Image;
  time: number;
  life: number;
  /** Loops at FX_FPS when true, else plays its 4 frames once across `life`. */
  loop: boolean;
  fadeFrom: number;
  alpha: number;
  /** Offset from the hero while it follows them. */
  follow: Pair | null;
}

interface PlayOptions {
  scale: number;
  depth: number;
  life: number;
  rotation?: number;
  flipX?: boolean;
  flipY?: boolean;
  scaleY?: number;
  loop?: boolean;
  alpha?: number;
  fadeFrom?: number;
  follow?: boolean;
  /** Override of the sheet's measured origin, in sheet px. */
  origin?: Pair;
}

export interface LegendFrame {
  dt: number;
  clock: number;
  /** The hero's ground point (the sim position, drawn). */
  hx: number;
  hy: number;
  /** The camera's view, to skip guards off screen. */
  view: Phaser.Geom.Rectangle;
}

const GROUND = -1.85e6;
const TOP = 1e7 - 5;
/** How far the falling art starts above its target, in world px, and how long the fall takes. */
const FALL_HEIGHT = 280;
const FALL = 0.3;

/**
 * Draws the prologue's legend art over the run: the hero's aura layers, every skill's legend effect (the code-drawn and
 * painted ones for those skills are switched off through `legendSkills`), the guards' own flames and blows, and the casters'
 * fire bolts. Owns its images; everything is reused from pools.
 */
export class LegendFx {
  /** The skills whose legend art is here (Vfx and PaintedFx skip theirs). */
  readonly skills: ReadonlySet<SkillId>;
  private readonly scene: Phaser.Scene;
  private readonly world: World;
  private readonly hero: Phaser.GameObjects.Sprite;
  private readonly add: <T extends Phaser.GameObjects.GameObject>(object: T) => T;
  private readonly classId: ClassId;
  private readonly plays: Play[] = [];
  private readonly spare: Phaser.GameObjects.Image[] = [];
  private readonly pieces = new Map<string, Phaser.GameObjects.Image[]>();
  private readonly used = new Map<string, number>();
  private readonly seen = new WeakSet<Effect>();
  private readonly lastAct = new WeakMap<Enemy, number>();
  private readonly shotSeen = new Set<object>();
  private last: LegendFrame | null = null;

  constructor(scene: Phaser.Scene, world: World, hero: Phaser.GameObjects.Sprite, classId: ClassId, add: <T extends Phaser.GameObjects.GameObject>(object: T) => T) {
    this.scene = scene;
    this.world = world;
    this.hero = hero;
    this.classId = legendClass(classId);
    this.add = add;
    const skills = new Set<SkillId>();
    for (const [key, sheet] of Object.entries(SKILL_SHEETS)) if (scene.textures.exists(key)) skills.add(sheet.skill);
    this.skills = skills;
  }

  /** The legend sheet for a projectile kind, its origin and size, or null (RunScene.drawShots draws the normal one). */
  shotArt(kind: 'bolt' | 'fireball' | 'wave' | 'lance'): { key: string; originX: number; originY: number; scale: number } | null {
    const key = { bolt: 'fx_legend_mage_magicbolt_projectile_4f', fireball: 'fx_legend_mage_fireball_flight_4f', wave: 'fx_legend_warrior_swordwave_flight_4f', lance: 'fx_legend_mage_icelance_flight_4f' }[kind];
    const sheet = SKILL_SHEETS[key];
    if (!sheet || !this.scene.textures.exists(key)) return null;
    const [ox, oy] = sheet.origin ?? [128, 128];
    return { key, originX: ox / sheet.cell, originY: oy / sheet.cell, scale: sheet.scale };
  }

  draw(frame: LegendFrame): void {
    this.last = frame;
    this.used.clear();
    for (const fx of this.world.effects) {
      if (this.seen.has(fx)) continue;
      this.seen.add(fx);
      this.spawn(fx);
    }
    this.drawAura(frame);
    this.drawStrikes();
    this.drawOrbit(frame);
    this.drawFrostRing(frame);
    this.drawShotHits();
    this.drawGuards(frame);
    this.drawCasterBolts();
    this.step(frame);
    // Hide the per-frame pieces not used this frame.
    for (const [key, list] of this.pieces) {
      const n = this.used.get(key) ?? 0;
      for (let i = n; i < list.length; i++) list[i].setVisible(false);
    }
  }

  // ------------------------------------------------ the hero's aura

  /** A point measured on the legend body's current frame, in world px (mirrored when the hero faces left). */
  private bodyPoint(which: keyof BodyPoint): Pair | null {
    const key = this.hero.texture.key;
    const pose = /_legendary_([a-z]+)_/.exec(key)?.[1];
    const frames = pose ? LEGEND_POINTS[this.classId]?.[pose] : undefined;
    const point = frames?.[Number(this.hero.frame.name) || 0]?.[which];
    if (!Array.isArray(point)) return null;
    const face = this.hero.flipX ? -1 : 1;
    return [this.hero.x + (point[0] - BODY_GROUND[0]) * BODY_SCALE * face, this.hero.y + (point[1] - BODY_GROUND[1]) * BODY_SCALE];
  }

  private drawAura(frame: LegendFrame): void {
    if (this.world.phase === 'lost') return;
    const x = this.hero.x;
    const y = this.hero.y;
    const face = this.hero.flipX ? -1 : 1;
    const depth = this.hero.depth;
    const f = Math.floor(frame.clock * FX_FPS);
    this.auraPiece(AURA.groundFire, x, y, GROUND + 5, f, face, 0.9);
    this.auraPiece(AURA.embers, x, y, depth + 2, f + 1, face, 1);
    if (this.classId === 'warrior') {
      this.auraPiece(AURA.dragonSpirit, x, y, depth - 1, f + 2, face, 0.8);
      const tip = this.bodyPoint('tip') ?? this.bodyPoint('grip');
      if (tip) this.auraPiece(AURA.weaponFlame, tip[0], tip[1], depth + 1, f + 3, face, 1);
    } else {
      this.auraPiece(AURA.halo, x, y, depth - 1, f + 2, face, 0.9);
      this.auraPiece(AURA.crystals, x, y, depth + 0.5, f + 1, face, 1);
      this.auraPiece(AURA.book, x + 82 * BODY_SCALE * face, y - 78 * BODY_SCALE, depth + 0.6, f, face, 1);
      const tip = this.bodyPoint('tip');
      if (tip) this.auraPiece(AURA.staffFlame, tip[0], tip[1], depth + 1, f + 3, face, 1);
    }
  }

  /** One aura layer this frame. `centred`: placed by its own origin on a point, else stood on the hero's ground point. */
  private auraPiece(sheet: AuraSheet, x: number, y: number, depth: number, frame: number, face: number, alpha: number): void {
    const image = this.piece(sheet.key);
    if (!image) return;
    image
      .setFrame(frame % 4)
      .setOrigin(sheet.origin[0] / sheet.cell, sheet.origin[1] / sheet.cell)
      .setPosition(x, y)
      .setScale(BODY_SCALE)
      .setRotation(0)
      .setFlipX(face < 0)
      .setFlipY(false)
      .setAlpha(alpha)
      .setDepth(depth);
  }

  // ------------------------------------------------ skills

  private spawn(fx: Effect): void {
    const { hx, hy } = this.last ?? { hx: 0, hy: 0 };
    switch (fx.kind) {
      case 'arc':
        if (fx.skill === 'broadSlash') {
          // The sweep's blade reaches about 170 sheet px right of its origin: sized to the arc's reach.
          const scale = Math.max(0.35, fx.radius / 170);
          const left = Math.abs(fx.angle) > Math.PI / 2;
          this.playSkill('fx_legend_warrior_broadslash_sweep_4f', hx, hy - 16, { scale, depth: hy + 3, life: 0.32, rotation: fx.angle, flipY: left, follow: true });
          this.hitsInArc(fx.x, fx.y, fx.angle, fx.spread, fx.radius, 'fx_legend_warrior_broadslash_impact_4f', 3);
        } else if (fx.skill === 'shieldBash') {
          this.playSkill('fx_legend_warrior_shieldbash_brace_4f', hx, hy - 16, { scale: Math.max(0.4, fx.radius / 150), depth: hy + 3, life: 0.35, rotation: fx.angle, flipY: Math.abs(fx.angle) > Math.PI / 2, follow: true });
          this.hitsInArc(fx.x, fx.y, fx.angle, fx.spread, fx.radius, 'fx_legend_warrior_shieldbash_hit_4f', 3);
        }
        break;
      case 'ring':
        this.spawnRing(fx.skill, fx.x, fx.y, fx.radius, fx.maxLife);
        break;
      case 'blast': {
        const scale = (cell: number) => Math.max(0.3, (fx.radius * 2) / (cell * 0.75));
        if (fx.skill === 'fireball') this.playSkill('fx_legend_mage_fireball_explosion_4f', fx.x, fx.y, { scale: scale(256), depth: fx.y + 4, life: 0.5 });
        else if (fx.skill === 'meteor') this.playSkill('fx_legend_mage_meteor_impact_4f', fx.x, fx.y, { scale: scale(256) * 1.1, depth: fx.y + 4, life: 0.6 });
        else if (fx.skill === 'skyBlades') this.playSkill('fx_legend_warrior_skyblades_impact_4f', fx.x, fx.y, { scale: scale(256) * 1.1, depth: fx.y + 4, life: 0.55 });
        else if (fx.skill === 'thunderStorm') {
          this.playSkill('fx_legend_mage_thunderstorm_strike_4f', fx.x, fx.y, { scale: Math.max(0.5, scale(256) * 0.9), depth: fx.y + 5, life: 0.35 });
          this.playSkill('fx_legend_mage_thunderstorm_impact_4f', fx.x, fx.y, { scale: scale(256), depth: GROUND + 8, life: 0.5 });
        } else if (fx.skill === 'charge') this.playSkill('fx_legend_warrior_charge_arrival_4f', fx.x, fx.y, { scale: scale(256), depth: fx.y + 4, life: 0.5 });
        else if (fx.skill === 'blink') this.playSkill(fx.landing ? 'fx_legend_mage_blink_arrive_4f' : 'fx_legend_mage_blink_depart_4f', fx.x, fx.y, { scale: 0.58, depth: fx.y + 3, life: 0.5 });
        else if (fx.skill === 'groundSlam') this.playSkill('fx_legend_warrior_groundslam_impact_4f', fx.x, fx.y, { scale: scale(256), depth: GROUND + 8, life: 0.5 });
        break;
      }
      case 'dash': {
        const angle = Math.atan2(fx.y2 - fx.y1, fx.x2 - fx.x1);
        const length = Math.hypot(fx.x2 - fx.x1, fx.y2 - fx.y1);
        if (fx.skill === 'charge') {
          this.playSkill('fx_legend_warrior_charge_start_4f', fx.x1, fx.y1, { scale: 0.5, depth: fx.y1 + 2, life: 0.4, flipX: fx.x2 < fx.x1 });
          this.playSkill('fx_legend_warrior_charge_trail_4f', fx.x2, fx.y2 - 12, { scale: 0.65, scaleY: 0.65, depth: fx.y2 + 1, life: 0.4, rotation: angle, flipY: Math.abs(angle) > Math.PI / 2 });
        } else if (fx.skill === 'blink') {
          this.playSkill('fx_legend_mage_blink_trail_4f', (fx.x1 + fx.x2) / 2, (fx.y1 + fx.y2) / 2 - 20, { scale: length / (256 * 0.8), scaleY: 0.45, depth: TOP, life: 0.4, rotation: angle });
        }
        break;
      }
      case 'chain': {
        const p = fx.points;
        for (let i = 0; i + 3 < p.length; i += 2) {
          const x1 = p[i];
          const y1 = p[i + 1] - 18;
          const x2 = p[i + 2];
          const y2 = p[i + 3] - 18;
          const length = Math.hypot(x2 - x1, y2 - y1);
          this.playSkill('fx_legend_mage_chainlightning_segment_4f', (x1 + x2) / 2, (y1 + y2) / 2, { scale: Math.max(0.2, length / (256 * 0.85)), scaleY: 0.4, depth: TOP, life: 0.3, rotation: Math.atan2(y2 - y1, x2 - x1) });
          this.playSkill('fx_legend_mage_chainlightning_node_4f', x2, y2, { scale: 0.22, depth: TOP, life: 0.3 });
          this.playSkill('fx_legend_mage_chainlightning_hit_4f', x2, p[i + 3], { scale: 0.35, depth: p[i + 3] + 3, life: 0.35 });
        }
        break;
      }
      case 'boltHit':
        this.playSkill('fx_legend_mage_magicbolt_impact_4f', fx.x, fx.y - 14, { scale: 0.34, depth: fx.y + 4, life: 0.32 });
        break;
      case 'frostShatter':
        this.playSkill('fx_legend_mage_frostring_hit_4f', fx.x, fx.y - 12, { scale: fx.big ? 0.38 : 0.3, depth: fx.y + 4, life: 0.35 });
        break;
      case 'frostSummon':
        this.playSkill('fx_legend_mage_frostring_spikes_4f', fx.x, fx.y, { scale: 0.55, depth: fx.y + 2, life: 0.5, follow: true });
        break;
      default:
        break;
    }
  }

  private spawnRing(skill: SkillId, x: number, y: number, radius: number, life: number): void {
    // Ring art spans about 85% of its 256 px cell: sized so its edge sits on the hit radius.
    const fit = (radius * 2) / (256 * 0.85);
    switch (skill) {
      case 'whirlSlash':
        this.playSkill('fx_legend_warrior_whirlslash_loop_4f', x, y, { scale: Math.max(0.4, fit), depth: y + 2, life: Math.max(0.45, life), loop: true, follow: true, fadeFrom: 0.6 });
        this.hitsInRing(x, y, radius, 'fx_legend_warrior_whirlslash_hit_4f', 5, 0.33);
        break;
      case 'groundSlam':
        this.playSkill('fx_legend_warrior_groundslam_charge_4f', x, y - 10, { scale: 0.35, depth: y + 3, life: 0.25 });
        this.playSkill('fx_legend_warrior_groundslam_impact_4f', x, y, { scale: Math.max(0.5, fit * 1.1), depth: GROUND + 8, life: 0.55 });
        this.playSkill('fx_legend_warrior_groundslam_debris_4f', x, y, { scale: Math.max(0.4, fit * 0.9), depth: y + 4, life: 0.55 });
        break;
      case 'warCry':
        this.playSkill('fx_legend_warrior_warcry_burst_4f', x, y, { scale: Math.max(0.6, fit), depth: y + 3, life: 0.5, follow: true });
        break;
      case 'manaShield':
        this.playSkill('fx_legend_mage_manashield_hit_4f', x, y - 20, { scale: 0.38, depth: y + 3, life: 0.35, follow: true });
        break;
      case 'blink':
        this.playSkill('fx_legend_mage_blink_arrive_4f', x, y, { scale: 0.58, depth: y + 3, life: 0.5 });
        break;
      default:
        break;
    }
  }

  /** Hit sparks on up to `count` monsters inside an arc, where they stand. */
  private hitsInArc(x: number, y: number, angle: number, spread: number, radius: number, key: string, count: number): void {
    let n = 0;
    for (const e of this.world.enemies) {
      if (!e.alive || n >= count) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      if (dx * dx + dy * dy > (radius + e.radius) ** 2) continue;
      let d = Math.atan2(dy, dx) - angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      if (Math.abs(d) > spread / 2 + 0.2) continue;
      this.playSkill(key, e.x, e.y - 14, { scale: 0.36, depth: e.y + 4, life: 0.3 });
      n++;
    }
  }

  private hitsInRing(x: number, y: number, radius: number, key: string, count: number, scale: number): void {
    let n = 0;
    for (const e of this.world.enemies) {
      if (!e.alive || n >= count) continue;
      if ((e.x - x) ** 2 + (e.y - y) ** 2 > (radius + e.radius) ** 2) continue;
      this.playSkill(key, e.x, e.y - 14, { scale, depth: e.y + 4, life: 0.3 });
      n++;
    }
  }

  /** Meteors, sky swords and thunder: the warning on the ground, then the fall during the last moment. */
  private drawStrikes(): void {
    const clock = this.last?.clock ?? 0;
    for (const s of this.world.strikes) {
      if (s.ring || s.follow) continue;
      const art = STRIKE_ART[s.skill];
      if (!art) continue;
      const fit = Math.max(0.45, (s.radius * 2) / (256 * 0.8));
      const warn = this.piece(art.warning);
      const charge = 1 - s.timer / Math.max(0.01, s.delay);
      if (warn) {
        this.sheetPiece(warn, art.warning)
          .setFrame(Math.min(3, Math.floor(charge * 4)))
          .setPosition(s.x, s.y)
          .setScale(fit)
          .setRotation(0)
          .setFlipX(false)
          .setFlipY(false)
          .setAlpha(0.7 + 0.3 * charge)
          .setDepth(art.warningOnGround ? GROUND + 6 : s.y + 1);
      }
      if (s.timer > FALL || !art.fall) continue;
      const fall = this.piece(art.fall);
      if (!fall) continue;
      const k = s.timer / FALL;
      this.sheetPiece(fall, art.fall)
        .setFrame(Math.floor(clock * FX_FPS * 2) % 4)
        .setPosition(s.x + (art.slant ? k * FALL_HEIGHT * 0.45 : 0), s.y - k * FALL_HEIGHT)
        .setScale(art.fallScale * Math.max(1, fit * 0.8))
        .setRotation(0)
        .setFlipX(false)
        .setFlipY(false)
        .setAlpha(1)
        .setDepth(TOP - 1);
    }
  }

  private drawOrbit(frame: LegendFrame): void {
    if (!this.skills.has('bladeOrbit')) return;
    const blades = orbitBlades(this.world);
    if (!blades) return;
    for (let k = 0; k < blades.count; k++) {
      const a = blades.angle + (k / blades.count) * Math.PI * 2;
      const x = frame.hx + Math.cos(a) * blades.radius;
      const y = frame.hy - 10 + Math.sin(a) * blades.radius;
      const image = this.piece('fx_legend_warrior_bladeorbit_blade_4f');
      if (!image) return;
      this.sheetPiece(image, 'fx_legend_warrior_bladeorbit_blade_4f')
        .setFrame(Math.floor(frame.clock * FX_FPS + k) % 4)
        .setPosition(x, y)
        .setScale(0.42)
        .setRotation(a + Math.PI / 2)
        .setFlipX(false)
        .setFlipY(false)
        .setAlpha(1)
        .setDepth(y + 12);
    }
  }

  /** The Mage's frost ring turns under the feet while the skill is owned. */
  private drawFrostRing(frame: LegendFrame): void {
    if (!this.skills.has('frostRing') || !this.world.frost || this.world.phase === 'lost') return;
    const image = this.piece('fx_legend_mage_frostring_loop_4f');
    if (!image) return;
    this.sheetPiece(image, 'fx_legend_mage_frostring_loop_4f')
      .setFrame(Math.floor(frame.clock * FX_FPS) % 4)
      .setPosition(frame.hx, frame.hy + 6)
      .setScale(0.62)
      .setRotation(0)
      .setFlipX(false)
      .setFlipY(false)
      .setAlpha(0.85)
      .setDepth(GROUND + 7);
  }

  /** A legend projectile gone from the field bursts where it was last seen (sword wave, ice lance). */
  private drawShotHits(): void {
    const alive = new Set<object>();
    for (const b of this.world.projectiles) {
      if (!b.alive) continue;
      alive.add(b);
      if (b.kind === 'wave' || b.kind === 'lance') this.shotSeen.add(b);
    }
    for (const b of this.shotSeen) {
      if (alive.has(b)) continue;
      this.shotSeen.delete(b);
      const shot = b as { kind: string; x: number; y: number };
      if (shot.kind === 'wave') this.playSkill('fx_legend_warrior_swordwave_hit_4f', shot.x, shot.y - 14, { scale: 0.45, depth: shot.y + 4, life: 0.35 });
      else this.playSkill('fx_legend_mage_icelance_shatter_4f', shot.x, shot.y - 14, { scale: 0.5, depth: shot.y + 4, life: 0.35 });
    }
  }

  // ------------------------------------------------ the guards

  private drawGuards(frame: LegendFrame): void {
    const view = frame.view;
    const f = Math.floor(frame.clock * FX_FPS);
    for (const e of this.world.enemies) {
      const kind = lairKind(e);
      if (!kind || !e.alive) continue;
      if (e.x < view.x - 80 || e.x > view.right + 80 || e.y < view.y - 80 || e.y > view.bottom + 120) continue;
      const pose = lairPose(e, MONSTER_LOOK[e.def.id], frame.clock);
      const points = MINION_POINTS[kind]?.[pose.pose]?.[pose.frame];
      const flip = frame.hx < e.x;
      const size = e.scale / 0.8;
      const sx = e.x;
      const sy = e.y + e.radius * 0.7 - e.z;
      const at = (name: string): Pair | null => {
        const p = points?.[name];
        if (!p) return null;
        return [sx + (p[0] - LAIR_GROUND[0]) * LAIR_SCALE * size * (flip ? -1 : 1), sy + (p[1] - LAIR_GROUND[1]) * LAIR_SCALE * size];
      };
      const loop = (fx: LairFx, depth: number): void => {
        const p = at(fx.anchor);
        const image = p ? this.piece(fx.key) : null;
        if (!p || !image) return;
        image
          .setFrame((f + e.id) % 4)
          .setOrigin(fx.origin[0] / fx.cell, fx.origin[1] / fx.cell)
          .setPosition(p[0], p[1])
          .setScale(LAIR_SCALE * size)
          .setRotation(0)
          .setFlipX(flip)
          .setFlipY(false)
          .setAlpha(1)
          .setDepth(depth);
      };
      if (kind === 'axe') loop(LAIR_FX.axePlume, e.y + 0.5);
      else if (kind === 'brute') loop(LAIR_FX.bruteTorch, e.y + 0.5);
      else if (kind === 'caster') {
        loop(LAIR_FX.casterBrazier, e.y - 0.5);
        loop(LAIR_FX.casterPalm, e.y + 0.5);
      }
      // The blow itself, once, the moment the lunge or shot goes.
      const before = this.lastAct.get(e) ?? 0;
      this.lastAct.set(e, e.act);
      if (e.act !== 2 || before === 2) continue;
      const blow = kind === 'axe' ? LAIR_FX.axeStrike : kind === 'brute' ? LAIR_FX.brutePunch : kind === 'mounted' ? LAIR_FX.hoofWake : null;
      if (!blow) continue;
      const p = at(blow.anchor) ?? [e.x, e.y - 20];
      this.playSheet(blow.key, blow.cell, blow.origin, p[0], p[1], { scale: LAIR_SCALE * size, depth: e.y + 3, life: 0.56, flipX: flip });
    }
  }

  /** The casters' fire bolts (their arrows in the sim), drawn from their painted sheet. */
  private drawCasterBolts(): void {
    const fx = LAIR_FX.casterBolt;
    for (const a of this.world.arrows) {
      if (!a.alive) continue;
      const image = this.piece(fx.key);
      if (!image) return;
      image
        .setFrame(Math.floor((this.last?.clock ?? 0) * FX_FPS * 1.5) % 4)
        .setOrigin(fx.origin[0] / fx.cell, fx.origin[1] / fx.cell)
        .setPosition(a.x, a.y - 6)
        .setScale(0.5)
        .setRotation(Math.atan2(a.vy, a.vx))
        .setFlipX(false)
        .setFlipY(false)
        .setAlpha(1)
        .setDepth(TOP - 2);
    }
  }

  // ------------------------------------------------ pools

  private playSkill(key: string, x: number, y: number, o: PlayOptions): void {
    const sheet = SKILL_SHEETS[key];
    if (!sheet) return;
    this.playSheet(key, sheet.cell || 256, o.origin ?? sheet.origin ?? [128, 128], x, y, o);
  }

  private playSheet(key: string, cell: number, origin: Pair, x: number, y: number, o: PlayOptions): void {
    if (!this.scene.textures.exists(key)) return;
    const image = (this.spare.pop() ?? this.add(this.scene.add.image(0, 0, key)))
      .setTexture(key, 0)
      .setOrigin(origin[0] / cell, origin[1] / cell)
      .setPosition(x, y)
      .setRotation(o.rotation ?? 0)
      .setScale(o.scale, o.scaleY ?? o.scale)
      .setFlipX(o.flipX ?? false)
      .setFlipY(o.flipY ?? false)
      .setAlpha(o.alpha ?? 1)
      .setDepth(o.depth)
      .setVisible(true);
    const { hx, hy } = this.last ?? { hx: x, hy: y };
    this.plays.push({ image, time: 0, life: Math.max(0.05, o.life), loop: o.loop ?? false, fadeFrom: o.fadeFrom ?? 0.75, alpha: o.alpha ?? 1, follow: o.follow ? [x - hx, y - hy] : null });
  }

  private step(frame: LegendFrame): void {
    let write = 0;
    for (const play of this.plays) {
      play.time += frame.dt;
      const k = play.time / play.life;
      if (k >= 1) {
        play.image.setVisible(false);
        this.spare.push(play.image);
        continue;
      }
      this.plays[write++] = play;
      play.image.setFrame(play.loop ? Math.floor(play.time * FX_FPS * 1.4) % 4 : Math.min(3, Math.floor(k * 4)));
      if (play.follow) play.image.setPosition(frame.hx + play.follow[0], frame.hy + play.follow[1]);
      if (k > play.fadeFrom) play.image.setAlpha(play.alpha * (1 - (k - play.fadeFrom) / (1 - play.fadeFrom)));
    }
    this.plays.length = write;
  }

  /** A reused image for `key` this frame (hidden again at the end of the frame when not asked for), or null without its sheet. */
  private piece(key: string): Phaser.GameObjects.Image | null {
    if (!this.scene.textures.exists(key)) return null;
    let list = this.pieces.get(key);
    if (!list) this.pieces.set(key, (list = []));
    const n = this.used.get(key) ?? 0;
    this.used.set(key, n + 1);
    const image = (list[n] ??= this.add(this.scene.add.image(0, 0, key)));
    return image.setVisible(true);
  }

  /** Sets a piece's origin from its skill sheet's measured origin. */
  private sheetPiece(image: Phaser.GameObjects.Image, key: string): Phaser.GameObjects.Image {
    const sheet = SKILL_SHEETS[key];
    const cell = sheet?.cell || 256;
    const [ox, oy] = sheet?.origin ?? [128, 128];
    return image.setOrigin(ox / cell, oy / cell);
  }

  destroy(): void {
    for (const play of this.plays) play.image.destroy();
    for (const image of this.spare) image.destroy();
    for (const list of this.pieces.values()) for (const image of list) image.destroy();
    this.plays.length = 0;
    this.spare.length = 0;
    this.pieces.clear();
  }
}

/** The warning and falling art of the skills that strike from the sky. */
const STRIKE_ART: Partial<Record<SkillId, { warning: string; fall: string; fallScale: number; slant: boolean; warningOnGround: boolean }>> = {
  meteor: { warning: 'fx_legend_mage_meteor_warning_4f', fall: 'fx_legend_mage_meteor_fall_4f', fallScale: 0.7, slant: true, warningOnGround: true },
  skyBlades: { warning: 'fx_legend_warrior_skyblades_warning_4f', fall: 'fx_legend_warrior_skyblades_blade_4f', fallScale: 0.6, slant: false, warningOnGround: true },
  // The bolt itself plays when it lands (the blast in spawn), straight down onto the target.
  thunderStorm: { warning: 'fx_legend_mage_thunderstorm_field_4f', fall: '', fallScale: 0.5, slant: false, warningOnGround: false },
};
