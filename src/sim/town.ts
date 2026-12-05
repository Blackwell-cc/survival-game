import { TOWN_BLOCK, TOWN_EXIT, TOWN_FOLK, TOWN_SCALE, TOWN_SPOTS, TOWN_WALK, type Pt, type Shape, type TownSpot } from '../data/town';
import { DT } from './constants';

/**
 * Walking about the town (src/data/town.ts, reference v4). Pure TypeScript (no Phaser) like the rest of src/sim, so a
 * server could run the shared town later. World units are reference pixels × TOWN_SCALE; the shapes are tested in
 * reference pixels.
 */

/** World units a second: about three body heights, so crossing the whole town takes some 13 seconds. */
export const TOWN_SPEED = 230;
/** The hero's feet: this far (reference px) round the foot point must be free ground. */
const FOOT = 5;
/** People standing still are this wide on the ground (reference px). */
const PERSON: Pt = [8, 4];

export function inShape(s: Shape, x: number, y: number): boolean {
  if ('ellipse' in s) {
    const [cx, cy, rx, ry] = s.ellipse;
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  }
  if ('rect' in s) {
    const [x1, y1, x2, y2] = s.rect;
    return x >= x1 && x <= x2 && y >= y1 && y <= y2;
  }
  return inPoly(s.poly, x, y);
}

export function inPoly(poly: readonly Pt[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const PEOPLE: Shape[] = [...TOWN_SPOTS.filter((s) => s.sheet).map((s) => s.at), ...TOWN_FOLK.map((f) => f.at)].map(([x, y]) => ({ ellipse: [x, y - 1, PERSON[0], PERSON[1]] as const }));

/** Is this reference point free ground? */
export function townGround(x: number, y: number): boolean {
  return TOWN_WALK.some((s) => inShape(s, x, y)) && !TOWN_BLOCK.some((s) => inShape(s, x, y)) && !PEOPLE.some((s) => inShape(s, x, y));
}

/** The feet fit here: the foot point and four points round it are all free ground (reference px). Exported for tools/check-town.ts. */
export function feetFit(x: number, y: number): boolean {
  return townGround(x, y) && townGround(x - FOOT, y) && townGround(x + FOOT, y) && townGround(x, y - FOOT * 0.6) && townGround(x, y + FOOT * 0.6);
}

export class TownWorld {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  faceX: number;
  moving = false;
  /** Movement wish from keys or the stick, length 0..1. */
  readonly input = { x: 0, y: 0 };

  constructor(spawn: { at: Pt; faceLeft: boolean }) {
    this.x = this.prevX = spawn.at[0] * TOWN_SCALE;
    this.y = this.prevY = spawn.at[1] * TOWN_SCALE;
    this.faceX = spawn.faceLeft ? -1 : 1;
    this.place(this.x, this.y);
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
    const dx = ix * TOWN_SPEED * DT;
    const dy = iy * TOWN_SPEED * DT;
    // Whole step, else slide along the edge on one axis, else a nudge round a corner.
    if (this.tryMove(dx, dy) || this.tryMove(dx, 0) || this.tryMove(0, dy)) return;
    for (const turn of [0.6, -0.6, 1.1, -1.1]) {
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      if (this.tryMove((dx * c - dy * s) * 0.7, (dx * s + dy * c) * 0.7)) return;
    }
    // Walking into a wall: stand still rather than run on the spot.
    this.moving = false;
  }

  private tryMove(dx: number, dy: number): boolean {
    if (dx === 0 && dy === 0) return false;
    const nx = this.x + dx;
    const ny = this.y + dy;
    if (!feetFit(nx / TOWN_SCALE, ny / TOWN_SCALE)) return false;
    this.x = nx;
    this.y = ny;
    return true;
  }

  /** Puts the hero at a world point, or the nearest free ground round it. */
  place(x: number, y: number): void {
    let px = x;
    let py = y;
    if (!feetFit(px / TOWN_SCALE, py / TOWN_SCALE)) {
      search: for (let r = 4; r <= 120; r += 4) {
        for (let a = 0; a < 16; a++) {
          const qx = x + Math.cos((a / 16) * Math.PI * 2) * r * TOWN_SCALE;
          const qy = y + Math.sin((a / 16) * Math.PI * 2) * r * TOWN_SCALE;
          if (feetFit(qx / TOWN_SCALE, qy / TOWN_SCALE)) {
            px = qx;
            py = qy;
            break search;
          }
        }
      }
    }
    this.x = this.prevX = px;
    this.y = this.prevY = py;
  }

  /** On the end of the bridge: leaving town (the world map opens). */
  inExit(): boolean {
    const x = this.x / TOWN_SCALE;
    const y = this.y / TOWN_SCALE;
    return x > TOWN_EXIT.x1 && x < TOWN_EXIT.x2 && y > TOWN_EXIT.y1 && y < TOWN_EXIT.y2;
  }

  /** The closest place the hero can talk to, if one is in reach. */
  nearestSpot(): TownSpot | null {
    const x = this.x / TOWN_SCALE;
    const y = this.y / TOWN_SCALE;
    let best: TownSpot | null = null;
    let bestD = Infinity;
    for (const spot of TOWN_SPOTS) {
      const d = Math.hypot(spot.at[0] - x, (spot.at[1] - y) * 1.3);
      if (d < spot.talk && d < bestD) {
        best = spot;
        bestD = d;
      }
    }
    return best;
  }
}
