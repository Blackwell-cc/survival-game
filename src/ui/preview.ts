import type { Appearance } from '../data/appearance';
import type { ClassId } from '../data/classes';
import { NO_GEAR_LOOK, type GearLook } from '../data/gearLooks';
import { heroSheetScale, sheetFeetRow } from '../render/assets';
import { heroCell, heroHead, heroSheets, sheetInfo } from '../render/heroTextures';

/** Frame size of the first sheets; the preview's sizes are in game pixels, as on those sheets. */
const FRAME = 64;
/** The code-drawn pedestal and its place under a 64 px hero's feet, in game pixels. */
const VIEW_W = 76;
const PEDESTAL_H = 14;

/**
 * A class's preview canvas, in canvas pixels (one per sheet pixel, so the HD and HERO5 sheets keep their
 * sharpness): one frame with 6 game px either side and room under the feet for the pedestal or a soft shadow.
 * `res` is canvas pixels per game pixel (2 on the half-size sheets), `grow` the hero's size against a 64 px one
 * (1.5 for HERO5), which the pedestal and shadow follow.
 */
interface PreviewGeometry {
  cell: number;
  res: number;
  grow: number;
  width: number;
  /** Canvas height with the pedestal, and without (soft shadow). */
  height: number;
  bareHeight: number;
  /** The row under the lowest foot pixel. */
  feet: number;
}

function geometry(classId: ClassId): PreviewGeometry {
  const cell = heroCell(classId);
  const res = 1 / heroSheetScale(cell);
  const grow = cell / res / FRAME;
  const feet = sheetFeetRow(cell) + 1;
  return { cell, res, grow, width: cell + 12 * res, height: feet + Math.round(10 * grow * res), bareHeight: feet + 11 * res, feet };
}

/** How many canvas pixels a game pixel holds for a class: 1, or 2 on the half-size sheets (128 and 192 px). */
export function heroResolution(classId: ClassId): number {
  return geometry(classId).res;
}

/** A class's preview with its pedestal in game pixels, for working out how big it can be shown. */
export function previewSize(classId: ClassId): { w: number; h: number } {
  const g = geometry(classId);
  return { w: g.width / g.res, h: g.height / g.res };
}

/** A class's preview canvas without the pedestal, in canvas pixels. */
export function previewCanvasSize(classId: ClassId): { w: number; h: number } {
  const g = geometry(classId);
  return { w: g.width, h: g.bareHeight };
}

let pedestal: HTMLCanvasElement | null = null;

