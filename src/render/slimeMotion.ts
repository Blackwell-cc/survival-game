import type Phaser from 'phaser';
import type { BossBrain } from '../sim/boss';
import { hopPhase, slimeAction } from '../sim/slime';
import type { Enemy } from '../sim/types';
import type { MonsterLook } from './looks';
import { SLIME_SHEETS } from './slimeArt';

/**
 * How a slime looks this frame (docs/03-stages-monsters.md "ครอบครัวสไลม์"). The sim moves it in hops (src/sim/slime.ts);
 * this turns the same hop into a body: it squashes when it lands and before it jumps, stretches as it takes off and falls,
 * rounds out at the top, and rises off its shadow. Attacks have their own tells: the bump crouches and trembles, the
 * spitter puffs up and recoils, the boom slime swells and flashes faster and faster.
 *
 * With Codex's painted sheets (src/render/slimeArt.ts) the frames carry most of the squash and the code adds a little on
 * top; with the old 2-frame art the code does it all. Looks only: nothing here changes what hits.
 */

export interface SlimePose {
  key: string;
  frame: number;
  /** Scale on top of the monster's own (elite) scale. */
  sx: number;
  sy: number;
  /** Px the body is drawn above its ground point (already times the monster's scale). */
  lift: number;
  /** Shadow size share (it shrinks while the slime is up). */
  shadow: number;
  /** Draw it white this frame (the boom slime's fuse). */
  flash: boolean;
  /** Sideways tremble, px. */
  jitter: number;
}

const POSE: SlimePose = { key: '', frame: 0, sx: 1, sy: 1, lift: 0, shadow: 1, flash: false, jitter: 0 };

/**
 * Frame of the 8-frame hop sheet for each eighth of the ground and air parts. The hop starts at the landing:
 * ground → impact (6), rebound (7), rest (0), crouch (1); air → take-off (2), rise (3), top (4), fall (5).
 */
const GROUND_FRAMES = [6, 7, 0, 1] as const;
const AIR_FRAMES = [2, 3, 4, 5] as const;
/** How much code squash stays on top of painted frames (they already squash). */
const PAINTED_SQUASH = 0.35;

/** The King's last brain state and when it changed, to time his landing squash; when he roared (first time below half HP). */
const kingStates = new WeakMap<BossBrain, { state: string; since: number; roarAt: number }>();
/** Seconds of the King's roar when he drops below half HP (his goo rain starts then, src/sim/boss.ts). */
const ROAR_TIME = 1;

/**
 * The pose of a slime, or null for anything else (and for a boss in a move its own code draws: King Slime's jump with
 * the old 2-frame sheets, a stage boss winding up a stomp). `time` is the sim time this frame shows.
 */
