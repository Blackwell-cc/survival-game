import Phaser from 'phaser';
import { charLevel, listCharacters, markLastRunSeen, setActiveCharacter, type Character } from '../characters';
import { DEFAULT_APPEARANCE } from '../data/appearance';
import {
  GATE_X,
  HUB_H,
  HUB_PIECES,
  HUB_SPAWN,
  HUB_SPOTS,
  HUB_W,
  HUB_WALKERS,
  TOWN,
  type HubArrival,
  type HubPieceKind,
  type HubSpot,
  type HubSpotId,
  type NpcLook,
} from '../data/hub';
import type { ZoneId, ZoneStage, ZoneStageId } from '../data/zones';
import { onLangChange, t } from '../i18n';
import { HubOnline } from '../net/hubOnline';
import { PROP_ORIGIN_Y, SHEET_ORIGIN_Y, walkTimeScale } from '../render/assets';
import { fitHeroSprite, heroShadowScale, registerHeroLook, useSceneSheets } from '../render/heroTextures';
import { CHIMNEY, FOUNTAIN_BOWL, FOUNTAIN_POOL, LAMP_LIGHT, hubKey, isHubArt, makeHubArt } from '../render/hubArt';
import { addHubGround } from '../render/hubGround';
import { duckMusic, playMusic } from '../render/music';
import * as sfx from '../render/sfx';
import { TEX, makeRunTextures } from '../render/textures';
import { textStyle } from '../render/ui';
import { DT } from '../sim/constants';
import { wornGearLook } from '../sim/gearLook';
import { HUB_SPEED, HubWorld, buildHub, type HubLayout } from '../sim/hub';
import { adminAllowed } from '../ui/adminPanel';
import { HubAdmin } from '../ui/hubAdmin';
import { HubUi } from '../ui/hubUi';
import type { RunData } from './RunScene';

/**
 * The hub village (docs/03-stages-monsters.md "หมู่บ้านกลาง"): the hero walks about town, talks to
 * the shopkeepers and leaves through the north gate for the world map. Same camera scale as a run.
 * The rules live in src/sim/hub.ts, the layout in src/data/hub.ts, the HTML panels in src/ui/hubUi.ts.
 */

/** Same fixed camera as the run (RunScene VIEW_HEIGHT / VIEW_MIN_WIDTH): the hero is the same size everywhere. */
const VIEW_HEIGHT = 640;
const VIEW_MIN_WIDTH = 440;
const DEPTH = { grass: -4e6, ground: -3e6, flat: -2e6, shadow: -1e6, labels: 1e7, marks: 1e7 + 1 };
/** Pieces the hero can walk behind: they turn see-through while the hero is hidden. */
const FADES = new Set<HubPieceKind>(['house', 'houseBlue', 'inn', 'potionShop', 'smithy', 'guildHall', 'gate', 'wardrobeTent', 'pineA', 'pineB', 'treeRound', 'fountain', 'questBoard', 'marketBoard', 'well', 'stallRed', 'stallBlue', 'stallGreen', 'tent']);

/**
 * Codex's painted village pieces (art/prompts/10-hub-village.md, night task N1a). Each loads under the
 * code-drawn piece's texture key, same size and foot row, so makeHubArt skips it. The rest stay code-drawn.
 */
const PAINTED: Partial<Record<HubPieceKind, string>> = {
  house: 'prop_hub_house_red',
  houseBlue: 'prop_hub_house_blue',
  inn: 'prop_hub_inn',
  potionShop: 'prop_hub_potion_shop',
  smithy: 'prop_hub_smithy',
  guildHall: 'prop_hub_guild_hall',
  gate: 'prop_hub_gate',
  wardrobeTent: 'prop_hub_wardrobe_tent',
  stallRed: 'prop_hub_stall_red',
  stallBlue: 'prop_hub_stall_blue',
  stallGreen: 'prop_hub_stall_green',
  questBoard: 'prop_hub_quest_board',
  marketBoard: 'prop_hub_market_board',
  fountain: 'prop_hub_fountain',
  // N1b village props
  wallH: 'prop_hub_wall',
  wallPost: 'prop_hub_wall_post',
  lamp: 'prop_hub_lamp',
  bench: 'prop_hub_bench',
  planter: 'prop_hub_planter',
  dummy: 'prop_hub_dummy',
  anvil: 'prop_hub_anvil',
  hay: 'prop_hub_hay',
  signpost: 'prop_hub_signpost',
  weaponRack: 'prop_hub_weapon_rack',
  well: 'prop_hub_well',
};

