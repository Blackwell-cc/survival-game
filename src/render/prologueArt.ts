import Phaser from 'phaser';
import type { ClassId } from '../data/classes';
import type { SkillId } from '../data/skills';
import { orbitBlades } from '../sim/skills';
import type { Effect, Enemy, Strike } from '../sim/types';
import type { World } from '../sim/world';
import { COMET_R, GLOW, LEGEND_TEX, LegendLight, makeLegendTextures, skillGlow } from './legendGlow';
import { MONSTER_LOOK, type HeroLook, type MonsterLook } from './looks';
import { IMPACT_REACH, NEON, NEON_SHEETS, SLASH_REACH, WHIRL_REACH, makeNeonTextures } from './neonBlade';
import { LIFT } from './vfx';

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

/**
 * Sheets that are pure light (lightning, sparks, flashes, magic): drawn with added light, so their dark painted edges melt
 * into a glow instead of reading as hard outlines (owner 2026-12-06: "the effects are too sharp"). Solid things (blades,
 * rocks, the meteor's flames with their debris) stay normal.
 */
const LIGHT_SHEETS: ReadonlySet<string> = new Set([
  'fx_legend_mage_chainlightning_segment_4f',
  'fx_legend_mage_chainlightning_node_4f',
  'fx_legend_mage_chainlightning_hit_4f',
  'fx_legend_mage_thunderstorm_strike_4f',
  'fx_legend_mage_thunderstorm_impact_4f',
  'fx_legend_mage_magicbolt_impact_4f',
  'fx_legend_mage_frostring_hit_4f',
  'fx_legend_mage_frostring_loop_4f',
  'fx_legend_mage_icelance_shatter_4f',
  'fx_legend_mage_blink_arrive_4f',
  'fx_legend_mage_blink_depart_4f',
  'fx_legend_mage_blink_trail_4f',
  'fx_legend_mage_manashield_hit_4f',
  'fx_legend_warrior_whirlslash_hit_4f',
  'fx_legend_warrior_broadslash_impact_4f',
  'fx_legend_warrior_shieldbash_hit_4f',
  'fx_legend_warrior_swordwave_hit_4f',
  'fx_legend_warrior_warcry_burst_4f',
  'fx_legend_warrior_groundslam_charge_4f',
]);

/** The mage's magic circle: its radius on the ground (world px), how flat it lies, and how fast its rings turn (rad/s). */
const SIGIL_RADIUS = 140;
const SIGIL_TILT = 0.52;
const SIGIL_OUTER_TURN = 0.32;
const SIGIL_INNER_TURN = -0.55;
/** Where the outer ring of the circle's texture sits (px from its centre, src/render/legendGlow.ts). */
const SIGIL_TEX_RADIUS = 244;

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
  /** The next frame, faded in over this one, so four painted frames flow instead of stepping. */
  next: Phaser.GameObjects.Image;
  time: number;
  life: number;
  /** Loops at FX_FPS when true, else plays its 4 frames once across `life`. */
  loop: boolean;
  fadeFrom: number;
  alpha: number;
  /** Offset from the hero while it follows them. */
  follow: Pair | null;
  /** Its depth above (or below) the hero's while it follows them, so it stays in front of (or behind) him as he walks. */
  depthOffset: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  /** Size at the start and the end of its life (times its scale), eased out between. */
  from: number;
  to: number;
  /** Turning speed (rad/s), and a sweep (rad) eased across its life (a slash swinging through). */
  spin: number;
  sweep: number;
}

interface PlayOptions {
  scale: number;
  depth: number;
  life: number;
  /** Size at the start and at the end of its life, times `scale` (default 1 and 1). */
  from?: number;
  to?: number;
  spin?: number;
  sweep?: number;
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
  /** Added light or normal paint (default: by the sheet, LIGHT_SHEETS are light). */
  blend?: 'add' | 'normal';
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
  /** Particles and soft flashes (src/render/legendGlow.ts). */
  private readonly light: LegendLight;
  /** The Mage's magic circle under the feet: a flattened holder, so its rings turn on the ground. */
  private readonly sigil: Phaser.GameObjects.Container | null = null;
  private readonly sigilParts: { outer: Phaser.GameObjects.Image; inner: Phaser.GameObjects.Image | null; glow: Phaser.GameObjects.Image } | null = null;
  /** The circle's radius on the ground (the Mage's big circle, the Warrior's small ring at the feet). */
  private readonly sigilRadius: number = SIGIL_RADIUS;
  /** 1 right after a big cast, fading: the circle flares. */
  private pulse = 0;
  /** The blade orbit's angle last frame (which way it turns). */
  private bladeAngle: number | null = null;
  /**
   * The Warrior's skills in the neon look (src/render/neonBlade.ts, owner 2026-12-06 round 3) instead of Codex's
   * brush-stroke sheets.
   */
  readonly neon: boolean;
  /** Seconds since the start (this class's own clock). */
  private time = 0;
  /**
   * The neon whirlwind: spinning while Whirl Slash and its echoes keep coming (`until`), its radius easing to the latest
   * spin's (`shown` → `radius`), flaring with each spin (`kick`), faded in and out by `level`.
   */
  private readonly whirl = { until: 0, radius: 0, shown: 0, kick: 0, angle: 0, level: 0 };
  /**
   * A thin dark outline round the neon Warrior, so he stands clear of his own light (owner 2026-12-06: "the effects
   * drown our hero a bit; make him stand out"). WebGL only; removed with the rest in destroy().
   */
  private readonly outline: Phaser.Filters.Glow | null = null;