export function slimePose(
  textures: Phaser.Textures.TextureManager,
  e: Enemy,
  brain: BossBrain | null,
  look: MonsterLook,
  time: number,
  clock: number,
): SlimePose | null {
  const ai = e.def.ai;
  if (!ai || ai.kind !== 'slime') return null;
  const sheets = SLIME_SHEETS[e.def.id];
  const has = (key: string | undefined): key is string => key !== undefined && textures.exists(key);
  const pose = POSE;
  pose.key = look.key;
  pose.frame = 0;
  pose.sx = 1;
  pose.sy = 1;
  pose.lift = 0;
  pose.shadow = 1;
  pose.flash = false;
  pose.jitter = 0;

  if (brain) {
    const seen = kingStates.get(brain);
    if (!seen) kingStates.set(brain, { state: brain.state, since: clock, roarAt: -1 });
    else if (seen.state !== brain.state) {
      seen.state = brain.state;
      seen.since = clock;
    }
    if (brain.state !== 'chase') return kingMove(brain, sheets && has(sheets.jump) ? sheets.jump : null, clock);
  }

  const hop = ai.hop;
  const action = slimeAction(e);
  const painted = sheets !== undefined && has(sheets.hop);
  const amount = painted ? PAINTED_SQUASH : 1;

  if (!action) {
    const phase = hopPhase(e, hop, time);
    const ground = 1 - hop.air;
    if (phase < ground) {
      // On the ground: the landing squash rings out, then it gathers itself for the next jump.
      const u = phase / ground;
      const ring = 0.26 * Math.exp(-5.5 * u) * Math.cos(9 * u);
      const gather = 0.15 * smooth(0.6, 1, u);
      squash(pose, (ring + gather) * amount);
      if (painted) {
        pose.key = sheets.hop;
        pose.frame = GROUND_FRAMES[Math.min(3, Math.floor(u * 4))];
      } else pose.frame = u < 0.3 || u > 0.75 ? 1 : 0;
    } else {
      // In the air: stretched as it leaves the ground, round at the top, a little long again as it falls.
      const v = (phase - ground) / hop.air;
      const stretch = 0.18 * (1 - v) * (1 - v) + 0.09 * v * v * v - 0.05 * Math.sin(Math.PI * v);
      squash(pose, -stretch * amount);
      pose.lift = Math.sin(Math.PI * v) * hop.lift;
      if (painted) {
        pose.key = sheets.hop;
        pose.frame = AIR_FRAMES[Math.min(3, Math.floor(v * 4))];
      }
    }
  } else {
    const attackKey = sheets && has(sheets.attack) ? sheets.attack : null;
    const w = action.progress;
    if (action.attack === 'bump') {
      if (action.step === 1) {
        // Crouching, trembling: about to leap.
        squash(pose, 0.3 * smooth(0, 0.6, w) * (attackKey ? PAINTED_SQUASH : 1));
        pose.jitter = Math.sin(clock * 55) * 0.8 * w;
        pose.frame = attackKey ? (w < 0.5 ? 0 : 1) : 1;
      } else if (action.step === 2) {
        squash(pose, -(0.22 - 0.2 * w) * (attackKey ? PAINTED_SQUASH : 1));
        pose.lift = Math.sin(Math.PI * w) * hop.lift * 2.2;
        pose.frame = attackKey ? (w < 0.5 ? 2 : 3) : 0;
      } else {
        squash(pose, 0.3 * Math.exp(-5 * w) * Math.cos(10 * w) * (attackKey ? PAINTED_SQUASH : 1));
        pose.frame = attackKey ? (w < 0.5 ? 4 : 5) : w < 0.3 ? 1 : 0;
      }
    } else if (action.attack === 'spit') {
      if (action.step === 1) {
        // Puffing up: rounder and rounder, a wobble that grows.
        const puff = (0.2 * w + 0.03 * Math.sin(clock * 30) * w) * (attackKey ? PAINTED_SQUASH : 1);
        pose.sx = 1 + puff;
        pose.sy = 1 + puff;
        pose.frame = attackKey ? Math.min(2, Math.floor(w * 3)) : 0;
      } else {
        // The recoil after the spit, then it settles.
        squash(pose, (w < 0.25 ? 0.16 : 0.16 * Math.exp(-6 * (w - 0.25)) * Math.cos(12 * (w - 0.25))) * (attackKey ? PAINTED_SQUASH : 1));
        pose.frame = attackKey ? (w < 0.3 ? 3 : w < 0.65 ? 4 : 5) : w < 0.3 ? 1 : 0;
      }
    } else {
      // Boom: swells, shakes, and flashes faster as the fuse runs down.
      const swell = 0.34 * Math.pow(w, 1.5) * (attackKey ? 0.5 : 1);
      pose.sx = 1 + swell;
      pose.sy = 1 + swell * 0.9;
      pose.flash = Math.sin(clock * (9 + 46 * w * w)) > 0.35;
      pose.jitter = w > 0.45 ? Math.sin(clock * 70) * 1.3 * w : 0;
      pose.frame = attackKey ? Math.min(5, Math.floor(w * 6)) : 1;
    }
    if (attackKey) pose.key = attackKey;
  }

  // A fresh hit squashes it flat for a moment (on top of whatever it was doing).
  if (e.flash > 0 && !pose.flash) {
    const k = Math.min(1, e.flash / 0.12);
    pose.sx *= 1 + 0.14 * k;
    pose.sy *= 1 - 0.12 * k;
    if (!action && sheets && has(sheets.hurt)) {
      pose.key = sheets.hurt;
      pose.frame = k > 0.5 ? 0 : 1;
    }
  }

  // The King's landing: a deep squash after the slam, then a bounce back.
  if (brain) {
    const seen = kingStates.get(brain);
    // Below half HP for the first time: he puffs up and roars (painted roar sheet, or a big wobble).
    if (seen && seen.roarAt < 0 && e.hp < e.maxHp / 2) seen.roarAt = clock;
    const roar = seen && seen.roarAt >= 0 ? clock - seen.roarAt : 99;
    if (roar < ROAR_TIME && !action) {
      const k = Math.sin((roar / ROAR_TIME) * Math.PI);
      pose.sx = 1 + 0.1 * k + 0.03 * Math.sin(clock * 40) * k;
      pose.sy = 1 + 0.14 * k;
      pose.lift = 0;
      pose.jitter = Math.sin(clock * 60) * 1.2 * k;
      if (sheets && has(sheets.roar)) {
        pose.key = sheets.roar;
        pose.frame = Math.min(3, Math.floor((roar / ROAR_TIME) * 4));
      }
    }
    const since = seen && seen.state === 'chase' ? clock - seen.since : 99;
    if (since < 0.5 && seen?.state === 'chase') {
      squash(pose, 0.32 * Math.exp(-6 * since) * Math.cos(12 * since));
      if (since < 0.3 && sheets && has(sheets.jump)) {
        pose.key = sheets.jump;
        pose.frame = 5;
      }
    }
  }

  pose.lift *= e.scale;
  pose.shadow = 1 - Math.min(0.45, pose.lift / (40 * e.scale));
  return pose;
}

