import Phaser from 'phaser';
import { REWARD_CHEST, hasArt } from '../render/optionalArt';
import { CLASSES, isClassId, type ClassId } from '../data/classes';
import { BREAD_HEAL, LEAF_HEAL, itemGotKey, type ChestKind } from '../data/items';
import { DECOR } from '../data/maps';
import { MONSTER_SIZE, monsterNameKey } from '../data/monsters';
import { MAX_SKILL_LEVEL, SKILLS, skillNameKey, type SkillId, type SkillKind } from '../data/skills';
import { stageById, stageTitleKey } from '../data/stages';
import { LEGEND_BOOST, PROLOGUE_CHAR_LEVEL, PROLOGUE_GEAR, PROLOGUE_LINES, PROLOGUE_POTIONS, PROLOGUE_SKILLS, PROLOGUE_STAGE } from '../data/prologue';
import { nextZoneStage, zoneStageById, type ZoneStage } from '../data/zones';
import { t } from '../i18n';
import { DECOR_LOOK, PROP_ORIGIN_Y, WINDMILL_HUB, itemTexture, walkTimeScale, type SpriteKey } from '../render/assets';
import { playBossIntro } from '../render/bossIntro';
import { alphaPose as alphaPoseOf } from '../sim/alpha';
import { RunTips } from '../render/tips';
import { FOREST_TEX, makeForestArt } from '../render/forestArt';
import { drawArcherGroundFx, drawArrowsTopFx } from '../render/archerFx';
import { RedZoneFx } from '../render/redZoneFx';
import { ForestAmbience, drawForestGroundFx, drawForestTopFx } from '../render/forestFx';
import { RunHud, type CharGain, type ResultExtra } from '../render/hud';
import { kitScale } from '../render/uikit';
import { ELITE_TINT, MONSTER_LOOK, SKILL_SOUND, type HeroLook } from '../render/looks';
import { lairPose, legendClass, legendLook, LegendFx } from '../render/prologueArt';
import { fitHeroSprite, heroShadowScale, registerHeroLook, sheetInfo } from '../render/heroTextures';
import { DEFAULT_APPEARANCE } from '../data/appearance';
import { duckMusic, playMusic, stopMusic } from '../render/music';
import { ObjectiveFx } from '../render/objectiveFx';
import * as sfx from '../render/sfx';
import { TEX, makeRunTextures } from '../render/textures';
import { COLOR, textStyle } from '../render/ui';
import { LIFT, VFX_TEX, Vfx } from '../render/vfx';
import { makeSlimeArt } from '../render/slimeArt';
import { SlimeFx } from '../render/slimeFx';
import { FrostOrbitFx } from '../render/frostOrbitFx';
import { PaintedFx } from '../render/paintedFx';
import { FX_ART_SCALE, MAGE_FX } from '../render/mageFxArt';
import { slimePose } from '../render/slimeMotion';
import { makeMiniBossArt, makeWolfAlphaArt, makeZoneArt } from '../render/zoneArt';
import { recordRun } from '../save';
import { loadSettings, saveSettings } from '../settings';
import { charLevelFromExp, runCharExp } from '../sim/charLevel';
import { DT } from '../sim/constants';
import type { GemTier, Phase, Prop, SimEvent } from '../sim/types';
import { World } from '../sim/world';
import { GROUND, makeGround } from '../render/groundTiles';
import { LIGHT_SHAFT } from '../render/stageKitArt';
import { CloudShadows } from '../render/cloudShadows';
import { AdminPanel, adminAllowed } from '../ui/adminPanel';
import { activeCharacter, activeLoadout, activeSession, adminSaveCharLevel, charLevel } from '../characters';
import { recordStage, starsFor, type StageResult } from '../zoneProgress';

const DEPTH = { ground: -3e6, patch: -2.5e6 - 10, decal: -2.5e6, groundFx: -2e6, shadow: -1e6, pickup: -9e5, item: -8e5, topFx: 1e7, bars: 1e7 + 1, numbers: 1e7 + 2, light: 9e6 };
/** Scenery is indexed in square cells this big, so each frame only looks at what is near the camera. */
const DECOR_CELL = 256;
/**
 * Tall scenery in front of the hero turns see-through, and a faint copy of the hero is drawn on top, so
 * the hero never disappears behind trees (several can stand in front at the forest's edge).
 */
const SEE_THROUGH = 0.5;
const GHOST_ALPHA = 0.75;
/** Damage numbers are capped per frame so big fights stay readable (and cheap). */
const MAX_NUMBERS_PER_FRAME = 8;
/** Seconds a kill chain waits for the next kill. */
const COMBO_WINDOW = 2.5;
/** Kill chains that earn a gold word and a sparkle. */
const COMBO_MILESTONES = [50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000];
/** Criticals have their own, larger allowance: a lucky big hit is rarely hidden, but a crit storm can't flood the screen. */
const MAX_CRIT_NUMBERS_PER_FRAME = 8;
const NUMBER_POOL = 48;
const CRIT_COLOR = '#ffd84a';
/** Hits worth at least this many times the hero's ATK show in orange. */
const BIG_HIT = 2;
const BIG_COLOR = '#ffb347';
/**
 * Fixed camera (owner 2026-12-05: no zooming, about the scale of the reference screenshot): the screen
 * always shows this many world pixels top to bottom, so the 46 px hero is about 7% of the screen height
 * on any monitor. Narrow portrait phones show at least VIEW_MIN_WIDTH across instead.
 */
const VIEW_HEIGHT = 640;
const VIEW_MIN_WIDTH = 440;

/** What the title (later: character select) passes when it starts a run. */
/**
 * Skill kinds that show the hero's swing or strike, and the ones that show the spell cast (HERO5 has both, art/prompts/58);
 * auras, orbiting blades and dashes show neither.
 */
const ATTACK_POSE = new Set<SkillKind>(['arc', 'nova', 'projectile']);
const CAST_POSE = new Set<SkillKind>(['chain', 'meteor', 'buff', 'shield']);
/**
 * The least time between two poses, so quick skills don't freeze the run cycle. A pose starts on its second frame:
 * the skill has already fired, so the wind-up is skipped and the release shows at once.
 */
const ATTACK_GAP = 0.6;
const POSE_START_FRAME = 1;
/** A lost run shows its results after the hero's fall (6 frames at 10 fps) has played. */
const DEATH_RESULTS_DELAY_MS = 900;
/** The hurt pose shows while the post-hit safety time is above this (it starts at HIT_SAFETY). */
const HURT_POSE_FROM = 0.3;

export interface RunData {
  classId?: ClassId;
  charLevel?: number;
  /** Which map to play (a stage id, src/data/stages.ts); the slime field when left out. ?map= sets it when the scene is started directly. */
  mapId?: string;
  /** A zone stage to play (src/data/zones.ts, e.g. 'meadow-3'); it brings its own map, theme and objective. */
  zoneStageId?: string;
  /** Sprites drawn with the character's looks; the class art when left out. */
  look?: HeroLook;
  /** A new character's first run, started straight from character select (TitleScene, C18): leaving goes into the village, not the zone map. */
  firstRun?: boolean;
  /**
   * The prologue (C20, src/data/prologue.ts): the class's level 99 Hero of Legend at the dragon's lair gate, every skill at
   * its top level with Codex's legend art. Pays nothing and leaves the save alone; leaving goes back to the menus.
   * The scene that starts it loads the art first (loadPrologueArt).
   */
  prologue?: boolean;
}

interface FloatingNumber {
  text: Phaser.GameObjects.Text;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  /** Resting scale; numbers pop in bigger and settle to it. */
  scale: number;
}

/**
 * One run on the slime field. The World (src/sim) owns the rules; this scene feeds it input at a fixed
 * rate and draws whatever state it is in. Two cameras: the world camera follows the hero at a fixed
 * scale (see VIEW_HEIGHT) and smoothPixelArt keeps the pixels clean; the HUD camera draws screen-space UI on top.
 */
/** An EXP gem's picture: its own tier, else by value (gems from chests). */
/** Pixels past the screen's edge where a monster is still drawn (a big monster's size, and the camera's next step). */
const HORDE_CULL_MARGIN = 140;

/** How EXP gems (by tier) and the healing leaf are drawn: sprite scale, halo diameter in world px, halo colour. */
/** The hero's HP bar (drawHeroBar): size in world px and colours. */
const HP_BAR = {
  w: 40,
  h: 6,
  frame: 0x1c1725,
  rim: 0xd9b35f,
  track: 0x3a1c2a,
  trail: 0xfff0c8,
  /** Seconds the pale "just lost" part waits after a hit, then how much of the bar it drains per second. */
  trailWait: 0.35,
  trailDrain: 0.8,
  ok: { base: 0x47c65a, shade: 0x2c8f45, light: 0xa8f0a0 },
  low: { base: 0xe8484f, shade: 0xa82a3e, light: 0xffaaa0 },
} as const;

/** Bread on the ground is drawn this much of its icon size (owner 2026-12-06: 30% smaller). */
const BREAD_SCALE = 0.7;

/** A damage number as shown: whole, with thousands grouped once it is big (the prologue's legend hits for 700,000). */
function formatDamage(amount: number): string {
  const n = Math.max(1, Math.round(amount));
  return n >= 10000 ? n.toLocaleString('en-US') : String(n);
}