  constructor(scene: Phaser.Scene, world: World, hero: Phaser.GameObjects.Sprite, classId: ClassId, add: <T extends Phaser.GameObjects.GameObject>(object: T) => T) {
    this.scene = scene;
    this.world = world;
    this.hero = hero;
    this.classId = legendClass(classId);
    this.add = add;
    const skills = new Set<SkillId>();
    for (const [key, sheet] of Object.entries(SKILL_SHEETS)) if (scene.textures.exists(key)) skills.add(sheet.skill);
    this.skills = skills;
    // Codex's legend sheets are painted large and drawn at a third to a half of their size: smooth filtering keeps them
    // soft instead of jagged (the bodies stay crisp, like every other character).
    for (const key of [...Object.keys(SKILL_SHEETS), ...Object.values(AURA).map((a) => a.key), ...Object.values(LAIR_FX).map((a) => a.key)]) {
      if (!scene.textures.exists(key)) continue;
      const texture = scene.textures.get(key);
      texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      texture.setSmoothPixelArt(false);
    }
    makeLegendTextures(scene);
    this.neon = this.classId === 'warrior';
    if (this.neon) {
      makeNeonTextures(scene);
      // The neon art is drawn in code, so these skills are covered whether or not Codex's sheets loaded.
      for (const skill of NEON_SKILLS) skills.add(skill);
      if (scene.renderer.type === Phaser.WEBGL) this.outline = hero.enableFilters().filters?.internal.addGlow(HERO_OUTLINE, 2.6, 0, 1, false, 8, 4) ?? null;
    }
    this.light = new LegendLight(scene, add, TOP - 3);
    const part = (key: string, tint: number): Phaser.GameObjects.Image =>
      new Phaser.GameObjects.Image(scene, 0, 0, key).setTint(tint).setBlendMode(Phaser.BlendModes.ADD);
    if (this.classId === 'mage') {
      const glow = part(LEGEND_TEX.soft, 0xa23cff);
      const outer = part(LEGEND_TEX.sigilOuter, 0xc45cff);
      const inner = part(LEGEND_TEX.sigilInner, 0xff6fd8);
      this.sigilParts = { outer, inner, glow };
      this.sigil = add(scene.add.container(0, 0, [glow, outer, inner])).setDepth(GROUND + 4).setVisible(false);
    } else if (this.neon) {
      // The Warrior's ring of light at the feet, in place of N54's ring of fire: one band of marks, magenta.
      const glow = part(LEGEND_TEX.soft, 0xc040ff);
      const outer = part(LEGEND_TEX.sigilOuter, 0xff6fe0);
      this.sigilParts = { outer, inner: null, glow };
      this.sigilRadius = 74;
      this.sigil = add(scene.add.container(0, 0, [glow, outer])).setDepth(GROUND + 4).setVisible(false);
    }
  }

  /** The legend sheet for a projectile kind, its origin and size, or null (RunScene.drawShots draws the normal one). */
  shotArt(kind: 'bolt' | 'fireball' | 'wave' | 'lance'): { key: string; originX: number; originY: number; scale: number } | null {
    if (kind === 'wave' && this.neon && this.scene.textures.exists(NEON.wave)) {
      const sheet = NEON_SHEETS[NEON.wave];
      return { key: NEON.wave, originX: sheet.origin[0] / sheet.cell, originY: sheet.origin[1] / sheet.cell, scale: 0.78 };
    }
    const key = { bolt: 'fx_legend_mage_magicbolt_projectile_4f', fireball: 'fx_legend_mage_fireball_flight_4f', wave: 'fx_legend_warrior_swordwave_flight_4f', lance: 'fx_legend_mage_icelance_flight_4f' }[kind];
    const sheet = SKILL_SHEETS[key];
    if (!sheet || !this.scene.textures.exists(key)) return null;
    const [ox, oy] = sheet.origin ?? [128, 128];
    return { key, originX: ox / sheet.cell, originY: oy / sheet.cell, scale: sheet.scale };
  }

  draw(frame: LegendFrame): void {
    this.last = frame;
    this.time += frame.dt;
    this.used.clear();
    for (const fx of this.world.effects) {
      if (this.seen.has(fx)) continue;
      this.seen.add(fx);
      this.spawn(fx);
    }
    this.drawAura(frame);
    this.drawSigil(frame);
    this.drawWhirl(frame);
    this.drawStrikes(frame);
    this.drawOrbit(frame);
    this.drawFrostRing(frame);
    this.drawShotGlows(frame);
    this.drawShotHits();
    this.drawGuards(frame);
    this.drawCasterBolts();
    this.step(frame);
    this.light.step(frame.dt);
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
    const f = frame.clock * FX_FPS;
    if (this.neon) {
      this.drawNeonAura(frame, x, y, face, depth);
      return;
    }
    this.auraPiece(AURA.groundFire, x, y, GROUND + 5, f, face, 0.9, true);
    this.auraPiece(AURA.embers, x, y, depth + 2, f + 1, face, 1, true);
    if (this.classId === 'warrior') {
      this.auraPiece(AURA.dragonSpirit, x, y, depth - 1, f + 2, face, 0.85, true);
      const tip = this.bodyPoint('tip') ?? this.bodyPoint('grip');
      if (tip) this.auraPiece(AURA.weaponFlame, tip[0], tip[1], depth + 1, f + 3, face, 1, true);
    } else {
      this.auraPiece(AURA.halo, x, y, depth - 1, f + 2, face, 0.9, true);
      this.auraPiece(AURA.crystals, x, y, depth + 0.5, f + 1, face, 1, false);
      this.auraPiece(AURA.book, x + 82 * BODY_SCALE * face, y - 78 * BODY_SCALE, depth + 0.6, f, face, 1, false);
      const tip = this.bodyPoint('tip');
      if (tip) {
        this.auraPiece(AURA.staffFlame, tip[0], tip[1], depth + 1, f + 3, face, 1, true);
        // A soft light round the staff's flame, breathing.
        this.glowPiece(tip[0], tip[1] - 6, GLOW.arcane, 46 + 8 * Math.sin(frame.clock * 4.2) + 30 * this.pulse, depth + 0.9, 0.55);
      }
    }
  }

  /**
   * The Warrior's aura with his neon skills: Codex's painted dragon spirit (N54) behind him (owner 2026-12-06, after
   * trying code-drawn neon flames and a code-drawn neon dragon: "go back to the effect GPT made, it is sharper and
   * prettier; let Codex look after effect art"), a small neon flame on the sword's tip, sparkles drifting up beside him,
   * and the ring of light at his feet (drawSigil).
   */
  private drawNeonAura(frame: LegendFrame, x: number, y: number, face: number, depth: number): void {
    const f = frame.clock * FX_FPS;
    // A soft bloom of power round the body, then the dragon spirit.
    this.glowPiece(x, y - 34, GLOW.blade, 130 + 30 * this.pulse, depth - 1.5, 0.16 + 0.16 * this.pulse);
    this.auraPiece(AURA.dragonSpirit, x, y, depth - 1, f + 2, face, 0.85, true);
    const tip = this.bodyPoint('tip') ?? this.bodyPoint('grip');
    if (tip) {
      this.loopPiece(NEON.wisp, f * 1.6, 1, (image) =>
        this.neonPiece(image, NEON.wisp)
          .setPosition(tip[0], tip[1] + 5)
          .setScale(0.4)
          .setRotation(0)
          .setFlipX(face < 0)
          .setFlipY(false)
          .setBlendMode(Phaser.BlendModes.NORMAL)
          .setDepth(depth + 1),
      );
      this.glowPiece(tip[0], tip[1] - 6, GLOW.pink, 40 + 6 * Math.sin(frame.clock * 5) + 24 * this.pulse, depth + 0.9, 0.35);
    }
    // Sparkles drifting up beside him (not across him: he stays clear).
    const side = Math.random() < 0.5 ? -1 : 1;
    this.light.trail(x + side * (22 + Math.random() * 26), y - 8 - Math.random() * 64, GLOW.pink, frame.dt, 8);
  }

