/**
 * Balance check for the escort and defend stages (rules in src/sim/objectives.ts): plays them with the balance bot of
 * tools/bot-lib.ts in two ways and prints what happened to the wagon or farm.
 *   guard:  the bot's own steering only, which drifts back toward the wagon or farm but fights whatever is nearest: a careless
 *           player. It loses most escort stages by design.
 *   tight:  the same plus guardTarget() of bot-lib (head for the raiders at the wagon or farm): a player who really guards it,
 *           which is what tools/bot-lib.ts `play` does too. Should win most of the time.
 *   ignore: the hero is made unbeatable and walks away from the wagon or farm (about 900 px), so it only measures what the
 *           raiders do alone. The wagon or farm should be lost ("a stage can really be lost if it is ignored").
 *
 * Build it into a folder outside the project, then run it (needs {"type":"module"} in a package.json beside it):
 *   node node_modules/vite/bin/vite.js build --ssr tools/sim-escort.ts --outDir <dir> --emptyOutDir
 *   node <dir>/sim-escort.js [runs=6] [stages=meadow-3,meadow-4,mushroom-3,mushroom-4] [modes=guard,ignore] [classId=warrior]
 * TUNE_WAGON=0.6 TUNE_STRIKE=0.35 TUNE_EVERY=1 in the environment try other values of src/sim/objectives.ts' TUNE.
 */
import { World } from '../src/sim/world';
import { TUNE } from '../src/sim/objectives';
import { gearFor, guardTarget, isClassId, pickCard, resolveStage, steer } from './bot-lib';

const [, , runsArg = '6', stagesArg = 'meadow-3,meadow-4,mushroom-3,mushroom-4', modesArg = 'guard,ignore', classArg = 'warrior'] = process.argv;
const runs = Math.max(1, Number(runsArg) || 6);
const classId = isClassId(classArg) ? classArg : 'warrior';
const modes = modesArg.split(',').filter(Boolean);
if (process.env.TUNE_WAGON) TUNE.wagonShare = Number(process.env.TUNE_WAGON);
if (process.env.TUNE_FARM) TUNE.farmShare = Number(process.env.TUNE_FARM);
if (process.env.TUNE_STRIKE) TUNE.strike = Number(process.env.TUNE_STRIKE);
if (process.env.TUNE_FARMSTRIKE) TUNE.farmStrike = Number(process.env.TUNE_FARMSTRIKE);
if (process.env.TUNE_EVERY) TUNE.strikeEvery = Number(process.env.TUNE_EVERY);
if (process.env.TUNE_BLOCK) TUNE.blockedSpeed = Number(process.env.TUNE_BLOCK);
if (process.env.TUNE_PRESSURE) TUNE.pressureEvery = Number(process.env.TUNE_PRESSURE);

interface Outcome {
  won: boolean;
  lostByObjective: boolean;
  time: number;
  hpRatio: number;
  minRatio: number;
  half: number;
  low: number;
  heroHp: number;
  doneEvents: number;
  winTick: number;
  progress: number;
  strikesAfterWin: number;
}

