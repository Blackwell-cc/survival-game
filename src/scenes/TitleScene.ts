import Phaser from 'phaser';
import type { Character } from '../characters';
import { charLevel, setActiveCharacter } from '../characters';
import { fitHeroSprite, registerHeroLook, useSceneSheets } from '../render/heroTextures';
import { DEFAULT_APPEARANCE } from '../data/appearance';
import { zoneStageById } from '../data/zones';
import { wornGearLook } from '../sim/gearLook';
import { playMusic } from '../render/music';
import { loadPrologueArt } from '../render/prologueArt';
import * as sfx from '../render/sfx';
import { TEX, makeRunTextures } from '../render/textures';
import { Rng } from '../sim/rng';
import { Menu, type Screen } from '../ui/menu';
import { setHubCharacter } from './HubScene';
import type { RunData } from './RunScene';

/** A character that has never played a run starts in this stage instead of the village (C18): fight first, menus after. */
const FIRST_STAGE = 'meadow-1';

/** Field props drawn behind the menus (made by `npm run art` from art/incoming/prop_*.png). */
const PROPS = {
  treePineA: 'prop_tree_pine_a',
  treePineB: 'prop_tree_pine_b',
  treeRound: 'prop_tree_round',
  bush: 'prop_bush',
  rockBig: 'prop_rock_big',
  rockSmall: 'prop_rock_small',
  flowers: 'prop_flowers',
  grassTuft: 'prop_grass_tuft',
  tent: 'prop_camp_tent',
  campfire: 'prop_campfire',
  barrel: 'prop_barrel',
  crate: 'prop_crate',
  fence: 'prop_fence',
  pond: 'prop_pond',
  stone: 'prop_standing_stone',
  windmill: 'prop_windmill',
  sails: 'prop_windmill_sails',
} as const;
type PropKey = keyof typeof PROPS;

/** Codex's sunrise vista (art task N7, 480×270 art pixels): shown behind the menus when it has loaded. */
const TITLE_BG = 'titleBg';
const TITLE_BG_W = 480;
const TITLE_BG_H = 270;

/** Where the sails' hub sits on the windmill picture. */
const WINDMILL_HUB = { x: 89, y: 88 };

/**
 * The screen before a run: a lively slime field drawn by Phaser, with the HTML menus (sign-in,
 * character select, character creation, settings) on top. Starting a run hands the chosen character
 * to the Run scene.
 */
export class TitleScene extends Phaser.Scene {
  private menu: Menu | null = null;
  /** The warrior resting at the camp; only shown behind the sign-in screen, so it isn't mistaken for the hero being looked at. */
  private campHero: Phaser.GameObjects.Sprite | null = null;
  private screen: Screen = 'login';

  constructor() {
    super('Title');
  }

  preload(): void {
    if (!this.textures.exists(TITLE_BG)) this.load.image(TITLE_BG, 'assets/ui_title_bg.png');
    for (const [key, file] of Object.entries(PROPS)) {
      if (!this.textures.exists(`menu-${key}`)) this.load.image(`menu-${key}`, `assets/${file}.png`);
    }
  }

  /** Play was pressed: the next scene is starting. */
  private starting = false;