  /**
   * One aura layer this frame, its four painted frames cross-faded at `pos` (a frame number with a fraction).
   * `light`: drawn with added light (flames, ribbons, embers); solid things (crystals, the book) are not.
   */
  private auraPiece(sheet: AuraSheet, x: number, y: number, depth: number, pos: number, face: number, alpha: number, light: boolean): void {
    this.loopPiece(sheet.key, pos, alpha, (image) =>
      image
        .setOrigin(sheet.origin[0] / sheet.cell, sheet.origin[1] / sheet.cell)
        .setPosition(x, y)
        .setScale(BODY_SCALE)
        .setRotation(0)
        .setFlipX(face < 0)
        .setFlipY(false)
        .setBlendMode(light ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
        .setDepth(depth),
    );
  }

  /**
   * The Mage's magic circle (owner 2026-12-06, "a ring on the ground for the magic classes"): two rings of our own marks
   * and the game's sun at the heart, turning opposite ways on the ground under the feet, flaring with each big cast.
   */
  private drawSigil(frame: LegendFrame): void {
    const parts = this.sigilParts;
    if (!this.sigil || !parts) return;
    const on = this.world.phase !== 'lost';
    this.sigil.setVisible(on);
    this.pulse = Math.max(0, this.pulse - frame.dt * 1.6);
    if (!on) return;
    const pulse = this.pulse;
    const radius = this.sigilRadius;
    const size = (radius / SIGIL_TEX_RADIUS) * (1 + 0.06 * pulse);
    const breathe = 0.5 + 0.5 * Math.sin(frame.clock * 2.1);
    this.sigil.setPosition(this.hero.x, this.hero.y + 2).setScale(1, SIGIL_TILT);
    parts.outer.setScale(size).setRotation(frame.clock * SIGIL_OUTER_TURN).setAlpha(0.6 + 0.12 * breathe + 0.35 * pulse);
    parts.inner?.setScale(size).setRotation(frame.clock * SIGIL_INNER_TURN).setAlpha(0.68 + 0.12 * breathe + 0.3 * pulse);
    parts.glow.setScale((radius * 2.3) / 128).setAlpha(0.28 + 0.08 * breathe + 0.3 * pulse);
  }

  /** A soft round light this frame (projectiles, the staff, the blades). */
  private glowPiece(x: number, y: number, color: number, across: number, depth: number, alpha: number): void {
    const image = this.piece(LEGEND_TEX.soft);
    if (!image) return;
    image
      .setPosition(x, y)
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(across / 128)
      .setRotation(0)
      .setAlpha(alpha)
      .setDepth(depth);
  }

  // ------------------------------------------------ skills

  private spawn(fx: Effect): void {
    const { hx, hy } = this.last ?? { hx: 0, hy: 0 };
    const light = this.light;
    switch (fx.kind) {
      case 'arc': {
        const color = skillGlow(fx.skill);
        // A wide soft light along the swing, where the blade passes.
        const mx = fx.x + Math.cos(fx.angle) * fx.radius * 0.55;
        const my = fx.y - 16 + Math.sin(fx.angle) * fx.radius * 0.55;
        // The neon look keeps the light and the crescent behind the hero, so he stays clear in front of his own swing.
        light.flash(mx, my, color, fx.radius * 0.7, fx.radius * 1.9, 0.38, this.neon ? hy - 1 : hy + 6, this.neon ? 0.24 : 0.55);
        if (fx.skill === 'broadSlash' && this.neon) {
          // A neon crescent sized so its edge meets the arc's reach, swinging through as it fades.
          const left = Math.abs(fx.angle) > Math.PI / 2;
          const scale = Math.max(0.3, (fx.radius * 1.04) / SLASH_REACH);
          this.playSkill(NEON.slash, hx, hy - 16, { scale, depth: hy - 0.5, life: 0.3, rotation: fx.angle, sweep: left ? -0.8 : 0.8, from: 0.9, to: 1.05, flipY: left, follow: true });
          this.hitsInArc(fx.x, fx.y, fx.angle, fx.spread, fx.radius, NEON.hit, 5, color);
          light.twinkle(mx, my, GLOW.pink, 6);
        } else if (fx.skill === 'broadSlash') {
          // The sweep's blade reaches about 170 sheet px right of its origin: sized to the arc's reach. It swings through
          // the arc over its life instead of popping in place.
          const scale = Math.max(0.35, fx.radius / 170);
          const left = Math.abs(fx.angle) > Math.PI / 2;
          this.playSkill('fx_legend_warrior_broadslash_sweep_4f', hx, hy - 16, { scale, depth: hy + 3, life: 0.34, rotation: fx.angle, sweep: left ? -0.7 : 0.7, from: 0.9, to: 1.06, flipY: left, follow: true });
          this.hitsInArc(fx.x, fx.y, fx.angle, fx.spread, fx.radius, 'fx_legend_warrior_broadslash_impact_4f', 4, color);
        } else if (fx.skill === 'shieldBash') {
          this.playSkill('fx_legend_warrior_shieldbash_brace_4f', hx, hy - 16, { scale: Math.max(0.4, fx.radius / 150), depth: hy + 3, life: 0.36, rotation: fx.angle, from: 0.85, to: 1.08, flipY: Math.abs(fx.angle) > Math.PI / 2, follow: true });
          this.hitsInArc(fx.x, fx.y, fx.angle, fx.spread, fx.radius, 'fx_legend_warrior_shieldbash_hit_4f', 4, color);
        }
        break;
      }
      case 'ring':
        this.spawnRing(fx.skill, fx.x, fx.y, fx.radius, fx.maxLife);
        break;
      case 'blast': {
        const scale = (cell: number) => Math.max(0.3, (fx.radius * 2) / (cell * 0.75));
        const color = skillGlow(fx.skill);
        const big = fx.skill === 'meteor' || fx.skill === 'skyBlades' || fx.skill === 'groundSlam';
        const grow = { from: 0.82, to: 1.12 };
        if (fx.skill === 'skyBlades' && this.neon) {
          // The sword lands: a pool of violet light with curling tendrils, a pillar of light shooting up, and the sword
          // left standing in the ground for a moment.
          // Painted, not added light: ten swords at once would otherwise stack into plain white.
          this.playSkill(NEON.impact, fx.x, fx.y, { scale: (fx.radius * 0.95) / IMPACT_REACH, depth: GROUND + 8, life: 0.55, from: 0.75, to: 1.06, alpha: 0.85 });
          const across = Math.max(0.45, fx.radius / 130);
          this.playSkill(NEON.pillar, fx.x, fx.y + 2, { scale: across, scaleY: across * 1.15, depth: fx.y + 6, life: 0.5, from: 0.55, to: 1, fadeFrom: 0.3, alpha: 0.7 });
          this.playSkill(NEON.sword, fx.x, fx.y + 8, { scale: 0.5, depth: fx.y + 4, life: 0.75, fadeFrom: 0.45 });
          light.flash(fx.x, fx.y - 20, color, fx.radius * 0.5, fx.radius * 1.8, 0.4, fx.y + 6, 0.22);
          light.shock(fx.x, fx.y, color, fx.radius * 1.2, 0.45, GROUND + 9, 0.45);
          light.twinkle(fx.x, fx.y - 30, GLOW.pink, 8);
          this.pulse = Math.max(this.pulse, 0.4);
          break;
        } else if (fx.skill === 'fireball') this.playSkill('fx_legend_mage_fireball_explosion_4f', fx.x, fx.y, { scale: scale(256), depth: fx.y + 4, life: 0.55, ...grow });
        else if (fx.skill === 'meteor') this.playSkill('fx_legend_mage_meteor_impact_4f', fx.x, fx.y, { scale: scale(256) * 1.1, depth: fx.y + 4, life: 0.7, ...grow });
        else if (fx.skill === 'skyBlades') this.playSkill('fx_legend_warrior_skyblades_impact_4f', fx.x, fx.y, { scale: scale(256) * 1.1, depth: fx.y + 4, life: 0.6, ...grow });
        else if (fx.skill === 'thunderStorm') {
          this.playSkill('fx_legend_mage_thunderstorm_strike_4f', fx.x, fx.y, { scale: Math.max(0.5, scale(256) * 0.9), depth: fx.y + 5, life: 0.38 });
          this.playSkill('fx_legend_mage_thunderstorm_impact_4f', fx.x, fx.y, { scale: scale(256), depth: GROUND + 8, life: 0.55, ...grow });
        } else if (fx.skill === 'charge') this.playSkill('fx_legend_warrior_charge_arrival_4f', fx.x, fx.y, { scale: scale(256), depth: fx.y + 4, life: 0.55, ...grow });
        else if (fx.skill === 'blink') this.playSkill(fx.landing ? 'fx_legend_mage_blink_arrive_4f' : 'fx_legend_mage_blink_depart_4f', fx.x, fx.y, { scale: 0.58, depth: fx.y + 3, life: 0.5, ...grow });
        else if (fx.skill === 'groundSlam') this.playSkill('fx_legend_warrior_groundslam_impact_4f', fx.x, fx.y, { scale: scale(256), depth: GROUND + 8, life: 0.55, ...grow });
        // The light of the blow: a bloom that swells and fades, a shockwave running out along the ground, sparks and embers.
        light.flash(fx.x, fx.y - fx.radius * 0.3, color, fx.radius * 0.8, fx.radius * (big ? 3.4 : 2.8), big ? 0.6 : 0.45, fx.y + 6, big ? 0.85 : 0.7);
        light.shock(fx.x, fx.y, color, fx.radius * (big ? 1.35 : 1.15), big ? 0.5 : 0.4, GROUND + 9, 0.85);
        light.burst(fx.x, fx.y - fx.radius * 0.25, color, Math.round(14 + fx.radius / 4), Math.round(8 + fx.radius / 6));
        if (fx.skill === 'meteor' || fx.skill === 'fireball' || fx.skill === 'thunderStorm') this.pulse = 1;
        break;
      }
      case 'dash': {
        const angle = Math.atan2(fx.y2 - fx.y1, fx.x2 - fx.x1);
        const length = Math.hypot(fx.x2 - fx.x1, fx.y2 - fx.y1);
        const color = skillGlow(fx.skill);
        if (fx.skill === 'charge') {
          this.playSkill('fx_legend_warrior_charge_start_4f', fx.x1, fx.y1, { scale: 0.5, depth: fx.y1 + 2, life: 0.4, flipX: fx.x2 < fx.x1 });
          this.playSkill('fx_legend_warrior_charge_trail_4f', fx.x2, fx.y2 - 12, { scale: 0.65, scaleY: 0.65, depth: fx.y2 + 1, life: 0.42, rotation: angle, flipY: Math.abs(angle) > Math.PI / 2 });
        } else if (fx.skill === 'blink') {
          this.playSkill('fx_legend_mage_blink_trail_4f', (fx.x1 + fx.x2) / 2, (fx.y1 + fx.y2) / 2 - 20, { scale: length / (256 * 0.8), scaleY: 0.45, depth: TOP, life: 0.42, rotation: angle });
        }
        // Embers left all along the path.
        for (let k = 0; k <= 8; k++) light.burst(fx.x1 + ((fx.x2 - fx.x1) * k) / 8, fx.y1 - 16 + ((fx.y2 - fx.y1) * k) / 8, color, 1, 2);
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
          this.playSkill('fx_legend_mage_chainlightning_segment_4f', (x1 + x2) / 2, (y1 + y2) / 2, { scale: Math.max(0.2, length / (256 * 0.85)), scaleY: 0.4, depth: TOP, life: 0.32, rotation: Math.atan2(y2 - y1, x2 - x1) });
          this.playSkill('fx_legend_mage_chainlightning_node_4f', x2, y2, { scale: 0.22, depth: TOP, life: 0.32, from: 0.7, to: 1.2 });
          this.playSkill('fx_legend_mage_chainlightning_hit_4f', x2, p[i + 3], { scale: 0.35, depth: p[i + 3] + 3, life: 0.36, from: 0.8, to: 1.15 });
          light.flash(x2, y2, GLOW.storm, 24, 110, 0.32, TOP - 1, 0.7);
          light.burst(x2, y2, GLOW.storm, 8, 3);
        }
        this.pulse = Math.max(this.pulse, 0.7);
        break;
      }
      case 'boltHit':
        this.playSkill('fx_legend_mage_magicbolt_impact_4f', fx.x, fx.y - 14, { scale: 0.34, depth: fx.y + 4, life: 0.34, from: 0.8, to: 1.15 });
        light.flash(fx.x, fx.y - 16, GLOW.arcane, 24, 96, 0.3, fx.y + 5, 0.6);
        light.burst(fx.x, fx.y - 16, GLOW.arcane, 7, 3);
        break;
      case 'frostShatter':
        this.playSkill('fx_legend_mage_frostring_hit_4f', fx.x, fx.y - 12, { scale: fx.big ? 0.4 : 0.3, depth: fx.y + 4, life: 0.36, from: 0.8, to: 1.15 });
        light.flash(fx.x, fx.y - 14, GLOW.frost, 20, fx.big ? 120 : 70, 0.3, fx.y + 5, 0.6);
        light.burst(fx.x, fx.y - 14, GLOW.frost, fx.big ? 9 : 4, fx.big ? 4 : 2);
        break;
      case 'frostSummon':
        this.playSkill('fx_legend_mage_frostring_spikes_4f', fx.x, fx.y, { scale: 0.55, depth: fx.y + 2, life: 0.55, from: 0.8, to: 1.1, follow: true });
        light.flash(fx.x, fx.y - 16, GLOW.frost, 60, 260, 0.5, fx.y + 3, 0.6);
        this.pulse = Math.max(this.pulse, 0.6);
        break;
      default:
        break;
    }
  }

