import Phaser from 'phaser';
import { GROUND_TILE_KEYS, groundTileUrl } from '../render/groundTiles';
import { makePendingSkillIcons } from '../render/pendingSkillIcons';
import { ITEM_SLOT_KEYS } from '../data/rarityLook';
import { addSheetFrames, heroGearArtFiles } from '../render/heroTextures';
import { RARITY_CHEST, gearIconFiles, hasArt } from '../render/optionalArt';
import { UI_KIT_KEYS, kitUrl } from '../render/uikit';
import { FOREST_PROPS, FOREST_SHEETS } from '../render/forestAssets';
import { STAGE_KIT_KEYS } from '../render/stageKitArt';
import { loadZoneArt } from '../render/zoneArt';
import { loadSlimeArt } from '../render/slimeArt';
import { loadMageFx } from '../render/mageFxArt';
import { MONSTER_SHEETS, PIXEL_ICONS, SHEETS, SKILL_ICON_IDS, SPRITES, skillIconKey, skillIconUrl, type SheetKey } from '../render/assets';

const FONT_TIMEOUT_MS = 2500;

/** Loads the sprites and sheets, then waits briefly for the Thai web font so the first text renders with it. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    for (const [key, url] of Object.entries(SPRITES)) this.load.image(key, url);
    // Hero sheets come with 64 px or, sharper, 128 px frames (docs/01 "ภาพคมขึ้น 2 เท่า"): loaded whole and cut
    // into frames by their height in create().
    for (const [key, sheet] of Object.entries(SHEETS)) this.load.image(key, sheet.url);
    for (const [key, sheet] of Object.entries(MONSTER_SHEETS)) {
      this.load.spritesheet(key, sheet.url, { frameWidth: sheet.frame, frameHeight: sheet.frame });
    }
    for (const id of SKILL_ICON_IDS) this.load.image(skillIconKey(id), skillIconUrl(id));
    for (const [key, url] of Object.entries(PIXEL_ICONS)) this.load.image(key, url);
    for (const key of UI_KIT_KEYS) this.load.image(key, kitUrl(key));
    for (const key of GROUND_TILE_KEYS) this.load.image(key, groundTileUrl(key));
    // Map 2 art is optional: a painted file in public/assets/ replaces the code-drawn stand-in (src/render/forestArt.ts).
    const present = new Set(__PUBLIC_ASSETS__);
    for (const sheet of FOREST_SHEETS) {
      if (present.has(`${sheet.key}.png`)) this.load.spritesheet(sheet.key, `assets/${sheet.key}.png`, { frameWidth: sheet.cell, frameHeight: sheet.cell });
    }
    for (const prop of Object.values(FOREST_PROPS)) {
      if (present.has(`${prop.key}.png`)) this.load.image(prop.key, `assets/${prop.key}.png`);
    }
    // The stage kits (Codex N42 meadow, N43 forest: src/render/stageKitArt.ts): patches, decals, props, road stamps, light.
    for (const key of STAGE_KIT_KEYS) if (present.has(`${key}.png`)) this.load.image(key, `assets/${key}.png`);
    // Zone stage art (bandits, the escort wagon, the Bandit Chief) is optional too (src/render/zoneArt.ts).
    loadZoneArt(this, present);
    // The slime family's painted animation and effect sheets (src/render/slimeArt.ts): only the files Codex has delivered.
    loadSlimeArt(this, present);
    // The mage's painted skill effects (src/render/mageFxArt.ts): only the files Codex has delivered.
    loadMageFx(this, present);
    for (const file of gearIconFiles()) this.load.image(file, `assets/${file}.png`);
    // Worn-gear art (docs/06 "แสดงของที่สวมบนตัวละคร"): weapon-free base sheets, weapons, hats, shields.
    for (const file of heroGearArtFiles(__PUBLIC_ASSETS__)) this.load.image(file, `assets/${file}.png`);
    // Optional art (src/render/optionalArt.ts): only what has been delivered.
    for (const key of [...ITEM_SLOT_KEYS, 'prop_chest_reward_closed', 'prop_chest_reward_open', ...Object.values(RARITY_CHEST).flatMap((c) => [c.closed, c.open])]) if (hasArt(key)) this.load.image(key, `assets/${key}.png`);
  }

  create(): void {
    // Skill icons are painted, not pixel art: smooth filtering keeps them clean when scaled.
    for (const id of SKILL_ICON_IDS) {
      const icon = this.textures.get(skillIconKey(id));
      icon.setFilter(Phaser.Textures.FilterMode.LINEAR);
      icon.setSmoothPixelArt(false);
    }
    makePendingSkillIcons(this, skillIconKey);
    for (const key of Object.keys(SHEETS) as SheetKey[]) {
      const sheet = SHEETS[key];
      const texture = this.textures.get(key);
      addSheetFrames(texture, texture.getSourceImage().height, sheet.frames);
      this.anims.create({
        key,
        frames: this.anims.generateFrameNumbers(key, { start: 0, end: sheet.frames - 1 }),
        frameRate: sheet.fps,
        repeat: sheet.once ? 0 : -1,
      });
    }
    const fontsReady = Promise.all([
      document.fonts.load('400 24px Prompt', 'กขค Aa'),
      document.fonts.load('600 24px Prompt', 'กขค Aa'),
    ]).catch(() => undefined);
    const timeout = new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS));
    void Promise.race([fontsReady, timeout]).then(() => this.scene.start('Title'));
  }
}
