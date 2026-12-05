/**
 * Checks the town's walking model (src/sim/town.ts, src/data/town.ts, town reference v4): run with
 *   npx tsx tools/check-town.ts        (npm run check:town)
 *
 * 1. Flood-fills the ground a hero's feet fit on (4 px grid in reference pixels) from the fountain spawn.
 * 2. Every arrival spawn (bridge, square, gate) stands on that same connected ground.
 * 3. The way out (the end of the bridge) is reachable.
 * 4. Every keeper and board has reachable ground inside its talk range (the same test TownWorld.nearestSpot uses).
 * 5. Every point of the first-visit guide arrow lies on or next to that ground.
 * 6. Every standing person (keepers and townsfolk) has their feet on walkable ground and not inside a blocker.
 * 7. Plays the real TownWorld: from the bridge spawn walk straight up to the square, and from the square walk straight down
 *    out over the bridge; neither walk may get stuck.
 * Exits with 1 when any check fails.
 */
import { TOWN_BLOCK, TOWN_EXIT, TOWN_FOLK, TOWN_GUIDE, TOWN_REF_H, TOWN_REF_W, TOWN_SCALE, TOWN_SPAWN, TOWN_SPOTS, TOWN_WALK } from '../src/data/town';
import fs from 'node:fs';
import { TownWorld, feetFit, inShape } from '../src/sim/town';

const STEP = 4;
const cols = Math.ceil(TOWN_REF_W / STEP);
const rows = Math.ceil(TOWN_REF_H / STEP);
const reach = new Uint8Array(cols * rows);
let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`FAIL ${msg}`);
};
const ok = (msg: string) => console.log(`ok   ${msg}`);

/** The grid node nearest a reference point whose feet fit, within `r` px. */
function nodeNear(x: number, y: number, r = 24): [number, number] | null {
  let best: [number, number] | null = null;
  let bestD = Infinity;
  for (let gy = Math.max(0, Math.floor((y - r) / STEP)); gy <= Math.min(rows - 1, Math.ceil((y + r) / STEP)); gy++) {
    for (let gx = Math.max(0, Math.floor((x - r) / STEP)); gx <= Math.min(cols - 1, Math.ceil((x + r) / STEP)); gx++) {
      const d = Math.hypot(gx * STEP - x, gy * STEP - y);
      if (d <= r && d < bestD && feetFit(gx * STEP, gy * STEP)) {
        best = [gx, gy];
        bestD = d;
      }
    }
  }
  return best;
}

// 1. Flood fill from the fountain spawn.
const start = nodeNear(...TOWN_SPAWN.square.at);
if (!start) {
  fail('the square spawn has no free ground nearby');
  process.exit(1);
}
const queue: number[] = [start[1] * cols + start[0]];
reach[queue[0]] = 1;
while (queue.length) {
  const i = queue.pop() as number;
  const gx = i % cols;
  const gy = (i - gx) / cols;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const nx = gx + dx;
    const ny = gy + dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    const j = ny * cols + nx;
    if (reach[j]) continue;
    // The step itself must stay on free ground: test the midpoint too.
    if (!feetFit(nx * STEP, ny * STEP) || !feetFit((gx + nx) * STEP * 0.5, (gy + ny) * STEP * 0.5)) continue;
    reach[j] = 1;
    queue.push(j);
  }
}
const reached = reach.reduce((n, v) => n + v, 0);
// --dump F: the reachable grid as JSON (for drawing over the plate while tuning src/data/town.ts).
const dumpAt = process.argv.indexOf('--dump');
if (dumpAt > 0) fs.writeFileSync(process.argv[dumpAt + 1], JSON.stringify({ step: STEP, cols, rows, reach: Array.from(reach), fit: Array.from({ length: cols * rows }, (_, i) => (feetFit((i % cols) * STEP, Math.floor(i / cols) * STEP) ? 1 : 0)) }));
ok(`walkable ground connected to the fountain: ${reached} nodes (${Math.round((reached * STEP * STEP) / 1000)}k px²)`);
const reachable = (x: number, y: number) => {
  const gx = Math.round(x / STEP);
  const gy = Math.round(y / STEP);
  return gx >= 0 && gy >= 0 && gx < cols && gy < rows && reach[gy * cols + gx] === 1;
};
const reachableNear = (x: number, y: number, r: number) => {
  for (let gy = Math.floor((y - r) / STEP); gy <= Math.ceil((y + r) / STEP); gy++) {
    for (let gx = Math.floor((x - r) / STEP); gx <= Math.ceil((x + r) / STEP); gx++) {
      if (Math.hypot(gx * STEP - x, gy * STEP - y) <= r && reachable(gx * STEP, gy * STEP)) return true;
    }
  }
  return false;
};