  private spawnRing(skill: SkillId, x: number, y: number, radius: number, life: number): void {
    // Ring art spans about 85% of its 256 px cell: sized so its edge sits on the hit radius.
    const fit = (radius * 2) / (256 * 0.85);
    const color = skillGlow(skill);
    const light = this.light;
    if (this.neon && (skill === 'whirlSlash' || skill === 'groundSlam')) {
      this.spawnNeonRing(skill, x, y, radius);
      return;
    }
    switch (skill) {
      case 'whirlSlash':
        // The whirl turns as it plays, a wind of blades rather than four still pictures.
        this.playSkill('fx_legend_warrior_whirlslash_loop_4f', x, y, { scale: Math.max(0.4, fit), depth: y + 2, life: Math.max(0.5, life), loop: true, follow: true, fadeFrom: 0.6, spin: 9, from: 0.88, to: 1.05 });
        this.hitsInRing(x, y, radius, 'fx_legend_warrior_whirlslash_hit_4f', 6, 0.33, color);
        light.shock(x, y, color, radius * 1.05, 0.45, GROUND + 9, 0.7);
        light.flash(x, y - 18, color, radius * 0.8, radius * 2.2, 0.45, y + 1, 0.4);
        break;
      case 'groundSlam':
        this.playSkill('fx_legend_warrior_groundslam_charge_4f', x, y - 10, { scale: 0.35, depth: y + 3, life: 0.25 });
        this.playSkill('fx_legend_warrior_groundslam_impact_4f', x, y, { scale: Math.max(0.5, fit * 1.1), depth: GROUND + 8, life: 0.6, from: 0.8, to: 1.12 });
        this.playSkill('fx_legend_warrior_groundslam_debris_4f', x, y, { scale: Math.max(0.4, fit * 0.9), depth: y + 4, life: 0.6, from: 0.85, to: 1.1 });
        light.shock(x, y, color, radius * 1.3, 0.55, GROUND + 9, 0.9);
        light.shock(x, y, GLOW.fire, radius * 0.8, 0.4, GROUND + 9, 0.6);
        light.flash(x, y - 10, color, radius * 0.6, radius * 2.8, 0.55, y + 5, 0.75);
        light.burst(x, y - 10, color, 26, 16);
        break;
      case 'warCry':
        this.playSkill('fx_legend_warrior_warcry_burst_4f', x, y, { scale: Math.max(0.6, fit), depth: y + 3, life: 0.55, follow: true, from: 0.75, to: 1.1 });
        light.shock(x, y, color, radius * 1.1, 0.5, GROUND + 9, 0.8);
        light.flash(x, y - 30, color, 60, 260, 0.5, y + 4, 0.6);
        break;
      case 'manaShield':
        this.playSkill('fx_legend_mage_manashield_hit_4f', x, y - 20, { scale: 0.38, depth: y + 3, life: 0.36, follow: true, from: 0.85, to: 1.1 });
        light.flash(x, y - 24, color, 40, 150, 0.35, y + 4, 0.5);
        break;
      case 'blink':
        this.playSkill('fx_legend_mage_blink_arrive_4f', x, y, { scale: 0.58, depth: y + 3, life: 0.5, from: 0.8, to: 1.1 });
        light.flash(x, y - 20, color, 40, 180, 0.4, y + 4, 0.6);
        break;
      default:
        break;
    }
  }