/** Codex's NPC idle sheets (night task N1c, 2 frames of 64×64, same feet row as the heroes). All eight village keepers have one. */
const NPC_SHEETS: Partial<Record<HubSpotId, string>> = {
  guard: 'npc_guard_idle_2f',
  potion: 'npc_apothecary_idle_2f',
  trainer: 'npc_trainer_idle_2f',
  smith: 'npc_blacksmith_idle_2f',
  wardrobe: 'npc_stylist_idle_2f',
  merchant: 'npc_merchant_idle_2f',
  elder: 'npc_elder_idle_2f',
  inn: 'npc_innkeeper_idle_2f',
};
const npcSheetKey = (id: HubSpotId) => `hub-npc-${id}`;

/** Field props shared with the run map: file and the origin Y that stands the art on its foot point. */
const FIELD: Partial<Record<HubPieceKind, { file: string; originY: number }>> = {
  pineA: { file: 'prop_tree_pine_a', originY: 120 / 128 },
  pineB: { file: 'prop_tree_pine_b', originY: 112 / 128 },
  treeRound: { file: 'prop_tree_round', originY: 114 / 128 },
  bush: { file: 'prop_bush', originY: 50 / 64 },
  rockBig: { file: 'prop_rock_big', originY: 81 / 96 },
  rockSmall: { file: 'prop_rock_small', originY: 35 / 48 },
  fence: { file: 'prop_fence', originY: 50 / 64 },
  pond: { file: 'prop_pond', originY: 0.5 },
  flowers: { file: 'prop_flowers', originY: 0.5 },
  grassTuft: { file: 'prop_grass_tuft', originY: 0.5 },
  standingStone: { file: 'prop_standing_stone', originY: 60 / 64 },
  tent: { file: 'prop_camp_tent', originY: 82 / 96 },
  campfire: { file: 'prop_campfire', originY: 37 / 48 },
  crate: { file: 'prop_crate', originY: PROP_ORIGIN_Y.crate ?? 41 / 48 },
  barrel: { file: 'prop_barrel', originY: PROP_ORIGIN_Y.barrel ?? 39 / 48 },
};
const fieldKey = (kind: HubPieceKind) => `field-${kind}`;

/** Names shown over the places of the village when the hero comes near. */
const PLACE_LABELS: { key: string; x: number; y: number }[] = [
  { key: 'hub.place.gate', x: GATE_X, y: TOWN.top - 222 },
  { key: 'hub.place.townGate', x: GATE_X, y: TOWN.bottom - 222 },
  { key: 'hub.place.inn', x: 1080, y: 462 },
  { key: 'hub.place.potion', x: 900, y: 812 },
  { key: 'hub.place.quest', x: 1660, y: 862 },
  { key: 'hub.place.fountain', x: 1500, y: 940 },
  { key: 'hub.place.guild', x: 2130, y: 776 },
  { key: 'hub.place.smithy', x: 850, y: 1290 },
  { key: 'hub.place.wardrobe', x: 1210, y: 1330 },
  { key: 'hub.place.market', x: 2080, y: 1336 },
  { key: 'hub.place.camp', x: 990, y: 2950 },
];
const LABEL_RANGE = 380;

/** Where the hero should walk first: through the forest to the south gate, then to the fountain. */
const GUIDE: [number, number][] = [
  [1170, 2960],
  [1340, 2790],
  [1630, 2640],
  [1700, 2440],
  [1570, 2230],
  [1510, 2060],
  [GATE_X, 1860],
  [GATE_X, 1340],
];

