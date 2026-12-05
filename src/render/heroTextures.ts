import Phaser from 'phaser';
import { appearanceId, type Appearance } from '../data/appearance';
import type { ClassId } from '../data/classes';
import { HERO_ANIMS, type Box, type ClassRig, type HeroAnim } from '../data/heroAnchors';
import { gearLookKey, hatArtFile, NO_GEAR_LOOK, offhandArtFile, weaponArtFile, type GearLook } from '../data/gearLooks';
import { heroSheetScale, SHEETS, SHEET_FRAME, sheetFeetRow, sheetOriginY } from './assets';
import { composeGear, type GearArt } from './heroGear';
import { sheetRig, type PosePoints } from './heroRigHd';
import { buildPartMap, findShifts, hasLookParts, overlayPartMap, paintLook, type PartMap, type SheetPixels } from './heroStyle';
import { CLASS_LOOK, type HeroLook } from './looks';

/**
 * Turns a class's sprite sheets plus a character's looks and worn gear into ready-to-draw canvases (for the
 * menu preview and the bag) and Phaser textures with animations (for the village and the run). Results are
 * cached per class, look and gear, so equipping something recomposes once, never per frame.
 *
 * Sheets come with 64 px frames, the sharper 128 px frames (N51) or the HERO5 192 px frames, the larger ones
 * drawn at half size (assets.ts heroSheetScale): the frame size is the sheet's height. A class whose sheets differ
 * (an unfinished set) has the smaller ones enlarged to match, so every look of a class has one frame size.
 *
 * The HERO5 sheets have no looks table or weapon-free base art yet (docs/06 "HERO5"), so they're drawn as Codex
 * painted them: the character's chosen colors and worn gear don't change them until those exist.
 */

type Anim = HeroAnim;
const ANIMS: readonly Anim[] = HERO_ANIMS;

type Image = CanvasImageSource & { width: number; height: number };

/** Where the loaded sheet images come from (Phaser's texture manager once the Boot scene is done). */
export type SheetSource = (key: string) => Image;
/** Optional art by file name (without .png), or null when it isn't delivered (the game draws a stand-in). */
export type ArtSource = (file: string) => Image | null;

interface ClassCache {
  /** Frame size of every sheet below: the largest among the class's sheets (64, or 128 for the HD art). */
  cell: number;
  sheets: Record<Anim, SheetPixels>;
  /** Skin, hair and eye pixels with the head's move per frame; null when neither looks nor gear are drawn. */
  maps: Record<Anim, PartMap> | null;
  /** True when these are Codex's weapon-free base sheets (`hero_<class>_base_*`, docs/06 art spec). */
  base: boolean;
  /** A character's skin, hair, eyes and face can be drawn (heroStyle has this class's table for `cell`). */
  paint: boolean;
  /** Worn gear can be drawn. On the HD sheets that needs the weapon-free base art. */
  dress: boolean;
  rig: ClassRig;
  /** Codex's measured points per pose (HERO5). */
  points: Partial<Record<Anim, PosePoints[]>>;
  /** World px from the feet to the top of idle frame 0. */
  height: number;
  /**
   * The class's own HD sheets (weapon, shield or hat drawn in) next to the HD base sheets above. They're shown
   * while nothing worn changes the class's look, because the gear art is still the 1× art blown up ×2 and would
   * put a blocky sword on the sharp body (owner, 2026-12-05). Null on 64 px sets and without HD base sheets.
   */
  own: { sheets: Record<Anim, SheetPixels>; maps: Record<Anim, PartMap> | null } | null;
}

/** Composed looks kept at most; the oldest is dropped (its Phaser textures stay registered). */
const LOOK_CACHE_SIZE = 32;

const classCache = new Map<ClassId, ClassCache>();
const lookCache = new Map<string, Record<Anim, HTMLCanvasElement>>();
const artCache = new Map<string, SheetPixels | null>();
let source: SheetSource | null = null;
let artSource: ArtSource = () => null;

export function setSheetSource(next: SheetSource, art?: ArtSource): void {
  source = next;
  if (art) artSource = art;
}