  /**
   * The Warrior's neon whirl and slam. Each whirl spin (the cast and its echoes) keeps the whirlwind going, wider, and
   * makes it flare (drawWhirl draws it); the slam is a ground blow with a pillar of light.
   */
  private spawnNeonRing(skill: 'whirlSlash' | 'groundSlam', x: number, y: number, radius: number): void {
    const color = GLOW.blade;
    const light = this.light;
    if (skill === 'whirlSlash') {
      const w = this.whirl;
      if (this.time > w.until) w.shown = radius * 0.75;
      w.radius = radius;
      w.until = this.time + 0.34;
      w.kick = 1;
      this.hitsInRing(x, y, radius, NEON.hit, 6, 0.5, color);
      // A ring of light running out with each spin (no bloom on the hero: five spins a second would wash him out).
      light.shock(x, y, color, radius * 1.05, 0.38, GROUND + 9, 0.35);
      for (let k = 0; k < 3; k++) {
        const a = Math.random() * Math.PI * 2;
        light.twinkle(x + Math.cos(a) * radius, y - 14 + Math.sin(a) * radius, GLOW.pink, 2);
      }
      return;
    }
    this.playSkill(NEON.impact, x, y, { scale: (radius * 1.05) / IMPACT_REACH, depth: GROUND + 8, life: 0.65, from: 0.7, to: 1.08 });
    // The pillar rises behind the hero, so it frames him instead of hiding him.
    const across = Math.max(0.7, radius / 120);
    this.playSkill(NEON.pillar, x, y + 4, { scale: across, scaleY: across * 0.9, depth: y - 2, life: 0.5, from: 0.5, to: 1, fadeFrom: 0.3, alpha: 0.6 });
    light.shock(x, y, color, radius * 1.25, 0.55, GROUND + 9, 0.6);
    light.shock(x, y, GLOW.pink, radius * 0.8, 0.4, GROUND + 9, 0.45);
    light.flash(x, y - 10, color, radius * 0.5, radius * 2.2, 0.45, y - 1, 0.32);
    light.burst(x, y - 10, color, 18, 10);
    light.twinkle(x, y - 20, GLOW.pink, 10);
    // The ring at the feet and the aura flare.
    this.pulse = 1;
  }