interface Anims {
  idle: string;
  run: string;
}

interface Cullable {
  obj: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
  x1: number;
  x2: number;
  y1: number;
  y2: number;
}

interface Fader extends Cullable {
  foot: number;
}

interface Npc {
  spot: HubSpot;
  sprite: Phaser.GameObjects.Sprite;
  label: Phaser.GameObjects.Text;
}

/** Who is in the village: set by the Title scene before it starts this one. */
let session: { account: string; characterId: string } | null = null;

export function setHubCharacter(account: string, characterId: string): void {
  session = { account, characterId };
}

export interface HubData {
  /** Where the hero appears; by default the forest camp on the first visit, then the fountain. */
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
    // Not remembering only means the forest walk happens again.
  }
}

let cachedLayout: HubLayout | null = null;

export class HubScene extends Phaser.Scene {
  private world!: HubWorld;
  private ui!: HubUi;
  /** Testing tools (dev server or ?admin only): src/ui/hubAdmin.ts. */
  private admin: HubAdmin | null = null;
  private character!: Character;
  private account = '';
  private hero!: Phaser.GameObjects.Sprite;
  private heroShadow!: Phaser.GameObjects.Image;
  private heroAnims: Anims = { idle: 'heroWarriorIdle', run: 'heroWarriorRun' };
  private grass!: Phaser.GameObjects.TileSprite;
  private cullables: Cullable[] = [];
  private faders: Fader[] = [];
  private npcs: Npc[] = [];
  private walkers: { sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Image }[] = [];
  private labels: { text: Phaser.GameObjects.Text; range: number; key?: string }[] = [];
  private bubble!: Phaser.GameObjects.Image;
  private arrow: Phaser.GameObjects.Image | null = null;
  private guideIndex = 0;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private joy = { id: -1, ox: 0, oy: 0, x: 0, y: 0, radius: 56 };
  private accumulator = 0;
  private zoom = 1;
  private clock = 0;
  private zone: 'forest' | 'town' = 'forest';
  /** The gate opens the world map once per visit to the passage, not every frame the hero stands in it. */
  private gateArmed = true;
  private spot: HubSpot | null = null;
  /** Other players in the village (online prototype); stays solo when no server answers. */
  private online: HubOnline | null = null;

  constructor() {
    super('Hub');
  }

  preload(): void {
    for (const [kind, look] of Object.entries(FIELD)) {
      const key = fieldKey(kind as HubPieceKind);
      if (look && !this.textures.exists(key)) this.load.image(key, `assets/${look.file}.png`);
    }
    for (const [kind, file] of Object.entries(PAINTED)) {
      const key = hubKey(kind as HubPieceKind);
      if (!this.textures.exists(key)) this.load.image(key, `assets/${file}.png`);
    }
    for (const [id, file] of Object.entries(NPC_SHEETS)) {
      const key = npcSheetKey(id as HubSpotId);
      if (!this.textures.exists(key)) this.load.spritesheet(key, `assets/${file}.png`, { frameWidth: 64, frameHeight: 64 });
    }
    if (!this.textures.exists('hub-novice-idle')) this.load.spritesheet('hub-novice-idle', 'assets/hero_novice_default_idle_2f.png', { frameWidth: 64, frameHeight: 64 });
    if (!this.textures.exists('hub-novice-run')) this.load.spritesheet('hub-novice-run', 'assets/hero_novice_default_run_4f.png', { frameWidth: 64, frameHeight: 64 });
  }