/** Reads the class sheets and the optional gear art from a scene's textures (they're shared by every scene). */
export function useSceneSheets(scene: Phaser.Scene): void {
  const textures = scene.textures;
  setSheetSource(
    (key) => textures.get(key).getSourceImage() as HTMLImageElement,
    (file) => (textures.exists(file) ? (textures.get(file).getSourceImage() as HTMLImageElement) : null),
  );
}

/** File name (without .png) of a weapon-free base sheet. BootScene loads it under the same key when it exists. */
export function baseSheetFile(classId: ClassId, anim: Anim): string {
  return `hero_${classId}_base_${anim}_${SHEETS[CLASS_LOOK[classId][anim]].frames}f`;
}

/** Every optional file the hero gear can use: base sheets, weapon, hat and left-hand art. */
export function heroGearArtFiles(files: readonly string[]): string[] {
  const names = new Set(files.map((f) => f.replace(/\.png$/, '')));
  return [...names].filter((n) => /^hero_[a-z]+_base_[a-z]+_\d+f$/.test(n) || /^(wpn|hat|off)_[a-z0-9_]+$/.test(n));
}

function readPixels(image: Image): SheetPixels {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { width: canvas.width, height: canvas.height, data };
}

function artPixels(file: string): SheetPixels | null {
  if (!artCache.has(file)) {
    const image = artSource(file);
    artCache.set(file, image ? readPixels(image) : null);
  }
  return artCache.get(file) ?? null;
}

const GEAR_ART: GearArt = {
  weapon: (id) => artPixels(weaponArtFile(id)),
  hat: (id, classId) => artPixels(`${hatArtFile(id)}_${classId}`) ?? artPixels(hatArtFile(id)),
  offhand: (id) => artPixels(offhandArtFile(id)),
};

/**
 * A sheet with smaller frames, nearest-neighbour enlarged to `cell` px frames (64 px art in an unfinished HD set).
 * It moves so its feet end on the same row as the bigger art's (row 54 becomes 108 on 128 px frames, 168 on 192).
 */
function enlarge(sheet: SheetPixels, cell: number): SheetPixels {
  const native = sheet.height;
  if (native >= cell) return sheet;
  const k = cell / native;
  const width = Math.round(sheet.width / native) * cell;
  const data = new Uint8ClampedArray(width * cell * 4);
  const offset = sheetFeetRow(cell) - ((sheetFeetRow(native) + 1) * k - 1);
  for (let y = 0; y < cell; y++) {
    const sy = Math.floor((y - offset) / k);
    if (sy < 0) continue;
    if (sy >= native) continue;
    for (let x = 0; x < width; x++) {
      const si = (sy * sheet.width + Math.floor(x / k)) * 4;
      data.set(sheet.data.subarray(si, si + 4), (y * width + x) * 4);
    }
  }
  return { width, height: cell, data };
}

