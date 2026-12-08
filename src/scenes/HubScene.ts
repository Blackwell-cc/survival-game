import Phaser from 'phaser';
import { charLevel, listCharacters, markLastRunSeen, setActiveCharacter, type Character } from '../characters';
import type { HubArrival } from '../data/hub';
import { TOWN_FOLK, TOWN_GUIDE, TOWN_H, TOWN_SCALE, TOWN_SPAWN, TOWN_SPOTS, TOWN_W, type TownSpot } from '../data/town';
import type { ZoneId, ZoneStage, ZoneStageId } from '../data/zones';
import { onLangChange, t } from '../i18n';
import { HubOnline } from '../net/hubOnline';
import { walkTimeScale } from '../render/assets';
import { fitHeroSprite, heroShadowScale, registerHeroLook, useSceneSheets } from '../render/heroTextures';
import { hubKey, makeHubArt } from '../render/hubArt';
import { duckMusic, playMusic } from '../render/music';
import * as sfx from '../render/sfx';
import { TEX, makeRunTextures } from '../render/textures';
import { TOWN_CITY, addOccluders, addSigns, addTownActor, fitSign, npcHeadUrl, preloadTownArt, setupTownArt } from '../render/townArt';
import { addTownCentre, preloadTownCentre } from '../render/townCentre';
import { textStyle } from '../render/ui';
import { DT } from '../sim/constants';
import { wornGearLook } from '../sim/gearLook';
import { TOWN_SPEED, TownWorld } from '../sim/town';
import { adminAllowed } from '../ui/adminPanel';
import { HubAdmin } from '../ui/hubAdmin';
import { HubUi } from '../ui/hubUi';
import type { RunData } from './RunScene';

/**
 * The town (docs/03-stages-monsters.md "หมู่บ้านกลาง", town reference v4 chosen by the owner 2026-12-06): the owner's
 * reference city as one painted plate, with the shopkeepers and townsfolk standing where the reference shows them. The
 * hero walks the paved ground (src/sim/town.ts), goes behind statues, stalls and the gate (occluders), talks to the
 * keepers, and leaves over the south bridge for the world map. The HUD is the reference's own frame art (src/ui/hubUi.ts).
 *
 * Scale (town-reference-v4.json sharedActorContract): the world is the 1536×1024 reference at ×2; heroes and NPCs are the
 * same 192 px sheets drawn at half size, 75 world units tall. The centre (guild hall, fountain plaza) is rebuilt from
 * Codex's TOWN-V5 pieces at 2 px per world unit (src/render/townCentre.ts); the rest is still the v4 plate until Part B.
 *
 * The camera is the stage camera (task C22, owner 2026-12-06): VIEW_HEIGHT world units tall like src/scenes/RunScene.ts,
 * following the hero. The mouse wheel zooms out as far as the whole town filling the window, and back in.
 */

/** The stage camera (src/scenes/RunScene.ts): this many world units tall, at least VIEW_MIN_WIDTH wide. */
const VIEW_HEIGHT = 640;
const VIEW_MIN_WIDTH = 440;
/** Zoomed out with the wheel, people stay at least 30 px tall. */
const MIN_ZOOM = 0.4;
/** One wheel notch zooms by this factor. */
const WHEEL_STEP = 0.88;
const DEPTH = { plate: -1e7, shadow: -1e6, signs: 1e7, labels: 1e7 + 10, marks: 1e7 + 11 };
/** How close (world units) the hero must be for a keeper's name to show. */
const NAME_RANGE = 150;
/** World units above the feet where a keeper's name floats. */
const NAME_LIFT = 86;

interface Anims {
  idle: string;
  run: string;
}

interface Keeper {
  spot: TownSpot;
  sprite: Phaser.GameObjects.Sprite | null;
  label: Phaser.GameObjects.Text;
}

/** Who is in the town: set by the Title scene before it starts this one. */
let session: { account: string; characterId: string } | null = null;

export function setHubCharacter(account: string, characterId: string): void {
  session = { account, characterId };
}