function run(stageId: string, mode: string, seed: number): Outcome {
  const { stage, recommendedLevel, zoneStage } = resolveStage(stageId);
  const level = recommendedLevel ?? 1;
  const world = new World({ stage, seed, spawnRadius: 600, classId, charLevel: level, gear: zoneStage ? gearFor(zoneStage, classId) : undefined });
  world.autoCast = true;
  const objective = world.objective;
  let half = -1;
  let low = -1;
  let minRatio = 1;
  let doneEvents = 0;
  let winTick = -1;
  let strikesAtWin = 0;
  let hpAtWin = 0;
  for (let i = 0; i < 60 * 60 * 20 && (world.phase === 'playing' || world.phase === 'choosing'); i++) {
    if (world.phase === 'choosing') {
      world.choose(pickCard(world));
      continue;
    }
    if (i % 3 === 0) {
      if (mode === 'guard' || mode === 'tight') {
        steer(world);
        if (world.player.hp < world.player.maxHp * 0.45) world.usePotion();
        if (mode === 'tight') guardTarget(world);
      } else {
        // Keep ~900 px from the wagon or farm: walk away if closer, circle if farther.
        const f = objective?.focus() ?? { x: 0, y: 0 };
        const p = world.player;
        const dx = p.x - f.x;
        const dy = p.y - f.y;
        const d = Math.hypot(dx, dy) || 1;
        const away = d < 900 ? 1 : 0;
        world.input.x = (dx / d) * away + (-dy / d) * 0.6;
        world.input.y = (dy / d) * away + (dx / d) * 0.6;
        const len = Math.hypot(world.input.x, world.input.y) || 1;
        world.input.x /= len;
        world.input.y /= len;
      }
    }
    world.step();
    if (mode === 'ignore') world.player.hp = world.player.maxHp;
    if (process.env.TRACE && objective && i % 600 === 0) {
      const t = objective.target;
      let raiders = 0;
      let inReach = 0;
      let alive = 0;
      for (const e of world.enemies) {
        if (!e.alive) continue;
        alive++;
        if (!objective.isRaider(e)) continue;
        raiders++;
        if (t && Math.hypot(e.x - t.x, e.y - t.y) <= t.radius + TUNE.reachExtra + e.radius) inReach++;
      }
      const p = world.player;
      console.log(
        `t=${Math.round(world.time)} wagon=${objective.ratio().toFixed(2)} prog=${objective.progress.toFixed(2)} alive=${alive} raiders=${raiders} atWagon=${inReach} heroDist=${t ? Math.round(Math.hypot(p.x - t.x, p.y - t.y)) : -1} heroHp=${(p.hp / p.maxHp).toFixed(2)} lv=${world.level} kills=${world.kills}`,
      );
    }
    for (const ev of world.drainEvents()) {
      if (ev.type !== 'objective') continue;
      if (ev.what === 'half' && half < 0) half = world.time;
      if (ev.what === 'low' && low < 0) low = world.time;
      if (ev.what === 'done') doneEvents++;
    }
    if (objective) {
      minRatio = Math.min(minRatio, objective.ratio());
      if (objective.result === 'won' && winTick < 0) {
        winTick = i;
        strikesAtWin = objective.strikeCount;
        hpAtWin = objective.target?.hp ?? 0;
      }
    }
  }
  const s = world.summary();
  return {
    won: s.won,
    lostByObjective: s.failedBy === 'objective',
    time: s.time,
    hpRatio: objective ? objective.ratio() : 1,
    minRatio,
    half,
    low,
    heroHp: world.player.hp / world.player.maxHp,
    doneEvents,
    winTick,
    progress: objective?.progress ?? 0,
    // After the win nothing may hit the wagon or farm any more (0 = correct).
    strikesAfterWin: winTick >= 0 && objective ? objective.strikeCount - strikesAtWin + Math.abs((objective.target?.hp ?? 0) - hpAtWin) : 0,
  };
}

console.log(`TUNE ${JSON.stringify({ wagonShare: TUNE.wagonShare, farmShare: TUNE.farmShare, strike: TUNE.strike, farmStrike: TUNE.farmStrike, strikeEvery: TUNE.strikeEvery, blockedSpeed: TUNE.blockedSpeed })}`);
console.log('| stage | mode | win | lost by wagon/farm | avg end s | avg HP left | avg lowest HP | half at | quarter at | wagon progress | done events | blows after win |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const stageId of stagesArg.split(',').filter(Boolean)) {
  for (const mode of modes) {
    const outs: Outcome[] = [];
    for (let seed = 1; seed <= runs; seed++) outs.push(run(stageId, mode, seed * 7919));
    const avg = (f: (o: Outcome) => number) => outs.reduce((a, o) => a + f(o), 0) / outs.length;
    const seen = (f: (o: Outcome) => number) => {
      const v = outs.map(f).filter((x) => x >= 0);
      return v.length ? `${Math.round(v.reduce((a, x) => a + x, 0) / v.length)}s (${v.length}/${outs.length})` : '-';
    };
    console.log(
      `| ${stageId} | ${mode} | ${outs.filter((o) => o.won).length}/${runs} | ${outs.filter((o) => o.lostByObjective).length}/${runs} | ${Math.round(avg((o) => o.time))} | ${avg((o) => o.hpRatio).toFixed(2)} | ${avg((o) => o.minRatio).toFixed(2)} | ${seen((o) => o.half)} | ${seen((o) => o.low)} | ${avg((o) => o.progress).toFixed(2)} | ${outs.map((o) => o.doneEvents).join('')} | ${outs.reduce((a, o) => a + o.strikesAfterWin, 0)} |`,
    );
  }
}