function classData(classId: ClassId): ClassCache {
  let cached = classCache.get(classId);
  if (cached) return cached;
  if (!source) throw new Error('setSheetSource() must run before hero looks are drawn');
  const look = CLASS_LOOK[classId];
  const read = source;
  const own = ANIMS.map((anim) => read(look[anim]));
  const baseImages = ANIMS.map((anim) => artSource(baseSheetFile(classId, anim)));
  const biggest = (images: readonly (Image | null)[]) => Math.max(...images.map((image) => image?.height ?? 0));
  // Codex's weapon-free sheets win once all four exist; until then the class sheets (sword or staff drawn in).
  // Sharper class sheets win over older base sheets: the HD art can land before its base art.
  const base = baseImages.every((image) => image !== null) && biggest(baseImages) >= biggest(own);
  const images = (base ? baseImages : own) as Image[];
  const cell = biggest(images);
  const sheets = Object.fromEntries(ANIMS.map((anim, i) => [anim, enlarge(readPixels(images[i]), cell)])) as Record<Anim, SheetPixels>;
  const { rig, shifts, points = {} } = sheetRig(classId, cell);
  const paint = hasLookParts(classId, cell);
  // heroBridge only knows the weapons drawn into the 64 px sheets, so the HD class sheets keep their own gear.
  const dress = base || cell === SHEET_FRAME;
  // Every frame's head is found by matching it against idle frame 0, so the looks follow the head in every pose. On HD
  // sheets the hat and clothes follow Codex's brim table instead: it tracks the hat line, not a face that leans (the
  // Mage's attack drops its face about 7 px and its brim 1), so the looks keep the matched shifts (lookShifts).
  const mapFor = (anim: Anim): PartMap => {
    const table = shifts[anim];
    const found = !table || paint ? findShifts(classId, sheets.idle, sheets[anim], cell) : table;
    const map = buildPartMap(classId, sheets[anim], found, cell, anim);
    return table ? { ...map, shifts: table, lookShifts: found } : map;
  };
  const maps = paint || dress ? (Object.fromEntries(ANIMS.map((anim) => [anim, mapFor(anim)])) as Record<Anim, PartMap>) : null;
  const ownSheets =
    base && cell > SHEET_FRAME && own.every((image) => image.height === cell)
      ? (Object.fromEntries(ANIMS.map((anim, i) => [anim, readPixels(own[i])])) as Record<Anim, SheetPixels>)
      : null;
  // The class sheets are the base sheets with the class's own gear drawn on top: the base map, kept to the pixels
  // they share (plus what the table allows on redrawn ones), recolors skin, hair and eyes without touching the hat or sword.
  const ownMaps =
    ownSheets && paint && maps
      ? (Object.fromEntries(ANIMS.map((anim) => [anim, overlayPartMap(classId, maps[anim], sheets[anim], ownSheets[anim], cell, anim)])) as Record<Anim, PartMap>)
      : null;
  const ownHd = ownSheets ? { sheets: ownSheets, maps: ownMaps } : null;
  const height = (sheetFeetRow(cell) + 1 - topRow(sheets.idle, cell)) * heroSheetScale(cell);
  cached = { cell, sheets, maps, base, paint, dress, rig, points, height, own: ownHd };
  classCache.set(classId, cached);
  return cached;
}

/** The first row of frame 0 with a drawn pixel. */
function topRow(sheet: SheetPixels, cell: number): number {
  for (let y = 0; y < cell; y++) {
    for (let x = 0; x < cell; x++) if (sheet.data[(y * sheet.width + x) * 4 + 3] > 0) return y;
  }
  return 0;
}

/** Frame size of a class's composed sheets: 64, 128 (N51) or 192 (HERO5); the bigger ones are drawn at half size. */
export function heroCell(classId: ClassId): number {
  return classData(classId).cell;
}

/** World px from a class's feet to the top of its head or hat, standing. */
export function heroHeight(classId: ClassId): number {
  return classData(classId).height;
}

/** The head (with its hat) on idle frame 0 in sheet px, when Codex measured it (HERO5), else null. */
export function heroHead(classId: ClassId): Box | null {
  return classData(classId).points.idle?.[0]?.head ?? null;
}

/**
 * True when a character's chosen looks (skin, hair, eyes, hair style, face) show on the class's sheets. The HERO5
 * sheets have no color table yet (their 64 colors are shared by hair, cape and armor), so they keep the art's look.
 */
export function heroShowsLooks(classId: ClassId): boolean {
  return classData(classId).paint;
}

/** Codex's measured points of a pose's frames (HERO5), else null. */
export function heroPosePoints(classId: ClassId, anim: Anim): readonly PosePoints[] | null {
  return classData(classId).points[anim] ?? null;
}

/** Hands and head on a class's composed sheets (heroAnchors.ts, doubled or Codex's table on HD sheets). */
export function heroRig(classId: ClassId): ClassRig {
  return classData(classId).rig;
}

function toCanvas(pixels: SheetPixels): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels.data), pixels.width, pixels.height), 0, 0);
  return canvas;
}

/** The class's own HD sheets when nothing worn changes its look (see ClassCache.own), else null. */
function ownSheetsFor(data: ClassCache, gear: GearLook): ClassCache['own'] {
  return data.own && Object.values(gear).every((part) => part === null) ? data.own : null;
}

/** Cache key of a composed look: looks or gear the class's sheets can't show don't make a new one. */
function lookKey(classId: ClassId, look: Appearance, gear: GearLook): string {
  const data = classData(classId);
  const dressed = data.dress && !ownSheetsFor(data, gear);
  return `${classId}-${data.paint ? appearanceId(look) : 'own'}-${dressed ? gearLookKey(gear) : 'own'}`;
}

