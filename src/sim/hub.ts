import {
  FOREST_ROAD,
  GATE_HALF,
  GATE_PASSAGE,
  GATE_TRIGGER,
  GATE_X,
  HUB_H,
  HUB_LAYOUT,
  HUB_PIECES,
  HUB_SPOTS,
  HUB_W,
  TOWN,
  type HubPiece,
  type HubPieceKind,
  type HubSpot,
} from '../data/hub';
import { DT } from './constants';
import { Rng } from './rng';

/**
 * The hub village's rules: where everything stands, what blocks the hero, and walking about. Pure
 * TypeScript (no Phaser) like the rest of src/sim, so a server could run the shared village later.
 */

/** Town walking is a little quicker than fighting speed, so the big village doesn't feel slow. */
export const HUB_SPEED = 150;
const HERO_RADIUS = 12;
/** The hero keeps this far inside the map edge (the edge is lined with trees). */
const EDGE = 70;
/** The forest's scattered trees sit on a jittered grid this wide. */
const FOREST_STEP = 86;

export interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
export interface Oval {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface HubLayout {
  pieces: HubPiece[];
  boxes: Box[];
  ovals: Oval[];
}

/** Builds the whole village: the hand-placed pieces, the palisade, and the scattered trees. Always the same. */
export function buildHub(): HubLayout {
  const pieces: HubPiece[] = [...HUB_LAYOUT];
  addPalisade(pieces);
  addTrees(pieces);
  const boxes: Box[] = [];
  const ovals: Oval[] = [];
  for (const piece of pieces) {
    const block = HUB_PIECES[piece.kind].block;
    if (!block) continue;
    if ('box' in block) {
      boxes.push({ x1: piece.x - block.box.w / 2, x2: piece.x + block.box.w / 2, y1: piece.y - block.box.d, y2: piece.y });
    } else {
      ovals.push({ x: piece.x, y: piece.y - block.oval.lift, rx: block.oval.rx, ry: block.oval.ry });
    }
  }
  // The gate towers on each side of the passage.
  for (const y of [TOWN.top, TOWN.bottom]) {
    boxes.push({ x1: GATE_X - GATE_HALF, x2: GATE_X - GATE_PASSAGE, y1: y - 34, y2: y });
    boxes.push({ x1: GATE_X + GATE_PASSAGE, x2: GATE_X + GATE_HALF, y1: y - 34, y2: y });
  }
  // NPCs stand still: walk round them, not through.
  for (const spot of HUB_SPOTS) if (spot.npc) ovals.push({ x: spot.x, y: spot.y - 3, rx: 10, ry: 6 });
  return { pieces, boxes, ovals };
}

/** The palisade: segments along the top and bottom (gaps at the gates), posts down the sides. */
function addPalisade(pieces: HubPiece[]): void {
  const SEG = 64;
  for (const y of [TOWN.top, TOWN.bottom]) {
    for (let x = TOWN.left + SEG / 2; x <= TOWN.right - SEG / 2 + 1; x += SEG) {
      if (Math.abs(x - GATE_X) < GATE_HALF + SEG / 2 - 2) continue;
      pieces.push({ kind: 'wallH', x, y });
    }
  }
  // Fill the last bit next to each gatehouse and at the right-hand corner, so there is no slit.
  for (const y of [TOWN.top, TOWN.bottom]) {
    pieces.push({ kind: 'wallH', x: GATE_X - GATE_HALF - SEG / 2 + 4, y });
    pieces.push({ kind: 'wallH', x: GATE_X + GATE_HALF + SEG / 2 - 4, y });
    pieces.push({ kind: 'wallH', x: TOWN.right - SEG / 2, y });
  }
  for (const x of [TOWN.left, TOWN.right]) {
    for (let y = TOWN.top + 10; y <= TOWN.bottom; y += 10) pieces.push({ kind: 'wallPost', x, y });
  }
}

/** Trees: thick forest south of the town (clear of the road and the camp), woods round the walls, a dense rim at the map edge. */
function addTrees(pieces: HubPiece[]): void {
  const rng = new Rng(20261205);
  const trees: HubPieceKind[] = ['pineA', 'pineB', 'treeRound', 'pineA', 'pineB'];
  const clearOf = (x: number, y: number): boolean => {
    if (distToLine(x, y, FOREST_ROAD) < 78) return false;
    if (Math.hypot(x - 1010, y - 3100) < 250) return false;
    if (Math.hypot(x - 2150, y - 2760) < 190) return false;
    if (Math.hypot(x - 700, y - 2410) < 130) return false;
    // A strip of meadow just outside the palisade, and the road out of the north gate.
    if (x > TOWN.left - 70 && x < TOWN.right + 70 && y > TOWN.top - 70 && y < TOWN.bottom + 110) return false;
    if (Math.abs(x - GATE_X) < 110 && y < TOWN.top) return false;
    return true;
  };
  for (let gy = FOREST_STEP / 2; gy < HUB_H; gy += FOREST_STEP) {
    for (let gx = FOREST_STEP / 2; gx < HUB_W; gx += FOREST_STEP) {
      const x = Math.round(gx + rng.range(-30, 30));
      const y = Math.round(gy + rng.range(-28, 28));
      if (x < EDGE + 10 || x > HUB_W - EDGE - 10 || y < EDGE + 10 || y > HUB_H - EDGE - 10) continue;
      if (!clearOf(x, y)) continue;
      const roll = rng.next();
      // Mostly trees, some bushes and rocks; flowers and grass in the gaps.
      if (roll < 0.74) pieces.push({ kind: rng.pick(trees), x, y, flip: rng.chance(0.5) });
      else if (roll < 0.86) pieces.push({ kind: 'bush', x, y, flip: rng.chance(0.5) });
      else if (roll < 0.9) pieces.push({ kind: 'rockBig', x, y, flip: rng.chance(0.5) });
      else pieces.push({ kind: rng.chance(0.5) ? 'flowers' : 'grassTuft', x, y });
    }
  }
  // The rim: two rows of pines along every edge, so the camera never shows the end of the world.
  for (const inset of [16, 56]) {
    for (let t = 0; t <= HUB_W; t += 38) {
      pieces.push({ kind: rng.chance(0.5) ? 'pineA' : 'pineB', x: Math.round(t + rng.range(-8, 8)), y: Math.round(inset + 40 + rng.range(-6, 6)), flip: rng.chance(0.5) });
      pieces.push({ kind: rng.chance(0.5) ? 'pineA' : 'pineB', x: Math.round(t + rng.range(-8, 8)), y: Math.round(HUB_H - inset + 20 + rng.range(-6, 6)), flip: rng.chance(0.5) });
    }
    for (let t = 100; t <= HUB_H - 60; t += 38) {
      pieces.push({ kind: rng.chance(0.5) ? 'pineA' : 'pineB', x: Math.round(inset + rng.range(-8, 8)), y: Math.round(t + rng.range(-6, 6)), flip: rng.chance(0.5) });
      pieces.push({ kind: rng.chance(0.5) ? 'pineA' : 'pineB', x: Math.round(HUB_W - inset + rng.range(-8, 8)), y: Math.round(t + rng.range(-6, 6)), flip: rng.chance(0.5) });
    }
  }
  // Flowers and grass tufts on the meadows inside the town.
  for (let i = 0; i < 90; i++) {
    const x = Math.round(rng.range(TOWN.left + 40, TOWN.right - 40));
    const y = Math.round(rng.range(TOWN.top + 60, TOWN.bottom - 30));
    pieces.push({ kind: rng.chance(0.4) ? 'flowers' : 'grassTuft', x, y });
  }
}

/** Shortest distance from a point to a polyline. */
export function distToLine(x: number, y: number, line: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i];
    const [bx, by] = line[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
    best = Math.min(best, Math.hypot(x - (ax + t * dx), y - (ay + t * dy)));
  }
  return best;
}

