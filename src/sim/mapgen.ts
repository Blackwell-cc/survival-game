import { DECOR, type DecorKind, type MapDef } from '../data/maps';
import type { ObjectiveDef } from '../data/stages';
import { SpatialGrid } from './grid';
import { Rng } from './rng';
import type { Decor, MapLayout, Obstacle } from './types';

/** Rows and spacing of the pine forest drawn round the edge. */
const FOREST_ROW = 44;
const FOREST_STEP = 40;
/** Random obstacles keep at least this far inside the edge. */
const SCATTER_INSET = 90;
const OBSTACLE_CELL = 128;

/**
 * A patch of the map where nothing is placed (no tree, rock, bush or flower): the strip along an escort road, the ground
 * round its gate, and round a defended farm, so the wagon's road, the goal and the farm never sit under scenery.
 */
export type ClearZone =
  /** Everything within `half` of the line through `pts`. */
  | { kind: 'road'; pts: readonly (readonly [number, number])[]; half: number }
  /** Everything inside an oval at x, y. */
  | { kind: 'oval'; x: number; y: number; rx: number; ry: number };

/**
 * Half the width of the strip kept clear along the escort road: the road is drawn about 58 px wide and the wagon is 92 px
 * across, so this leaves a clear margin on both sides for the raiders that stand beside it.
 */
export const ROAD_CLEAR_HALF = 70;
/** The gate stands at the end of the road, its door this far above the path's last point (the same lift the drawing uses). */
const GOAL_DOOR_LIFT = 26;
/** The oval round the gate (192 px wide, 190 px tall) and its paving: wide, and deeper in front of the door than behind. */
const GOAL_CLEAR = { rx: 200, ry: 125, dy: -22 };
/** The oval round the defended farm's building (128 px wide) and the ring on the ground round it. */
const CORE_CLEAR = { rx: 160, ry: 110, dy: 14 };
/** Scenery with no obstacle of its own (flowers, tufts) still counts as this wide when it is kept off a clear zone. */
const FLAT_PAD = 16;

/** The ground that has to stay empty for a stage's objective (none for stages without an escort road or a farm). */
export function objectiveClearZones(objective: ObjectiveDef | undefined): ClearZone[] {
  if (!objective) return [];
  if (objective.kind === 'escort' && objective.path.length > 0) {
    const end = objective.path[objective.path.length - 1];
    return [
      { kind: 'road', pts: [...objective.path, [end[0], end[1] - GOAL_DOOR_LIFT]], half: ROAD_CLEAR_HALF },
      { kind: 'oval', x: end[0], y: end[1] + GOAL_CLEAR.dy, rx: GOAL_CLEAR.rx, ry: GOAL_CLEAR.ry },
    ];
  }
  if (objective.kind === 'defend') {
    return [{ kind: 'oval', x: objective.at[0], y: objective.at[1] + CORE_CLEAR.dy, rx: CORE_CLEAR.rx, ry: CORE_CLEAR.ry }];
  }
  return [];
}

/** Does a piece at x, y with a body about `pad` px wide reach into the zone? */
export function touchesZone(zone: ClearZone, x: number, y: number, pad: number): boolean {
  if (zone.kind === 'oval') {
    const u = (x - zone.x) / (zone.rx + pad);
    const v = (y - zone.y) / (zone.ry + pad);
    return u * u + v * v < 1;
  }
  const reach = (zone.half + pad) ** 2;
  const pts = zone.pts;
  if (pts.length === 1) return (x - pts[0][0]) ** 2 + (y - pts[0][1]) ** 2 < reach;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const dx = pts[i][0] - ax;
    const dy = pts[i][1] - ay;
    const len2 = dx * dx + dy * dy;
    const k = len2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2)) : 0;
    if ((x - (ax + dx * k)) ** 2 + (y - (ay + dy * k)) ** 2 < reach) return true;
  }
  return false;
}

/**
 * Builds one run's map from its definition and the run's seed: the fixed landmarks, the forest round
 * the edge (drawn only: the edge itself stops movement), and scattered trees, rocks and bushes with a
 * gap of at least `def.gap` between any two, so there is always a way through.
 * `clear` lists patches that stay empty (an escort road, its gate, a defended farm): nothing is scattered there, and a
 * landmark's piece that would stand there is left out. Without zones the map is exactly what it always was.
 */
