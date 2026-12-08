import Phaser from 'phaser';
import { NPC_SHEETS, TOWN_OCCLUDERS, TOWN_SCALE, TOWN_SIGNS, TOWN_WALK, type NpcSheetId, type Occluder } from '../data/town';
import { inPoly, inShape } from '../sim/town';
import { centreCover } from './townCentre';

/**
 * Town reference v4 drawing helpers (src/scenes/HubScene.ts): the city plate, the pieces of it drawn again over the hero
 * (occluders), the place signs, and the NPC sheets drawn at the HERO5 scale. Files come from tools/town-v4.mjs.
 */

export const TOWN_CITY = 'town-city';
export const npcKey = (id: NpcSheetId) => `town-npc-${id}`;
const signKey = (id: string) => `town-sign-${id}`;

/** HERO5 and the v4 NPCs share this: 192 px cells drawn at half size, feet on row 169 (town-reference-v4-npc.json contract). */
export const ACTOR_CELL = 192;
export const ACTOR_SCALE = 0.5;
export const ACTOR_ORIGIN_Y = 169 / 192;

export function preloadTownArt(scene: Phaser.Scene): void {
  const load = (key: string, file: string) => {
    if (!scene.textures.exists(key)) scene.load.image(key, file);
  };
  load(TOWN_CITY, 'assets/town/town_city.png');
  for (const sign of TOWN_SIGNS) load(signKey(sign.id), `assets/town/ui_label-${sign.id}.png`);
  for (const [id, sheet] of Object.entries(NPC_SHEETS)) {
    const key = npcKey(id as NpcSheetId);
    if (!scene.textures.exists(key)) scene.load.spritesheet(key, `assets/${sheet.file}.png`, { frameWidth: ACTOR_CELL, frameHeight: ACTOR_CELL });
  }
}

/** After loading: smooth filtering for the half-size NPC sheets (like the HERO5 sheets) and their held idle. */
export function setupTownArt(scene: Phaser.Scene): void {
  for (const id of Object.keys(NPC_SHEETS) as NpcSheetId[]) {
    const key = npcKey(id);
    if (!scene.textures.exists(key)) continue;
    const texture = scene.textures.get(key);
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    texture.setSmoothPixelArt(false);
    // Two identical frames (one neutral pose held, not breathing): 1 s each, as the manifest says.
    if (!scene.anims.exists(key)) scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, { start: 0, end: 1 }), frameRate: 1, repeat: -1 });
  }
  scene.textures.get(TOWN_CITY).setFilter(Phaser.Textures.FilterMode.LINEAR);
}

/** A person at a reference point, standing on its feet at the shared actor scale. */
export function addTownActor(scene: Phaser.Scene, id: NpcSheetId, x: number, y: number, faceLeft: boolean): Phaser.GameObjects.Sprite {
  const key = npcKey(id);
  const sprite = scene.add
    .sprite(x * TOWN_SCALE, y * TOWN_SCALE, key, 0)
    .setOrigin(0.5, ACTOR_ORIGIN_Y)
    .setScale(ACTOR_SCALE)
    .setDepth(y * TOWN_SCALE)
    .setFlipX(faceLeft);
  sprite.play({ key, startFrame: Math.floor(Math.random() * 2) });
  return sprite;
}

/** Is this plate colour the town's pink-grey paving (or lamplight on it)? */
function paving(r: number, g: number, b: number): boolean {
  return Math.max(r, g, b) - Math.min(r, g, b) < 58 && (r + g + b) / 3 > 135;
}

/**
 * Cuts each occluder out of the plate into its own texture and stands it at its foot line, so the hero walking behind a
 * statue, stall, gate or tree is covered by it. Pixels outside the outline are clear; with `key`, paving that lies on
 * walkable ground is cleared too, so only the object itself covers the hero.
 */
export function addOccluders(scene: Phaser.Scene): Phaser.GameObjects.Image[] {
  const plate = scene.textures.get(TOWN_CITY).getSourceImage() as HTMLImageElement;
  const out: Phaser.GameObjects.Image[] = [];
  for (const o of TOWN_OCCLUDERS) {
    const key = `town-occ-${o.id}`;
    if (!scene.textures.exists(key)) cutOccluder(scene, plate, o, key);
    const [x1, y1] = bounds(o);
    out.push(scene.add.image(x1 * TOWN_SCALE, y1 * TOWN_SCALE, key).setOrigin(0, 0).setScale(TOWN_SCALE).setDepth(o.foot * TOWN_SCALE));
  }
  return out;
}