  create(): void {
    this.starting = false;
    makeRunTextures(this);
    useSceneSheets(this);
    this.drawField();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.drawField, this);
    this.menu = new Menu({
      play: (account, character) => this.play(account, character),
      prologue: (character) => this.prologue(character),
      click: () => {
        sfx.unlock();
        sfx.play('select');
      },
      screenShown: (screen) => {
        this.screen = screen;
        this.campHero?.setVisible(screen === 'login');
      },
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.drawField, this);
      this.menu?.destroy();
      this.menu = null;
    });
    // Starts on the first tap or key if the browser still blocks sound.
    playMusic('title');
  }

  /**
   * "Play" takes the character into the hub village; runs start from its north gate. A brand-new character (no run yet) goes
   * straight into the first stage instead, and reaches the village after it (C18: a new player should be fighting within seconds).
   */
  private play(account: string, character: Character): void {
    // Once: a double click must not start the next scene twice.
    if (this.starting) return;
    this.starting = true;
    sfx.unlock();
    sfx.play('select');
    setActiveCharacter(account, character.id);
    setHubCharacter(account, character.id);
    const first = character.runs === 0 ? zoneStageById(FIRST_STAGE) : null;
    if (!first) {
      this.scene.start('Hub');
      return;
    }
    const look = registerHeroLook(this, character.classId, character.look, wornGearLook(character.bag));
    const data: RunData = { classId: character.classId, charLevel: charLevel(character), look, mapId: first.def.id, zoneStageId: first.id, firstRun: true };
    this.scene.start('Run', data);
  }

  /**
   * The prologue (C20): the character's class as the level 99 Hero of Legend at the dragon's lair gate. Its art (Codex N54)
   * is loaded only now, so the menus and normal runs stay as light as before. Nothing of the character is changed.
   */
  private prologue(character: Character): void {
    if (this.starting) return;
    this.starting = true;
    sfx.unlock();
    sfx.play('select');
    void loadPrologueArt(this).then(() => {
      const data: RunData = { classId: character.classId, prologue: true };
      this.scene.start('Run', data);
    });
  }

  /** Rebuilds the field to fill the screen: grass, a ring of trees, a camp, a windmill, a pond and a few slimes. */
  private drawField(): void {
    this.tweens.killAll();
    this.children.removeAll(true);
    const { width, height } = this.scale;
    if (this.textures.exists(TITLE_BG)) {
      this.drawVista(width, height);
      return;
    }
    const zoom = Math.max(2, Math.round(Math.min(width, height) / 330));
    const cam = this.cameras.main;
    cam.setZoom(zoom);
    const w = Math.ceil(width / zoom);
    const h = Math.ceil(height / zoom);
    cam.centerOn(w / 2, h / 2);

    this.add.tileSprite(0, 0, w, h, TEX.grass).setOrigin(0, 0).setDepth(-10000);
    const rng = new Rng(11);
    const prop = (key: PropKey, x: number, y: number, flip = false) => {
      const image = this.add.image(Math.round(x), Math.round(y), `menu-${key}`).setOrigin(0.5, 1).setFlipX(flip);
      image.setDepth(image.y);
      return image;
    };
    const shadow = (x: number, y: number, rx: number) => this.add.ellipse(Math.round(x), Math.round(y) - 2, rx * 2, rx * 0.55, 0x1c3a14, 0.28).setDepth(-5000);

    // Ground details first so everything stands on them.
    for (let i = 0; i < Math.round((w * h) / 2600); i++) {
      const key: PropKey = rng.next() < 0.55 ? 'grassTuft' : 'flowers';
      prop(key, rng.next() * w, rng.next() * h).setDepth(-6000);
    }

    // A ring of trees: thick along the top, thinner down the sides.
    const trees: PropKey[] = ['treePineA', 'treePineB', 'treeRound'];
    for (let x = -30; x < w + 60; x += 34 + rng.int(18)) {
      const y = 40 + rng.int(36);
      shadow(x, y, 26);
      prop(trees[rng.int(3)], x, y, rng.next() < 0.5);
    }
    for (let x = -10; x < w + 40; x += 58 + rng.int(30)) prop(trees[rng.int(3)], x, 92 + rng.int(28), rng.next() < 0.5);
    for (const side of [0, 1]) {
      for (let y = 150; y < h + 90; y += 46 + rng.int(26)) {
        const x = side === 0 ? -6 + rng.int(36) : w + 6 - rng.int(36);
        shadow(x, y, 24);
        prop(rng.next() < 0.3 ? 'bush' : trees[rng.int(3)], x, y, side === 1);
      }
    }

    // Windmill on the right with turning sails.
    const mx = w * 0.8;
    const my = h * 0.42;
    shadow(mx, my, 50);
    const mill = prop('windmill', mx, my);
    const sails = this.add.image(mill.x - 96 + WINDMILL_HUB.x, mill.y - 192 + WINDMILL_HUB.y, 'menu-sails').setDepth(mill.depth + 1);
    this.tweens.add({ targets: sails, angle: 360, duration: 14000, repeat: -1 });
    prop('fence', mx - 70, my + 18);
    prop('fence', mx + 66, my + 20, true);

    // Camp on the left: tent, campfire, crates.
    const cx = w * 0.17;
    const cy = h * 0.6;
    shadow(cx, cy, 44);
    prop('tent', cx, cy);
    const fire = prop('campfire', cx + 56, cy + 22);
    this.tweens.add({ targets: fire, scaleY: 1.06, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    prop('crate', cx - 54, cy + 10);
    prop('barrel', cx - 40, cy + 26);

    // Pond and stones at the bottom.
    prop('pond', w * 0.78, h * 0.98).setDepth(-5500);
    prop('rockBig', w * 0.36, h * 0.93);
    prop('rockSmall', w * 0.42, h * 0.95);
    prop('stone', w * 0.6, h * 0.72);
    prop('rockSmall', w * 0.28, h * 0.36);
    prop('bush', w * 0.62, h * 0.3);

    // A few slimes hopping about.
    const slimes: { key: string; x: number; y: number }[] = [
      { key: 'slimeGreen', x: w * 0.3, y: h * 0.78 },
      { key: 'slimeGreen', x: w * 0.68, y: h * 0.62 },
      { key: 'slimePoison', x: w * 0.9, y: h * 0.82 },
    ];
    slimes.forEach((s, i) => {
      const slime = this.add.image(Math.round(s.x), Math.round(s.y), s.key).setOrigin(0.5, 1).setDepth(s.y);
      shadow(s.x, s.y, 11);
      this.tweens.add({ targets: slime, scaleX: 1.12, scaleY: 0.88, duration: 420, delay: i * 170, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: slime, x: slime.x + (i % 2 === 0 ? 26 : -22), duration: 3200 + i * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onYoyo: () => slime.toggleFlipX(), onRepeat: () => slime.toggleFlipX() });
    });

    // A warrior resting by the camp fire, so the field feels lived in.
    const look = registerHeroLook(this, 'warrior', DEFAULT_APPEARANCE);
    const hero = fitHeroSprite(this.add.sprite(Math.round(cx + 96), Math.round(cy + 30), look.idle, 0), look).setFlipX(true).setDepth(cy + 30);
    hero.play(look.idle);
    hero.setVisible(this.screen === 'login');
    this.campHero = hero;
  }

  /**
   * The painted vista, covering the screen. It snaps to a whole-number scale when that crops only a
   * little, so its pixels stay even; otherwise it scales freely to cover.
   */
  private drawVista(width: number, height: number): void {
    this.campHero = null;
    const cam = this.cameras.main;
    cam.setZoom(1);
    cam.centerOn(width / 2, height / 2);
    const cover = Math.max(width / TITLE_BG_W, height / TITLE_BG_H);
    const whole = Math.ceil(cover);
    const scale = whole / cover <= 1.2 ? whole : cover;
    // On tall screens keep the travellers and the village (lower left) in view rather than the sky.
    const x = Math.min(width / 2 + (TITLE_BG_W * scale - width) * 0.25, (TITLE_BG_W * scale) / 2);
    this.add.image(Math.round(x), Math.round(height / 2), TITLE_BG).setScale(scale).setDepth(-10000);
  }
}
