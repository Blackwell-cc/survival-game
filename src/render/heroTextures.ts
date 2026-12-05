import type Phaser from 'phaser';
import { appearanceId, type Appearance } from '../data/appearance';
import type { ClassId } from '../data/classes';
import { gearLookKey, hatArtFile, NO_GEAR_LOOK, offhandArtFile, weaponArtFile, type GearLook } from '../data/gearLooks';
import { SHEETS, type SheetKey } from './assets';
import { composeGear, type GearArt } from './heroGear';
import { buildPartMap, findShifts, paintLook, type PartMap, type SheetPixels } from './heroStyle';
import { CLASS_LOOK, type HeroLook } from './looks';

/**
 * Turns a class's sprite sheets plus a character's looks and worn gear into ready-to-draw canvases (for the
 * menu preview and the bag) and Phaser textures with animations (for the village and the run). Results are
 * cached per class, look and gear, so equipping something recomposes once, never per frame.
 */

type Anim = 'idle' | 'run' | 'attack' | 'hurt';
const ANIMS: readonly Anim[] = ['idle', 'run', 'attack', 'hurt'];

type Image = CanvasImageSource & { width: number; height: number };

/** Where the loaded sheet images come from (Phaser's texture manager once the Boot scene is done). */
export type SheetSource = (key: SheetKey) => Image;
/** Optional art by file name (without .png), or null when it isn't delivered (the game draws a stand-in). */
export type ArtSource = (file: string) => Image | null;

interface ClassCache {
  sheets: Record<Anim, SheetPixels>;
  maps: Record<Anim, PartMap>;
  /** True when these are Codex's weapon-free base sheets (`hero_<class>_base_*`, docs/06 art spec). */
  base: boolean;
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

function classData(classId: ClassId): ClassCache {
  let cached = classCache.get(classId);
  if (cached) return cached;
  if (!source) throw new Error('setSheetSource() must run before hero looks are drawn');
  const look = CLASS_LOOK[classId];
  const read = source;
  // Codex's weapon-free sheets win once all four exist; until then the class sheets (sword or staff drawn in).
  const baseImages = ANIMS.map((anim) => artSource(baseSheetFile(classId, anim)));
  const base = baseImages.every((image) => image !== null);
  const sheets = Object.fromEntries(ANIMS.map((anim, i) => [anim, readPixels(base ? (baseImages[i] as Image) : read(look[anim]))])) as Record<Anim, SheetPixels>;
  // Every frame's head is found by matching it against idle frame 0, so the looks follow the head in every pose.
  const maps = Object.fromEntries(ANIMS.map((anim) => [anim, buildPartMap(classId, sheets[anim], findShifts(classId, sheets.idle, sheets[anim]))])) as Record<Anim, PartMap>;
  cached = { sheets, maps, base };
  classCache.set(classId, cached);
  return cached;
}

function toCanvas(pixels: SheetPixels): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels.data), pixels.width, pixels.height), 0, 0);
  return canvas;
}

const lookKey = (classId: ClassId, look: Appearance, gear: GearLook): string => `${classId}-${appearanceId(look)}-${gearLookKey(gear)}`;

/** The class's sheets drawn with a character's looks and worn gear (NO_GEAR_LOOK: the class's own gear). */
export function heroSheets(classId: ClassId, look: Appearance, gear: GearLook = NO_GEAR_LOOK): Record<Anim, HTMLCanvasElement> {
  const key = lookKey(classId, look, gear);
  let sheets = lookCache.get(key);
  if (!sheets) {
    const data = classData(classId);
    sheets = Object.fromEntries(
      ANIMS.map((anim) => {
        const painted = paintLook(classId, data.sheets[anim], data.maps[anim], look);
        const dressed = composeGear({ classId, anim, source: data.sheets[anim], painted, map: data.maps[anim], gear, base: data.base, art: GEAR_ART });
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
 * the class sheets) and returns them as a HeroLook the run can use in place of CLASS_LOOK.
 */
export function registerHeroLook(scene: Phaser.Scene, classId: ClassId, look: Appearance, gear: GearLook = NO_GEAR_LOOK): HeroLook {
  const id = lookKey(classId, look, gear);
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
    for (let i = 0; i < frames; i++) texture.add(i, 0, i * 64, 0, 64, 64);
    if (!scene.anims.exists(key)) {
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, { start: 0, end: frames - 1 }), frameRate: fps, repeat: once ? 0 : -1 });
    }
  }
  return { idle: keys.idle as SheetKey, run: keys.run as SheetKey, attack: keys.attack as SheetKey, hurt: keys.hurt as SheetKey, tint: null };
}
