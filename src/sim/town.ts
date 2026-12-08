import { TOWN_BLOCK, TOWN_EXIT, TOWN_FOLK, TOWN_SCALE, TOWN_SPOTS, TOWN_WALK, type Pt, type Shape, type TownSpot } from '../data/town';
import { CENTRE_AREA, CENTRE_ART, CENTRE_LAWNS, CENTRE_PIECES, FEATHER, type Footprint } from '../data/townCentre';
import { DT } from './constants';

/**
 * Walking about the town (src/data/town.ts, reference v4). Pure TypeScript (no Phaser) like the rest of src/sim, so a
 * server could run the shared town later. World units are reference pixels × TOWN_SCALE; the shapes are tested in
 * reference pixels. The rebuilt centre (src/data/townCentre.ts, world units) has its own ground: inside its outline the
 * hero walks anywhere but the lawns and the pieces; in the band where it fades into the v4 plate, the v4 ground counts too.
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

/** Chaikin corner cutting: a closed outline with its corners rounded off (each round doubles the points). */
export function smoothLoop(points: readonly Pt[], rounds = 3): Pt[] {
  let pts: Pt[] = [...points];
  for (let r = 0; r < rounds; r++) {
    const next: Pt[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      next.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    pts = next;
  }
  return pts;
}

/** The rebuilt centre's outline and lawns, smoothed (world units). */
export const CENTRE_OUTLINE: readonly Pt[] = smoothLoop(CENTRE_AREA);
export const LAWN_OUTLINES: readonly (readonly Pt[])[] = CENTRE_LAWNS.map((lawn) => smoothLoop(lawn));

/** How far (world units) a point lies inside the centre's outline; 0 or less outside it. */
export function centreDepth(wx: number, wy: number): number {
  if (!inPoly(CENTRE_OUTLINE, wx, wy)) return 0;
  let best = Infinity;
  for (let i = 0, j = CENTRE_OUTLINE.length - 1; i < CENTRE_OUTLINE.length; j = i++) {
    const [ax, ay] = CENTRE_OUTLINE[j];
    const [bx, by] = CENTRE_OUTLINE[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((wx - ax) * dx + (wy - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(wx - ax - t * dx, wy - ay - t * dy));
  }
  return best;
}

/** A piece's footprint placed in the world (world units); `flip` mirrors it left-right round the feet. */
function placed(f: Footprint, [x, y]: Pt, flip: boolean): Shape {
  const s = flip ? -1 : 1;
  if ('ellipse' in f) return { ellipse: [x + f.ellipse[0] * s, y + f.ellipse[1], f.ellipse[2], f.ellipse[3]] };
  if ('rect' in f) {
    const [x1, y1, x2, y2] = f.rect;
    return { rect: [x + Math.min(x1 * s, x2 * s), y + y1, x + Math.max(x1 * s, x2 * s), y + y2] };
  }
  return { poly: f.poly.map(([px, py]) => [x + px * s, y + py] as const) };
}

/** What the hero walks round in the centre (world units): its pieces and lawns. */
const CENTRE_BLOCK: readonly Shape[] = [
  ...CENTRE_PIECES.flatMap((p) => (CENTRE_ART[p.id].block ?? []).map((f) => placed(f, p.at, p.flip ?? false))),
  ...LAWN_OUTLINES.map((poly) => ({ poly })),
];

/** Is this reference point walkable ground, people aside? (The centre's rules inside its outline, else the v4 shapes.) */
export function walkGround(x: number, y: number): boolean {
  const v4 = () => TOWN_WALK.some((s) => inShape(s, x, y)) && !TOWN_BLOCK.some((s) => inShape(s, x, y));
  const wx = x * TOWN_SCALE;
  const wy = y * TOWN_SCALE;
  const depth = centreDepth(wx, wy);
  if (depth <= 0) return v4();
  if (CENTRE_BLOCK.some((s) => inShape(s, wx, wy))) return false;
  // Deep inside, the new cobble; in the fade band, only where the v4 plate showing through is ground too.
  return depth >= FEATHER * 0.6 || v4();
}

/** Is this reference point free ground? */
export function townGround(x: number, y: number): boolean {
  return walkGround(x, y) && !PEOPLE.some((s) => inShape(s, x, y));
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
