import Phaser from 'phaser';
import { isClassId, type ClassId } from '../data/classes';
import { monsterNameKey } from '../data/monsters';
import { SLIME_FIELD } from '../data/stages';
import { t } from '../i18n';
import { SHEET_ORIGIN_Y } from '../render/assets';
import { RunHud } from '../render/hud';
import { CLASS_LOOK, ELITE_TINT, MONSTER_LOOK, SKILL_COLOR, SKILL_SOUND, type HeroLook } from '../render/looks';
import * as sfx from '../render/sfx';
import { TEX, makeRunTextures } from '../render/textures';
import { COLOR, textStyle } from '../render/ui';
import { recordRun } from '../save';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../settings';
import { DT } from '../sim/constants';
import type { Phase, SimEvent } from '../sim/types';
import { World } from '../sim/world';

const DEPTH = { ground: -3e6, groundFx: -2e6, shadow: -1e6, pickup: -9e5, topFx: 1e7, bars: 1e7 + 1, numbers: 1e7 + 2 };
/** Damage numbers are capped per frame so big fights stay readable (and cheap). */
const MAX_NUMBERS_PER_FRAME = 8;
const NUMBER_POOL = 48;
/** Shots and swings are drawn this far above the ground point, at chest height. */
const LIFT = 18;
const RIM_OFFSETS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;
const RIM_COLOR = 0xfff6d8;
const CRIT_COLOR = '#ffd84a';
/**
 * Camera zoom steps. The player scrolls the mouse wheel (or presses + and -) to move between them; the
 * choice is saved as "how many world pixels across the short side", so it feels the same on any screen.
 * Quarter steps keep the pixel grid fairly even.
 */
const ZOOM_STEPS = [1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4] as const;
/** The closest and farthest the camera may get, in world pixels across the short side of the screen. */
const MIN_VIEW = 260;
const MAX_VIEW = 1000;
/** Wheel distance that counts as one zoom step (one mouse notch is about 100). */
const WHEEL_STEP = 60;

/** What the title (later: character select) passes when it starts a run. */
export interface RunData {
  classId?: ClassId;
  charLevel?: number;
  /** Sprites drawn with the character's looks; the class art when left out. */
  look?: HeroLook;
}

interface FloatingNumber {
  text: Phaser.GameObjects.Text;
  life: number;
}

interface Puff {
  x: number;
  y: number;
  life: number;
  size: number;
}

/**
 * One run on the slime field. The World (src/sim) owns the rules; this scene feeds it input at a fixed
 * rate and draws whatever state it is in. Two cameras: the world camera follows the hero and zooms by
 * whole numbers for crisp pixels; the HUD camera draws screen-space UI on top.
 */
export class RunScene extends Phaser.Scene {
  private world!: World;
  private hud!: RunHud;
  private worldLayer!: Phaser.GameObjects.Layer;
  private hudCam!: Phaser.Cameras.Scene2D.Camera;
  private ground!: Phaser.GameObjects.TileSprite;
  private groundFx!: Phaser.GameObjects.Graphics;
  private topFx!: Phaser.GameObjects.Graphics;
  private bars!: Phaser.GameObjects.Graphics;
  private hero!: Phaser.GameObjects.Sprite;
  private heroRim: Phaser.GameObjects.Sprite[] = [];
  private heroShadow!: Phaser.GameObjects.Image;
  private runData: Required<Omit<RunData, 'look'>> = { classId: 'warrior', charLevel: 1 };
  private heroLook: HeroLook = CLASS_LOOK.warrior;
  private enemySprites: Phaser.GameObjects.Image[] = [];
  private enemyShadows: Phaser.GameObjects.Image[] = [];
  private shotSprites: Phaser.GameObjects.Image[] = [];
  private pickupSprites: Phaser.GameObjects.Image[] = [];
  private numbers: FloatingNumber[] = [];
  private numberCursor = 0;
  private puffs: Puff[] = [];
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private joy = { id: -1, ox: 0, oy: 0, x: 0, y: 0, radius: 56 };
  private accumulator = 0;
  private paused = false;
  private shownPhase: Phase = 'playing';
  private clock = 0;
  private zoom = 1;
  /** Testing override from ?zoom=N, to compare hero sizes. */
  private forcedZoom = 0;
  /** The player's chosen view size (see ZOOM_STEPS). */
  private viewSize = DEFAULT_SETTINGS.viewSize;
  private wheelAccum = 0;

