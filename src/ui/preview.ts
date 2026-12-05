import type { Appearance } from '../data/appearance';
import type { ClassId } from '../data/classes';
import { NO_GEAR_LOOK, type GearLook } from '../data/gearLooks';
import { sheetOriginY } from '../render/assets';
import { heroCell, heroSheets, sheetInfo } from '../render/heroTextures';

/** Frame size of the standard sheets; sizes below are in these pixels ("game pixels"). */
const FRAME = 64;
/** The preview canvas in game pixels: one frame plus room for the stone pedestal. */
const VIEW_W = 76;
const VIEW_H = 66;
const FEET_Y = 55;
/** The row the hero's feet stand on, in preview pixels (to line up Codex's pedestal image, N39). */
export const PREVIEW_FEET_Y = FEET_Y;
/** Size of the preview with its pedestal, for working out how big it can be shown. */
export const PREVIEW_SIZE = { w: VIEW_W, h: VIEW_H - 1 };
/** Height of a preview without the pedestal (it has a soft shadow instead), in game pixels. */
export const PREVIEW_BARE_H = VIEW_H;

let pedestal: HTMLCanvasElement | null = null;

/** A small round stone pedestal in pixels, drawn once. */
function pedestalCanvas(): HTMLCanvasElement {
  if (pedestal) return pedestal;
  const canvas = document.createElement('canvas');
  canvas.width = VIEW_W;
  canvas.height = 14;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = VIEW_W / 2;
    const rx = 30;
    const ry = 6.5;
    for (let y = 0; y < 14; y++) {
      for (let x = 0; x < VIEW_W; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const top = (y + 0.5 - 6) / ry;
        const side = (y + 0.5 - 8.5) / ry;
        const inTop = dx * dx + top * top <= 1;
        const inSide = dx * dx + side * side <= 1;
        if (!inTop && !inSide) continue;
        let color = '#6d6253';
        if (inTop) {
          const edge = dx * dx + top * top > 0.72;
          const tile = (Math.floor((x + (y % 2) * 3) / 6) + y) % 3 === 0;
          color = edge ? '#9a8d78' : tile ? '#b9ab92' : '#c8bba1';
          if (top < -0.75) color = '#ddd1b8';
        }
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // outline
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#3e3328';
    for (let y = 0; y < 14; y++) {
      for (let x = 0; x < VIEW_W; x++) {
        const dx = (x + 0.5 - cx) / (rx + 1);
        const side = (y + 0.5 - 8.5) / (ry + 1);
        const top = (y + 0.5 - 6) / (ry + 1);
        if (dx * dx + side * side <= 1 || dx * dx + top * top <= 1) ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  pedestal = canvas;
  return canvas;
}

/** How many sheet pixels a game pixel holds for a class: 1, or 2 on the sharper HD sheets (docs/01 "ภาพคมขึ้น 2 เท่า"). */
export function heroResolution(classId: ClassId): number {
  return heroCell(classId) / FRAME;
}

/**
 * The character standing on a pedestal, drawn at a whole-number scale so the pixels stay crisp.
 * Sizes are in game pixels; the canvas holds as many pixels as the class's sheets have (twice as many each way on
 * the HD sheets), so those show at their full sharpness. Stops animating by itself once its canvas leaves the page.
 */
export class HeroPreview {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private sheets: { idle: HTMLCanvasElement; run: HTMLCanvasElement } | null = null;
  private classId: ClassId = 'warrior';
  private anim: 'idle' | 'run' = 'idle';
  private flip = false;
  private frame = 0;
  private last = 0;
  private raf = 0;
  private withPedestal: boolean;
  /** Canvas pixels per game pixel (heroResolution of the class shown). */
  private res = 1;
  private scale: number;

  constructor(scale: number, withPedestal = true) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'pixel';
    this.ctx = this.canvas.getContext('2d');
    this.withPedestal = withPedestal;
    this.scale = scale;
    this.resize();
  }

  /** CSS pixels per game pixel. On HD sheets it snaps down to whole CSS pixels per sheet pixel (an even scale). */
  setScale(scale: number): void {
    this.scale = scale;
    const res = this.res;
    const shown = scale >= res ? Math.floor(scale / res) * res : scale;
    // The pedestal ends a row above VIEW_H, so nothing is lost by stopping there.
    const h = this.withPedestal ? PREVIEW_SIZE.h : VIEW_H;
    this.canvas.style.width = `${VIEW_W * shown}px`;
    this.canvas.style.height = `${h * shown}px`;
  }

  private resize(): void {
    const h = this.withPedestal ? PREVIEW_SIZE.h : VIEW_H;
    this.canvas.width = VIEW_W * this.res;
    this.canvas.height = h * this.res;
    this.setScale(this.scale);
  }

  /** Shows a character with its looks and worn gear (a new character has none: the class's own gear). */
  show(classId: ClassId, look: Appearance, gear: GearLook = NO_GEAR_LOOK): void {
    this.classId = classId;
    this.sheets = heroSheets(classId, look, gear);
    const res = heroResolution(classId);
    if (res !== this.res) {
      this.res = res;
      this.resize();
    }
    this.draw();
    this.start();
  }

  setAnim(anim: 'idle' | 'run'): void {
    this.anim = anim;
    this.frame = 0;
    this.draw();
  }

  toggleAnim(): void {
    this.setAnim(this.anim === 'idle' ? 'run' : 'idle');
  }

  toggleFlip(): void {
    this.flip = !this.flip;
    this.draw();
  }

  private start(): void {
    if (this.raf) return;
    const tick = (time: number) => {
      if (!this.canvas.isConnected && this.last !== 0) {
        this.raf = 0;
        return;
      }
      const { frames, fps } = sheetInfo(this.classId, this.anim);
      if (time - this.last >= 1000 / fps) {
        this.last = time;
        this.frame = (this.frame + 1) % frames;
        this.draw();
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private draw(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sheets) return;
    const r = this.res;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.withPedestal) {
      const art = pedestalCanvas();
      ctx.drawImage(art, 0, (FEET_Y - 5) * r, art.width * r, art.height * r);
    } else {
      ctx.fillStyle = 'rgba(40, 24, 10, 0.28)';
      ctx.beginPath();
      ctx.ellipse((VIEW_W / 2) * r, FEET_Y * r, 15 * r, 3 * r, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const sheet = this.sheets[this.anim];
    const cell = sheet.height;
    const frames = Math.floor(sheet.width / cell);
    const frame = this.frame % frames;
    const x = Math.round((VIEW_W - FRAME) / 2) * r;
    ctx.save();
    if (this.flip) {
      ctx.translate(this.canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(sheet, frame * cell, 0, cell, cell, x, 0, cell, cell);
    ctx.restore();
  }
}

/** The row the hero's feet stand on in a HeroPreview canvas of a class, in canvas pixels (row 55, or 109 on HD sheets). */
export function previewFeetRow(classId: ClassId): number {
  const cell = heroCell(classId);
  return Math.round(sheetOriginY(cell) * cell);
}

/**
 * A still bust of the character (head and shoulders) for the lobby slots: 36 game pixels square, with every sheet
 * pixel of the HD sheets (a 72 px canvas; CSS sets the shown size).
 */
export function heroBust(classId: ClassId, look: Appearance, gear: GearLook = NO_GEAR_LOOK): HTMLCanvasElement {
  const r = heroResolution(classId);
  const size = 36 * r;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.className = 'pixel';
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(heroSheets(classId, look, gear).idle, 14 * r, (classId === 'mage' ? 2 : 6) * r, size, size, 0, 0, size, size);
  }
  return canvas;
}