/** The class's sheets drawn with a character's looks and worn gear (NO_GEAR_LOOK: the class's own gear). */
export function heroSheets(classId: ClassId, look: Appearance, gear: GearLook = NO_GEAR_LOOK): Record<Anim, HTMLCanvasElement> {
  const key = lookKey(classId, look, gear);
  let sheets = lookCache.get(key);
  if (!sheets) {
    const data = classData(classId);
    const own = ownSheetsFor(data, gear);
    sheets = Object.fromEntries(
      ANIMS.map((anim) => {
        const map = own ? own.maps?.[anim] : data.maps?.[anim];
        const source = own ? own.sheets[anim] : data.sheets[anim];
        const painted = data.paint && map ? paintLook(classId, source, map, look, data.cell) : source;
        const dressed =
          !own && data.dress && map
            ? composeGear({ classId, anim, source, painted, map, gear, base: data.base, art: GEAR_ART, cell: data.cell, rig: data.rig })
            : painted;
        return [anim, toCanvas(dressed)];
      }),
    ) as Record<Anim, HTMLCanvasElement>;
    lookCache.set(key, sheets);
    if (lookCache.size > LOOK_CACHE_SIZE) lookCache.delete(lookCache.keys().next().value as string);
  }
  return sheets;
}

export function sheetInfo(classId: ClassId, anim: Anim): { frames: number; fps: number; once: boolean } {
  const sheet = SHEETS[CLASS_LOOK[classId][anim]];
  return { frames: sheet.frames, fps: sheet.fps, once: sheet.once ?? false };
}

/**
 * Registers the character's sheets as Phaser textures and looping animations (same key for both, like
 * the class sheets) and returns them as the HeroLook the village and the run draw the hero with.
 */
export function registerHeroLook(scene: Phaser.Scene, classId: ClassId, look: Appearance, gear: GearLook = NO_GEAR_LOOK): HeroLook {
  const id = lookKey(classId, look, gear);
  const cell = heroCell(classId);
  const keys = {} as Record<Anim, string>;
  let sheets: Record<Anim, HTMLCanvasElement> | null = null;
  for (const anim of ANIMS) {
    const key = `hero-${id}-${anim}`;
    keys[anim] = key;
    if (scene.textures.exists(key)) continue;
    sheets ??= heroSheets(classId, look, gear);
    const texture = scene.textures.addCanvas(key, sheets[anim]);
    if (!texture) continue;
    const { frames, fps, once } = sheetInfo(classId, anim);
    addSheetFrames(texture, cell, frames);
    if (!scene.anims.exists(key)) {
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, { start: 0, end: frames - 1 }), frameRate: fps, repeat: once ? 0 : -1 });
    }
  }
  return { ...keys, tint: null, scale: heroSheetScale(cell), originY: sheetOriginY(cell), height: heroHeight(classId) };
}

/**
 * Cuts a hero sheet texture into its frames (one row of `cell` px squares). The 128 and 192 px sheets are drawn at
 * half size, so they're filtered smoothly like the skill icons: a crisp pixel grid would shimmer at that size.
 */
export function addSheetFrames(texture: Phaser.Textures.Texture, cell: number, frames: number): void {
  for (let i = 0; i < frames; i++) texture.add(i, 0, i * cell, 0, cell, cell);
  if (cell > SHEET_FRAME) {
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    texture.setSmoothPixelArt(false);
  }
}

/** Height of the first heroes, whose ground shadow is 34 × 9.6 px (TEX.shadow at (34 / 24, 1.2)). */
const SHADOW_HERO_HEIGHT = 46;

/** The ground shadow's scale for a hero look: wider for the taller HERO5 heroes, up to 1.5 times. */
export function heroShadowScale(look: Pick<HeroLook, 'height'>): [number, number] {
  const k = Math.min(1.5, Math.max(1, look.height / SHADOW_HERO_HEIGHT));
  return [(34 / 24) * k, 1.2 * k];
}

/** Stands a hero sprite on its feet at the size its look is drawn at (128 and 192 px sheets at half size). */
export function fitHeroSprite<T extends Phaser.GameObjects.Sprite>(sprite: T, look: HeroLook): T {
  return sprite.setOrigin(0.5, look.originY).setScale(look.scale);
}