  /** The neon whirlwind round the hero while Whirl Slash keeps spinning: blades, a blur of light behind them, sparkles. */
  private drawWhirl(frame: LegendFrame): void {
    if (!this.neon) return;
    const w = this.whirl;
    w.kick = Math.max(0, w.kick - frame.dt * 3);
    const on = this.time < w.until && this.world.phase !== 'lost';
    w.level = on ? Math.min(1, w.level + frame.dt * 9) : Math.max(0, w.level - frame.dt * 5);
    if (w.level <= 0.01) return;
    w.shown += (w.radius - w.shown) * Math.min(1, frame.dt * 12);
    // Very fast (owner: "much faster, like a spinning chakra"), faster still right after each spin.
    w.angle += frame.dt * (15 + 12 * w.kick);
    const x = frame.hx;
    const y = frame.hy - 12;
    const scale = w.shown / WHIRL_REACH;
    const a = w.level;
    const blades = (rotation: number, alpha: number): void =>
      this.loopPiece(NEON.whirl, frame.clock * FX_FPS * 2, alpha, (image) =>
        image
          .setOrigin(0.5, 0.5)
          .setPosition(x, y)
          .setScale(scale)
          .setRotation(rotation)
          .setFlipX(false)
          .setFlipY(false)
          .setBlendMode(Phaser.BlendModes.NORMAL)
          .setDepth(frame.hy - 0.5),
      );
    // A fainter copy just behind: the blur of the spin. All of it stays behind the hero, so he is clear in its middle.
    blades(w.angle - 0.38, 0.32 * a);
    blades(w.angle, 0.95 * a);
    for (let k = 0; k < 3; k++) this.comet(x, y, w.shown * 0.86, w.angle + 1.75 + (k / 3) * Math.PI * 2, false, GLOW.pink, 0.32 * a, frame.hy - 0.4);
    this.glowPiece(x, y, GLOW.blade, w.shown * 2.1, frame.hy - 0.6, (0.05 + 0.08 * w.kick) * a);
    if (Math.random() < frame.dt * 24) {
      const t = Math.random() * Math.PI * 2;
      this.light.twinkle(x + Math.cos(t) * w.shown, y + Math.sin(t) * w.shown, GLOW.pink, 1);
    }
  }