/** King Slime winding up, in the air or spitting goo, drawn from his 6-frame jump sheet; null to keep the old 2-frame drawing. */
function kingMove(brain: BossBrain, jump: string | null, clock: number): SlimePose | null {
  if (!jump || (brain.state !== 'windup' && brain.state !== 'jump' && brain.state !== 'spit')) return null;
  const pose = POSE;
  pose.key = jump;
  pose.lift = 0;
  pose.shadow = 1;
  pose.flash = false;
  pose.jitter = 0;
  pose.sx = 1;
  pose.sy = 1;
  if (brain.state === 'spit') {
    // The goo barrage: crouched and swelling (frame 0, pulsing), then stretched tall as the globs fly (frame 2).
    if (brain.fromX === 0) {
      const pulse = Math.sin(clock * 24) * 0.06;
      pose.frame = 0;
      pose.sx = 1.08 + pulse;
      pose.sy = 1.06 - pulse;
      pose.jitter = Math.sin(clock * 40) * 1;
    } else pose.frame = 2;
    return pose;
  }
  if (brain.state === 'windup') {
    // Frame 0 crouch, then 1 the deep crouch with a tremble just before he goes.
    pose.frame = brain.timer > 0.4 ? 0 : 1;
    pose.jitter = brain.timer > 0.4 ? 0 : Math.sin(clock * 50) * 1.5;
    return pose;
  }
  // In the air: the sim lifts him (`Enemy.z`); frames 2 take-off, 3 top of the jump, 4 falling. Frame 5, the impact, shows on landing.
  const t = brain.timer;
  pose.frame = t > 0.55 ? 2 : t > 0.25 ? 3 : 4;
  return pose;
}

/** Wider and flatter for `k` > 0, taller and thinner for `k` < 0, keeping the body's size about the same. */
function squash(pose: SlimePose, k: number): void {
  pose.sx *= 1 + k;
  pose.sy *= 1 - k * 0.85;
}

function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