export interface HubData {
  /** Where the hero appears; by default on the bridge on the first visit, then by the fountain. */
  arrival?: HubArrival;
  /** Open this zone's map at once (back from a run), with the stage to try next glowing. */
  openZone?: ZoneId;
  focusStage?: ZoneStageId;
}

const visitedKey = (id: string) => `upclass.hub.v1.visited.${id}`;
function hasVisited(id: string): boolean {
  try {
    return localStorage.getItem(visitedKey(id)) === '1';
  } catch {
    return false;
  }
}
function markVisited(id: string): void {
  try {
    localStorage.setItem(visitedKey(id), '1');
  } catch {
    // Not remembering only means the welcome walk happens again.
  }
}

export class HubScene extends Phaser.Scene {
  private world!: TownWorld;
  private ui!: HubUi;
  /** Testing tools (dev server or ?admin only): src/ui/hubAdmin.ts. */
  private admin: HubAdmin | null = null;
  private character!: Character;
  private account = '';
  private hero!: Phaser.GameObjects.Sprite;
  private heroShadow!: Phaser.GameObjects.Image;
  private heroAnims: Anims = { idle: 'heroWarriorIdle', run: 'heroWarriorRun' };
  private keepers: Keeper[] = [];
  private labels: { text: Phaser.GameObjects.Text; key: string; near?: [number, number]; room?: number }[] = [];
  private bubble!: Phaser.GameObjects.Image;
  private arrow: Phaser.GameObjects.Image | null = null;
  private guideIndex = 0;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private joy = { id: -1, ox: 0, oy: 0, x: 0, y: 0, radius: 56 };
  private accumulator = 0;
  private zoom = 0.5;
  /** Wheel zoom: 1 is the stage camera; smaller shows more of the town. */
  private zoomOut = 1;
  private clock = 0;
  /** The bridge opens the world map once per visit to its end, not every frame the hero stands there. */
  private exitArmed = true;
  private spot: TownSpot | null = null;
  /** A stage was entered: the camera is fading out to the run. */
  private leaving = false;
  /** Other players in the town (online prototype); stays solo when no server answers. */
  private online: HubOnline | null = null;

  constructor() {
    super('Hub');
  }

  preload(): void {
    preloadTownArt(this);
    preloadTownCentre(this);
  }

