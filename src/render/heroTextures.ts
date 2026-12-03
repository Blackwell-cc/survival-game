import type Phaser from 'phaser';
import { appearanceId, type Appearance } from '../data/appearance';
import type { ClassId } from '../data/classes';
import { SHEETS, type SheetKey } from './assets';
import { buildPartMap, findShifts, paintLook, type PartMap, type SheetPixels } from './heroStyle';
import { CLASS_LOOK, type HeroLook } from './looks';

/**
 * Turns a class's sprite sheets plus a character's looks into ready-to-draw canvases (for the menu
 * preview) and Phaser textures with animations (for the run). Results are cached per class and look.
 */

type Anim = 'idle' | 'run';

/** Where the loaded sheet images come from (Phaser's texture manager once the Boot scene is done). */
export type SheetSource = (key: SheetKey) => CanvasImageSource & { width: number; height: number };

interface ClassCache {
  sheets: Record<Anim, SheetPixels>;
  maps: Record<Anim, PartMap>;
}

const classCache = new Map<ClassId, ClassCache>();
const lookCache = new Map<string, Record<Anim, HTMLCanvasElement>>();
let source: SheetSource | null = null;

export function setSheetSource(next: SheetSource): void {
  source = next;
}

function readPixels(image: CanvasImageSource & { width: number; height: number }): SheetPixels {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { width: canvas.width, height: canvas.height, data };
}

function classData(classId: ClassId): ClassCache {
  let cached = classCache.get(classId);
  if (cached) return cached;
  if (!source) throw new Error('setSheetSource() must run before hero looks are drawn');
  const look = CLASS_LOOK[classId];
  const idle = readPixels(source(look.idle));
  const run = readPixels(source(look.run));
  cached = {
    sheets: { idle, run },
    maps: {
      idle: buildPartMap(classId, idle, findShifts(classId, idle, idle)),
      run: buildPartMap(classId, run, findShifts(classId, idle, run)),
    },
  };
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

/** The idle and run sheets of a class drawn with a character's looks. */
export function heroSheets(classId: ClassId, look: Appearance): Record<Anim, HTMLCanvasElement> {
  const key = `${classId}-${appearanceId(look)}`;
  let sheets = lookCache.get(key);
  if (!sheets) {
    const data = classData(classId);
    sheets = {
      idle: toCanvas(paintLook(classId, data.sheets.idle, data.maps.idle, look)),
      run: toCanvas(paintLook(classId, data.sheets.run, data.maps.run, look)),
    };
    lookCache.set(key, sheets);
  }
  return sheets;
}

export function sheetInfo(classId: ClassId, anim: Anim): { frames: number; fps: number } {
  const sheet = SHEETS[anim === 'idle' ? CLASS_LOOK[classId].idle : CLASS_LOOK[classId].run];
  return { frames: sheet.frames, fps: sheet.fps };
}

/**
 * Registers the character's sheets as Phaser textures and looping animations (same key for both, like
 * the class sheets) and returns them as a HeroLook the run can use in place of CLASS_LOOK.
 */
export function registerHeroLook(scene: Phaser.Scene, classId: ClassId, look: Appearance): HeroLook {
  const sheets = heroSheets(classId, look);
  const keys = {} as Record<Anim, string>;
  for (const anim of ['idle', 'run'] as const) {
    const key = `hero-${classId}-${appearanceId(look)}-${anim}`;
    keys[anim] = key;
    if (scene.textures.exists(key)) continue;
    const texture = scene.textures.addCanvas(key, sheets[anim]);
    if (!texture) continue;
    const { frames, fps } = sheetInfo(classId, anim);
    for (let i = 0; i < frames; i++) texture.add(i, 0, i * 64, 0, 64, 64);
    if (!scene.anims.exists(key)) {
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, { start: 0, end: frames - 1 }), frameRate: fps, repeat: -1 });
    }
  }
  return { idle: keys.idle as SheetKey, run: keys.run as SheetKey, tint: null };
}