  /** Hit sparks on up to `count` monsters inside an arc, where they stand. */
  private hitsInArc(x: number, y: number, angle: number, spread: number, radius: number, key: string, count: number, color: number): void {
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
      this.playSkill(key, e.x, e.y - 14, { scale: 0.36, depth: e.y + 4, life: 0.32, from: 0.8, to: 1.15 });
      this.light.burst(e.x, e.y - 14, color, 6, 2);
      n++;
    }
  }

  private hitsInRing(x: number, y: number, radius: number, key: string, count: number, scale: number, color: number): void {
    let n = 0;
    for (const e of this.world.enemies) {
      if (!e.alive || n >= count) continue;
      if ((e.x - x) ** 2 + (e.y - y) ** 2 > (radius + e.radius) ** 2) continue;
      this.playSkill(key, e.x, e.y - 14, { scale, depth: e.y + 4, life: 0.32, from: 0.8, to: 1.15 });
      this.light.burst(e.x, e.y - 14, color, 5, 2);
      n++;
    }
  }

  /** Meteors, sky swords and thunder: the warning on the ground, then the fall during the last moment. */
  private drawStrikes(frame: LegendFrame): void {
    const clock = frame.clock;
    for (const s of this.world.strikes) {
      if (s.ring || s.follow) continue;
      if (this.neon && s.skill === 'skyBlades') {
        this.drawNeonBlade(s, frame);
        continue;
      }
      const art = STRIKE_ART[s.skill];
      if (!art) continue;
      const fit = Math.max(0.45, (s.radius * 2) / (256 * 0.8));
      const charge = 1 - s.timer / Math.max(0.01, s.delay);
      // The warning grows through its four frames as the strike gathers, cross-faded so it swells smoothly.
      const place = (image: Phaser.GameObjects.Image): Phaser.GameObjects.Image =>
        this.sheetPiece(image, art.warning)
          .setPosition(s.x, s.y)
          .setScale(fit * (0.92 + 0.08 * charge))
          .setRotation(0)
          .setFlipX(false)
          .setFlipY(false)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(art.warningOnGround ? GROUND + 6 : s.y + 1);
      this.loopPiece(art.warning, Math.min(3, charge * 3.4), 0.7 + 0.3 * charge, place, false);
      if (s.timer > FALL || !art.fall) continue;
      const k = s.timer / FALL;
      const x = s.x + (art.slant ? k * FALL_HEIGHT * 0.45 : 0);
      const y = s.y - k * FALL_HEIGHT;
      const color = skillGlow(s.skill);
      this.loopPiece(art.fall, clock * FX_FPS * 2, 1, (image) =>
        this.sheetPiece(image, art.fall)
          .setPosition(x, y)
          .setScale(art.fallScale * Math.max(1, fit * 0.8))
          .setRotation(0)
          .setFlipX(false)
          .setFlipY(false)
          .setBlendMode(Phaser.BlendModes.NORMAL)
          .setDepth(TOP - 1),
      );
      // The falling thing glows and sheds embers on its way down.
      this.glowPiece(x, y - 10, color, 120 + 60 * (1 - k), TOP - 2, 0.6);
      this.light.trail(x, y - 10, color, frame.dt, 90);
    }
  }

  /**
   * A falling neon sword (Sky Blades): a glyph ring of light turning on the ground where it will land, a faint beam from
   * the sky marking it, then the sword dropping with a blur of copies above it, a glow and sparkles.
   */
  private drawNeonBlade(s: Strike, frame: LegendFrame): void {
    const charge = 1 - s.timer / Math.max(0.01, s.delay);
    const color = GLOW.blade;
    const ring = this.piece(LEGEND_TEX.sigilOuter);
    if (ring) {
      ring
        .setPosition(s.x, s.y)
        .setScale((s.radius * 1.05) / SIGIL_TEX_RADIUS)
        .setRotation(frame.clock * 1.3 + s.x * 0.01)
        .setFlipX(false)
        .setFlipY(false)
        .setTint(color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.3 + 0.55 * charge)
        .setDepth(GROUND + 6);
    }
    this.glowPiece(s.x, s.y, color, s.radius * 2.2, GROUND + 5, 0.06 + 0.12 * charge);
    // The beam marking the spot, brightening as the sword comes.
    this.loopPiece(NEON.pillar, frame.clock * FX_FPS * 1.5, 0.1 + 0.25 * charge, (image) =>
      this.neonPiece(image, NEON.pillar)
        .setPosition(s.x, s.y + 2)
        .setScale(0.28, 1.3)
        .setRotation(0)
        .setFlipX(false)
        .setFlipY(false)
        .setBlendMode(Phaser.BlendModes.NORMAL)
        .setDepth(s.y + 1),
    );
    if (s.timer > FALL) return;
    const k = s.timer / FALL;
    const x = s.x;
    const y = s.y + 8 - k * FALL_HEIGHT;
    const sword = (dy: number, alpha: number): void =>
      this.loopPiece(NEON.sword, frame.clock * FX_FPS * 2, alpha, (image) =>
        this.neonPiece(image, NEON.sword)
          .setPosition(x, y - dy)
          .setScale(0.5)
          .setRotation(0)
          .setFlipX(false)
          .setFlipY(false)
          .setBlendMode(Phaser.BlendModes.NORMAL)
          .setDepth(TOP - 1),
      );
    sword(70, 0.16);
    sword(35, 0.32);
    sword(0, 1);
    this.glowPiece(x, y - 50, color, 120 + 50 * (1 - k), TOP - 2, 0.3);
    this.light.trail(x, y - 50, GLOW.pink, frame.dt, 50);
  }

  /** Sets a piece's origin from its neon strip. */
  private neonPiece(image: Phaser.GameObjects.Image, key: string): Phaser.GameObjects.Image {
    const sheet = NEON_SHEETS[key];
    return image.setOrigin(sheet.origin[0] / sheet.cell, sheet.origin[1] / sheet.cell);
  }

  private drawOrbit(frame: LegendFrame): void {
    if (!this.skills.has('bladeOrbit')) return;
    const blades = orbitBlades(this.world);
    if (!blades) {
      this.bladeAngle = null;
      return;
    }
    // Which way the blades turn, for the trails behind them.
    const turn = this.bladeAngle === null ? 1 : Math.sign(blades.angle - this.bladeAngle) || 1;
    this.bladeAngle = blades.angle;
    for (let k = 0; k < blades.count; k++) {
      const a = blades.angle + (k / blades.count) * Math.PI * 2;
      const x = frame.hx + Math.cos(a) * blades.radius;
      const y = frame.hy - 10 + Math.sin(a) * blades.radius;
      if (this.neon) {
        // A neon sword flying round, its point leading and leaning out a little.
        this.loopPiece(NEON.sword, frame.clock * FX_FPS + k, 1, (image) =>
          image
            .setOrigin(0.5, 0.5)
            .setPosition(x, y)
            .setScale(0.36)
            .setRotation(turn < 0 ? a + Math.PI + 0.35 : a - 0.35)
            .setFlipX(false)
            .setFlipY(false)
            .setBlendMode(Phaser.BlendModes.NORMAL)
            .setDepth(y + 12),
        );
        this.glowPiece(x, y, GLOW.blade, 80, y + 11, 0.4);
        this.comet(frame.hx, frame.hy - 10, blades.radius, a, turn < 0, GLOW.pink, 0.7, y + 11.5);
        continue;
      }
      this.loopPiece('fx_legend_warrior_bladeorbit_blade_4f', frame.clock * FX_FPS + k, 1, (image) =>
        this.sheetPiece(image, 'fx_legend_warrior_bladeorbit_blade_4f')
          .setPosition(x, y)
          .setScale(0.42)
          .setRotation(a + Math.PI / 2)
          .setFlipX(false)
          .setFlipY(false)
          .setBlendMode(Phaser.BlendModes.NORMAL)
          .setDepth(y + 12),
      );
      // A soft glow round each blade and a comet trail along its path, so the circle reads as one fast spin.
      this.glowPiece(x, y, GLOW.blade, 70, y + 11, 0.45);
      this.comet(frame.hx, frame.hy - 10, blades.radius, a, turn < 0, GLOW.blade, 0.75, y + 11.5);
    }
  }

  /** A comet trail on a circle of `radius` round cx,cy, its head at `angle`, trailing behind the way it turns. */
  private comet(cx: number, cy: number, radius: number, angle: number, backwards: boolean, color: number, alpha: number, depth: number): void {
    const image = this.piece(LEGEND_TEX.comet);
    if (!image) return;
    image
      .setPosition(cx, cy)
      .setRotation(angle)
      .setFlipX(false)
      .setFlipY(backwards)
      .setScale(radius / COMET_R)
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(alpha)
      .setDepth(depth);
  }

  /** The Mage's frost ring turns under the feet while the skill is owned. */
  private drawFrostRing(frame: LegendFrame): void {
    if (!this.skills.has('frostRing') || !this.world.frost || this.world.phase === 'lost') return;
    this.loopPiece('fx_legend_mage_frostring_loop_4f', frame.clock * FX_FPS * 1.4, 0.85, (image) =>
      this.sheetPiece(image, 'fx_legend_mage_frostring_loop_4f')
        .setPosition(frame.hx, frame.hy + 6)
        .setScale(0.7)
        .setRotation(0)
        .setFlipX(false)
        .setFlipY(false)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(GROUND + 7),
    );
  }

  /** Every legend projectile glows and leaves a trail of embers (the shot itself is drawn by RunScene.drawShots). */
  private drawShotGlows(frame: LegendFrame): void {
    for (const b of this.world.projectiles) {
      if (!b.alive || !this.shotArt(b.kind)) continue;
      const color = b.kind === 'fireball' ? GLOW.fire : b.kind === 'lance' ? GLOW.frost : b.kind === 'wave' ? GLOW.blade : GLOW.arcane;
      const size = b.kind === 'bolt' ? 64 : b.kind === 'wave' ? 130 : 100;
      this.glowPiece(b.x, b.y - SHOT_LIFT, color, size, b.y + 19, 0.6);
      this.light.trail(b.x, b.y - SHOT_LIFT, color, frame.dt, b.kind === 'bolt' ? 26 : 50);
    }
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
      if (shot.kind === 'wave' && this.neon) {
        this.playSkill(NEON.hit, shot.x, shot.y - 14, { scale: 0.8, depth: shot.y + 4, life: 0.35, from: 0.8, to: 1.15 });
        this.light.twinkle(shot.x, shot.y - 14, GLOW.pink, 4);
      } else if (shot.kind === 'wave') this.playSkill('fx_legend_warrior_swordwave_hit_4f', shot.x, shot.y - 14, { scale: 0.45, depth: shot.y + 4, life: 0.35 });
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

  /** Plays one of Codex's skill sheets or one of the neon strips (src/render/neonBlade.ts). */
  private playSkill(key: string, x: number, y: number, o: PlayOptions): void {
    const sheet = SKILL_SHEETS[key];
    if (sheet) {
      this.playSheet(key, sheet.cell || 256, o.origin ?? sheet.origin ?? [128, 128], x, y, o);
      return;
    }
    const neon = NEON_SHEETS[key];
    if (neon) this.playSheet(key, neon.cell, o.origin ?? neon.origin, x, y, o);
  }

  private playSheet(key: string, cell: number, origin: Pair, x: number, y: number, o: PlayOptions): void {
    if (!this.scene.textures.exists(key)) return;
    const light = o.blend ? o.blend === 'add' : LIGHT_SHEETS.has(key);
    const blend = light ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL;
    const make = (): Phaser.GameObjects.Image =>
      (this.spare.pop() ?? this.add(this.scene.add.image(0, 0, key)))
        .setTexture(key, 0)
        .setOrigin(origin[0] / cell, origin[1] / cell)
        .setPosition(x, y)
        .setRotation(o.rotation ?? 0)
        .setScale(o.scale * (o.from ?? 1), (o.scaleY ?? o.scale) * (o.from ?? 1))
        .setFlipX(o.flipX ?? false)
        .setFlipY(o.flipY ?? false)
        .setBlendMode(blend)
        .setAlpha(0)
        .setDepth(o.depth)
        .setVisible(true);
    const image = make();
    const next = make();
    const { hx, hy } = this.last ?? { hx: x, hy: y };
    this.plays.push({
      image,
      next,
      time: 0,
      life: Math.max(0.05, o.life),
      loop: o.loop ?? false,
      fadeFrom: o.fadeFrom ?? 0.7,
      alpha: o.alpha ?? 1,
      follow: o.follow ? [x - hx, y - hy] : null,
      depthOffset: o.depth - hy,
      scaleX: o.scale,
      scaleY: o.scaleY ?? o.scale,
      rotation: o.rotation ?? 0,
      from: o.from ?? 1,
      to: o.to ?? 1,
      spin: o.spin ?? 0,
      sweep: o.sweep ?? 0,
    });
  }

  /**
   * Plays every one-shot: its four painted frames cross-faded into each other (so they flow instead of stepping at 140 ms),
   * growing from `from` to `to` with an ease-out, turning or sweeping, and fading out at the end.
   */
  private step(frame: LegendFrame): void {
    let write = 0;
    for (const play of this.plays) {
      play.time += frame.dt;
      const k = play.time / play.life;
      if (k >= 1) {
        play.image.setVisible(false);
        play.next.setVisible(false);
        this.spare.push(play.image, play.next);
        continue;
      }
      this.plays[write++] = play;
      const pos = play.loop ? play.time * FX_FPS * 1.4 : Math.min(3, k * 3.4);
      const n = Math.floor(pos);
      const f = pos - n;
      const fade = (k > play.fadeFrom ? 1 - (k - play.fadeFrom) / (1 - play.fadeFrom) : 1) * Math.min(1, play.time / 0.04);
      const a = play.alpha * fade;
      const size = play.from + (play.to - play.from) * easeOut(k);
      const rotation = play.rotation + play.spin * play.time + play.sweep * (easeOut(k) - 0.5);
      const last = !play.loop && n >= 3;
      for (const [image, frameIndex, alpha] of [
        [play.image, n % 4, last ? a : a * Math.min(1, 2 * (1 - f))],
        [play.next, (n + 1) % 4, last ? 0 : a * Math.min(1, 2 * f)],
      ] as const) {
        image.setFrame(frameIndex).setAlpha(alpha).setScale(play.scaleX * size, play.scaleY * size).setRotation(rotation);
        if (play.follow) image.setPosition(frame.hx + play.follow[0], frame.hy + play.follow[1]).setDepth(frame.hy + play.depthOffset);
      }
    }
    this.plays.length = write;
  }

  /**
   * A looping piece this frame shown at `pos` (a frame number with a fraction): its frame and the next one cross-faded.
   * `set` places it (everything but the frame and alpha). `wrap`: frame 3 fades back into frame 0 (loops); otherwise it holds.
   */
  private loopPiece(key: string, pos: number, alpha: number, set: (image: Phaser.GameObjects.Image) => Phaser.GameObjects.Image, wrap = true): void {
    const n = Math.floor(pos);
    const f = pos - n;
    const image = this.piece(key);
    if (!image) return;
    const at = wrap ? ((n % 4) + 4) % 4 : Math.min(3, Math.max(0, n));
    const next = wrap ? (at + 1) % 4 : Math.min(3, at + 1);
    const blend = next !== at && f > 0.02;
    set(image).setFrame(at).setAlpha(blend ? alpha * Math.min(1, 2 * (1 - f)) : alpha);
    if (!blend) return;
    const second = this.piece(key);
    if (second) set(second).setFrame(next).setAlpha(alpha * Math.min(1, 2 * f));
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
    for (const play of this.plays) {
      play.image.destroy();
      play.next.destroy();
    }
    for (const image of this.spare) image.destroy();
    for (const list of this.pieces.values()) for (const image of list) image.destroy();
    this.plays.length = 0;
    this.spare.length = 0;
    this.pieces.clear();
    this.light.destroy();
    this.sigil?.destroy();
    if (this.outline) {
      this.hero.filters?.internal.remove(this.outline);
      this.hero.renderFilters = false;
    }
  }
}