  create(data: HubData = {}): void {
    this.cullables = [];
    this.faders = [];
    this.npcs = [];
    this.walkers = [];
    this.labels = [];
    this.arrow = null;
    this.guideIndex = 0;
    this.joy = { id: -1, ox: 0, oy: 0, x: 0, y: 0, radius: 56 };
    this.accumulator = 0;
    this.clock = 0;
    this.gateArmed = true;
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
    for (const [key, frames, fps] of [['hub-novice-idle', 2, 2], ['hub-novice-run', 4, 10]] as const) {
      if (!this.anims.exists(key)) this.anims.create({ key, frames: this.anims.generateFrameNumbers(key, { start: 0, end: frames - 1 }), frameRate: fps, repeat: -1 });
    }
    for (const id of Object.keys(NPC_SHEETS) as HubSpotId[]) {
      const key = npcSheetKey(id);
      if (this.textures.exists(key) && !this.anims.exists(key)) this.anims.create({ key, frames: this.anims.generateFrameNumbers(key, { start: 0, end: 1 }), frameRate: 2, repeat: -1 });
    }

    cachedLayout ??= buildHub();
    const firstVisit = !hasVisited(character.id) && character.runs === 0;
    const arrival: HubArrival = data.arrival ?? (firstVisit ? 'forest' : 'square');
    markVisited(character.id);
    this.world = new HubWorld(cachedLayout, HUB_SPAWN[arrival]);
    this.zone = this.world.zone();

    this.grass = this.add.tileSprite(0, 0, 64, 64, TEX.grass).setDepth(DEPTH.grass);
    for (const image of addHubGround(this, DEPTH.ground)) this.cullables.push({ obj: image, x1: image.x, x2: image.x + 256, y1: image.y, y2: image.y + 256 });
    this.buildPieces(cachedLayout);
    this.buildNpcs();
    this.buildWalkers();
    this.buildLabels();
    this.buildAmbience(cachedLayout);

    const look = registerHeroLook(this, character.classId, character.look, wornGearLook(character.bag));
    this.heroAnims = { idle: look.idle, run: look.run };
    this.heroShadow = this.add.image(0, 0, TEX.shadow).setDepth(DEPTH.shadow).setScale(...heroShadowScale(look));
    this.hero = fitHeroSprite(this.add.sprite(this.world.x, this.world.y, look.idle, 0), look);
    this.hero.play(look.idle);
    this.hero.setFlipX(this.world.faceX < 0);
    this.bubble = this.add.image(0, 0, hubKey('bubble')).setDepth(DEPTH.marks).setVisible(false);
    if (arrival === 'forest') this.arrow = this.add.image(0, 0, hubKey('arrow')).setDepth(DEPTH.marks).setAlpha(0.9);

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
    // The town's place names follow a language change made in Settings (the HTML HUD rebuilds itself).
    const stopLang = onLangChange(() => {
      for (const label of this.labels) if (label.key) label.text.setText(t(label.key));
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
    this.online = new HubOnline(this, { name: character.name, classId: character.classId, look: character.look, x, y, faceX }, { shadow: DEPTH.shadow, label: DEPTH.labels });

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

    this.greet(arrival);
    // Back from a stage: the zone map opens at once with the next stage glowing.
    if (data.openZone) this.ui.openWorldMap(character, { zone: data.openZone, stage: data.focusStage });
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

  // ---------------------------------------------------------------- building the village

  private pieceLook(kind: HubPieceKind): { key: string; originY: number } {
    if (isHubArt(kind)) return { key: hubKey(kind), originY: 1 };
    const field = FIELD[kind];
    return { key: fieldKey(kind), originY: field?.originY ?? 1 };
  }

  private buildPieces(layout: HubLayout): void {
    for (const piece of layout.pieces) {
      const def = HUB_PIECES[piece.kind];
      const look = this.pieceLook(piece.kind);
      const image = this.add.image(piece.x, piece.y, look.key).setOrigin(0.5, look.originY).setFlipX(piece.flip ?? false);
      image.setDepth(def.flat ? DEPTH.flat + piece.y / 1e4 : piece.y);
      const x1 = piece.x - image.width / 2;
      const y1 = piece.y - image.height * look.originY;
      const box = { obj: image, x1, x2: x1 + image.width, y1, y2: y1 + image.height };
      this.cullables.push(box);
      if (FADES.has(piece.kind)) this.faders.push({ ...box, foot: piece.y });
      if (def.flat || piece.kind === 'wallPost' || piece.kind === 'grassTuft') continue;
      const block = def.block;
      let w = 0;
      let h = 0;
      if (block && 'box' in block) {
        w = block.box.w * 1.06;
        h = Math.min(18, 8 + block.box.d * 0.15);
      } else if (block) {
        w = block.oval.rx * 2.5;
        h = Math.max(6, block.oval.ry * 1.3);
      } else {
        w = image.width * 0.7;
        h = 7;
      }
      const shadow = this.add.image(piece.x + 3, piece.y - 1, TEX.shadow).setDepth(DEPTH.shadow).setScale(w / 24, h / 8);
      this.cullables.push({ obj: shadow, x1: piece.x - w / 2, x2: piece.x + w / 2, y1: piece.y - h, y2: piece.y + h });
    }
  }

  /** An NPC's anims and how to stand its sprite: class bodies may be the HD sheets, drawn at half size. */
  private npcAnims(look: NpcLook): Anims & { scale: number; originY: number; height: number } {
    if (look.body === 'novice') return { idle: 'hub-novice-idle', run: 'hub-novice-run', scale: 1, originY: SHEET_ORIGIN_Y, height: 46 };
    return registerHeroLook(this, look.body, { ...DEFAULT_APPEARANCE, ...look.appearance });
  }

  private buildNpcs(): void {
    for (const spot of HUB_SPOTS) {
      if (!spot.npc) continue;
      const painted = npcSheetKey(spot.id);
      const anims = this.anims.exists(painted) ? { idle: painted, run: painted, scale: 1, originY: SHEET_ORIGIN_Y } : this.npcAnims(spot.npc);
      this.add.image(spot.x, spot.y - 1, TEX.shadow).setDepth(DEPTH.shadow).setScale(34 / 24, 1.2);
      const sprite = this.add
        .sprite(spot.x, spot.y, anims.idle, 0)
        .setOrigin(0.5, anims.originY)
        .setScale(anims.scale)
        .setDepth(spot.y)
        .setFlipX(spot.faceLeft ?? false);
      // Different start frames, so the village doesn't breathe in step.
      sprite.play({ key: anims.idle, startFrame: Math.floor(Math.random() * 2) });
      const label = this.add
        .text(spot.x, spot.y - 50, t(`hub.npc.${spot.id}.role`), textStyle(10, '#fff6dc', '600', { stroke: '#2a1a10', strokeThickness: 3 }))
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.labels)
        .setAlpha(0);
      this.labels.push({ text: label, range: 220, key: `hub.npc.${spot.id}.role` });
      this.npcs.push({ spot, sprite, label });
    }
  }

  private buildWalkers(): void {
    HUB_WALKERS.forEach((walker, i) => {
      const anims = this.npcAnims(walker.look);
      const [fx, fy] = walker.from;
      const [tx, ty] = walker.to;
      const [shadowX, shadowY] = heroShadowScale(anims);
      const shadow = this.add.image(fx, fy - 1, TEX.shadow).setDepth(DEPTH.shadow).setScale((shadowX * 30) / 34, (shadowY * 1.1) / 1.2);
      const sprite = this.add.sprite(fx, fy, anims.run, 0).setOrigin(0.5, anims.originY).setScale(anims.scale).setDepth(fy).setFlipX(tx < fx);
      sprite.play(anims.run);
      const speed = 52;
      this.tweens.add({
        targets: sprite,
        x: tx,
        y: ty,
        duration: (Math.hypot(tx - fx, ty - fy) / speed) * 1000,
        delay: i * 900,
        hold: 1400,
        repeatDelay: 1400,
        yoyo: true,
        repeat: -1,
        onYoyo: () => sprite.setFlipX(tx > fx),
        onRepeat: () => sprite.setFlipX(tx < fx),
      });
      this.walkers.push({ sprite, shadow });
    });
  }

  private buildLabels(): void {
    for (const place of PLACE_LABELS) {
      const label = this.add
        .text(place.x, place.y, t(place.key), textStyle(14, '#ffe9a8', '600', { stroke: '#2a1a10', strokeThickness: 4 }))
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.labels)
        .setAlpha(0);
      this.labels.push({ text: label, range: LABEL_RANGE, key: place.key });
    }
  }

  /** Chimney smoke, water from the fountain, lamp glows and the camp fire. */
  private buildAmbience(layout: HubLayout): void {
    for (const piece of layout.pieces) {
      const chimney = CHIMNEY[piece.kind];
      if (chimney) {
        const x = piece.x + chimney.x;
        const y = piece.y + chimney.y;
        this.time.addEvent({ delay: chimney.big ? 260 : 900, loop: true, startAt: Math.random() * 800, callback: () => this.puff(x, y, chimney.big, piece.y) });
      }
      if (piece.kind === 'lamp') {
        const glow = this.add.image(piece.x + LAMP_LIGHT.x, piece.y + LAMP_LIGHT.y, hubKey('glow')).setBlendMode(Phaser.BlendModes.ADD).setDepth(piece.y + 1).setScale(0.7).setAlpha(0.32);
        this.tweens.add({ targets: glow, alpha: 0.18, duration: 1600 + Math.random() * 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.cullables.push({ obj: glow, x1: glow.x - 24, x2: glow.x + 24, y1: glow.y - 24, y2: glow.y + 24 });
      }
      if (piece.kind === 'campfire') {
        const glow = this.add.image(piece.x, piece.y - 14, hubKey('glow')).setBlendMode(Phaser.BlendModes.ADD).setDepth(piece.y + 1).setScale(1.4).setAlpha(0.4);
        this.tweens.add({ targets: glow, alpha: 0.22, scale: 1.25, duration: 240, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      if (piece.kind === 'fountain') {
        const bowlY = piece.y + FOUNTAIN_BOWL.y;
        const poolY = piece.y + FOUNTAIN_POOL.y;
        this.time.addEvent({
          delay: 70,
          loop: true,
          callback: () => {
            const side = Math.random() < 0.5 ? -1 : 1;
            const x = piece.x + side * (FOUNTAIN_BOWL.rx - 2 + Math.random() * 4);
            const drop = this.add.image(x, bowlY + 2, hubKey('drop')).setDepth(piece.y + 1).setAlpha(0.9);
            this.tweens.add({ targets: drop, y: poolY - 4 + Math.random() * 8, x: x + side * (3 + Math.random() * 5), alpha: 0.4, duration: 520, ease: 'Quad.easeIn', onComplete: () => drop.destroy() });
          },
        });
        this.time.addEvent({
          delay: 180,
          loop: true,
          callback: () => {
            const a = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random());
            const spark = this.add
              .image(piece.x + Math.cos(a) * FOUNTAIN_POOL.rx * r, poolY + Math.sin(a) * FOUNTAIN_POOL.ry * r, hubKey('drop'))
              .setDepth(piece.y + 1)
              .setTint(0xffffff)
              .setAlpha(0);
            this.tweens.add({ targets: spark, alpha: 0.9, duration: 260, yoyo: true, onComplete: () => spark.destroy() });
          },
        });
      }
    }
  }

  private puff(x: number, y: number, big: boolean, depth: number): void {
    const view = this.cameras.main.worldView;
    if (x < view.x - 100 || x > view.right + 100 || y < view.y - 200 || y > view.bottom + 100) return;
    const smoke = this.add
      .image(x + (Math.random() - 0.5) * 4, y, hubKey('smoke'))
      .setDepth(depth + 2)
      .setScale(big ? 0.7 : 0.5)
      .setAlpha(big ? 0.8 : 0.55);
    this.tweens.add({
      targets: smoke,
      y: y - (big ? 70 : 46) - Math.random() * 20,
      x: smoke.x + 14 + Math.random() * 16,
      scale: big ? 2 : 1.4,
      alpha: 0,
      duration: big ? 2400 : 2800,
      ease: 'Sine.easeOut',
      onComplete: () => smoke.destroy(),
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

  private applySize(): void {
    const { width, height } = this.scale;
    this.zoom = Math.min(height / VIEW_HEIGHT, width / VIEW_MIN_WIDTH);
    this.cameras.main.setSize(width, height).setZoom(this.zoom);
    this.grass.setSize(Math.ceil(width / this.zoom) + 256, Math.ceil(height / this.zoom) + 256);
    this.joy.radius = Math.max(44, Math.min(72, Math.min(width, height) * 0.1));
    const resolution = Math.max(1, Math.min(3, this.zoom * (window.devicePixelRatio || 1)));
    for (const label of this.labels) label.text.setResolution(resolution);
    this.online?.setResolution(resolution);
  }

  // ---------------------------------------------------------------- drawing

  private draw(hx: number, hy: number): void {
    const cam = this.cameras.main;
    const halfW = this.scale.width / 2 / this.zoom;
    const halfH = this.scale.height / 2 / this.zoom;
    const cx = Phaser.Math.Clamp(hx, halfW, HUB_W - halfW);
    const cy = Phaser.Math.Clamp(hy - 24, halfH, HUB_H - halfH);
    cam.centerOn(cx, cy);
    const gx = Math.floor(cx);
    const gy = Math.floor(cy);
    this.grass.setPosition(gx, gy);
    this.grass.tilePositionX = gx - this.grass.width / 2;
    this.grass.tilePositionY = gy - this.grass.height / 2;

    // Only what the camera can see is drawn.
    const vx1 = cx - halfW - 40;
    const vx2 = cx + halfW + 40;
    const vy1 = cy - halfH - 40;
    const vy2 = cy + halfH + 40;
    for (const c of this.cullables) c.obj.setVisible(c.x2 > vx1 && c.x1 < vx2 && c.y2 > vy1 && c.y1 < vy2);
    // Buildings and trees the hero walks behind turn see-through.
    for (const f of this.faders) {
      if (!f.obj.visible) continue;
      const hidden = hy < f.foot - 4 && hx > f.x1 + 6 && hx < f.x2 - 6 && hy - 40 < f.y2 && hy > f.y1 + 10;
      const target = hidden ? 0.5 : 1;
      if (f.obj.alpha !== target) f.obj.setAlpha(Phaser.Math.Linear(f.obj.alpha, target, 0.25) + (hidden ? -0.001 : 0.001));
      if (Math.abs(f.obj.alpha - target) < 0.02) f.obj.setAlpha(target);
    }

    const anim = this.world.moving ? this.heroAnims.run : this.heroAnims.idle;
    if (this.hero.anims.currentAnim?.key !== anim) this.hero.play(anim);
    // Town walking is quicker than fighting speed: play the steps to match (see walkTimeScale).
    this.hero.anims.timeScale = this.world.moving ? walkTimeScale(this.character.classId, HUB_SPEED) : 1;
    if (this.world.faceX < 0) this.hero.setFlipX(true);
    else if (this.world.faceX > 0) this.hero.setFlipX(false);
    this.hero.setPosition(hx, hy).setDepth(hy);
    this.heroShadow.setPosition(hx, hy - 1);

    for (const w of this.walkers) {
      w.sprite.setDepth(w.sprite.y);
      w.shadow.setPosition(w.sprite.x, w.sprite.y - 1);
    }

    // NPCs turn to face the hero when close; names fade in nearby.
    for (const npc of this.npcs) {
      const dx = hx - npc.spot.x;
      const dy = hy - npc.spot.y;
      const d = Math.hypot(dx, dy);
      if (d < 140) npc.sprite.setFlipX(dx < 0);
      else npc.sprite.setFlipX(npc.spot.faceLeft ?? false);
    }
    for (const { text, range } of this.labels) {
      const d = Math.hypot(text.x - hx, (text.y - hy) * 0.7);
      text.setAlpha(Phaser.Math.Linear(text.alpha, d < range ? 1 : 0, 0.12));
    }

    // The talk bubble over whoever is in reach.
    if (this.spot) {
      const top = this.spot.npc ? this.spot.y - 62 : this.spot.y - 100;
      this.bubble.setVisible(!this.ui.isOpen).setPosition(this.spot.x + 12, top + Math.sin(this.clock * 5) * 2);
    } else {
      this.bubble.setVisible(false);
    }

    if (this.arrow) this.drawGuide(hx, hy);
    this.ui.setMinimapHero(hx, hy);
  }

  /** The first walk: an arrow by the hero points along the road until the hero reaches the plaza. */
  private drawGuide(hx: number, hy: number): void {
    const arrow = this.arrow;
    if (!arrow) return;
    while (this.guideIndex < GUIDE.length && Math.hypot(GUIDE[this.guideIndex][0] - hx, GUIDE[this.guideIndex][1] - hy) < 110) this.guideIndex++;
    if (this.guideIndex >= GUIDE.length) {
      arrow.destroy();
      this.arrow = null;
      return;
    }
    const [tx, ty] = GUIDE[this.guideIndex];
    const angle = Math.atan2(ty - hy, tx - hx);
    const r = 34 + Math.sin(this.clock * 6) * 3;
    arrow.setPosition(hx + Math.cos(angle) * r, hy - 22 + Math.sin(angle) * r).setRotation(angle + Math.PI / 2);
  }

  // ---------------------------------------------------------------- places

  private checkPlaces(): void {
    const zone = this.world.zone();
    if (zone !== this.zone) {
      this.zone = zone;
      if (zone === 'town') this.ui.banner(t('hub.banner.town'), t('hub.banner.townSub'));
      else this.ui.banner(t('hub.banner.forest'));
    }
    if (this.ui.isOpen) return;
    const spot = this.world.nearestSpot();
    if (spot !== this.spot) {
      this.spot = spot;
      this.ui.setPrompt(spot ? t(spot.npc ? 'hub.prompt' : 'hub.promptRead', { name: t(`hub.npc.${spot.id}.role`) }) : null);
    }
    if (this.world.inGate()) {
      if (this.gateArmed) {
        this.gateArmed = false;
        this.openWorldMap();
      }
    } else {
      this.gateArmed = true;
    }
  }

  private greet(arrival: HubArrival): void {
    const last = this.character.lastRun;
    if (arrival === 'gate' && last && !last.seen) {
      const sub = last.levelAfter > last.levelBefore ? t('menu.lobby.levelUp', { from: last.levelBefore, to: last.levelAfter }) : undefined;
      this.ui.banner(t('menu.lobby.gotExp', { n: last.exp }), sub);
      this.ui.addLog(t('menu.lobby.gotExp', { n: last.exp }), 'level');
      if (sub) this.ui.addLog(sub, 'level');
      markLastRunSeen(this.account, this.character.id);
      // What the run dropped (docs/06-items-economy.md): shown once, over the village.
      const loot = last.loot;
      if (loot && (loot.coins > 0 || loot.items.length > 0 || Object.keys(loot.mats).length > 0)) this.ui.openLoot(loot);
      return;
    }
    if (arrival === 'forest') this.ui.banner(t('hub.banner.wake'), t('hub.banner.wakeSub'));
    else if (arrival === 'square') this.ui.banner(t('hub.banner.town'), t('hub.banner.townSub'));
  }

  private interact(): void {
    const spot = this.spot;
    if (!spot) return;
    sfx.play('select');
    this.ui.openSpot(spot.id, this.character);
  }

  private openWorldMap(): void {
    sfx.play('select');
    this.ui.openWorldMap(this.character);
  }

  private panelClosed(): void {
    // Step back out of the gate, so closing the map doesn't open it again straight away.
    if (this.world.inGate()) this.world.place(GATE_X, TOWN.top + 46);
    this.spot = null;
  }

  /** Enter on a stage's info panel: the character's level and the stage's unlock are checked by the map; this starts the run. */
  private enterStage(stage: ZoneStage): void {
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