export type HubZone = 'forest' | 'town';

/** The hero walking round the village at a fixed rate (DT), stopped by buildings, walls and trees. */
export class HubWorld {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  faceX: number;
  moving = false;
  /** Movement wish from keys or the stick, length 0..1. */
  readonly input = { x: 0, y: 0 };

  constructor(
    readonly layout: HubLayout,
    spawn: { x: number; y: number; faceLeft: boolean },
  ) {
    this.x = this.prevX = spawn.x;
    this.y = this.prevY = spawn.y;
    this.faceX = spawn.faceLeft ? -1 : 1;
  }

  step(): void {
    this.prevX = this.x;
    this.prevY = this.y;
    let ix = this.input.x;
    let iy = this.input.y;
    const length = Math.hypot(ix, iy);
    if (length > 1) {
      ix /= length;
      iy /= length;
    }
    this.moving = length > 0.05;
    if (!this.moving) return;
    if (Math.abs(ix) > 0.1) this.faceX = Math.sign(ix);
    // Move one axis at a time so the hero slides along walls instead of sticking to them.
    this.x += ix * HUB_SPEED * DT;
    this.settle();
    this.y += iy * HUB_SPEED * DT;
    this.settle();
  }

  /** Puts the hero somewhere (used after closing the world map, to step back out of the gate). */
  place(x: number, y: number): void {
    this.x = this.prevX = x;
    this.y = this.prevY = y;
    this.settle();
    this.prevX = this.x;
    this.prevY = this.y;
  }