  constructor() {
    super('Run');
  }

  create(data: RunData = {}): void {
    // The scene object is reused on restart, so reset every field here rather than in initialisers.
    this.heroRim = [];
    this.enemySprites = [];
    this.enemyShadows = [];
    this.shotSprites = [];
    this.pickupSprites = [];
    this.numbers = [];
    this.numberCursor = 0;
    this.puffs = [];
    this.joy = { id: -1, ox: 0, oy: 0, x: 0, y: 0, radius: 56 };
    this.accumulator = 0;
    this.paused = false;
    this.shownPhase = 'playing';
    this.clock = 0;

    makeRunTextures(this);
    const params = new URLSearchParams(window.location.search);
    const seed = Number(params.get('seed')) || Math.floor(Math.random() * 2 ** 31);
    // Character level comes from the save once task C2 lands; until then ?cl=6 tries the full skill set.
    this.forcedZoom = Math.max(0, Number(params.get('zoom')) || 0);
    const settings = loadSettings();
    this.viewSize = settings.viewSize;
    this.wheelAccum = 0;
    const urlCharLevel = Number(params.get('cl'));
    this.runData = {
      classId: isClassId(data.classId) ? data.classId : 'warrior',
      charLevel: urlCharLevel >= 1 ? urlCharLevel : (data.charLevel ?? 1),
    };
    this.world = new World({ stage: SLIME_FIELD, seed, spawnRadius: 600, ...this.runData });
    this.world.autoCast = settings.autoCast;
    // Testing shortcuts, e.g. ?t=520&lv=20 to practise the boss.
    const skip = Number(params.get('t'));
    if (skip > 0) this.world.skipTo(skip);
    const level = Number(params.get('lv'));
    if (level > 1) this.world.levelUpTo(level);

    this.worldLayer = this.add.layer();
    this.hudCam = this.cameras.add(0, 0, this.scale.width, this.scale.height, false, 'hud');
    this.hudCam.ignore(this.worldLayer);

    this.ground = this.inWorld(this.add.tileSprite(0, 0, 64, 64, TEX.grass)).setDepth(DEPTH.ground);
    this.groundFx = this.inWorld(this.add.graphics()).setDepth(DEPTH.groundFx);
    this.topFx = this.inWorld(this.add.graphics()).setDepth(DEPTH.topFx);
    this.bars = this.inWorld(this.add.graphics()).setDepth(DEPTH.bars);
    this.heroShadow = this.inWorld(this.add.image(0, 0, TEX.shadow)).setDepth(DEPTH.shadow).setScale(34 / 24, 1.2);
    // The character's own sprites from character creation (src/render/heroTextures.ts), else the class art.
    this.heroLook = data.look ?? CLASS_LOOK[this.runData.classId];
    const look = this.heroLook;
    for (let i = 0; i < RIM_OFFSETS.length; i++) {
      this.heroRim.push(
        this.inWorld(this.add.sprite(0, 0, look.idle, 0))
          .setOrigin(0.5, SHEET_ORIGIN_Y)
          .setTint(RIM_COLOR)
          .setTintMode(Phaser.TintModes.FILL),
      );
    }
    this.hero = this.inWorld(this.add.sprite(0, 0, look.idle, 0)).setOrigin(0.5, SHEET_ORIGIN_Y);
    this.hero.play(look.idle);

    this.hud = new RunHud(this, (object) => this.cameras.main.ignore(object), {
      pick: (index) => this.pick(index),
      cast: (slot) => this.castSlot(slot),
      toggleAuto: () => this.toggleAuto(),
      autoCast: () => this.world.autoCast,
      pause: () => this.setPaused(true),
      resume: () => this.setPaused(false),
      retry: () => this.scene.restart({ ...this.runData, look: this.heroLook }),
      home: () => this.scene.start('Title'),
      toggleSound: () => sfx.setMuted(!sfx.isMuted()),
      soundOn: () => !sfx.isMuted(),
    }, this.world.stage);

    this.setupInput();
    this.applySize();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applySize, this);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.onHidden, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.applySize, this);
      this.game.events.off(Phaser.Core.Events.HIDDEN, this.onHidden, this);
    });

    this.hud.showBanner(t('banner.start', { stage: t('stage.slimeField') }));
    this.hud.showBanner(t('hud.controls'), COLOR.muted, true);
    sfx.unlock();
  }

  update(_time: number, delta: number): void {
    const world = this.world;
    const seconds = Math.min(delta, 100) / 1000;
    this.readInput();
    const running = !this.paused && world.phase === 'playing';
    if (running) {
      this.accumulator += seconds;
      let steps = 0;
      while (this.accumulator >= DT && steps < 4 && world.phase === 'playing') {
        world.step();
        this.accumulator -= DT;
        steps++;
      }
      this.accumulator = Math.min(this.accumulator, DT);
      this.clock += seconds;
    }
    const alpha = running ? this.accumulator / DT : 1;
    this.handleEvents(world.drainEvents());
    this.syncPhase();
    this.draw(alpha, running ? seconds : 0);
    this.hud.update(world);
  }

  // ---------------------------------------------------------------- setup

  private inWorld<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.worldLayer.add(object);
    return object;
  }

  private applySize(): void {
    const { width, height } = this.scale;
    this.zoom = this.forcedZoom || this.zoomFor(this.viewSize);
    this.cameras.main.setSize(width, height).setZoom(this.zoom);
    this.hudCam.setSize(width, height);
    this.world.spawnRadius = Math.hypot(width, height) / 2 / this.zoom + 60;
    this.ground.setSize(Math.ceil(width / this.zoom) + 256, Math.ceil(height / this.zoom) + 256);
    this.joy.radius = Math.max(44, Math.min(72, Math.min(width, height) * 0.1));
    for (const n of this.numbers) n.text.setResolution(this.numberResolution());
    this.hud.layout(width, height);
  }

  /** Phones in portrait are limited by their width instead of their height. */
  private shortSide(): number {
    return Math.min(this.scale.height, this.scale.width * 1.2);
  }

  /** The zoom steps this screen allows: never below 1, and within MIN_VIEW..MAX_VIEW where possible. */
  private allowedZooms(): number[] {
    const side = this.shortSide();
    const fit = ZOOM_STEPS.filter((z) => side / z >= MIN_VIEW && side / z <= MAX_VIEW);
    return fit.length > 0 ? fit : [side / MIN_VIEW < 1 ? 1 : ZOOM_STEPS[ZOOM_STEPS.length - 1]];
  }

  /** The allowed zoom step closest to showing `view` world pixels across the short side. */
  private zoomFor(view: number): number {
    const want = this.shortSide() / view;
    const off = (z: number) => Math.abs(Math.log(z / want));
    return this.allowedZooms().reduce((best, z) => (off(z) < off(best) ? z : best));
  }

  /** One zoom step in (+1) or out (-1); saved for next time. */
  private stepZoom(direction: number): void {
    if (this.forcedZoom) return;
    const zooms = this.allowedZooms();
    const index = zooms.indexOf(this.zoom);
    const next = zooms[Math.max(0, Math.min(zooms.length - 1, (index < 0 ? 0 : index) + direction))];
    if (next === this.zoom) return;
    this.viewSize = this.shortSide() / next;
    saveSettings({ viewSize: this.viewSize });
    this.applySize();
    this.hud.showZoom(next);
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
      for (const key of ['PLUS', 'NUMPAD_ADD']) keyboard.on(`keydown-${key}`, () => this.stepZoom(1));
      for (const key of ['MINUS', 'NUMPAD_SUBTRACT']) keyboard.on(`keydown-${key}`, () => this.stepZoom(-1));
      // 1–4: pick a level-up card while choosing, otherwise use that skill slot (manual mode).
      ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((key, index) => keyboard.on(`keydown-${key}`, () => this.numberKey(index)));
      keyboard.on('keydown-T', () => this.toggleAuto());
      keyboard.on('keydown-ENTER', () => {
        if (this.world.phase === 'won' || this.world.phase === 'lost') this.scene.restart(this.runData);
      });
    }
    // Mouse wheel zooms the camera: up = closer, down = farther.
    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
      if (this.paused || this.world.phase === 'choosing') return;
      if (Math.sign(dy) !== Math.sign(this.wheelAccum)) this.wheelAccum = 0;
      this.wheelAccum += dy;
      if (Math.abs(this.wheelAccum) < WHEEL_STEP) return;
      this.stepZoom(this.wheelAccum < 0 ? 1 : -1);
      this.wheelAccum = 0;
    });
    this.input.addPointer(1);
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      sfx.unlock();
      if (over.length > 0 || this.paused || this.world.phase !== 'playing' || this.joy.id !== -1) return;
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
    sfx.play('select');
    this.world.choose(index);
    // Several level-ups can queue up; show the next set straight away.
    if (this.world.phase === 'choosing') this.hud.showChoices(this.world);
  }

  private numberKey(index: number): void {
    if (this.world.phase === 'choosing') {
      if (index < this.world.choices.length) this.pick(index);
    } else {
      this.castSlot(index);
    }
  }

  /** Manual mode: fire the skill in slot 0–3 if it is ready. In auto mode the skills fire themselves. */
  private castSlot(slot: number): void {
    if (this.paused || this.world.phase !== 'playing' || this.world.autoCast) return;
    this.world.requestCast(slot);
  }

  /** Switches between automatic and manual skills; remembered for the next run. */
  private toggleAuto(): void {
    if (this.paused || this.world.phase !== 'playing') return;
    this.world.autoCast = !this.world.autoCast;
    saveSettings({ autoCast: this.world.autoCast });
    this.hud.showBanner(t(this.world.autoCast ? 'skillbar.autoOn' : 'skillbar.manualOn'), COLOR.text, true);
  }

  private togglePause(): void {
    if (this.world.phase === 'playing') this.setPaused(!this.paused);
  }

  private setPaused(paused: boolean): void {
    if (this.world.phase !== 'playing') return;
    this.paused = paused;
    this.joy.id = -1;
    if (paused) this.hud.showPause(this.world);
    else this.hud.clearOverlay();
    sfx.play('select');
  }

  private onHidden(): void {
    if (this.world.phase === 'playing' && !this.paused) this.setPaused(true);
  }

  private syncPhase(): void {
    const phase = this.world.phase;
    if (phase === this.shownPhase) return;
    this.shownPhase = phase;
    this.joy.id = -1;
    if (phase === 'choosing') {
      sfx.play('levelUp');
      this.hud.showChoices(this.world);
    } else if (phase === 'playing') {
      this.hud.clearOverlay();
    } else {
      const summary = this.world.summary();
      const { save, newBest } = recordRun(summary);
      sfx.play(summary.won ? 'victory' : 'defeat');
      this.hud.showResults(summary, save, newBest);
    }
  }

  private handleEvents(events: SimEvent[]): void {
    let numbers = 0;
    for (const event of events) {
      switch (event.type) {
        case 'damage':
          if (event.target === 'player') {
            this.spawnNumber(event.x, event.y, event.amount, true);
            sfx.play('hurt');
          } else {
            // Criticals always show, so a lucky big hit is never hidden by the per-frame cap.
            if (event.crit || numbers++ < MAX_NUMBERS_PER_FRAME) this.spawnNumber(event.x, event.y, event.amount, false, event.crit);
            sfx.play('hit');
          }
          break;
        case 'kill':
          this.puffs.push({ x: event.x, y: event.y, life: 0.25, size: 10 * event.scale });
          sfx.play('pop');
          break;
        case 'shake':
          this.cameras.main.shake(event.duration, event.strength);
          break;
        case 'cast': {
          const sound = SKILL_SOUND[event.skill];
          if (sound) sfx.play(sound);
          break;
        }
        case 'impact':
          sfx.play(event.big ? 'slam' : 'boom');
          break;
        case 'bossSpawn':
          this.hud.showBanner(t('banner.boss', { name: t(monsterNameKey('kingSlime')) }), COLOR.danger);
          this.cameras.main.shake(600, 0.006);
          sfx.play('boss');
          break;
        case 'swarm':
          this.hud.showBanner(t('banner.swarm'), COLOR.danger);
          sfx.play('alarm');
          break;
        case 'monsterArrive':
          this.hud.showBanner(t('banner.newMonster', { name: t(monsterNameKey(event.monster)) }));
          break;
        case 'bossDown':
          this.hud.showBanner(t('banner.bossDown'));
          sfx.play('slam');
          break;
        case 'pickup':
          sfx.play(event.kind === 'heart' ? 'heal' : 'gem');
          break;
      }
    }
  }

  // ---------------------------------------------------------------- drawing

  private draw(alpha: number, dt: number): void {
    const world = this.world;
    const p = world.player;
    const hx = lerp(p.prevX, p.x, alpha);
    const hy = lerp(p.prevY, p.y, alpha);
    const cam = this.cameras.main;
    cam.centerOn(hx, hy - 24);

    const viewW = this.ground.width;
    const viewH = this.ground.height;
    const gx = Math.floor(hx);
    const gy = Math.floor(hy - 24);
    this.ground.setPosition(gx, gy);
    this.ground.tilePositionX = gx - viewW / 2;
    this.ground.tilePositionY = gy - viewH / 2;

    this.drawHero(hx, hy);
    this.drawEnemies(alpha, hx);
    this.drawShots(alpha);
    this.drawPickups(alpha);
    this.drawGroundFx(hx, hy);
    this.drawTopFx(hx, hy, dt);
    this.drawHeroBar(hx, hy);
    this.updateNumbers(dt);
  }

  private drawHero(hx: number, hy: number): void {
    const p = this.world.player;
    const look = this.heroLook;
    // The sheets carry the breathing and the run bob, so the sprite only switches animation and flips.
    const anim = p.moving && this.world.phase === 'playing' ? look.run : look.idle;
    if (this.hero.anims.currentAnim?.key !== anim) this.hero.play(anim);
    if (this.world.phase === 'playing' && !this.paused) this.hero.anims.resume();
    else this.hero.anims.pause();
    if (p.faceX < -0.1) this.hero.setFlipX(true);
    else if (p.faceX > 0.1) this.hero.setFlipX(false);
    const x = Math.round(hx);
    const y = Math.round(hy + 6);
    this.hero.setPosition(x, y).setDepth(hy);
    const justHit = p.invulnerable > 0.38;
    if (justHit) this.hero.setTint(0xff6b6b).setTintMode(Phaser.TintModes.FILL);
    else if (look.tint !== null) this.hero.setTint(look.tint).setTintMode(Phaser.TintModes.MULTIPLY);
    else this.hero.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    const blink = p.invulnerable > 0 && Math.sin(this.clock * 50) > 0 ? 0.45 : 1;
    this.hero.setAlpha(blink);
    const frame = this.hero.frame;
    this.heroRim.forEach((rim, i) => {
      const [ox, oy] = RIM_OFFSETS[i];
      if (rim.frame !== frame) rim.setTexture(frame.texture.key, frame.name);
      rim.setPosition(x + ox, y + oy).setDepth(hy - 0.5).setFlipX(this.hero.flipX).setAlpha(blink * 0.9);
    });
    this.heroShadow.setPosition(x, Math.round(hy + 5));
  }

  private drawEnemies(alpha: number, heroX: number): void {
    const enemies = this.world.enemies;
    const boss = this.world.boss;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      let sprite = this.enemySprites[i];
      let shadow = this.enemyShadows[i];
      if (!sprite) {
        shadow = this.inWorld(this.add.image(0, 0, TEX.shadow)).setDepth(DEPTH.shadow);
        sprite = this.inWorld(this.add.image(0, 0, MONSTER_LOOK[e.def.id])).setOrigin(0.5, 1);
        this.enemySprites[i] = sprite;
        this.enemyShadows[i] = shadow;
      }
      const key = MONSTER_LOOK[e.def.id];
      if (sprite.texture.key !== key) sprite.setTexture(key);
      const x = lerp(e.prevX, e.x, alpha);
      const y = lerp(e.prevY, e.y, alpha);
      const wobble = Math.sin(this.clock * 7 + e.id * 1.7) * 0.07;
      let sx = e.scale * (1 + wobble);
      let sy = e.scale * (1 - wobble);
      if (boss && boss.enemy === e) {
        if (boss.state === 'windup') {
          sx *= 1.15;
          sy *= 0.78;
        } else if (boss.state === 'jump') {
          sx *= 0.9;
          sy *= 1.12;
        }
      }
      sprite
        .setVisible(true)
        .setPosition(x, y + e.radius * 0.7 - e.z)
        .setDepth(y)
        .setScale(sx, sy)
        .setFlipX(heroX < x);
      if (e.flash > 0) sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      else if (e.slow > 0) sprite.setTint(0xa8dcff).setTintMode(Phaser.TintModes.MULTIPLY);
      else if (e.elite) sprite.setTint(ELITE_TINT).setTintMode(Phaser.TintModes.MULTIPLY);
      else sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      const shadowScale = ((e.radius * 2.2) / 24) * (1 - Math.min(0.5, e.z / 300));
      shadow.setVisible(true).setPosition(x, y + e.radius * 0.6).setScale(shadowScale, shadowScale * 1.1);
    }
    for (let i = enemies.length; i < this.enemySprites.length; i++) {
      this.enemySprites[i].setVisible(false);
      this.enemyShadows[i].setVisible(false);
    }
  }

  private drawShots(alpha: number): void {
    const shots = this.world.projectiles;
    for (let i = 0; i < shots.length; i++) {
      const b = shots[i];
      const sprite = this.shotSprites[i] ?? (this.shotSprites[i] = this.inWorld(this.add.image(0, 0, TEX.bolt)));
      const key = b.kind === 'fireball' ? TEX.fireball : b.kind === 'wave' ? TEX.wave : TEX.bolt;
      if (sprite.texture.key !== key) sprite.setTexture(key);
      const x = lerp(b.prevX, b.x, alpha);
      const y = lerp(b.prevY, b.y, alpha);
      const angle = Math.atan2(b.vy, b.vx);
      const size = b.kind === 'wave' ? b.radius / 9 : 1;
      sprite
        .setVisible(true)
        .setPosition(x, y - LIFT)
        .setDepth(y + 20)
        .setRotation(angle)
        .setScale(size);
    }
    for (let i = shots.length; i < this.shotSprites.length; i++) this.shotSprites[i].setVisible(false);
  }

  private drawPickups(alpha: number): void {
    const pickups = this.world.pickups;
    for (let i = 0; i < pickups.length; i++) {
      const g = pickups[i];
      const sprite = this.pickupSprites[i] ?? (this.pickupSprites[i] = this.inWorld(this.add.image(0, 0, TEX.gemSmall)));
      const key = g.kind === 'heart' ? TEX.heart : g.value >= 10 ? TEX.gemBig : g.value >= 2 ? TEX.gemMid : TEX.gemSmall;
      if (sprite.texture.key !== key) sprite.setTexture(key);
      const bob = g.pulled ? 0 : Math.sin(this.clock * 4 + i) * 1.5;
      sprite
        .setVisible(true)
        .setPosition(lerp(g.prevX, g.x, alpha), lerp(g.prevY, g.y, alpha) - 4 + bob)
        .setDepth(DEPTH.pickup)
        .setScale(g.kind === 'gem' && g.value >= 10 ? 1.5 : 1);
    }
    for (let i = pickups.length; i < this.pickupSprites.length; i++) this.pickupSprites[i].setVisible(false);
  }

  private drawGroundFx(hx: number, hy: number): void {
    const g = this.groundFx;
    g.clear();
    for (const h of this.world.hazards) {
      const fade = Math.min(1, h.life / 0.5);
      g.fillStyle(0x7ad13a, 0.32 * fade).fillCircle(h.x, h.y, h.radius);
      g.fillStyle(0xb6f26a, 0.25 * fade).fillCircle(h.x - h.radius * 0.3, h.y - h.radius * 0.2, h.radius * 0.35);
    }
    const aura = this.world.auraRadius();
    if (aura > 0) {
      g.fillStyle(0x9fe3ff, 0.12).fillCircle(hx, hy, aura);
      g.lineStyle(2, 0xbff0ff, 0.45).strokeCircle(hx, hy, aura);
      for (let k = 0; k < 8; k++) {
        const a = this.clock * 1.4 + (k / 8) * Math.PI * 2;
        g.fillStyle(0xe6f9ff, 0.8).fillRect(Math.round(hx + Math.cos(a) * aura) - 1, Math.round(hy + Math.sin(a) * aura) - 1, 3, 3);
      }
    }
    for (const fx of this.world.effects) {
      if (fx.kind !== 'telegraph') continue;
      const progress = 1 - fx.life / fx.maxLife;
      this.drawWarning(g, fx.x, fx.y, fx.radius, progress, 0xff4d4d);
    }
    for (const strike of this.world.strikes) {
      this.drawWarning(g, strike.x, strike.y, strike.radius, 1 - strike.timer / strike.delay, 0xff9a3d);
    }
  }

  private drawWarning(g: Phaser.GameObjects.Graphics, x: number, y: number, radius: number, progress: number, color: number): void {
    g.fillStyle(color, 0.12).fillCircle(x, y, radius);
    g.fillStyle(color, 0.22).fillCircle(x, y, radius * Math.min(1, progress));
    g.lineStyle(2, color, 0.7).strokeCircle(x, y, radius);
  }

  private drawTopFx(hx: number, hy: number, dt: number): void {
    const g = this.topFx;
    g.clear();
    const p = this.world.player;
    if (p.buffTime > 0) {
      g.lineStyle(2, SKILL_COLOR.warCry, 0.35 + 0.2 * Math.sin(this.clock * 12)).strokeCircle(hx, hy - 20, 26);
    }
    if (p.shield > 0) {
      // Mana Shield bubble: fades as it soaks up damage, flickers in its last second.
      const strength = 0.4 + 0.6 * (p.shield / Math.max(1, p.shieldMax));
      const flicker = p.shieldTime < 1 && Math.sin(this.clock * 30) > 0 ? 0.4 : 1;
      g.fillStyle(SKILL_COLOR.manaShield, 0.14 * strength * flicker).fillCircle(hx, hy - 18, 27);
      g.lineStyle(2, 0xdfeaff, 0.75 * strength * flicker).strokeCircle(hx, hy - 18, 27);
    }
    for (const e of this.world.enemies) {
      if (e.stunTime <= 0) continue;
      // Dazed: little stars circling above the head.
      const top = e.y - e.radius * e.scale * 1.5 - e.z;
      for (let k = 0; k < 3; k++) {
        const a = this.clock * 6 + (k / 3) * Math.PI * 2;
        g.fillStyle(0xffe27a, 0.95).fillRect(Math.round(e.x + Math.cos(a) * 9) - 1, Math.round(top + Math.sin(a) * 3) - 1, 3, 3);
      }
    }
    for (const fx of this.world.effects) {
      const fade = fx.life / fx.maxLife;
      const progress = 1 - fade;
      switch (fx.kind) {
        case 'arc': {
          const color = SKILL_COLOR[fx.skill];
          const a0 = fx.angle - fx.spread / 2;
          const a1 = fx.angle + fx.spread / 2;
          g.fillStyle(color, 0.45 * fade);
          g.slice(fx.x, fx.y - LIFT, fx.radius, a0, a1, false);
          g.fillPath();
          g.lineStyle(3, 0xffffff, 0.9 * fade);
          g.beginPath();
          g.arc(fx.x, fx.y - LIFT, fx.radius * (0.85 + 0.15 * progress), a0, a1, false);
          g.strokePath();
          break;
        }
        case 'ring': {
          const color = SKILL_COLOR[fx.skill];
          const r = fx.radius * (0.45 + 0.55 * progress);
          g.fillStyle(color, 0.18 * fade).fillCircle(fx.x, fx.y - 8, r);
          g.lineStyle(2 + 4 * fade, color, 0.9 * fade).strokeCircle(fx.x, fx.y - 8, r);
          break;
        }
        case 'chain': {
          const pts = fx.points;
          for (const [width, color, alpha] of [
            [5, SKILL_COLOR.chainLightning, 0.5],
            [2, 0xffffff, 1],
          ] as const) {
            g.lineStyle(width, color, alpha * fade);
            g.beginPath();
            g.moveTo(pts[0], pts[1] - LIFT - 8);
            for (let i = 2; i < pts.length; i += 2) {
              const x0 = pts[i - 2];
              const y0 = pts[i - 1] - LIFT;
              const x1 = pts[i];
              const y1 = pts[i + 1] - LIFT;
              for (let s = 1; s <= 3; s++) {
                const f = s / 4;
                g.lineTo(x0 + (x1 - x0) * f + jitter(8), y0 + (y1 - y0) * f + jitter(8));
              }
              g.lineTo(x1, y1);
            }
            g.strokePath();
          }
          break;
        }
        case 'dash': {
          const color = SKILL_COLOR[fx.skill];
          g.lineStyle(14 * fade, color, 0.35 * fade);
          g.lineBetween(fx.x1, fx.y1 - LIFT, fx.x2, fx.y2 - LIFT);
          g.lineStyle(4 * fade, 0xffffff, 0.8 * fade);
          g.lineBetween(fx.x1, fx.y1 - LIFT, fx.x2, fx.y2 - LIFT);
          break;
        }
        case 'blast': {
          const color = fx.color === 'fire' ? 0xff8a3d : fx.color === 'frost' ? 0x9fe3ff : 0x8ee04a;
          const r = fx.radius * (0.55 + 0.45 * progress);
          g.fillStyle(color, 0.5 * fade).fillCircle(fx.x, fx.y - 4, r);
          g.fillStyle(0xfff4c2, 0.6 * fade).fillCircle(fx.x, fx.y - 4, r * 0.45);
          break;
        }
        case 'telegraph':
          break;
      }
    }
    // Meteors fall in during the last moment of their warning.
    for (const strike of this.world.strikes) {
      if (strike.timer > 0.25) continue;
      const drop = (strike.timer / 0.25) * 220;
      g.fillStyle(0xffd27a, 0.9).fillCircle(strike.x + drop * 0.4, strike.y - drop - 6, 9);
      g.fillStyle(0xff6a3d, 0.9).fillCircle(strike.x + drop * 0.4, strike.y - drop - 6, 6);
    }
    let write = 0;
    for (const puff of this.puffs) {
      puff.life -= dt;
      if (puff.life <= 0) continue;
      const f = puff.life / 0.25;
      g.fillStyle(0xffffff, 0.55 * f).fillCircle(puff.x, puff.y - 6, puff.size * (1.6 - f * 0.6));
      this.puffs[write++] = puff;
    }
    this.puffs.length = write;
  }

  private drawHeroBar(hx: number, hy: number): void {
    const p = this.world.player;
    const g = this.bars;
    g.clear();
    const w = 36;
    const x = Math.round(hx - w / 2);
    const y = Math.round(hy + 12);
    const ratio = Math.max(0, p.hp / p.maxHp);
    g.fillStyle(COLOR.barBack, 0.9).fillRect(x - 1, y - 1, w + 2, 6);
    g.fillStyle(ratio < 0.3 ? COLOR.hpLow : COLOR.hp, 1).fillRect(x, y, Math.round(w * ratio), 4);
  }

  private spawnNumber(x: number, y: number, amount: number, isPlayer: boolean, crit = false): void {
    let entry = this.numbers[this.numberCursor];
    if (!entry) {
      const text = this.inWorld(
        this.add.text(0, 0, '', textStyle(13, '#ffffff', '600', { stroke: '#1a1424', strokeThickness: 3, resolution: this.numberResolution() })),
      )
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.numbers);
      entry = { text, life: 0 };
      this.numbers[this.numberCursor] = entry;
    }
    this.numberCursor = (this.numberCursor + 1) % NUMBER_POOL;
    entry.life = crit ? 0.8 : 0.6;
    entry.text
      .setText(String(Math.max(1, Math.round(amount))) + (crit ? '!' : ''))
      .setColor(isPlayer ? COLOR.danger : crit ? CRIT_COLOR : '#ffffff')
      .setScale(crit ? 1.35 : 1)
      .setPosition(x + jitter(6), y)
      .setVisible(true)
      .setAlpha(1);
  }

  private updateNumbers(dt: number): void {
    for (const n of this.numbers) {
      if (n.life <= 0) continue;
      n.life -= dt;
      n.text.y -= 28 * dt;
      n.text.setAlpha(Math.min(1, n.life / 0.25));
      if (n.life <= 0) n.text.setVisible(false);
    }
  }

  private numberResolution(): number {
    return Math.min(3, this.zoom * (window.devicePixelRatio || 1));
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function jitter(amount: number): number {
  return (Math.random() - 0.5) * amount;
}