/** The Warrior's skills the neon art draws (src/render/neonBlade.ts). */
const NEON_SKILLS: readonly SkillId[] = ['broadSlash', 'whirlSlash', 'swordWave', 'groundSlam', 'bladeOrbit', 'skyBlades'];

/** The neon Warrior's outline: the darkest violet of the neon look, so it reads as part of the style. */
const HERO_OUTLINE = 0x16052a;

/** Legend projectiles fly this far above their ground point (RunScene LIFT). */
const SHOT_LIFT = LIFT;

function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/** The warning and falling art of the skills that strike from the sky. */
const STRIKE_ART: Partial<Record<SkillId, { warning: string; fall: string; fallScale: number; slant: boolean; warningOnGround: boolean }>> = {
  meteor: { warning: 'fx_legend_mage_meteor_warning_4f', fall: 'fx_legend_mage_meteor_fall_4f', fallScale: 0.7, slant: true, warningOnGround: true },
  skyBlades: { warning: 'fx_legend_warrior_skyblades_warning_4f', fall: 'fx_legend_warrior_skyblades_blade_4f', fallScale: 0.6, slant: false, warningOnGround: true },
  // The bolt itself plays when it lands (the blast in spawn), straight down onto the target.
  thunderStorm: { warning: 'fx_legend_mage_thunderstorm_field_4f', fall: '', fallScale: 0.5, slant: false, warningOnGround: false },
};