  zone(): HubZone {
    return this.x > TOWN.left && this.x < TOWN.right && this.y > TOWN.top - 20 && this.y < TOWN.bottom ? 'town' : 'forest';
  }

  inGate(): boolean {
    return this.x > GATE_TRIGGER.x1 && this.x < GATE_TRIGGER.x2 && this.y > GATE_TRIGGER.y1 && this.y < GATE_TRIGGER.y2;
  }

  /** The closest place the hero can talk to, if one is in reach. */
  nearestSpot(): HubSpot | null {
    let best: HubSpot | null = null;
    let bestD = Infinity;
    for (const spot of HUB_SPOTS) {
      const d = Math.hypot(spot.x - this.x, (spot.y - this.y) * 1.3);
      if (d < spot.reach && d < bestD) {
        best = spot;
        bestD = d;
      }
    }
    return best;
  }

  private settle(): void {
    const r = HERO_RADIUS;
    for (let pass = 0; pass < 2; pass++) {
      for (const b of this.layout.boxes) {
        if (this.x < b.x1 - r || this.x > b.x2 + r || this.y < b.y1 - r || this.y > b.y2 + r) continue;
        const cx = Math.max(b.x1, Math.min(this.x, b.x2));
        const cy = Math.max(b.y1, Math.min(this.y, b.y2));
        const dx = this.x - cx;
        const dy = this.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 >= r * r) continue;
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          this.x = cx + (dx / d) * r;
          this.y = cy + (dy / d) * r;
        } else {
          // The centre is inside the box: leave by the nearest side.
          const left = this.x - b.x1;
          const right = b.x2 - this.x;
          const up = this.y - b.y1;
          const down = b.y2 - this.y;
          const m = Math.min(left, right, up, down);
          if (m === left) this.x = b.x1 - r;
          else if (m === right) this.x = b.x2 + r;
          else if (m === up) this.y = b.y1 - r;
          else this.y = b.y2 + r;
        }
      }
      for (const o of this.layout.ovals) {
        const sx = o.rx + r;
        const sy = o.ry + r;
        const u = (this.x - o.x) / sx;
        const v = (this.y - o.y) / sy;
        const d2 = u * u + v * v;
        if (d2 >= 1) continue;
        const d = Math.sqrt(d2);
        this.x = o.x + (d > 1e-4 ? u / d : 1) * sx;
        this.y = o.y + (d > 1e-4 ? v / d : 0) * sy;
      }
    }
    this.x = Math.max(EDGE, Math.min(HUB_W - EDGE, this.x));
    this.y = Math.max(EDGE, Math.min(HUB_H - EDGE, this.y));
  }
}