  create(data: HubData = {}): void {
    this.leaving = false;
    this.keepers = [];
    this.labels = [];
    this.arrow = null;
    this.guideIndex = 0;
    this.joy = { id: -1, ox: 0, oy: 0, x: 0, y: 0, radius: 56 };
    this.accumulator = 0;
    this.clock = 0;
    this.exitArmed = true;
    this.spot = null;

    const character = session ? listCharacters(session.account).find((c) => c.id === session?.characterId) : undefined;
    if (!session || !character) {
      this.scene.start('Title');
      return;
    }
    this.account = session.account;
    this.character = character;

    makeRunTextures(this);
    makeHubArt(this);
    useSceneSheets(this);
    setupTownArt(this);

    const firstVisit = !hasVisited(character.id) && character.runs === 0;
    const arrival: HubArrival = data.arrival ?? (firstVisit ? 'forest' : 'square');
    markVisited(character.id);
    this.world = new TownWorld(TOWN_SPAWN[arrival]);

    this.add.image(0, 0, TOWN_CITY).setOrigin(0, 0).setScale(TOWN_SCALE).setDepth(DEPTH.plate);
    addTownCentre(this, DEPTH.plate + 1);
    addOccluders(this);
    this.buildPeople();
    for (const sign of addSigns(this, DEPTH.signs, t)) this.labels.push({ text: sign.text, key: sign.key, room: sign.room });

    const look = registerHeroLook(this, character.classId, character.look, wornGearLook(character.bag));
    this.heroAnims = { idle: look.idle, run: look.run };
    this.heroShadow = this.add.image(0, 0, TEX.shadow).setDepth(DEPTH.shadow).setScale(...heroShadowScale(look));
    this.hero = fitHeroSprite(this.add.sprite(this.world.x, this.world.y, look.idle, 0), look);
    this.hero.play(look.idle);
    this.hero.setFlipX(this.world.faceX < 0);
    this.bubble = this.add.image(0, 0, hubKey('bubble')).setDepth(DEPTH.marks).setScale(1.6).setVisible(false);
    if (arrival === 'forest') this.arrow = this.add.image(0, 0, hubKey('arrow')).setDepth(DEPTH.marks).setScale(1.6).setAlpha(0.9);

    this.ui = new HubUi(
      {
        interact: () => this.interact(),
        leave: () => this.leave(),
        enterStage: (stage) => this.enterStage(stage),
        closed: () => this.panelClosed(),
        click: () => sfx.play('select'),
        gearChanged: () => this.dressHero(),
      },
      { account: this.account, characterId: character.id },
    );
    this.ui.addLog(t('hud.log.welcome', { name: character.name }), 'system');
    this.ui.addLog(t(`hub.tip.${Math.floor(Math.random() * 4)}`), 'tip');
    // Sign and keeper names follow a language change made in Settings (the HTML HUD rebuilds itself).
    const relabel = () => {
      for (const label of this.labels) {
        if (!label.text.active) continue;
        label.text.setText(t(label.key));
        if (label.room) fitSign(label.text, label.room);
      }
    };
    const stopLang = onLangChange(relabel);
    // The game font may arrive after the town is drawn, at a different width: fit the signs again then.
    void document.fonts?.ready.then(() => {
      if (this.sys.isActive()) relabel();
    });
    this.admin = adminAllowed()
      ? new HubAdmin({
          account: this.account,
          characterId: character.id,
          opened: () => this.ui.close(),
          changed: () => {
            this.dressHero();
            this.ui.refresh();
          },
        })
      : null;
    const { x, y, faceX } = this.world;
    this.online = new HubOnline(
      this,
      { name: character.name, classId: character.classId, look: character.look, x, y, faceX },
      { shadow: DEPTH.shadow, label: DEPTH.labels },
      (status, count) => this.ui.setChannel(status, count),
    );

    this.setupInput();
    this.applySize();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applySize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.applySize, this);
      stopLang();
      this.ui.destroy();
      this.admin?.destroy();
      this.admin = null;
      this.online?.destroy();
      this.online = null;
    });

    // Back from a stage: the zone map opens with the next stage glowing, after the loot window if the run dropped anything.
    const openZone = data.openZone;
    const zoneMap = openZone ? () => this.ui.openWorldMap(character, { zone: openZone, stage: data.focusStage }) : null;
    if (!this.greet(arrival, zoneMap)) zoneMap?.();
    sfx.unlock();
    duckMusic(false);
    playMusic('title');
  }

  update(_time: number, delta: number): void {
    const seconds = Math.min(delta, 100) / 1000;
    this.clock += seconds;
    this.readInput();
    this.accumulator += seconds;
    let steps = 0;
    while (this.accumulator >= DT && steps < 4) {
      this.world.step();
      this.accumulator -= DT;
      steps++;
    }
    this.accumulator = Math.min(this.accumulator, DT);
    const alpha = this.accumulator / DT;
    const hx = Phaser.Math.Linear(this.world.prevX, this.world.x, alpha);
    const hy = Phaser.Math.Linear(this.world.prevY, this.world.y, alpha);
    this.draw(hx, hy);
    this.online?.update(this.world.x, this.world.y, this.world.faceX, this.world.moving);
    this.checkPlaces();
  }

  // ---------------------------------------------------------------- the people of the town

  private buildPeople(): void {
    const shadow = (x: number, y: number) => this.add.image(x * TOWN_SCALE, y * TOWN_SCALE - 1, TEX.shadow).setDepth(DEPTH.shadow).setScale(1.9, 1.5).setAlpha(0.8);
    for (const spot of TOWN_SPOTS) {
      const [x, y] = spot.at;
      let sprite: Phaser.GameObjects.Sprite | null = null;
      if (spot.sheet) {
        shadow(x, y);
        sprite = addTownActor(this, spot.sheet, x, y, spot.faceLeft ?? false);
      }
      const key = `hub.npc.${spot.id}.role`;
      const label = this.add
        .text(x * TOWN_SCALE, y * TOWN_SCALE - (spot.sheet ? NAME_LIFT : 20), t(key), textStyle(22, '#fff6dc', '600', { stroke: '#2a1a10', strokeThickness: 5 }))
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.labels)
        .setAlpha(0);
      this.labels.push({ text: label, key, near: [x * TOWN_SCALE, y * TOWN_SCALE] });
      this.keepers.push({ spot, sprite, label });
    }
    TOWN_FOLK.forEach((folk, i) => {
      shadow(folk.at[0], folk.at[1]);
      // Townsfolk face different ways so the square doesn't look like a parade.
      addTownActor(this, folk.sheet, folk.at[0], folk.at[1], i % 3 === 1 || folk.at[0] > 1000);
    });
  }

  // ---------------------------------------------------------------- input

  private setupInput(): void {
    const keyboard = this.input.keyboard;
    if (keyboard) {
      const K = Phaser.Input.Keyboard.KeyCodes;
      this.keys = keyboard.addKeys({ up: K.UP, down: K.DOWN, left: K.LEFT, right: K.RIGHT, w: K.W, a: K.A, s: K.S, d: K.D }, false) as Record<string, Phaser.Input.Keyboard.Key>;
      for (const key of ['E', 'SPACE', 'ENTER']) {
        keyboard.on(`keydown-${key}`, () => {
          if (!this.ui.isOpen) this.interact();
        });
      }
      keyboard.on('keydown-ESC', () => {
        if (this.ui.isOpen) this.ui.close();
      });
      keyboard.on('keydown-I', () => this.ui.toggleBag());
      keyboard.on('keydown-M', () => {
        sfx.setMuted(!sfx.isMuted());
        this.ui.addLog(t(sfx.isMuted() ? 'hud.log.muted' : 'hud.log.unmuted'), 'system');
      });
    }
    this.input.addPointer(1);
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      sfx.unlock();
      if (this.ui.isOpen || this.joy.id !== -1) return;
      this.joy = { ...this.joy, id: pointer.id, ox: pointer.x, oy: pointer.y, x: pointer.x, y: pointer.y };
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.id !== this.joy.id) return;
      this.joy.x = pointer.x;
      this.joy.y = pointer.y;
    });
    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
      if (this.ui.isOpen || dy === 0) return;
      this.zoomOut *= dy > 0 ? WHEEL_STEP : 1 / WHEEL_STEP;
      this.fitZoom();
      const resolution = Math.max(1, Math.min(3, this.zoom * 2 * (window.devicePixelRatio || 1)));
      for (const label of this.labels) label.text.setResolution(resolution);
      this.online?.setResolution(resolution);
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
    if (!this.ui.isOpen && k.left) {
      if (k.left.isDown || k.a.isDown) x -= 1;
      if (k.right.isDown || k.d.isDown) x += 1;
      if (k.up.isDown || k.w.isDown) y -= 1;
      if (k.down.isDown || k.s.isDown) y += 1;
    }
    const joy = this.joy;
    if (this.ui.isOpen) joy.id = -1;
    if (x !== 0 || y !== 0) {
      const length = Math.hypot(x, y);
      x /= length;
      y /= length;
    } else if (joy.id !== -1) {
      let dx = joy.x - joy.ox;
      let dy = joy.y - joy.oy;
      let length = Math.hypot(dx, dy);
      if (length > joy.radius) {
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
    this.ui.drawJoystick(joy.id !== -1, joy.ox, joy.oy, joy.x, joy.y, joy.radius);
  }

  /** The stage camera's zoom, or less after the wheel, but never less than the whole town filling the window. */
  private fitZoom(): void {
    const { width, height } = this.scale;
    const stage = Math.min(height / VIEW_HEIGHT, width / VIEW_MIN_WIDTH);
    const whole = Math.max(width / TOWN_W, height / TOWN_H, MIN_ZOOM);
    this.zoomOut = Phaser.Math.Clamp(this.zoomOut, Math.min(1, whole / stage), 1);
    this.zoom = Math.max(whole, stage * this.zoomOut);
    this.cameras.main.setZoom(this.zoom);
  }

  private applySize(): void {
    const { width, height } = this.scale;
    this.cameras.main.setSize(width, height);
    this.fitZoom();
    this.joy.radius = Math.max(44, Math.min(72, Math.min(width, height) * 0.1));
    const resolution = Math.max(1, Math.min(3, this.zoom * 2 * (window.devicePixelRatio || 1)));
    for (const label of this.labels) label.text.setResolution(resolution);
    this.online?.setResolution(resolution);
    this.ui.layout();
  }

  // ---------------------------------------------------------------- drawing

  private draw(hx: number, hy: number): void {
    const cam = this.cameras.main;
    const halfW = this.scale.width / 2 / this.zoom;
    const halfH = this.scale.height / 2 / this.zoom;
    const cx = halfW * 2 >= TOWN_W ? TOWN_W / 2 : Phaser.Math.Clamp(hx, halfW, TOWN_W - halfW);
    const cy = halfH * 2 >= TOWN_H ? TOWN_H / 2 : Phaser.Math.Clamp(hy - 40, halfH, TOWN_H - halfH);
    cam.centerOn(cx, cy);

    const anim = this.world.moving ? this.heroAnims.run : this.heroAnims.idle;
    if (this.hero.anims.currentAnim?.key !== anim) this.hero.play(anim);
    // Town walking is quicker than fighting speed: play the steps to match (see walkTimeScale).
    this.hero.anims.timeScale = this.world.moving ? walkTimeScale(this.character.classId, TOWN_SPEED) : 1;
    if (this.world.faceX < 0) this.hero.setFlipX(true);
    else if (this.world.faceX > 0) this.hero.setFlipX(false);
    this.hero.setPosition(hx, hy).setDepth(hy);
    this.heroShadow.setPosition(hx, hy - 1);

    // Keepers turn to face the hero when close; their names fade in nearby. Signs always show.
    for (const keeper of this.keepers) {
      if (!keeper.sprite) continue;
      const dx = hx - keeper.spot.at[0] * TOWN_SCALE;
      const dy = hy - keeper.spot.at[1] * TOWN_SCALE;
      keeper.sprite.setFlipX(Math.hypot(dx, dy) < 140 ? dx < 0 : (keeper.spot.faceLeft ?? false));
    }
    for (const label of this.labels) {
      if (!label.near) continue;
      const d = Math.hypot(label.near[0] - hx, (label.near[1] - hy) * 0.8);
      label.text.setAlpha(Phaser.Math.Linear(label.text.alpha, d < NAME_RANGE || this.spot?.at[0] === label.near[0] / TOWN_SCALE ? 1 : 0, 0.12));
    }

    // The talk bubble over whoever is in reach.
    if (this.spot) {
      const [sx, sy] = this.spot.at;
      const top = sy * TOWN_SCALE - (this.spot.sheet ? NAME_LIFT + 30 : 60);
      this.bubble.setVisible(!this.ui.isOpen).setPosition(sx * TOWN_SCALE + 22, top + Math.sin(this.clock * 5) * 3);
    } else {
      this.bubble.setVisible(false);
    }

    if (this.arrow) this.drawGuide(hx, hy);
    this.ui.setMinimapHero(hx / TOWN_SCALE, hy / TOWN_SCALE);
  }

  /** The first visit: an arrow by the hero points up the bridge, through the gate, to the fountain. */
  private drawGuide(hx: number, hy: number): void {
    const arrow = this.arrow;
    if (!arrow) return;
    const at = (i: number) => [TOWN_GUIDE[i][0] * TOWN_SCALE, TOWN_GUIDE[i][1] * TOWN_SCALE] as const;
    while (this.guideIndex < TOWN_GUIDE.length && Math.hypot(at(this.guideIndex)[0] - hx, at(this.guideIndex)[1] - hy) < 120) this.guideIndex++;
    if (this.guideIndex >= TOWN_GUIDE.length) {
      arrow.destroy();
      this.arrow = null;
      return;
    }
    const [tx, ty] = at(this.guideIndex);
    const angle = Math.atan2(ty - hy, tx - hx);
    const r = 56 + Math.sin(this.clock * 6) * 4;
    arrow.setPosition(hx + Math.cos(angle) * r, hy - 36 + Math.sin(angle) * r).setRotation(angle + Math.PI / 2);
  }

  // ---------------------------------------------------------------- places

  private checkPlaces(): void {
    if (this.ui.isOpen) return;
    const spot = this.world.nearestSpot();
    if (spot !== this.spot) {
      this.spot = spot;
      this.ui.setPrompt(spot ? t(spot.sheet ? 'hub.prompt' : 'hub.promptRead', { name: t(`hub.npc.${spot.id}.role`) }) : null);
    }
    if (this.world.inExit()) {
      if (this.exitArmed) {
        this.exitArmed = false;
        this.openWorldMap();
      }
    } else {
      this.exitArmed = true;
    }
  }

  /** The arrival's banner and messages; returns true when it opened the loot window (which runs `then` when it closes). */
  private greet(arrival: HubArrival, then: (() => void) | null): boolean {
    const last = this.character.lastRun;
    if (arrival === 'gate' && last && !last.seen) {
      const sub = last.levelAfter > last.levelBefore ? t('menu.lobby.levelUp', { from: last.levelBefore, to: last.levelAfter }) : undefined;
      this.ui.banner(t('menu.lobby.gotExp', { n: last.exp }), sub);
      this.ui.addLog(t('menu.lobby.gotExp', { n: last.exp }), 'level');
      if (sub) this.ui.addLog(sub, 'level');
      markLastRunSeen(this.account, this.character.id);
      // What the run dropped (docs/06-items-economy.md): shown once, over the town.
      const loot = last.loot;
      if (loot && (loot.coins > 0 || loot.items.length > 0 || Object.keys(loot.mats).length > 0)) {
        this.ui.openLoot(loot, then);
        return true;
      }
      return false;
    }
    if (arrival === 'forest') this.ui.banner(t('hub.banner.wake'), t('hub.banner.wakeSub'));
    else if (arrival === 'square') this.ui.banner(t('hub.banner.town'), t('hub.banner.townSub'));
    return false;
  }

  private interact(): void {
    const spot = this.spot;
    if (!spot) return;
    sfx.play('select');
    this.ui.openSpot(spot.id, this.character, spot.sheet ? npcHeadUrl(this, spot.sheet) : null);
  }

  private openWorldMap(): void {
    sfx.play('select');
    this.ui.openWorldMap(this.character);
  }

  private panelClosed(): void {
    // Step back up the bridge, so closing the map doesn't open it again straight away.
    if (this.world.inExit()) this.world.place(770 * TOWN_SCALE, 975 * TOWN_SCALE);
    this.spot = null;
  }

  /** Enter on a stage's info panel: the character's level and the stage's unlock are checked by the map; this starts the run. */
  private enterStage(stage: ZoneStage): void {
    // A double click or a held Enter must start the run once, not restart it.
    if (this.leaving) return;
    this.leaving = true;
    sfx.play('select');
    setActiveCharacter(this.account, this.character.id);
    const look = registerHeroLook(this, this.character.classId, this.character.look, wornGearLook(this.character.bag));
    const data: RunData = { classId: this.character.classId, charLevel: charLevel(this.character), look, mapId: stage.def.id, zoneStageId: stage.id };
    this.cameras.main.fadeOut(260, 20, 17, 28);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Run', data));
  }

  /** The worn gear changed in the bag: the hero shows it at once (composed once here, never per frame). */
  private dressHero(): void {
    const look = registerHeroLook(this, this.character.classId, this.character.look, wornGearLook(this.character.bag));
    if (look.idle === this.heroAnims.idle) return;
    this.heroAnims = { idle: look.idle, run: look.run };
    fitHeroSprite(this.hero, look).play(this.world.moving ? look.run : look.idle);
  }

  private leave(): void {
    this.scene.start('Title');
  }
}