function bounds(o: Occluder): [number, number, number, number] {
  const xs = o.poly.map((p) => p[0]);
  const ys = o.poly.map((p) => p[1]);
  return [Math.floor(Math.min(...xs)), Math.floor(Math.min(...ys)), Math.ceil(Math.max(...xs)), Math.ceil(Math.max(...ys))];
}

function cutOccluder(scene: Phaser.Scene, plate: HTMLImageElement, o: Occluder, key: string): void {
  const [x1, y1, x2, y2] = bounds(o);
  const w = x2 - x1;
  const h = y2 - y1;
  const texture = scene.textures.createCanvas(key, w, h);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.drawImage(plate, x1, y1, w, h, 0, 0, w, h);
  const image = ctx.getImageData(0, 0, w, h);
  const d = image.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x1 + x + 0.5;
      const py = y1 + y + 0.5;
      const i = (y * w + x) * 4;
      if (!inPoly(o.poly, px, py)) d[i + 3] = 0;
      else if (o.key && paving(d[i], d[i + 1], d[i + 2]) && TOWN_WALK.some((s) => inShape(s, px, py))) d[i + 3] = 0;
      // Where the rebuilt centre's ground covers the plate, so does it cover this piece of the plate.
      else d[i + 3] = Math.round(d[i + 3] * (1 - centreCover(px * TOWN_SCALE, py * TOWN_SCALE)));
    }
  }
  ctx.putImageData(image, 0, 0);
  texture.refresh();
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
}

/** The reference's five place signs, standing in the world where the reference has them, with our own names in the blank. */
/** Shrinks a sign's name to fit its blank (or back to full size when it fits): after drawing, a language change or the font arriving. */
export function fitSign(text: Phaser.GameObjects.Text, room: number): void {
  text.setScale(1);
  if (text.width > room) text.setScale(room / text.width);
}

export function addSigns(scene: Phaser.Scene, depth: number, label: (key: string) => string): { text: Phaser.GameObjects.Text; key: string; room: number }[] {
  const texts: { text: Phaser.GameObjects.Text; key: string; room: number }[] = [];
  for (const sign of TOWN_SIGNS) {
    const [rx, ry] = sign.rect;
    const [tx1, ty1, tx2, ty2] = sign.text;
    const x = rx * TOWN_SCALE;
    const y = ry * TOWN_SCALE;
    // Dark backing in the blank (the chrome leaves it clear), then the frame, then our name.
    scene.add
      .rectangle(x + tx1 * TOWN_SCALE, y + ty1 * TOWN_SCALE, (tx2 - tx1) * TOWN_SCALE, (ty2 - ty1) * TOWN_SCALE, 0x1d1a2b)
      .setOrigin(0, 0)
      .setDepth(depth);
    scene.add.image(x, y, signKey(sign.id)).setOrigin(0, 0).setScale(TOWN_SCALE).setDepth(depth + 1);
    const text = scene.add
      .text(x + ((tx1 + tx2) / 2) * TOWN_SCALE, y + ((ty1 + ty2) / 2) * TOWN_SCALE, label(sign.key), {
        // Prompt is the game's font (index.html); the others stand in until it has loaded.
        fontFamily: '"Prompt", "Noto Sans Thai", system-ui, sans-serif',
        fontSize: `${15 * TOWN_SCALE}px`,
        fontStyle: '600',
        color: '#fff4d6',
        stroke: '#2a1a10',
        strokeThickness: 3 * TOWN_SCALE,
      })
      .setOrigin(0.5, 0.52)
      .setDepth(depth + 2);
    // Long names (Thai or English) shrink to fit the blank.
    const room = (tx2 - tx1 - 6) * TOWN_SCALE;
    fitSign(text, room);
    texts.push({ text, key: sign.key, room });
  }
  return texts;
}

/** An NPC's head from the first frame of its sheet (portraitCropNative), as an image URL for the talk window. */
export function npcHeadUrl(scene: Phaser.Scene, id: NpcSheetId): string | null {
  const key = npcKey(id);
  if (!scene.textures.exists(key)) return null;
  const source = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const [x1, y1, x2, y2] = NPC_SHEETS[id].head;
  const side = Math.max(x2 - x1, y2 - y1);
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, x1 + (x2 - x1 - side) / 2, y1, side, side, 0, 0, side, side);
  return canvas.toDataURL();
}