// 2. Spawns (where TownWorld.place puts the hero).
for (const [name, spawn] of Object.entries(TOWN_SPAWN)) {
  const world = new TownWorld(spawn);
  const x = world.x / TOWN_SCALE;
  const y = world.y / TOWN_SCALE;
  const moved = Math.hypot(x - spawn.at[0], y - spawn.at[1]);
  if (reachableNear(x, y, STEP * 1.5)) ok(`spawn ${name} at (${x.toFixed(0)}, ${y.toFixed(0)}) is on the town's ground${moved > 1 ? ` (moved ${moved.toFixed(0)} px to free ground)` : ''}`);
  else fail(`spawn ${name} at (${x.toFixed(0)}, ${y.toFixed(0)}) is cut off from the fountain`);
}

// 3. The way out.
let exitOk = false;
for (let y = TOWN_EXIT.y1 + 1; y < Math.min(TOWN_EXIT.y2, TOWN_REF_H); y += 2) for (let x = TOWN_EXIT.x1 + 1; x < TOWN_EXIT.x2; x += 2) exitOk ||= reachable(x, y);
if (exitOk) ok('the end of the bridge (world map) is reachable');
else fail('the end of the bridge cannot be reached');

// 4. Talk ranges.
for (const spot of TOWN_SPOTS) {
  let found = false;
  for (let gy = 0; gy < rows && !found; gy++) {
    for (let gx = 0; gx < cols && !found; gx++) {
      if (!reach[gy * cols + gx]) continue;
      found = Math.hypot(spot.at[0] - gx * STEP, (spot.at[1] - gy * STEP) * 1.3) < spot.talk;
    }
  }
  if (found) ok(`${spot.id} can be talked to`);
  else fail(`${spot.id} at (${spot.at.join(', ')}) has no reachable ground within ${spot.talk} px`);
}

// 5. Guide arrow.
TOWN_GUIDE.forEach(([x, y], i) => {
  if (reachableNear(x, y, 12)) ok(`guide point ${i + 1} (${x}, ${y}) is on the road`);
  else fail(`guide point ${i + 1} (${x}, ${y}) is off the reachable ground`);
});

// 6. Standing people. Keepers must stand on open ground (the hero walks up to them); townsfolk may sit at a table or
//    stand on a lawn or stage the hero cannot reach, so for them it is only a note.
const people = [...TOWN_SPOTS.filter((s) => s.sheet).map((s) => ({ name: s.id, at: s.at, keeper: true })), ...TOWN_FOLK.map((f, i) => ({ name: `folk ${i + 1} (${f.sheet})`, at: f.at, keeper: false }))];
let standing = 0;
for (const p of people) {
  const [x, y] = p.at;
  const onWalk = TOWN_WALK.some((s) => inShape(s, x, y));
  const blocked = TOWN_BLOCK.some((s) => inShape(s, x, y));
  const where = blocked ? 'inside a blocker' : 'off the walkable ground';
  if (onWalk && !blocked) standing++;
  else if (p.keeper) fail(`${p.name} at (${x}, ${y}) stands ${where}`);
  else console.log(`note ${p.name} at (${x}, ${y}) stands ${where} (scenery, not a failure)`);
}
ok(`${standing}/${people.length} people stand on open ground`);

// 7. Real walks with the game's own movement.
function walk(name: string, from: keyof typeof TOWN_SPAWN, dir: [number, number], until: (w: TownWorld) => boolean, seconds: number): void {
  const world = new TownWorld(TOWN_SPAWN[from]);
  world.input.x = dir[0];
  world.input.y = dir[1];
  let stuck = 0;
  for (let i = 0; i < seconds * 60; i++) {
    const px = world.x;
    const py = world.y;
    world.step();
    if (until(world)) return ok(`${name}: arrived after ${(i / 60).toFixed(1)} s`);
    stuck = Math.hypot(world.x - px, world.y - py) < 0.01 ? stuck + 1 : 0;
    if (stuck > 30) return fail(`${name}: stuck at (${(world.x / TOWN_SCALE).toFixed(0)}, ${(world.y / TOWN_SCALE).toFixed(0)})`);
  }
  fail(`${name}: did not arrive in ${seconds} s (at ${(world.x / TOWN_SCALE).toFixed(0)}, ${(world.y / TOWN_SCALE).toFixed(0)})`);
}
walk('bridge → square (hold up)', 'forest', [0, -1], (w) => w.y / TOWN_SCALE < 600, 20);
walk('square → out over the bridge (hold down)', 'square', [0, 1], (w) => w.inExit(), 20);

console.log(failures ? `\n${failures} check(s) failed` : '\nall town checks passed');
process.exit(failures ? 1 : 0);