/** Two colours mixed: 0 the first, 1 the second. */
function mixColor(a: number, b: number, k: number): number {
  const ch = (shift: number) => Math.round(((a >> shift) & 255) * (1 - k) + ((b >> shift) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** Share of max HP a healing pickup gives back, in whole percent, for the green text when the hero picks it up. */
function healPct(kind: 'heart' | 'bread' | string): number {
  return Math.round((kind === 'heart' ? LEAF_HEAL : BREAD_HEAL) * 100);
}

const PICKUP_LOOK = {
  gem: [
    { scale: 1, halo: 30, color: 0x7fd8ff },
    { scale: 1.15, halo: 34, color: 0xffd86a },
    { scale: 1.5, halo: 46, color: 0xf0a0ff },
    // The legend gem (tier 3): bigger, with a wide halo that turns between ruby and gold.
    { scale: 1.6, halo: 64, color: 0xff3d64 },
  ],
  // Pink, not green: a green halo vanishes on the grass.
  leaf: { scale: 1.5, halo: 40, color: 0xff8fbf },
} as const;

function gemTier(g: { value: number; tier?: GemTier }): GemTier {
  return g.tier ?? (g.value >= 10 ? 2 : g.value >= 2 ? 1 : 0);
}

export class RunScene extends Phaser.Scene {
  private world!: World;
  private hud!: RunHud;
  private tips!: RunTips;
  private vfx!: Vfx;
  /** The slime family's goo, globs and melting (src/render/slimeFx.ts). */
  private slimeFx!: SlimeFx;
  /** The mage's Frost Orbit: shards, aura, cast light and breaks (src/render/frostOrbitFx.ts). */
  private frostFx!: FrostOrbitFx;
  private painted!: PaintedFx;
  private worldLayer!: Phaser.GameObjects.Layer;
  private hudCam!: Phaser.Cameras.Scene2D.Camera;
  private ground!: Phaser.GameObjects.TileSprite;
  private groundFx!: Phaser.GameObjects.Graphics;
  private topFx!: Phaser.GameObjects.Graphics;
  private bars!: Phaser.GameObjects.Graphics;
  /** The pale "just lost" part of the hero's HP bar: it waits a moment after a hit, then drains to the real HP. */
  private hpTrail = 1;
  private hpTrailWait = 0;
  private lastBarClock = 0;
  private hero!: Phaser.GameObjects.Sprite;
  private heroShadow!: Phaser.GameObjects.Image;
  private heroGhost!: Phaser.GameObjects.Sprite;
  private runData: Required<Omit<RunData, 'look'>> = { classId: 'warrior', charLevel: 1, mapId: 'slimeField', zoneStageId: '', firstRun: false, prologue: false };
  /** The prologue's legend art (src/render/prologueArt.ts), only in the prologue. */
  private legend: LegendFx | null = null;
  /** The next of the prologue's floating lines (PROLOGUE_LINES). */
  private storyLine = 0;
  /** The zone stage being played, or null on a plain map run (a test URL or the admin map switch). */
  private zoneStage: ZoneStage | null = null;
  /** Draws the wagon, farm or raid camp of a themed stage (null on plain stages). */
  private objectiveFx: ObjectiveFx | null = null;
  private heroLook!: HeroLook;
  private enemySprites: Phaser.GameObjects.Image[] = [];
  /** The tint each enemy sprite wears now (0 none, 1 hit flash, 2 slowed, 3 elite, 4 enraged boss, 5 the prologue guards' soft hit flash), so it is only set when it changes. */
  private enemyTint: number[] = [];
  private enemyShadows: Phaser.GameObjects.Image[] = [];
  private shotSprites: Phaser.GameObjects.Image[] = [];
  private pickupSprites: Phaser.GameObjects.Image[] = [];
  /** The soft halo under each EXP gem and healing leaf, and the twinkle that flashes on gems now and then. */
  private pickupGlows: Phaser.GameObjects.Image[] = [];
  private pickupGlints: Phaser.GameObjects.Image[] = [];
  private propSprites: Phaser.GameObjects.Image[] = [];
  private propShadows: Phaser.GameObjects.Image[] = [];
  private chestTargets: { x: number; y: number; gold: boolean }[] = [];
  /** Pooled scenery sprites: only pieces near the camera get one (see drawDecor). */
  private decorSprites: Phaser.GameObjects.Image[] = [];
  /** Indexes into world.map.decor by DECOR_CELL cell, row by row from decorOrigin. */
  private decorCells: number[][] = [];
  private decorCols = 0;
  private decorOrigin = 0;
  /** Which scenery pictures are loaded (the stage kits are optional art), asked once per key. */
  private decorArt = new Map<string, boolean>();
  private sails: Phaser.GameObjects.Image[] = [];
  /** Dim edges and drifting spores of the darker maps; null on the bright ones. */
  private ambience: ForestAmbience | null = null;
  /** Cloud shadows drifting over the meadow; null elsewhere or without the picture. */
  private clouds: CloudShadows | null = null;
  private redZoneFx: RedZoneFx | null = null;
  private redWarnings = 0;
  /** Item words that pop up together stack instead of covering each other. */
  private labelStack = 0;
  private lastLabelAt = -1;
  private numbers: FloatingNumber[] = [];
  private numberCursor = 0;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private joy = { id: -1, ox: 0, oy: 0, x: 0, y: 0, radius: 56 };
  private accumulator = 0;
  /**
   * Game feel: the kill chain (kills that follow each other within COMBO_WINDOW s), and hit-stop: the world holds still
   * for a few hundredths of a second when something big dies or the hero takes a heavy blow, so it lands.
   */
  private combo = 0;
  private comboLeft = 0;
  private bestCombo = 0;
  private hitStop = 0;
  private lastHitStop = -1;
  private paused = false;
  /** The run was already saved as a loss on the way out (quit). */
  private quitSaved = false;
  /** Admin panel (testing only); null when not allowed. The run pauses while it is open. */
  private admin: AdminPanel | null = null;
  /** Game speed from the admin panel (1 = normal). */
  private speed = 1;
  /** Level-up cards roll like a wheel (player setting). */
  private spinCards = true;
  /** Settings → Graphics: camera shake, floating damage numbers, and monster/prop shadows (off on low quality). */
  private shakeOn = true;
  private numbersOn = true;
  private shadowsOn = true;
  private shownPhase: Phase = 'playing';
  private clock = 0;
  /** The attack or cast pose plays until this clock time; `attackStart` restarts it. */
  private attackUntil = 0;
  private attackReadyAt = 0;
  private attackStart = false;
  private attackPose: 'attack' | 'cast' = 'attack';
  private zoom = 1;
  /** Testing override from ?zoom=N, to compare hero sizes. */
  private forcedZoom = 0;

  constructor() {
    super('Run');
  }

  create(data: RunData = {}): void {
    // The scene object is reused on restart, so reset every field here rather than in initialisers.
    this.enemySprites = [];
    this.enemyTint = [];
    this.enemyShadows = [];
    this.shotSprites = [];
    this.pickupSprites = [];
    this.pickupGlows = [];
    this.pickupGlints = [];
    this.propSprites = [];
    this.propShadows = [];
    this.decorSprites = [];
    this.decorArt = new Map();
    this.sails = [];
    this.ambience = null;
    this.clouds = null;
    this.redZoneFx?.destroy();
    this.redZoneFx = null;
    this.redWarnings = 0;
    this.quitSaved = false;
    this.combo = 0;
    this.comboLeft = 0;
    this.bestCombo = 0;
    this.hitStop = 0;
    this.lastHitStop = -1;
    this.objectiveFx = null;
    this.zoneStage = null;
    this.labelStack = 0;
    this.lastLabelAt = -1;
    this.numbers = [];
    this.numberCursor = 0;
    this.joy = { id: -1, ox: 0, oy: 0, x: 0, y: 0, radius: 56 };
    this.accumulator = 0;
    this.paused = false;
    this.speed = 1;
    this.shownPhase = 'playing';
    this.clock = 0;
    // Phaser reuses this scene object on retry and next stage, and these timers are clock times from the
    // last run: left as they were, the hero stayed frozen in the attack pose for the length of that run.
    this.attackUntil = 0;
    this.attackReadyAt = 0;
    this.attackStart = false;

    makeRunTextures(this);
    makeZoneArt(this);
    // Testing shortcuts (?seed, ?cl, ?zoom, ?t, ?lv) only work where the admin panel does, and only
    // with sane finite values (review X5a #1: ?t=Infinity used to hang the tab).
    const params = adminAllowed() ? new URLSearchParams(window.location.search) : new URLSearchParams();
    const urlNumber = (name: string, min: number, max: number): number | null => {
      const raw = params.get(name);
      const n = raw === null ? NaN : Number(raw);
      return Number.isFinite(n) && n >= min ? Math.min(max, n) : null;
    };
    // Which map: the one the hub passed in, else ?map= (admin/dev only), else the slime field.
    // A zone stage (the world map's Enter, ?zone=meadow-3 for testing) brings its own StageDef instead.
    const prologue = data.prologue === true;
    this.zoneStage = prologue ? null : zoneStageById(data.zoneStageId ?? params.get('zone'));
    const stage = prologue ? PROLOGUE_STAGE : this.zoneStage ? this.zoneStage.def : stageById(data.mapId ?? params.get('map'));
    this.legend = null;
    this.storyLine = 0;
    makeForestArt(this, stage);
    makeWolfAlphaArt(this);
    makeMiniBossArt(this);
    makeSlimeArt(this);
    const seed = urlNumber('seed', 1, 2 ** 31) ?? Math.floor(Math.random() * 2 ** 31);
    this.forcedZoom = urlNumber('zoom', 0.25, 6) ?? 0;
    const settings = loadSettings();
    const urlCharLevel = urlNumber('cl', 1, 99);
    this.runData = {
      classId: isClassId(data.classId) ? data.classId : 'warrior',
      charLevel: prologue ? PROLOGUE_CHAR_LEVEL : urlCharLevel !== null ? Math.floor(urlCharLevel) : Math.max(1, Math.floor(Number(data.charLevel) || 1)),
      mapId: stage.id,
      zoneStageId: this.zoneStage?.id ?? '',
      firstRun: data.firstRun === true,
      prologue,
    };
    // The character's worn gear and potions come along (docs/06-items-economy.md); runs without a character have none.
    // The legend of the prologue brings nothing of the character's: it wears its own legendary kit.
    this.world = new World({ stage, seed, spawnRadius: 600, ...this.runData, ...(prologue ? { gear: PROLOGUE_GEAR, potions: PROLOGUE_POTIONS, legend: LEGEND_BOOST } : activeLoadout()) });
    if (prologue) {
      for (const id of PROLOGUE_SKILLS[legendClass(this.runData.classId)] ?? []) this.world.adminSetSkill(id, MAX_SKILL_LEVEL);
    }
    this.world.autoCast = settings.autoCast;
    this.spinCards = settings.spinCards;
    this.shakeOn = settings.shake;
    this.numbersOn = settings.damageNumbers;
    this.shadowsOn = settings.quality !== 'low';
    // Testing shortcuts, e.g. ?t=520&lv=20 to practise the boss.
    const skip = urlNumber('t', 1, 3600);
    if (skip !== null) this.world.skipTo(skip);
    const level = urlNumber('lv', 2, 60);
    if (level !== null) this.world.levelUpTo(Math.floor(level));

    this.worldLayer = this.add.layer();
    this.hudCam = this.cameras.add(0, 0, this.scale.width, this.scale.height, false, 'hud');
    this.hudCam.ignore(this.worldLayer);

    this.ground = this.inWorld(this.add.tileSprite(0, 0, 64, 64, stage.map.look.ground === 'forestFloor' ? FOREST_TEX.floor : TEX.grass)).setDepth(DEPTH.ground);
    this.buildScenery();
    this.groundFx = this.inWorld(this.add.graphics()).setDepth(DEPTH.groundFx);
    this.topFx = this.inWorld(this.add.graphics()).setDepth(DEPTH.topFx);
    this.bars = this.inWorld(this.add.graphics()).setDepth(DEPTH.bars);
    this.hpTrail = 1;
    this.hpTrailWait = 0;
    // The character's own sprites from character creation (src/render/heroTextures.ts), else the class's own look.
    // The HERO5 sheets are drawn at half size (fitHeroSprite): 75 world px tall, the size the owner picked.
    this.heroLook = (prologue ? legendLook(this, this.runData.classId) : null) ?? data.look ?? registerHeroLook(this, this.runData.classId, DEFAULT_APPEARANCE);
    const look = this.heroLook;
    const [shadowX, shadowY] = heroShadowScale(look);
    this.heroShadow = this.inWorld(this.add.image(0, 0, TEX.shadow)).setDepth(DEPTH.shadow).setScale(shadowX, shadowY);
    this.hero = fitHeroSprite(this.inWorld(this.add.sprite(0, 0, look.idle, 0)), look);
    this.hero.play(look.idle);
    this.heroGhost = fitHeroSprite(this.inWorld(this.add.sprite(0, 0, look.idle, 0)), look)
      .setDepth(DEPTH.topFx - 1)
      .setVisible(false);
    this.vfx = new Vfx(this, this.world, this.hero, (object) => this.inWorld(object));
    this.slimeFx = new SlimeFx(this, this.world, this.vfx, (object) => this.inWorld(object));
    this.frostFx = new FrostOrbitFx(this, this.world, (object) => this.inWorld(object));
    this.painted = new PaintedFx(this, this.world, (object) => this.inWorld(object));
    if (prologue) {
      this.legend = new LegendFx(this, this.world, this.hero, this.runData.classId, (object) => this.inWorld(object));
      this.vfx.legendSkills = this.legend.skills;
      this.painted.legendSkills = this.legend.skills;
    }

    this.hud = new RunHud(this, (object) => this.cameras.main.ignore(object), {
      pick: (index) => this.pick(index),
      cast: (slot) => this.castSlot(slot),
      toggleAuto: () => this.toggleAuto(),
      drink: () => this.drink(),
      autoCast: () => this.world.autoCast,
      pause: () => this.setPaused(true),
      resume: () => this.setPaused(false),
      retry: () => this.retry(),
      next: () => this.nextStage(),
      // Back to the hub village, just inside the north gate (the Hub scene falls back to the menus if no character is set).
      // A zone stage goes back to its zone map, with the stage to try next glowing.
      home: () => this.quit(),
      toggleSound: () => sfx.setMuted(!sfx.isMuted()),
      soundOn: () => !sfx.isMuted(),
    }, this.world.stage);

    if (this.world.objective) {
      this.objectiveFx = new ObjectiveFx(this, this.world.objective, (object) => this.inWorld(object), (object) => {
        this.cameras.main.ignore(object);
        return object;
      }, this.world.stage.map.look.ground === 'forestFloor' ? 'mushroom' : 'meadow');
    }
    this.tips = new RunTips(this, (object) => this.inHud(object), () => kitScale(Math.min(this.scale.width, this.scale.height)), settings.tips);
    const mapLook = stage.map.look;
    if (mapLook.dim > 0 || mapLook.motes > 0) this.ambience = new ForestAmbience(this, mapLook, (object) => this.cameras.main.ignore(object));
    if (mapLook.ground === 'meadow') this.clouds = CloudShadows.create(this, (object) => this.inWorld(object), DEPTH.light - 1);
    this.redZoneFx = stage.swarms.some((s) => s.red) ? new RedZoneFx(this, (object) => this.inHud(object)) : null;
    this.admin = adminAllowed() ? this.makeAdmin() : null;
    this.setupInput();
    this.applySize();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applySize, this);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.onHidden, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.applySize, this);
      this.game.events.off(Phaser.Core.Events.HIDDEN, this.onHidden, this);
      this.admin?.destroy();
      this.admin = null;
      this.ambience = null;
      this.clouds?.destroy();
      this.clouds = null;
      this.redZoneFx?.destroy();
      this.redZoneFx = null;
      this.legend?.destroy();
      this.legend = null;
    });

    this.hud.showBanner(this.startBanner(stage));
    this.hud.showCharLevel = prologue;
    if (prologue) this.hud.showBanner(t('story.prologue.legend',{ class: t(`class.${legendClass(this.runData.classId)}.name`) }), COLOR.accent, true);
    // The move tip says the same thing more simply on a first run.
    if (!this.tips.active) this.hud.showBanner(t('hud.controls'), COLOR.muted, true);
    sfx.unlock();
    duckMusic(false);
    playMusic('field');
  }

  update(_time: number, delta: number): void {
    const world = this.world;
    const seconds = Math.min(delta, 100) / 1000;
    this.readInput();
    const running = !this.paused && !this.admin?.isOpen && world.phase === 'playing';
    // Hit-stop: the world skips its steps for a moment (the screen keeps drawing).
    const frozen = running && this.hitStop > 0;
    if (frozen) this.hitStop -= seconds;
    if (running && !frozen) {
      this.comboLeft -= seconds * this.speed;
      if (this.comboLeft <= 0) this.combo = 0;
      this.accumulator += seconds * this.speed;
      let steps = 0;
      while (this.accumulator >= DT && steps < 4 * this.speed && world.phase === 'playing') {
        world.step();
        this.accumulator -= DT;
        steps++;
      }
      this.accumulator = Math.min(this.accumulator, DT);
      this.clock += seconds * this.speed;
    }
    const alpha = running ? this.accumulator / DT : 1;
    this.handleEvents(world.drainEvents());
    // The prologue's story lines float up as the fight goes (docs/08 scene 1); the game does not stop for them.
    if (this.legend && world.phase === 'playing') {
      const line = PROLOGUE_LINES[this.storyLine];
      if (line && world.time >= line.at) {
        this.storyLine++;
        this.hud.showBanner(t(line.key), COLOR.text, true);
      }
    }
    this.syncPhase();
    this.draw(alpha, running && !frozen ? seconds * this.speed : 0);
    this.hud.update(world);
    this.hud.setCombo(this.combo, Math.max(0, this.comboLeft) / COMBO_WINDOW, seconds);
    this.redZoneFx?.update(seconds, this.clock);
    // Tips keep their own time while the cards are up (the world is stopped then), but not while paused.
    this.updateTips(this.paused || this.admin?.isOpen ? 0 : seconds);
  }

  private updateTips(seconds: number): void {
    const world = this.world;
    const p = world.player;
    if (world.phase === 'won' || world.phase === 'lost') {
      this.tips.hide();
      return;
    }
    this.tips.update(seconds, {
      playing: world.phase === 'playing' && !this.paused,
      choosing: world.phase === 'choosing',
      moving: p.moving,
      level: p.level,
      gemsOnField: world.pickups.reduce((n, g) => n + (g.alive && g.kind === 'gem' ? 1 : 0), 0),
      chestOnField: world.props.some((prop) => prop.alive && prop.type === 'chest'),
      hpShare: p.maxHp > 0 ? p.hp / p.maxHp : 1,
      potions: p.potions,
    });
  }

  // ---------------------------------------------------------------- setup

  private inWorld<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.worldLayer.add(object);
    return object;
  }

  /** Screen-space objects (drawn by the HUD camera only, like RunHud's). */
  private inHud<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.cameras.main.ignore(object);
    return object;
  }

  private applySize(): void {
    const { width, height } = this.scale;
    this.zoom = this.forcedZoom || Math.min(height / VIEW_HEIGHT, width / VIEW_MIN_WIDTH);
    this.cameras.main.setSize(width, height).setZoom(this.zoom);
    this.hudCam.setSize(width, height);
    this.world.spawnRadius = Math.hypot(width, height) / 2 / this.zoom + 60;
    // Magic Bolt's max form bounces off the edges of what the player sees.
    this.world.viewHalfW = width / 2 / this.zoom;
    this.world.viewHalfH = height / 2 / this.zoom;
    this.ground.setSize(Math.ceil(width / this.zoom) + 256, Math.ceil(height / this.zoom) + 256);
    this.joy.radius = Math.max(44, Math.min(72, Math.min(width, height) * 0.1));
    for (const n of this.numbers) n.text.setResolution(this.numberResolution());
    this.hud.layout(width, height);
    this.objectiveFx?.layout(this.hud.objectiveSpace());
    this.tips?.relayout();
    this.ambience?.layout(width, height);
    this.redZoneFx?.layout(width, height);
  }

  private setupInput(): void {
    const keyboard = this.input.keyboard;
    if (keyboard) {
      const K = Phaser.Input.Keyboard.KeyCodes;
      this.keys = keyboard.addKeys(
        { up: K.UP, down: K.DOWN, left: K.LEFT, right: K.RIGHT, w: K.W, a: K.A, s: K.S, d: K.D },
        false,
      ) as typeof this.keys;
      keyboard.on('keydown-ESC', () => this.togglePause());
      keyboard.on('keydown-P', () => this.togglePause());
      keyboard.on('keydown-M', () => sfx.setMuted(!sfx.isMuted()));
      // 1–5: pick a level-up card while choosing, otherwise use that skill slot (manual mode).
      // Held keys auto-repeat; a repeat never picks a card (review X5a #6).
      ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].forEach((key, index) =>
        keyboard.on(`keydown-${key}`, (event: KeyboardEvent) => {
          if (event.repeat && this.world.phase === 'choosing') return;
          this.numberKey(index);
        }),
      );
      keyboard.on('keydown-T', () => this.toggleAuto());
      keyboard.on('keydown-Q', () => this.drink());
      // Any fresh key press lands spinning level-up cards at once.
      keyboard.on('keydown', (event: KeyboardEvent) => {
        if (!event.repeat && this.world.phase === 'choosing') this.hud.skipSpin();
      });
      if (this.admin) keyboard.on('keydown-F2', () => this.admin?.toggle());
      keyboard.on('keydown-ENTER', () => {
        if (this.world.phase === 'won' || this.world.phase === 'lost') this.retry();
      });
    }
    this.input.addPointer(1);
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      sfx.unlock();
      if (over.length > 0 || this.paused || this.admin?.isOpen || this.world.phase !== 'playing' || this.joy.id !== -1) return;
      this.joy = { ...this.joy, id: pointer.id, ox: pointer.x, oy: pointer.y, x: pointer.x, y: pointer.y };
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.id !== this.joy.id) return;
      this.joy.x = pointer.x;
      this.joy.y = pointer.y;
    });
    const release = (pointer: Phaser.Input.Pointer) => {
      if (pointer.id === this.joy.id) this.joy.id = -1;
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
  }

  private readInput(): void {
    let x = 0;
    let y = 0;
    const k = this.keys;
    if (k) {
      if (k.left.isDown || k.a.isDown) x -= 1;
      if (k.right.isDown || k.d.isDown) x += 1;
      if (k.up.isDown || k.w.isDown) y -= 1;
      if (k.down.isDown || k.s.isDown) y += 1;
    }
    const joy = this.joy;
    if (x !== 0 || y !== 0) {
      const length = Math.hypot(x, y);
      x /= length;
      y /= length;
    } else if (joy.id !== -1) {
      let dx = joy.x - joy.ox;
      let dy = joy.y - joy.oy;
      let length = Math.hypot(dx, dy);
      if (length > joy.radius) {
        // A floating stick: the base follows the finger so you never run out of room.
        joy.ox += (dx / length) * (length - joy.radius);
        joy.oy += (dy / length) * (length - joy.radius);
        dx = joy.x - joy.ox;
        dy = joy.y - joy.oy;
        length = joy.radius;
      }
      if (length > 6) {
        const strength = Math.min(1, length / (joy.radius * 0.7));
        x = (dx / length) * strength;
        y = (dy / length) * strength;
      }
    }
    this.world.input.x = x;
    this.world.input.y = y;
    const active = joy.id !== -1 && this.world.phase === 'playing' && !this.paused;
    this.hud.drawJoystick(active, joy.ox, joy.oy, joy.x, joy.y, joy.radius);
  }

  // ---------------------------------------------------------------- phases and actions

  private pick(index: number): void {
    if (this.world.phase !== 'choosing') return;
    // While the cards spin (or just after they stop), a tap or key only reveals them: no blind picks.
    if (!this.hud.choiceReady()) {
      this.hud.skipSpin();
      return;
    }
    sfx.play('select');
    const choice = this.world.choices[index];
    this.world.choose(index);
    if (choice?.kind === 'skill' && choice.level >= MAX_SKILL_LEVEL) this.showMaxForm(choice.id);
    // Several level-ups can queue up; show the next set straight away.
    if (this.world.phase === 'choosing') this.hud.showChoices(this.world, this.spinCards);
  }

  /** Max form: a pillar of light, a fanfare and a banner, so reaching the top level feels like an event. */
  private showMaxForm(id: SkillId): void {
    this.vfx.maxForm(id);
    this.painted.maxForm();
    sfx.play('maxForm');
    this.hud.showBanner(t('banner.maxForm', { skill: t(skillNameKey(id)) }), COLOR.accent);
  }

  /**
   * Another run with the same character. Reads the saved character again, so a level gained in the run
   * that just ended counts, and keeps the chosen looks (review X5a #4 and #15).
   */
  private retry(): void {
    if (this.runData.prologue) {
      this.scene.restart({ classId: this.runData.classId, prologue: true });
      return;
    }
    const saved = activeCharacter();
    const level = saved && saved.classId === this.runData.classId ? charLevel(saved) : this.runData.charLevel;
    this.scene.restart({ ...this.runData, charLevel: level, look: this.heroLook });
  }

  /** The next stage of the zone, straight from the result screen (the hero level is read again, like retry). */
  private nextStage(): void {
    const next = this.zoneStage ? nextZoneStage(this.zoneStage) : null;
    if (!next) {
      this.leave();
      return;
    }
    const saved = activeCharacter();
    const level = saved && saved.classId === this.runData.classId ? charLevel(saved) : this.runData.charLevel;
    this.scene.restart({ ...this.runData, mapId: next.def.id, zoneStageId: next.id, charLevel: level, look: this.heroLook });
  }

  /**
   * The pause menu's "Main menu" (and the result screen's way out). Leaving mid-run counts as a loss: the EXP, coins
   * and drops so far are kept like any defeat (docs/02 "แพ้ก็ได้ EXP ครบ"), and potions drunk stay drunk.
   */
  private quit(): void {
    const phase = this.world.phase;
    if ((phase === 'playing' || phase === 'choosing') && !this.quitSaved && !this.runData.prologue) {
      this.quitSaved = true;
      recordRun({ ...this.world.summary(), won: false });
    }
    this.leave();
  }

  /**
   * Leaves the run: a zone stage goes back to its zone map (the stage to try next glows: the one after a win, else
   * the same one); anything else back to the village gate.
   */
  private leave(): void {
    if (this.runData.prologue) {
      this.scene.start('Title');
      return;
    }
    const zs = this.zoneStage;
    // A new character's first run (or the retries and next stages after it) lands in the village itself, which it has not seen yet.
    if (!zs || this.runData.firstRun) {
      this.scene.start('Hub', { arrival: 'gate' });
      return;
    }
    const next = this.world.phase === 'won' ? nextZoneStage(zs) : null;
    this.scene.start('Hub', { arrival: 'gate', openZone: zs.zone, focusStage: (next ?? zs).id });
  }

  /** The big banner when a run starts: a stage's name and what to do. */
  private startBanner(stage: World['stage']): string {
    if (this.runData.prologue) return t('story.prologue.banner');
    const name = t(stageTitleKey(stage));
    // A zone stage: its number, name and what to do (the theme's name, e.g. "Escort the wagon").
    if (this.zoneStage) return `${this.zoneStage.index}. ${name} · ${t(`theme.${this.zoneStage.theme}`)}`;
    return t('banner.startMap', { stage: name, boss: t(monsterNameKey(stage.boss)) });
  }

  /** What the wagon or farm is called in banners and on the HUD (the forest's farm is a mushroom ring). */
  private targetName(): string {
    if (this.world.objective?.def.kind === 'escort') return t('hud.wagon');
    return t(this.world.stage.map.look.ground === 'forestFloor' ? 'hud.ring' : 'hud.farm');
  }

  /** A stage objective's news: a bandit grabbed a crate, a crate was stolen or saved, the wagon got through, the wagon or farm is hurt. */
  private objectiveEvent(what: 'grab' | 'stolen' | 'saved' | 'failed' | 'done' | 'half' | 'low'): void {
    switch (what) {
      case 'half':
        this.hud.showBanner(t('banner.obj.half', { name: this.targetName() }), COLOR.danger, true);
        sfx.play('alarm');
        break;
      case 'low':
        this.hud.showBanner(t('banner.obj.low', { name: this.targetName() }), COLOR.danger);
        this.cameras.main.flash(260, 255, 70, 70);
        sfx.play('alarm');
        break;
      case 'grab':
        this.hud.showBanner(t('banner.obj.grab'), COLOR.danger, true);
        sfx.play('alarm');
        break;
      case 'stolen':
        this.hud.showBanner(t('banner.obj.stolen'), COLOR.danger);
        sfx.play('denied');
        break;
      case 'saved':
        this.hud.showBanner(t('banner.obj.saved'), COLOR.accent, true);
        sfx.play('heal');
        break;
      case 'done':
        this.hud.showBanner(this.world.objective?.def.kind === 'defend' ? t('banner.obj.defendDone', { name: this.targetName() }) : t('banner.obj.wagonDone'));
        sfx.play('chest');
        break;
      case 'failed':
        break;
    }
  }

  /**
   * A zone stage's end: saves a win to the character's map progress (src/zoneProgress.ts) and tells the result screen
   * about the stars, why a defeat happened and whether a next stage waits. Null on plain map runs.
   */
  private zoneResult(summary: ReturnType<World['summary']>): ResultExtra | null {
    const zs = this.zoneStage;
    if (!zs) return null;
    const result: StageResult = { won: summary.won, time: summary.time, hpRatio: summary.hpRatio, objectiveRatio: summary.objectiveRatio };
    const session = activeSession();
    if (session) recordStage(session.account, session.id, zs.id, result);
    const kind = this.world.objective?.def.kind;
    return {
      stars: summary.won ? Math.max(1, starsFor(result)) : null,
      failText: summary.failedBy === 'objective' && kind ? t(`result.fail.${kind}`) : null,
      canNext: summary.won && nextZoneStage(zs) !== null,
      nameKey: zs.nameKey,
    };
  }

  private drawObjective(cx: number, cy: number, hx: number, hy: number, alpha: number, dt: number): void {
    const fx = this.objectiveFx;
    if (!fx) return;
    const { width, height } = this.scale;
    const zoom = this.zoom;
    const toScreen = (x: number, y: number) => ({ x: (x - cx) * zoom + width / 2, y: (y - cy) * zoom + height / 2 });
    fx.update({ clock: this.clock, alpha, running: dt > 0, width, height, toScreen, hero: toScreen(hx, hy - 16) });
  }

  /** Admin panel for the testing phase (src/ui/adminPanel.ts). */
  private makeAdmin(): AdminPanel {
    return new AdminPanel({
      world: () => this.world,
      levelUpWithCards: () => {
        this.admin?.close();
        // Opened from the pause menu: leave the pause, so the run carries on after the cards (review X5a #5).
        if (this.paused) {
          this.paused = false;
          this.hud.clearOverlay();
        }
        this.world.adminLevelUpWithCards();
      },
      skillMaxed: (id) => this.showMaxForm(id),
      speed: () => this.speed,
      setSpeed: (speed) => {
        this.speed = speed;
      },
      saveCharLevel: (level) => adminSaveCharLevel(level),
      currentMap: () => this.world.stage.id,
      setMap: (mapId) => this.scene.restart({ ...this.runData, mapId, zoneStageId: '', look: this.heroLook }),
      openChanged: () => {
        this.joy.id = -1;
        sfx.play('select');
      },
    });
  }

  private numberKey(index: number): void {
    if (this.world.phase === 'choosing') {
      if (index < this.world.choices.length) this.pick(index);
    } else {
      this.castSlot(index);
    }
  }

  /** Manual mode: fire the skill in slot 0–4 if it is ready. In auto mode the skills fire themselves. */
  private castSlot(slot: number): void {
    if (this.paused || this.world.phase !== 'playing' || this.world.autoCast) return;
    this.world.requestCast(slot);
  }

  /** Q or the potion slot: drink a potion if there is one and it is ready. */
  private drink(): void {
    if (this.paused || this.admin?.isOpen || this.world.phase !== 'playing') return;
    if (!this.world.usePotion()) sfx.play('denied');
  }

  /** Switches between automatic and manual skills; remembered for the next run. */
  private toggleAuto(): void {
    if (this.paused || this.world.phase !== 'playing') return;
    this.world.autoCast = !this.world.autoCast;
    saveSettings({ autoCast: this.world.autoCast });
    this.hud.showBanner(t(this.world.autoCast ? 'skillbar.autoOn' : 'skillbar.manualOn'), COLOR.text, true);
  }

  private togglePause(): void {
    if (this.admin?.isOpen) {
      this.admin.close();
      return;
    }
    if (this.world.phase === 'playing') this.setPaused(!this.paused);
  }

  private setPaused(paused: boolean): void {
    if (this.world.phase !== 'playing') return;
    this.paused = paused;
    this.joy.id = -1;
    if (paused) this.hud.showPause(this.world);
    else this.hud.clearOverlay();
    duckMusic(paused);
    sfx.play('select');
  }

  private onHidden(): void {
    if (this.world.phase === 'playing' && !this.paused) this.setPaused(true);
  }

  private syncPhase(): void {
    const phase = this.world.phase;
    if (phase === this.shownPhase) return;
    const before = this.shownPhase;
    this.shownPhase = phase;
    this.joy.id = -1;
    if (phase === 'choosing') {
      sfx.play('levelUp');
      duckMusic(true);
      this.hud.showChoices(this.world, this.spinCards);
    } else if (phase === 'playing') {
      duckMusic(this.paused);
      this.hud.clearOverlay();
      // Back from picking a card: the level-up ring plays now that the run moves again.
      if (before === 'choosing') this.painted.levelUp();
    } else if (this.runData.prologue) {
      // The prologue keeps no score: the dragon wakes (or the hero falls), then back to the menus.
      stopMusic(1200);
      const won = phase === 'won';
      sfx.play(won ? 'victory' : 'defeat');
      this.hud.showBanner(t(won ? 'story.prologue.end' : 'story.prologue.fell'), won ? COLOR.accent : COLOR.danger);
      if (won) {
        this.shake(900, 0.006);
        this.time.delayedCall(2200, () => this.hud.showBanner(t('story.prologue.soon'), COLOR.text, true));
      }
      this.time.delayedCall(won ? 6000 : DEATH_RESULTS_DELAY_MS + 2500, () => {
        if (this.scene.isActive()) this.leave();
      });
    } else {
      const summary = this.world.summary();
      const before = activeCharacter();
      const levelBefore = before ? charLevel(before) : 0;
      const { save, newBest, loot } = recordRun(summary);
      stopMusic(1200);
      sfx.play(summary.won ? 'victory' : 'defeat');
      const show = () => this.hud.showResults(summary, save, newBest, this.charGain(summary, levelBefore), loot, this.zoneResult(summary));
      // A lost run lets the hero's fall play first.
      if (summary.won) show();
      else this.time.delayedCall(DEATH_RESULTS_DELAY_MS, show);
    }
  }

  /** What the finished run did for the saved character (null when playing without one, e.g. a test URL). */
  private charGain(summary: ReturnType<World['summary']>, levelBefore: number): CharGain | null {
    const after = activeCharacter();
    if (!after || after.classId !== summary.classId) return null;
    const { level, into, need } = charLevelFromExp(after.exp);
    const unlocked = CLASSES[summary.classId].skills.filter((s) => s.unlock > levelBefore && s.unlock <= level).map((s) => s.id);
    return { exp: runCharExp(summary), won: summary.won, levelBefore, levelAfter: level, into, need, unlocked };
  }

  /** Kills extend the chain; passing a milestone gets a gold word and a sparkle round the hero. */
  private addKills(kills: number): void {
    const before = this.combo;
    this.combo += kills;
    this.comboLeft = COMBO_WINDOW;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.hud.bestCombo = this.bestCombo;
    const milestone = COMBO_MILESTONES.find((m) => before < m && this.combo >= m);
    if (milestone) {
      const p = this.world.player;
      this.spawnLabel(p.x, p.y - 70, t('hud.comboMilestone', { n: milestone }));
      this.vfx.comboBurst(milestone);
      sfx.play('crit');
    }
    // A whole crowd popping in one frame shakes the screen a touch.
    if (kills >= 12) this.shake(90, 0.0022);
  }

  /** Hit-stop for `seconds`, at most once every 0.3 s so a stream of elite kills doesn't stutter (`force` for the boss). */
  private freeze(seconds: number, force = false): void {
    if (!force && this.clock - this.lastHitStop < 0.3) return;
    this.lastHitStop = this.clock;
    this.hitStop = Math.max(this.hitStop, seconds);
  }

  private handleEvents(events: SimEvent[]): void {
    let numbers = 0;
    let critNumbers = 0;
    let kills = 0;
    for (const event of events) {
      this.slimeFx.onEvent(event, this.world.player.x);
      switch (event.type) {
        case 'damage':
          if (event.target === 'player') {
            this.spawnNumber(event.x, event.y, event.amount, true);
            sfx.play('hurt');
            // A heavy blow (an eighth of the hero's life or more) makes the world catch its breath.
            if (event.amount >= this.world.player.maxHp * 0.125) this.freeze(0.07);
          } else {
            // Criticals have their own allowance, so a lucky big hit is not hidden behind ordinary numbers.
            if (event.crit ? critNumbers++ < MAX_CRIT_NUMBERS_PER_FRAME : numbers++ < MAX_NUMBERS_PER_FRAME) this.spawnNumber(event.x, event.y, event.amount, false, event.crit);
            this.vfx.hit(event.x, event.y, event.crit ?? false);
            sfx.play(event.crit ? 'crit' : 'hit');
          }
          break;
        case 'kill':
          this.vfx.kill(event.x, event.y, event.scale, event.monster);
          sfx.play('pop');
          kills++;
          // An elite (or bigger) going down lands with a short hit-stop.
          if (event.scale >= MONSTER_SIZE * 1.5) this.freeze(event.scale >= 2.5 ? 0.12 : 0.05);
          break;
        case 'shake':
          this.shake(event.duration, event.strength);
          break;
        case 'cast': {
          const sound = SKILL_SOUND[event.skill];
          if (sound) sfx.play(sound);
          this.painted.cast(event.skill);
          // Swing or cast pose, at most every ATTACK_GAP s so many quick skills don't freeze the run cycle.
          const kind = SKILLS[event.skill].kind;
          const pose = ATTACK_POSE.has(kind) ? 'attack' : CAST_POSE.has(kind) ? 'cast' : null;
          if (pose && this.clock >= this.attackReadyAt) {
            const { frames, fps } = sheetInfo(this.runData.classId, pose);
            this.attackPose = pose;
            this.attackUntil = this.clock + Math.max(1, frames - POSE_START_FRAME) / fps;
            this.attackReadyAt = this.clock + ATTACK_GAP;
            this.attackStart = true;
          }
          break;
        }
        case 'impact':
          sfx.play(event.big ? 'slam' : 'boom');
          break;
        case 'bossSpawn': {
          const bossId = this.world.boss?.enemy.def.id ?? this.world.stage.boss;
          const { width, height } = this.scale;
          playBossIntro(this, (object) => this.inHud(object), kitScale(Math.min(width, height)), {
            label: t('bossIntro.label'),
            name: t(monsterNameKey(bossId)),
            portrait: MONSTER_LOOK[bossId].portrait ?? { key: MONSTER_LOOK[bossId].key, frame: 0 },
          });
          this.shake(600, 0.006);
          sfx.play('boss');
          playMusic('boss');
          break;
        }
        case 'swarm':
          this.hud.showBanner(t('banner.swarm'), COLOR.danger);
          sfx.play('alarm');
          break;
        case 'redZone':
          if (event.phase === 'warn') {
            this.redZoneFx?.warn(event.secs);
            // No seconds in the warning: a short line that changes from one Red Zone to the next.
            this.hud.showBanner(t(`banner.redZoneWarn${(this.redWarnings++ % 3) + 1}`), COLOR.danger);
            sfx.play('alarm');
          } else if (event.phase === 'start') {
            this.redZoneFx?.start();
            this.hud.showBanner(t('banner.redZone'), COLOR.danger, true);
            this.shake(300, 0.004);
            sfx.play('alarm');
          } else {
            this.redZoneFx?.end();
            this.hud.showBanner(t('banner.redZoneEnd'), COLOR.accent, true);
          }
          break;
        case 'monsterArrive':
          this.hud.showBanner(t('banner.newMonster', { name: t(monsterNameKey(event.monster)) }));
          break;
        case 'bossDown':
          this.freeze(0.2, true);
          this.hud.showBanner(t('banner.bossDownNamed', { name: t(monsterNameKey(this.world.stage.boss)) }));
          sfx.play('slam');
          this.dropBossChest();
          break;
        case 'bossAngry':
          this.hud.showBanner(t('banner.bossAngry', { name: t(monsterNameKey(this.world.stage.boss)) }), COLOR.danger, true);
          sfx.play('alarm');
          break;
        case 'pickup':
          if (event.kind === 'gem') sfx.play('gem');
          else if (event.kind === 'heart' || event.kind === 'bread') sfx.play('heal');
          else sfx.play('item');
          if (event.kind === 'heart' || event.kind === 'bread') {
            const p = this.world.player;
            const key = event.kind === 'heart' ? 'item.leaf.got' : itemGotKey('bread');
            this.spawnLabel(p.x, p.y - 62, t(key, { pct: healPct(event.kind) }), true);
          } else if (event.kind !== 'gem') {
            const p = this.world.player;
            this.spawnLabel(p.x, p.y - 62, t(itemGotKey(event.kind)));
          }
          break;
        case 'chestSpawn':
          this.hud.showBanner(t('banner.chest'), COLOR.accent, true);
          sfx.play('chestSpawn');
          break;
        case 'chestOpen':
          this.vfx.chestOpen(event.x, event.y, event.kind === 'gold');
          this.showOpenChest(event.x, event.y, event.kind);
          sfx.play('chest');
          break;
        case 'crateBreak':
          this.vfx.crateBreak(event.x, event.y, event.kind === 'barrel');
          sfx.play('crate');
          break;
        case 'bomb':
          this.vfx.bomb(event.x, event.y, event.radius);
          this.cameras.main.flash(220, 255, 244, 214);
          break;
        case 'potion':
          this.vfx.potion();
          sfx.play('potion');
          break;
        case 'objective':
          this.objectiveEvent(event.what);
          break;
        case 'stageClear':
          this.hud.showBanner(t('banner.stageClear'));
          sfx.play('slam');
          break;
      }
    }
    if (kills > 0) this.addKills(kills);
  }

  // ---------------------------------------------------------------- drawing

  private draw(alpha: number, dt: number): void {
    const world = this.world;
    const p = world.player;
    const hx = lerp(p.prevX, p.x, alpha);
    const hy = lerp(p.prevY, p.y, alpha);
    const cam = this.cameras.main;
    // The camera follows the hero but stops before it would show past the forest round the map.
    const view = world.map.view;
    const cx = clampView(hx, view - this.scale.width / 2 / this.zoom);
    const cy = clampView(hy - 24, view - this.scale.height / 2 / this.zoom);
    cam.centerOn(cx, cy);

    const viewW = this.ground.width;
    const viewH = this.ground.height;
    const gx = Math.floor(cx);
    const gy = Math.floor(cy);
    this.ground.setPosition(gx, gy);
    this.ground.tilePositionX = gx - viewW / 2;
    this.ground.tilePositionY = gy - viewH / 2;

    this.drawHero(hx, hy);
    this.drawHeroGhost(this.drawDecor(cx, cy, hx, hy));
    this.drawEnemies(alpha, hx);
    this.drawShots(alpha);
    this.drawPickups(alpha);
    this.drawProps();
    this.drawChestPointers(cx, cy, hx, hy);
    this.drawObjective(cx, cy, hx, hy, alpha, dt);
    this.drawGroundFx();
    this.slimeFx.draw(alpha, dt, this.clock);
    this.frostFx.draw({ alpha, dt, clock: this.clock, hx, hy, face: this.hero.flipX ? -1 : 1 });
    this.drawTopFx();
    this.ambience?.update(this.clock, dt, cx, cy, this.zoom);
    this.clouds?.update(dt, cx, cy, this.scale.width / 2 / this.zoom, this.scale.height / 2 / this.zoom);
    for (const sail of this.sails) sail.setRotation(this.clock * 0.7);
    this.painted.draw({ dt, clock: this.clock, hx, hy, face: this.hero.flipX ? -1 : 1 });
    this.legend?.draw({ dt, clock: this.clock, hx, hy, view: cam.worldView });
    this.vfx.update({ alpha, dt, clock: this.clock, hx, hy });
    this.drawHeroBar(hx, hy);
    this.updateNumbers(dt);
  }

  private drawHero(hx: number, hy: number): void {
    const p = this.world.player;
    const look = this.heroLook;
    // The sheets carry the breathing and the run bob, so the sprite only switches animation and flips.
    // A hit shows the hurt pose for a moment, a skill the attack or cast pose, otherwise run or idle; a lost run
    // plays the fall once and stays down.
    const playing = this.world.phase === 'playing';
    const dead = this.world.phase === 'lost';
    const hurt = playing && p.invulnerable > HURT_POSE_FROM;
    const attacking = playing && this.clock < this.attackUntil;
    const pose = this.attackPose === 'cast' ? look.cast : look.attack;
    const anim = dead ? look.death : hurt ? look.hurt : attacking ? pose : p.moving && playing ? look.run : look.idle;
    if (anim === pose && this.attackStart) {
      this.hero.play({ key: anim, startFrame: POSE_START_FRAME });
      this.attackStart = false;
    } else if (this.hero.anims.currentAnim?.key !== anim) this.hero.play(anim);
    if (anim === look.run) {
      // The same speed the sim moves the hero at (world.ts), so the steps match the ground.
      const push = Math.min(1, Math.hypot(this.world.input.x, this.world.input.y));
      const speed = p.speed * push * (p.buffTime > 0 ? 1 + p.buffSpeed : 1) * (p.slowTime > 0 ? 1 - p.slow : 1);
      this.hero.anims.timeScale = walkTimeScale(this.runData.classId, speed);
    } else this.hero.anims.timeScale = 1;
    if ((playing && !this.paused) || dead) this.hero.anims.resume();
    else this.hero.anims.pause();
    if (p.faceX < -0.1) this.hero.setFlipX(true);
    else if (p.faceX > 0.1) this.hero.setFlipX(false);
    this.hero.setPosition(hx, hy + 6).setDepth(hy);
    const justHit = !dead && p.invulnerable > 0.38;
    if (justHit) this.hero.setTint(0xff6b6b).setTintMode(Phaser.TintModes.FILL);
    else if (p.slowTime > 0) this.hero.setTint(0xb48cff).setTintMode(Phaser.TintModes.MULTIPLY);
    else if (look.tint !== null) this.hero.setTint(look.tint).setTintMode(Phaser.TintModes.MULTIPLY);
    else this.hero.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    const blink = !dead && p.invulnerable > 0 && Math.sin(this.clock * 50) > 0 ? 0.45 : 1;
    this.hero.setAlpha(blink);
    this.heroShadow.setPosition(hx, hy + 5);
  }

  private drawEnemies(alpha: number, heroX: number): void {
    const enemies = this.world.enemies;
    const boss = this.world.boss;
    // A big horde: the monsters outside the screen (plus a margin for their size and the camera's next step) are not drawn or updated at all.
    const view = this.cameras.main.worldView;
    const left = view.x - HORDE_CULL_MARGIN;
    const right = view.right + HORDE_CULL_MARGIN;
    const top = view.y - HORDE_CULL_MARGIN;
    const bottom = view.bottom + HORDE_CULL_MARGIN;
    const culling = view.width > 0 && enemies.length > 60;
    // The sim time this frame shows (positions are drawn between the last two ticks), for the slimes' hops.
    const simTime = this.world.time - (1 - alpha) * DT;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      let sprite = this.enemySprites[i];
      let shadow = this.enemyShadows[i];
      const look = MONSTER_LOOK[e.def.id];
      if (!sprite) {
        shadow = this.inWorld(this.add.image(0, 0, TEX.shadow)).setDepth(DEPTH.shadow);
        sprite = this.inWorld(this.add.image(0, 0, look.key, 0));
        this.enemySprites[i] = sprite;
        this.enemyShadows[i] = shadow;
      }
      if (culling && (e.x < left || e.x > right || e.y < top || e.y > bottom)) {
        sprite.setVisible(false);
        shadow.setVisible(false);
        continue;
      }
      // The Mushroom Queen swaps to her casting sheet mid-spell; the sheets carry the hop, and each monster runs out of step.
      const brain = boss !== null && boss.enemy === e ? boss : null;
      // The Wolf Alpha dashes on his running sheet; only his crouch and howl use the cast sheet.
      const alphaPose = brain?.alpha ? alphaPoseOf(brain.alpha) : null;
      const casting = brain !== null && brain.state === 'cast' && look.cast !== undefined && alphaPose !== 'run';
      let key: string = casting && look.cast ? look.cast : look.key;
      let frame = Math.floor(this.clock * look.fps + e.id * 0.37) % look.frames;
      const x = lerp(e.prevX, e.x, alpha);
      const y = lerp(e.prevY, e.y, alpha);
      const wobble = Math.sin(this.clock * 7 + e.id * 1.7) * 0.035;
      let sx = e.scale * (1 + wobble);
      let sy = e.scale * (1 - wobble);
      const archer = e.def.ai?.kind === 'archer';
      if (look.attack) {
        // The prologue guards have their own idle, walk and attack sheets (Codex N54), drawn at their own size.
        const lair = lairPose(e, look, this.clock);
        key = lair.key;
        frame = lair.frame;
        sx = e.scale * (look.scale ?? 1);
        sy = sx;
      } else if (archer) {
        // The archer stands with its bow raised (frame 1) while it aims and just after the shot.
        frame = e.act === 1 || e.act === 2 ? 1 : 0;
      } else if (e.act === 1) {
        // A wolf crouching to lunge, and stretched out mid-leap.
        sx *= 1.12;
        sy *= 0.8;
      } else if (e.act === 2) {
        sx *= 1.18;
        sy *= 0.92;
      }
      // The Chief's attack sheet: raised club while he winds up, club down once it has landed.
      if (casting && brain?.chief) frame = brain.chief.fired ? 1 : 0;
      // A stage boss winding up crouches and widens; once the move lands it rocks forward.
      if (brain?.mini && brain.state === 'cast') {
        const pulse = Math.sin(this.clock * (brain.mini.fired ? 10 : 22)) * 0.03;
        sx *= (brain.mini.fired ? 1.1 : 1.16) + pulse;
        sy *= (brain.mini.fired ? 0.94 : 0.8) - pulse;
      }
      if (casting && alphaPose) frame = alphaPose === 'howl' ? 1 : 0;
      if (brain) {
        if (casting) {
          const pulse = Math.sin(this.clock * (brain.angry ? 22 : 16)) * 0.04;
          sx *= 1.04 + pulse;
          sy *= 1.04 - pulse;
        } else if (brain.state === 'spit') {
          // King Slime swelling before his goo barrage.
          const pulse = Math.sin(this.clock * 24) * 0.05;
          sx *= 1.12 + pulse;
          sy *= 1.1 - pulse;
        } else if (brain.state === 'windup' || brain.state === 'jump') {
          if (look.jump) {
            // Crouch frame while winding up, stretched frame in the air.
            key = look.jump;
            frame = brain.state === 'windup' ? 0 : 1;
            sx = sy = e.scale;
          } else if (brain.state === 'windup') {
            sx *= 1.15;
            sy *= 0.78;
          } else {
            sx *= 0.9;
            sy *= 1.12;
          }
        }
      }
      // Slimes hop, squash and stretch, and show their attack's tell (src/render/slimeMotion.ts).
      const pose = slimePose(this.textures, e, brain, look, simTime, this.clock);
      if (pose) {
        key = pose.key;
        frame = pose.frame;
        sx = e.scale * pose.sx;
        sy = e.scale * pose.sy;
      }
      // Bats fly: drawn above their foot point, bobbing; the shadow stays on the ground.
      const hover = look.hover ? look.hover * (1 + 0.18 * Math.sin(this.clock * 6 + e.id)) : 0;
      if (sprite.texture.key !== key) sprite.setTexture(key, frame);
      else if (sprite.frame.name !== String(frame)) sprite.setFrame(frame);
      if (sprite.originY !== look.originY) sprite.setOrigin(0.5, look.originY);
      sprite
        .setVisible(true)
        .setPosition(x + (pose ? pose.jitter : 0), y + e.radius * 0.7 - e.z - hover - (pose ? pose.lift : 0))
        .setDepth(y)
        .setScale(sx, sy)
        .setFlipX(heroX < x);
      // The tint is only touched when it changes (a horde of hundreds that mostly wear none).
      // The prologue guards brighten instead of going solid white: the legend hits them nonstop, and a big guard
      // flashing white every few frames read as a white blob in the 2026-12-06 browser check.
      const hit = e.flash > 0 || pose?.flash ? (look.attack ? 5 : 1) : 0;
      const tint = hit || (e.slow > 0 ? 2 : e.elite ? 3 : brain?.angry ? 4 : 0);
      if (this.enemyTint[i] !== tint) {
        this.enemyTint[i] = tint;
        if (tint === 1) sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        else if (tint === 5) sprite.setTint(0x5a4a4a).setTintMode(Phaser.TintModes.ADD);
        else if (tint === 2) sprite.setTint(0xa8dcff).setTintMode(Phaser.TintModes.MULTIPLY);
        else if (tint === 3) sprite.setTint(ELITE_TINT).setTintMode(Phaser.TintModes.MULTIPLY);
        else if (tint === 4) sprite.setTint(0xff9a9a).setTintMode(Phaser.TintModes.MULTIPLY);
        else sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
      const shadowScale = ((e.radius * 2.2) / 24) * (1 - Math.min(0.5, e.z / 300) - (hover > 0 ? 0.15 : 0)) * (pose ? pose.shadow : 1);
      shadow.setVisible(this.shadowsOn).setPosition(x, y + e.radius * 0.6).setScale(shadowScale, shadowScale * 1.1);
    }
    for (let i = enemies.length; i < this.enemySprites.length; i++) {
      this.enemySprites[i].setVisible(false);
      this.enemyShadows[i].setVisible(false);
    }
  }

  private drawShots(alpha: number): void {
    const shots = this.world.projectiles;
    // The magic bolt uses Codex's painted violet comet (the star-tailed one at the top level), growing a little each level.
    const boltLevel = this.world.player.basic.level;
    const boltArt = boltLevel >= MAX_SKILL_LEVEL ? MAGE_FX.boltMax : MAGE_FX.bolt;
    const painted = this.textures.exists(boltArt.key);
    // Fireball and Ice Lance use their painted sheets too (N52b/N53), the head at the shot's point.
    const fireLevel = this.vfx.levelOf('fireball');
    const fireArt = fireLevel >= MAX_SKILL_LEVEL ? MAGE_FX.fireballMax : MAGE_FX.fireball;
    const lanceLevel = this.vfx.levelOf('iceLance');
    const lanceArt = lanceLevel >= MAX_SKILL_LEVEL ? MAGE_FX.iceLanceMax : MAGE_FX.iceLance;
    for (let i = 0; i < shots.length; i++) {
      const b = shots[i];
      const sprite = this.shotSprites[i] ?? (this.shotSprites[i] = this.inWorld(this.add.image(0, 0, TEX.bolt)));
      // The prologue's legend projectiles (src/render/prologueArt.ts) replace them all.
      const legend = this.legend?.shotArt(b.kind) ?? null;
      if (legend) {
        if (sprite.texture.key !== legend.key) sprite.setTexture(legend.key);
        sprite
          .setFrame((Math.floor(this.clock * 10) + i) % 4)
          .setOrigin(legend.originX, legend.originY)
          .setVisible(true)
          .setPosition(lerp(b.prevX, b.x, alpha), lerp(b.prevY, b.y, alpha) - LIFT)
          .setDepth(b.y + 20)
          .setRotation(Math.atan2(b.vy, b.vx))
          .setScale(legend.scale);
        continue;
      }
      const sheet = b.kind === 'bolt' && painted ? boltArt : b.kind === 'fireball' ? fireArt : b.kind === 'lance' ? lanceArt : null;
      const art = sheet !== null && this.textures.exists(sheet.key) ? sheet : null;
      const key = art ? art.key : b.kind === 'fireball' ? TEX.fireball : b.kind === 'wave' ? TEX.wave : TEX.bolt;
      if (sprite.texture.key !== key) sprite.setTexture(key);
      if (art) sprite.setFrame((Math.floor(this.clock * 14) + i * 3) % art.frames);
      sprite.setOrigin(art === fireArt ? 0.78 : art === lanceArt ? 0.74 : 0.5, art === fireArt ? 0.55 : 0.5);
      const x = lerp(b.prevX, b.x, alpha);
      const y = lerp(b.prevY, b.y, alpha);
      const angle = Math.atan2(b.vy, b.vx);
      const size = !art
        ? b.kind === 'wave' ? b.radius / 9 : this.vfx.shotScale(b.kind)
        : art === boltArt ? FX_ART_SCALE * (0.8 + 0.07 * boltLevel)
          : art === fireArt ? FX_ART_SCALE * (fireLevel >= MAX_SKILL_LEVEL ? 0.72 : 0.6 + 0.05 * fireLevel)
            : FX_ART_SCALE * (lanceLevel >= MAX_SKILL_LEVEL ? 0.62 : 0.66 + 0.05 * lanceLevel);
      sprite
        .setVisible(true)
        .setPosition(x, y - LIFT)
        .setDepth(y + 20)
        .setRotation(angle)
        .setScale(size);
    }
    for (let i = shots.length; i < this.shotSprites.length; i++) this.shotSprites[i].setVisible(false);
  }

  /**
   * EXP gems, healing leaves and items on the ground. Gems and leaves sit on a soft coloured halo so they read against the
   * grass (owner 2026-12-06: gems were too small and blended in), and gems twinkle now and then.
   */
  private drawPickups(alpha: number): void {
    const pickups = this.world.pickups;
    for (let i = 0; i < pickups.length; i++) {
      const g = pickups[i];
      const sprite = this.pickupSprites[i] ?? (this.pickupSprites[i] = this.inWorld(this.add.image(0, 0, TEX.gemSmall)));
      const glow = this.pickupGlows[i] ?? (this.pickupGlows[i] = this.inWorld(this.add.image(0, 0, VFX_TEX.glow)));
      const glint = this.pickupGlints[i] ?? (this.pickupGlints[i] = this.inWorld(this.add.image(0, 0, TEX.glint)));
      const gem = g.kind === 'gem';
      const leaf = g.kind === 'heart';
      const item = !gem && !leaf;
      const tier = gem ? gemTier(g) : 0;
      const key = g.kind === 'gem' ? (tier === 3 ? TEX.gemLegend : tier === 2 ? TEX.gemBig : tier === 1 ? TEX.gemMid : TEX.gemSmall) : g.kind === 'heart' ? TEX.healLeaf : itemTexture(g.kind);
      if (sprite.texture.key !== key) sprite.setTexture(key);
      // Items bob higher and slower than gems, so they stand out on the grass.
      const bob = g.pulled ? 0 : item ? Math.sin(this.clock * 3 + i) * 2.5 - 3 : Math.sin(this.clock * 4 + i) * 1.5;
      const x = lerp(g.prevX, g.x, alpha);
      const y = lerp(g.prevY, g.y, alpha) - 4 + bob;
      const look = gem ? PICKUP_LOOK.gem[tier] : leaf ? PICKUP_LOOK.leaf : null;
      const bread = g.kind === 'bread';
      sprite
        .setVisible(true)
        .setPosition(x, y)
        .setDepth(item ? DEPTH.item : DEPTH.pickup)
        .setScale(look ? look.scale : bread ? BREAD_SCALE : 1)
        .setRotation(leaf ? Math.sin(this.clock * 2.5 + i) * 0.18 : 0);
      if (!look) {
        glow.setVisible(false);
        glint.setVisible(false);
        continue;
      }
      // The halo sits on the ground under the bobbing pickup and breathes slowly.
      const breathe = Math.sin(this.clock * 3 + i * 0.7);
      glow
        .setVisible(true)
        .setPosition(x, lerp(g.prevY, g.y, alpha) - 3)
        .setDepth(DEPTH.pickup - 1)
        .setScale((look.halo * (1 + 0.08 * breathe)) / 64)
        .setTint(tier === 3 ? mixColor(0xff2d55, 0xffd35a, 0.5 + 0.5 * Math.sin(this.clock * 2.2 + i)) : look.color)
        .setAlpha(tier === 3 ? 0.7 + 0.15 * breathe : 0.5 + 0.12 * breathe);
      // A gem twinkles for a moment about once every 1.6 s, each at its own time (the legend gem twice as often).
      const phase = (this.clock / (tier === 3 ? 0.8 : 1.6) + i * 0.381) % 1;
      if (!gem || g.pulled || phase > 0.16) {
        glint.setVisible(false);
        continue;
      }
      const flash = Math.sin((Math.PI * phase) / 0.16);
      glint
        .setVisible(true)
        .setPosition(x - 2 * look.scale, y - 3 * look.scale)
        .setDepth(DEPTH.pickup + 1)
        .setScale(0.6 + 0.6 * flash)
        .setAlpha(flash);
    }
    for (let i = pickups.length; i < this.pickupSprites.length; i++) {
      this.pickupSprites[i].setVisible(false);
      this.pickupGlows[i]?.setVisible(false);
      this.pickupGlints[i]?.setVisible(false);
    }
  }


  /**
   * The map's fixed parts (src/sim/mapgen.ts): a dark forest floor outside the edge, an index of the
   * scenery by cell for drawDecor(), and the windmill sails, which turn on their own.
   */
  private buildScenery(): void {
    const map = this.world.map;
    const outer = map.view + 400;
    const look = this.world.stage.map.look;
    const rects = (inner: number): [number, number, number, number][] => [
      [-outer, -outer, outer * 2, outer - inner],
      [-outer, inner, outer * 2, outer - inner],
      [-outer, -inner, outer - inner, inner * 2],
      [inner, -inner, outer - inner, inner * 2],
    ];
    // Map 1: Codex's dark grass and forest floor tiles (art task N5), lined up with the world so they never slide.
    // Map 2 has its own darker floor (look.floor in src/data/maps.ts), drawn flat, and is not tiled.
    const tiled = look.ground === 'meadow' && makeGround(this, 'forestEdge') && makeGround(this, 'forest');
    if (tiled) {
      const band = (inner: number, key: string, depth: number) => {
        for (const [x, y, w, h] of rects(inner)) {
          const sprite = this.inWorld(this.add.tileSprite(x, y, w, h, key)).setOrigin(0, 0).setDepth(depth);
          sprite.tilePositionX = x;
          sprite.tilePositionY = y;
        }
      };
      band(map.walk + 8, GROUND.forestEdge, DEPTH.decal - 2);
      band(map.walk + 30, GROUND.forest, DEPTH.decal - 1);
    } else {
      const floor = this.inWorld(this.add.graphics()).setDepth(DEPTH.decal - 1);
      const band = (inner: number, color: number) => {
        floor.fillStyle(color, 1);
        for (const [x, y, w, h] of rects(inner)) floor.fillRect(x, y, w, h);
      };
      band(map.walk + 8, look.floor.edge);
      band(map.walk + 30, look.floor.deep);
    }

    const span = map.view + 200;
    this.decorOrigin = -span;
    this.decorCols = Math.ceil((span * 2) / DECOR_CELL);
    this.decorCells = Array.from({ length: this.decorCols * this.decorCols }, () => []);
    map.decor.forEach((d, i) => {
      const col = Math.floor((d.x - this.decorOrigin) / DECOR_CELL);
      const row = Math.floor((d.y - this.decorOrigin) / DECOR_CELL);
      if (col >= 0 && row >= 0 && col < this.decorCols && row < this.decorCols) this.decorCells[row * this.decorCols + col].push(i);
      if (d.kind === 'windmill') {
        this.sails.push(this.inWorld(this.add.image(d.x, d.y - WINDMILL_HUB, 'windmillSails')).setDepth(d.y + 1));
      }
    });
  }

  /**
   * Trees, rocks, bushes and landmarks near the camera, from a pool of sprites. Standing pieces sort by
   * their foot like everyone else; flat ones (pond, flowers, grass) lie under everything.
   */
  private drawDecor(cx: number, cy: number, hx: number, hy: number): boolean {
    const decor = this.world.map.decor;
    const halfW = this.scale.width / 2 / this.zoom;
    const halfH = this.scale.height / 2 / this.zoom;
    // Pieces stand up from their foot point, so look further below the screen than above it.
    const left = cx - halfW - 110;
    const right = cx + halfW + 110;
    const top = cy - halfH - 110;
    const bottom = cy + halfH + 190;
    const cols = this.decorCols;
    const cellOf = (v: number) => Math.max(0, Math.min(cols - 1, Math.floor((v - this.decorOrigin) / DECOR_CELL)));
    const c0 = cellOf(left);
    const c1 = cellOf(right);
    const r0 = cellOf(top);
    const r1 = cellOf(bottom);
    let n = 0;
    let covered = false;
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        for (const i of this.decorCells[row * cols + col]) {
          const d = decor[i];
          if (d.x < left || d.x > right || d.y < top || d.y > bottom) continue;
          const look = DECOR_LOOK[d.kind];
          // Optional art (the stage kits): a piece whose picture never arrived is left out.
          let has = this.decorArt.get(look.key);
          if (has === undefined) this.decorArt.set(look.key, (has = this.textures.exists(look.key)));
          if (!has) continue;
          let sprite = this.decorSprites[n];
          if (!sprite) sprite = this.decorSprites[n] = this.inWorld(this.add.image(0, 0, 'bush'));
          n++;
          if (sprite.texture.key !== look.key) sprite.setTexture(look.key);
          if (sprite.originY !== look.originY) sprite.setOrigin(0.5, look.originY);
          const def = DECOR[d.kind];
          const flat = def.flat === true || def.flat === 'patch';
          const light = def.light === true;
          // See-through when it stands in front of the hero and covers them.
          const height = sprite.height * look.originY;
          const covers = !flat && !light && d.y > hy && d.y - height * 0.8 < hy && Math.abs(d.x - hx) < sprite.width * 0.32;
          if (covers) covered = true;
          sprite
            .setVisible(true)
            .setPosition(d.x, d.y)
            .setFlipX(d.flip)
            // Patches lie under the other flat pieces; light falls over everyone.
            .setDepth(light ? DEPTH.light : def.flat === 'patch' ? DEPTH.patch : flat ? DEPTH.decal : d.y)
            .setBlendMode(light ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
            .setAlpha(light ? LIGHT_SHAFT.alpha : covers ? SEE_THROUGH : 1);
        }
      }
    }
    for (let i = n; i < this.decorSprites.length; i++) this.decorSprites[i].setVisible(false);
    return covered;
  }

  /** A faint copy of the hero over everything while scenery covers them. */
  private drawHeroGhost(covered: boolean): void {
    const ghost = this.heroGhost;
    ghost.setVisible(covered);
    if (!covered) return;
    const hero = this.hero;
    ghost
      .setTexture(hero.texture.key, hero.frame.name)
      .setPosition(hero.x, hero.y)
      .setFlipX(hero.flipX)
      .setAlpha(GHOST_ALPHA * hero.alpha);
  }

  /** Chests, crates and barrels. Chests breathe a little so the eye finds them. */
  private drawProps(): void {
    const props = this.world.props;
    for (let i = 0; i < props.length; i++) {
      const prop = props[i];
      let sprite = this.propSprites[i];
      let shadow = this.propShadows[i];
      if (!sprite) {
        shadow = this.inWorld(this.add.image(0, 0, TEX.shadow)).setDepth(DEPTH.shadow);
        sprite = this.inWorld(this.add.image(0, 0, 'crate'));
        this.propSprites[i] = sprite;
        this.propShadows[i] = shadow;
      }
      const key = propKey(prop);
      if (sprite.texture.key !== key) sprite.setTexture(key).setOrigin(0.5, PROP_ORIGIN_Y[key] ?? 1);
      const feet = prop.y + 6;
      const breathe = prop.type === 'chest' ? 1 + 0.05 * Math.sin(this.clock * 5 + prop.id) : 1;
      sprite.setVisible(true).setPosition(prop.x, feet).setDepth(prop.y).setScale(breathe, 2 - breathe);
      const width = prop.type === 'chest' ? 38 : 28;
      shadow.setVisible(this.shadowsOn).setPosition(prop.x, feet - 1).setScale(width / 24, 1);
    }
    for (let i = props.length; i < this.propSprites.length; i++) {
      this.propSprites[i].setVisible(false);
      this.propShadows[i].setVisible(false);
    }
  }

  /** Arrows at the screen edge toward chests off screen (drawn by the HUD in screen pixels). */
  private drawChestPointers(cx: number, cy: number, hx: number, hy: number): void {
    const { width, height } = this.scale;
    const zoom = this.zoom;
    // cx, cy: the camera centre (see draw()).
    const toScreen = (x: number, y: number) => ({ x: (x - cx) * zoom + width / 2, y: (y - cy) * zoom + height / 2 });
    this.chestTargets.length = 0;
    for (const prop of this.world.props) {
      if (!prop.alive || prop.type !== 'chest') continue;
      const at = toScreen(prop.x, prop.y);
      this.chestTargets.push({ x: at.x, y: at.y, gold: prop.kind === 'gold' });
    }
    this.hud.drawChestPointers(this.chestTargets, toScreen(hx, hy - 16));
  }

  /**
   * The fallen boss leaves its reward chest on the ground (display only: the loot is rolled when the run ends and the
   * chest is opened on the result screen, docs/06-items-economy.md "หน้ารางวัลหลังจบด่าน").
   */
  private dropBossChest(): void {
    const boss = this.world.boss?.enemy;
    if (!boss) return;
    const key = hasArt(REWARD_CHEST.closed) ? REWARD_CHEST.closed : 'chestGold';
    if (!this.textures.exists(key)) return;
    const { x, y } = boss;
    const glow = this.inWorld(this.add.circle(x, y - 14, 30, 0xffd166, 0.28)).setDepth(y - 1);
    this.tweens.add({ targets: glow, scale: 1.35, alpha: 0.12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const chest = this.inWorld(this.add.image(x, y - 70, key)).setOrigin(0.5, 0.95).setDepth(y).setAlpha(0);
    if (key === 'chestGold') chest.setScale(1.25);
    // It pops up out of the boss and lands with a bounce.
    this.tweens.add({ targets: chest, alpha: 1, duration: 120 });
    this.tweens.add({ targets: chest, y, duration: 520, ease: 'Bounce.easeOut', onComplete: () => sfx.play('chestSpawn') });
  }

  /** The opened chest stays a moment, lid up, then fades away. */
  private showOpenChest(x: number, y: number, kind: ChestKind): void {
    const key: SpriteKey = kind === 'gold' ? 'chestGoldOpen' : 'chestWoodOpen';
    const chest = this.inWorld(this.add.image(x, y + 6, key)).setOrigin(0.5, PROP_ORIGIN_Y[key] ?? 1).setDepth(y).setScale(1.15, 0.85);
    this.tweens.add({ targets: chest, scaleX: 1, scaleY: 1, duration: 160, ease: 'Back.Out' });
    this.tweens.add({ targets: chest, alpha: 0, delay: 700, duration: 450, onComplete: () => chest.destroy() });
  }

  /** Monster puddles and warning circles. Skill effects and the frost ring are drawn by Vfx. */
  private drawGroundFx(): void {
    const g = this.groundFx;
    g.clear();
    for (const h of this.world.hazards) {
      if (h.kind) continue;
      const fade = Math.min(1, h.life / 0.5);
      g.fillStyle(0x7ad13a, 0.32 * fade).fillCircle(h.x, h.y, h.radius);
      g.fillStyle(0xb6f26a, 0.25 * fade).fillCircle(h.x - h.radius * 0.3, h.y - h.radius * 0.2, h.radius * 0.35);
    }
    for (const fx of this.world.effects) {
      if (fx.kind !== 'telegraph') continue;
      const progress = 1 - fx.life / fx.maxLife;
      this.drawWarning(g, fx.x, fx.y, fx.radius, progress, 0xff4d4d);
    }
    // A meteor's painted warning ring (src/render/paintedFx.ts) replaces the outline; the filling circle still counts down.
    const paintedRing = this.textures.exists(MAGE_FX.meteorTarget.key);
    for (const strike of this.world.strikes) {
      // The legend Warrior's neon art marks its own strikes (glyph rings for the falling swords; the whirl needs none).
      if (this.legend?.neon) continue;
      const progress = 1 - strike.timer / strike.delay;
      if (paintedRing && strike.skill === 'meteor') {
        g.fillStyle(0xff9a3d, 0.1).fillEllipse(strike.x, strike.y, strike.radius * 2, strike.radius * 1.2);
        g.fillStyle(0xff9a3d, 0.18).fillEllipse(strike.x, strike.y, strike.radius * 2 * Math.min(1, progress), strike.radius * 1.2 * Math.min(1, progress));
      } else this.drawWarning(g, strike.x, strike.y, strike.radius, progress, 0xff9a3d);
    }
    drawForestGroundFx(g, this.world, this.clock);
    drawArcherGroundFx(g, this.world);
  }

  private drawWarning(g: Phaser.GameObjects.Graphics, x: number, y: number, radius: number, progress: number, color: number): void {
    g.fillStyle(color, 0.12).fillCircle(x, y, radius);
    g.fillStyle(color, 0.22).fillCircle(x, y, radius * Math.min(1, progress));
    g.lineStyle(2, color, 0.7).strokeCircle(x, y, radius);
  }

  /** Dazed monsters: little stars circling above the head. */
  private drawTopFx(): void {
    const g = this.topFx;
    g.clear();
    for (const e of this.world.enemies) {
      if (e.stunTime <= 0) continue;
      const top = e.y - e.radius * e.scale * 1.5 - e.z;
      for (let k = 0; k < 3; k++) {
        const a = this.clock * 6 + (k / 3) * Math.PI * 2;
        g.fillStyle(0xffe27a, 0.95).fillRect(Math.round(e.x + Math.cos(a) * 9) - 1, Math.round(top + Math.sin(a) * 3) - 1, 3, 3);
      }
    }
    drawForestTopFx(g, this.world, this.clock);
    // The prologue casters' fire bolts are painted by the legend art instead.
    if (!this.legend) drawArrowsTopFx(g, this.world);
  }

  /**
   * The HP bar under the hero (owner 2026-12-06: the flat strip looked cheap): a rounded capsule in a dark frame with a thin
   * gold rim, a shaded fill with a light band on top, and a pale part that shows what the last hit took before it drains.
   * Not snapped to whole pixels: the camera follows the hero smoothly, so a snapped bar would wobble under the hero.
   */
  private drawHeroBar(hx: number, hy: number): void {
    const p = this.world.player;
    const g = this.bars;
    g.clear();
    const ratio = Math.max(0, Math.min(1, p.hp / p.maxHp));
    const dt = Math.max(0, Math.min(0.1, this.clock - this.lastBarClock));
    this.lastBarClock = this.clock;
    if (ratio >= this.hpTrail) {
      this.hpTrail = ratio;
      this.hpTrailWait = HP_BAR.trailWait;
    } else if (this.hpTrailWait > 0) this.hpTrailWait -= dt;
    else this.hpTrail = Math.max(ratio, this.hpTrail - HP_BAR.trailDrain * dt);

    const w: number = HP_BAR.w;
    const h: number = HP_BAR.h;
    const r = h / 2;
    const x = hx - w / 2;
    const y = hy + 12;
    g.fillStyle(HP_BAR.frame, 0.92).fillRoundedRect(x - 2, y - 2, w + 4, h + 4, r + 2);
    g.lineStyle(1, HP_BAR.rim, 0.85).strokeRoundedRect(x - 1.5, y - 1.5, w + 3, h + 3, r + 1.5);
    g.fillStyle(HP_BAR.track, 1).fillRoundedRect(x, y, w, h, r);
    const pill = (share: number, color: number, alpha: number, top = 0, height = h): void => {
      const fw = w * share;
      if (fw < 0.5) return;
      g.fillStyle(color, alpha).fillRoundedRect(x, y + top, fw, height, Math.min(height / 2, fw / 2));
    };
    pill(this.hpTrail, HP_BAR.trail, 0.9);
    const low = ratio < 0.3;
    const pulse = low ? 0.82 + 0.18 * Math.sin(this.clock * 9) : 1;
    const look = low ? HP_BAR.low : HP_BAR.ok;
    pill(ratio, look.base, pulse);
    pill(ratio, look.shade, pulse, h * 0.55, h * 0.45);
    pill(ratio, look.light, 0.9 * pulse, 1, h * 0.35);
    // A tiny shine near the left end, like light on glass.
    if (w * ratio > r * 2 + 2) g.fillStyle(0xffffff, 0.55).fillRect(x + r - 0.5, y + 1, 2.5, 1);
  }


  /**
   * Floating damage numbers: they pop in big, arc up and fade. Criticals are bigger and gold, heavy hits
   * orange, damage to the hero red.
   */
  private spawnNumber(x: number, y: number, amount: number, isPlayer: boolean, crit = false): void {
    if (!this.numbersOn) return;
    let entry = this.numbers[this.numberCursor];
    if (!entry) {
      const text = this.inWorld(
        this.add.text(0, 0, '', textStyle(12, '#ffffff', '700', { stroke: '#1a1424', strokeThickness: 3, resolution: this.numberResolution() })),
      ).setOrigin(0.5, 1);
      entry = { text, life: 0, maxLife: 1, vx: 0, vy: 0, scale: 1 };
      this.numbers[this.numberCursor] = entry;
    }
    this.numberCursor = (this.numberCursor + 1) % NUMBER_POOL;
    const big = !isPlayer && !crit && amount >= this.world.player.atk * BIG_HIT;
    entry.life = entry.maxLife = crit ? 0.9 : 0.65;
    entry.scale = crit ? 1.35 : big || isPlayer ? 1.15 : 1;
    entry.vx = jitter(40);
    entry.vy = crit ? -110 : -85;
    entry.text
      .setText(formatDamage(amount) + (crit ? '!' : ''))
      .setColor(isPlayer ? COLOR.danger : crit ? CRIT_COLOR : big ? BIG_COLOR : '#ffffff')
      .setStroke(crit ? '#7a1f00' : '#1a1424', crit ? 4 : 3)
      .setScale(entry.scale * 1.5)
      .setPosition(x + jitter(6), y)
      .setDepth(DEPTH.numbers + (crit ? 1 : 0))
      .setVisible(true)
      .setAlpha(1);
  }

  /** Camera shake, unless the player turned it off in Settings. */
  private shake(duration: number, strength: number): void {
    if (this.shakeOn) this.cameras.main.shake(duration, strength);
  }

  /** A short floating word over the hero (what an item did), using the damage number pool. */
  private spawnLabel(x: number, y: number, text: string, heal = false): void {
    let entry = this.numbers[this.numberCursor];
    if (!entry) {
      const label = this.inWorld(
        this.add.text(0, 0, '', textStyle(12, '#ffffff', '700', { stroke: '#1a1424', strokeThickness: 3, resolution: this.numberResolution() })),
      ).setOrigin(0.5, 1);
      entry = { text: label, life: 0, maxLife: 1, vx: 0, vy: 0, scale: 1 };
      this.numbers[this.numberCursor] = entry;
    }
    this.numberCursor = (this.numberCursor + 1) % NUMBER_POOL;
    this.labelStack = this.clock - this.lastLabelAt < 0.4 ? (this.labelStack + 1) % 4 : 0;
    this.lastLabelAt = this.clock;
    entry.life = entry.maxLife = 1.1;
    entry.scale = 1.05;
    entry.vx = 0;
    entry.vy = -110;
    entry.text
      .setText(text)
      .setColor(heal ? '#a6ffb0' : '#fff2b0')
      .setStroke(heal ? '#12361c' : '#3a2a10', 4)
      .setScale(entry.scale * 1.5)
      .setPosition(x, y - this.labelStack * 15)
      .setDepth(DEPTH.numbers + 2)
      .setVisible(true)
      .setAlpha(1);
  }

  private updateNumbers(dt: number): void {
    for (const n of this.numbers) {
      if (n.life <= 0) continue;
      n.life -= dt;
      const age = n.maxLife - n.life;
      const pop = age < 0.1 ? 1.5 - 0.5 * (age / 0.1) : 1;
      n.vy += 150 * dt;
      n.text.x += n.vx * dt;
      n.text.y += n.vy * dt;
      n.text.setScale(n.scale * pop).setAlpha(Math.min(1, n.life / 0.25));
      if (n.life <= 0) n.text.setVisible(false);
    }
  }

  private numberResolution(): number {
    return Math.max(1, Math.min(3, this.zoom * (window.devicePixelRatio || 1)));
  }
}

function propKey(prop: Prop): SpriteKey {
  if (prop.type === 'chest') return prop.kind === 'gold' ? 'chestGold' : 'chestWood';
  return prop.kind;
}

/** Keeps the camera centre within ±limit (0 when the view is wider than the map). */
function clampView(value: number, limit: number): number {
  return limit <= 0 ? 0 : Math.max(-limit, Math.min(limit, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function jitter(amount: number): number {
  return (Math.random() - 0.5) * amount;
}