/** A small round stone pedestal in pixels, drawn once. */
function pedestalCanvas(): HTMLCanvasElement {
  if (pedestal) return pedestal;
  const canvas = document.createElement('canvas');
  canvas.width = VIEW_W;
  canvas.height = PEDESTAL_H;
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

/**
 * The character standing on a pedestal, drawn at a whole-number scale so the pixels stay crisp.
 * Sizes are in game pixels; the canvas holds as many pixels as the class's sheets have (twice as many each way on
 * the half-size sheets), so those show at their full sharpness. Stops animating by itself once its canvas leaves the page.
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
  /** The class shown's canvas layout (null until `show`: a 64 px layout). */
  private geo: PreviewGeometry = { cell: FRAME, res: 1, grow: 1, width: VIEW_W, height: 65, bareHeight: 66, feet: 55 };
  private scale: number;

  constructor(scale: number, withPedestal = true) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'pixel';
    this.ctx = this.canvas.getContext('2d');
    this.withPedestal = withPedestal;
    this.scale = scale;
    this.resize();
  }

  /**
   * CSS pixels per game pixel. The half-size sheets (drawn smoothly in the game too) may land between whole CSS
   * pixels per sheet pixel, e.g. 1.5 at scale 3: those are scaled smoothly, so no row is dropped or doubled.
   */
  setScale(scale: number): void {
    this.scale = scale;
    const shown = scale / this.geo.res;
    this.canvas.style.width = `${this.canvas.width * shown}px`;
    this.canvas.style.height = `${this.canvas.height * shown}px`;
    this.canvas.style.imageRendering = Number.isInteger(shown) ? '' : 'auto';
  }

  private resize(): void {
    this.canvas.width = this.geo.width;
    this.canvas.height = this.withPedestal ? this.geo.height : this.geo.bareHeight;
    this.setScale(this.scale);
  }

  /** Shows a character with its looks and worn gear (a new character has none: the class's own gear). */
  show(classId: ClassId, look: Appearance, gear: GearLook = NO_GEAR_LOOK): void {
    this.classId = classId;
    this.sheets = heroSheets(classId, look, gear);
    const geo = geometry(classId);
    if (geo.width !== this.geo.width || geo.height !== this.geo.height) {
      this.geo = geo;
      this.resize();
    }
    this.geo = geo;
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
    const { res, grow, feet } = this.geo;
    // The pedestal and shadow are drawn in whole canvas pixels per pedestal pixel, as big as the hero.
    const p = Math.max(1, Math.round(grow * res));
    const mid = this.canvas.width / 2;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.withPedestal) {
      const art = pedestalCanvas();
      ctx.drawImage(art, Math.round(mid - (art.width * p) / 2), feet - 5 * p, art.width * p, art.height * p);
    } else {
      ctx.fillStyle = 'rgba(40, 24, 10, 0.28)';
      ctx.beginPath();
      ctx.ellipse(mid, feet, 15 * p, 3 * p, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const sheet = this.sheets[this.anim];
    const cell = sheet.height;
    const frames = Math.floor(sheet.width / cell);
    const frame = this.frame % frames;
    const x = Math.round(mid - cell / 2);
    ctx.save();
    if (this.flip) {
      ctx.translate(this.canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(sheet, frame * cell, 0, cell, cell, x, 0, cell, cell);
    ctx.restore();
  }
}

/** The row under the hero's feet in a HeroPreview canvas of a class, in canvas pixels (55, 109 or 169). */
export function previewFeetRow(classId: ClassId): number {
  return geometry(classId).feet;
}

/**
 * A square of a class's idle frame 0 around its head, in sheet px: the measured head on the HERO5 sheets (`fill`
 * of the square is the head with its hat), else the 64 px sheets' fixed place (scaled to the frame size).
 */
export function headSquare(classId: ClassId, fill: number): { x: number; y: number; size: number } {
  const head = heroHead(classId);
  if (head) {
    const size = Math.round((head[3] - head[1] + 1) / fill);
    return { x: Math.round((head[0] + head[2] + 1) / 2 - size / 2), y: Math.max(0, head[1] - Math.round(size * 0.06)), size };
  }
  const r = heroCell(classId) / FRAME;
  return { x: 14 * r, y: (classId === 'mage' ? 2 : 6) * r, size: 36 * r };
}

/**
 * Smooth scaling for canvases cut from the half-size sheets: CSS shows them at sizes that aren't whole multiples
 * of their pixels, where pixelated scaling would drop and double rows.
 */
export function smoothIfHd(canvas: HTMLCanvasElement, classId: ClassId): HTMLCanvasElement {
  if (heroResolution(classId) > 1) canvas.style.imageRendering = 'auto';
  return canvas;
}

/**
 * A still bust of the character (head and shoulders) for the lobby slots: 36 game pixels square on the 64 px
 * sheets, the head and shoulders on HERO5, with every sheet pixel (CSS sets the shown size).
 */
export function heroBust(classId: ClassId, look: Appearance, gear: GearLook = NO_GEAR_LOOK): HTMLCanvasElement {
  const { x, y, size } = headSquare(classId, 0.62);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.className = 'pixel';
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(heroSheets(classId, look, gear).idle, x, y, size, size, 0, 0, size, size);
  }
  return smoothIfHd(canvas, classId);
}