export function buildMap(def: MapDef, seed: number, clear: readonly ClearZone[] = []): MapLayout {
  // Its own random stream, so the map doesn't change what the rest of the run rolls.
  const rng = new Rng((seed ^ 0x5bd1e995) >>> 0);
  const obstacles: Obstacle[] = [];
  const decor: Decor[] = [];
  const walk = def.half - def.edge;

  /** True when a piece of this kind at x, y would stand on a clear zone. */
  const inClearZone = (kind: DecorKind, x: number, y: number): boolean => {
    if (clear.length === 0) return false;
    const block = DECOR[kind].block;
    // An obstacle is judged by its own oval (its middle sits `lift` above the foot), scenery with no obstacle by its foot.
    const cy = block ? y - block.lift : y;
    const pad = block ? Math.max(block.rx, block.ry) : FLAT_PAD;
    return clear.some((z) => touchesZone(z, x, cy, pad));
  };

  const place = (kind: DecorKind, x: number, y: number, flip: boolean): void => {
    decor.push({ kind, x, y, flip });
    const block = DECOR[kind].block;
    if (block) obstacles.push({ x, y: y - block.lift, rx: block.rx, ry: block.ry });
  };

  // Landmarks first: they are fixed.
  const landmarks = def.landmarks.map((l) => {
    for (const piece of l.pieces) {
      const x = l.x + piece.dx;
      const y = l.y + piece.dy;
      if (!inClearZone(piece.kind, x, y)) place(piece.kind, x, y, piece.flip ?? false);
    }
    return { id: l.id, x: l.x, y: l.y, chestX: l.x + l.chest[0], chestY: l.y + l.chest[1] };
  });
  const crateSpots = def.landmarks.flatMap((l) => (l.crates ?? []).map(([dx, dy]) => ({ x: l.x + dx, y: l.y + dy })));

  // Scattered pieces: away from the start, the landmarks and each other.
  const keepClear = (x: number, y: number): boolean =>
    x * x + y * y < def.startClear * def.startClear || def.landmarks.some((l) => (x - l.x) ** 2 + (y - l.y) ** 2 < l.clear * l.clear);
  const limit = walk - SCATTER_INSET;
  for (const { kind, count } of def.scatter) {
    const block = DECOR[kind].block;
    for (let n = 0; n < count; n++) {
      for (let tries = 0; tries < 30; tries++) {
        const x = rng.range(-limit, limit);
        const y = rng.range(-limit, limit);
        if (keepClear(x, y) || inClearZone(kind, x, y)) continue;
        if (block && obstacles.some((o) => gapBetween(o, x, y - block.lift, Math.max(block.rx, block.ry)) < def.gap)) continue;
        place(kind, Math.round(x), Math.round(y), rng.chance(0.5));
        break;
      }
    }
  }

  // The forest: rows of pines from just inside the edge to past what the camera can show.
  const outer = def.half + def.forestDepth;
  for (let d = walk + 16; d <= outer; d += FOREST_ROW) {
    for (let t = -outer; t <= outer; t += FOREST_STEP) {
      for (const [x, y] of [[t, -d], [t, d], [-d, t], [d, t]] as const) {
        // Corners are covered by two sides; skip the repeat.
        if (Math.abs(x) > d + 1 && Math.abs(y) > d + 1) continue;
        const jx = rng.range(-12, 12);
        const jy = rng.range(-10, 10);
        decor.push({ kind: rng.chance(0.5) ? def.edgeTrees[0] : def.edgeTrees[1], x: Math.round(x + jx), y: Math.round(y + jy), flip: rng.chance(0.5) });
      }
    }
  }

  return { half: def.half, walk, view: def.half + def.forestDepth - 60, obstacles, decor, landmarks, crateSpots };
}

/** Distance between the edge of an obstacle and a circle at x,y (negative when they overlap). */
function gapBetween(o: Obstacle, x: number, y: number, radius: number): number {
  return Math.hypot(o.x - x, o.y - y) - Math.max(o.rx, o.ry) - radius;
}

/** Finds the obstacles near a point quickly (the map never changes during a run). */
export class ObstacleIndex {
  private readonly grid: SpatialGrid;
  private readonly found: number[] = [];

  constructor(
    readonly obstacles: readonly Obstacle[],
    half: number,
  ) {
    const cols = Math.ceil((half * 2) / OBSTACLE_CELL) + 2;
    this.grid = new SpatialGrid(OBSTACLE_CELL, cols, Math.max(1, obstacles.length));
    this.grid.reset(0, 0, obstacles.length);
    obstacles.forEach((o, i) => this.grid.insert(i, o.x, o.y));
  }

  /**
   * Pushes a circle (x, y, radius) out of every obstacle it overlaps. Returns the new position, plus the
   * outward direction of the last obstacle it hit (0,0 when it hit none), so movers can slide along it.
   */
  pushOut(x: number, y: number, radius: number, out: { x: number; y: number; nx: number; ny: number }): void {
    out.nx = 0;
    out.ny = 0;
    const count = this.grid.query(x, y, radius + 90, this.found);
    for (let k = 0; k < count; k++) {
      const o = this.obstacles[this.found[k]];
      // Inflate the oval by the mover's radius and treat it as a circle in stretched space.
      const sx = o.rx + radius;
      const sy = o.ry + radius;
      const u = (x - o.x) / sx;
      const v = (y - o.y) / sy;
      const d2 = u * u + v * v;
      if (d2 >= 1) continue;
      const d = Math.sqrt(d2);
      const nu = d > 1e-4 ? u / d : 1;
      const nv = d > 1e-4 ? v / d : 0;
      x = o.x + nu * sx;
      y = o.y + nv * sy;
      // Outward normal of the oval at that point.
      const gx = nu / sx;
      const gy = nv / sy;
      const gl = Math.hypot(gx, gy) || 1;
      out.nx = gx / gl;
      out.ny = gy / gl;
    }
    out.x = x;
    out.y = y;
  }

  /** True when a circle at x,y overlaps an obstacle. */
  blocked(x: number, y: number, radius: number): boolean {
    const count = this.grid.query(x, y, radius + 90, this.found);
    for (let k = 0; k < count; k++) {
      const o = this.obstacles[this.found[k]];
      const u = (x - o.x) / (o.rx + radius);
      const v = (y - o.y) / (o.ry + radius);
      if (u * u + v * v < 1) return true;
    }
    return false;
  }
}
