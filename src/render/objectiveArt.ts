import Phaser from 'phaser';
import { Paint, toSheet, toTexture } from './paint';

/**
 * The two landmarks of the escort and defend stages (docs/03-stages-monsters.md), with code-drawn stand-ins until
 * Codex's painted files arrive. A PNG with the same key in public/assets/ replaces the stand-in without touching code
 * (src/render/zoneArt.ts loads whatever exists; `makeObjectiveArt` only draws what is still missing).
 *
 * - Escort goal: a castle gate on the meadow, a mushroom-town gate in the forest. One 192 x 192 image, feet row 186.
 * - Defend core: a farmhouse on the meadow, a glowing seed shrine in the forest. 3 frames of 128 x 128 (0 intact,
 *   1 damaged, 2 almost broken), feet row 122. The frame follows the HP: it changes at the same 50% and 25% as the warnings.
 */

export type ObjectiveTheme = 'meadow' | 'mushroom';

export const ESCORT_GOAL = { meadow: 'prop_escort_goal_meadow', mushroom: 'prop_escort_goal_mushroom' } as const;
export const DEFEND_CORE = { meadow: 'prop_defend_core_meadow_3f', mushroom: 'prop_defend_core_mushroom_3f' } as const;

export const GOAL_SIZE = 192;
/** Where the goal stands on its image: (feet row + 1) / height. */
export const GOAL_ORIGIN_Y = 187 / 192;
export const DEFEND_CELL = 128;
export const DEFEND_ORIGIN_Y = 123 / 128;
export const DEFEND_FRAMES = 3;

/** Which of the core's frames shows at this share of HP. */
export function coreFrame(ratio: number): number {
  return ratio > 0.5 ? 0 : ratio > 0.25 ? 1 : 2;
}

// ---------------------------------------------------------------- the castle gate (meadow)

const STONE = { light: '#d6d2e0', mid: '#b0abc2', dark: '#837e98', mortar: '#6c677f' };

/** A stone tower: block rows, a crenellated top with a red cone roof and a pennant, arrow slits. */
function tower(p: Paint, x: number, top: number, w: number, feet: number): void {
  p.rect(x, top, w, feet - top, STONE.mid).rect(x, top, 7, feet - top, STONE.light).rect(x + w - 8, top, 8, feet - top, STONE.dark);
  for (let y = top + 8; y < feet; y += 9) p.rect(x, y, w, 1, STONE.mortar);
  for (let row = 0, y = top + 8; y < feet; row++, y += 9) for (let bx = x + (row % 2 ? 6 : 14); bx < x + w; bx += 16) p.rect(bx, y, 1, 9, STONE.mortar);
  // Top ledge and merlons.
  p.rect(x - 3, top - 4, w + 6, 6, STONE.light).rect(x - 3, top + 1, w + 6, 2, STONE.dark);
  for (let mx = x - 3; mx < x + w + 3 - 6; mx += 12) p.rect(mx, top - 12, 7, 9, STONE.light).rect(mx + 5, top - 12, 2, 9, STONE.dark);
  // Red cone roof with a lighter side and a pennant.
  const cx = x + w / 2;
  p.tri(x - 6, top - 12, x + w + 6, top - 12, cx, top - 52, '#c4553a');
  p.tri(cx, top - 52, cx + (w / 2 + 6), top - 12, cx + 4, top - 12, '#9a3a2a');
  p.tri(x - 6, top - 12, x + 12, top - 12, cx - 4, top - 44, '#dd7a58');
  p.line(cx, top - 52, cx, top - 66, '#5a3a22', 2).tri(cx + 2, top - 66, cx + 16, top - 60, cx + 2, top - 54, '#e0524a');
  // Arrow slits and a lit window.
  p.rect(cx - 2, top + 16, 4, 14, '#2a2236').rect(cx - 2, top + 44, 4, 14, '#2a2236');
  p.rect(cx - 5, top + 70, 10, 13, '#2a2236').rect(cx - 3, top + 72, 6, 9, '#ffd98a').rect(cx - 3, top + 76, 6, 1, '#b8863a');
}

function paintCastleGate(): Paint {
  const p = new Paint(GOAL_SIZE, GOAL_SIZE);
  const feet = 186;
  // Wall between the towers, with its walkway and merlons.
  p.rect(52, 110, 88, feet - 110, STONE.mid).rect(52, 110, 88, 4, STONE.light);
  for (let y = 120; y < feet; y += 9) p.rect(52, y, 88, 1, STONE.mortar);
  for (let row = 0, y = 114; y < feet; row++, y += 9) for (let bx = 52 + (row % 2 ? 8 : 16); bx < 140; bx += 18) p.rect(bx, y, 1, 9, STONE.mortar);
  p.rect(52, 100, 88, 12, STONE.light).rect(52, 109, 88, 3, STONE.dark);
  for (let mx = 54; mx < 138; mx += 12) p.rect(mx, 92, 7, 9, STONE.light).rect(mx + 5, 92, 2, 9, STONE.dark);
  tower(p, 8, 70, 46, feet);
  tower(p, 138, 70, 46, feet);
  // Gate: an arch with a warm light behind it, a raised portcullis and a keystone.
  p.rect(74, 134, 44, feet - 134, '#2a2236').ellipse(96, 134, 22, 22, '#2a2236');
  p.ellipse(96, 150, 13, 22, '#8a5a52').fade(0.9, () => p.ellipse(96, 160, 9, 16, '#ffd98a'));
  p.rect(86, 166, 20, 20, '#e8c88a').rect(86, 172, 20, 14, '#cfa866');
  for (let bx = 78; bx <= 114; bx += 9) p.rect(bx, 114, 2, 36, '#4a4256');
  p.rect(74, 130, 44, 3, '#4a4256');
  p.rect(70, 130, 4, feet - 130, STONE.light).rect(118, 130, 4, feet - 130, STONE.dark);
  p.rect(90, 108, 12, 9, STONE.light).rect(96, 108, 2, 9, STONE.mortar);
  // Banners with our sun on either side of the gate.
  for (const bx of [58, 126]) {
    p.rect(bx, 118, 10, 34, '#d6453a').tri(bx, 152, bx + 10, 152, bx + 5, 160, '#d6453a').rect(bx, 118, 10, 3, '#a63228');
    p.ellipse(bx + 5, 132, 3, 3, '#f2c14e').rect(bx + 4, 126, 2, 1, '#f2c14e').rect(bx + 4, 138, 2, 1, '#f2c14e');
  }
  // Steps and grass at the foot.
  p.rect(64, 178, 64, 8, '#cbc6d8').rect(64, 178, 64, 2, '#e6e2f0').rect(70, 172, 52, 6, '#b8b3c8');
  for (const gx of [4, 14, 24, 152, 164, 176, 120, 60]) p.tri(gx, feet, gx + 3, feet - 9, gx + 6, feet, '#5aa04a').tri(gx + 4, feet, gx + 8, feet - 6, gx + 10, feet, '#7ac062');
  return p.outline();
}

// ---------------------------------------------------------------- the mushroom town gate (forest)

function mushroomHouse(p: Paint, cx: number, stalkTop: number, feet: number, cap: [string, string, string], capRx: number, capRy: number, capCy: number): void {
  // Stalk with a round lit window and a little door.
  p.rect(cx - 17, stalkTop, 34, feet - stalkTop, '#efe0c0').rect(cx + 6, stalkTop, 11, feet - stalkTop, '#d2bd96').rect(cx - 17, stalkTop, 5, feet - stalkTop, '#fbf1da');
  p.ellipse(cx - 17, feet - 2, 6, 4, '#efe0c0').ellipse(cx + 17, feet - 2, 6, 4, '#d2bd96');
  p.ellipse(cx, stalkTop + 22, 8, 8, '#7a4e2c').ellipse(cx, stalkTop + 22, 6, 6, '#ffd98a').rect(cx - 6, stalkTop + 22, 12, 1, '#b8863a').rect(cx, stalkTop + 16, 1, 12, '#b8863a');
  p.rect(cx - 7, feet - 26, 14, 26, '#7a4e2c').ellipse(cx, feet - 26, 7, 6, '#7a4e2c').rect(cx - 5, feet - 24, 10, 24, '#9a6a40').rect(cx + 2, feet - 12, 2, 2, '#f2c14e');
  // Cap: gills under a big dome with light and dark sides and spots.
  p.ellipse(cx, capCy + capRy * 0.55, capRx - 4, capRy * 0.38, '#b8908a');
  p.ellipse(cx, capCy, capRx, capRy, cap[0]);
  p.ellipse(cx - capRx * 0.25, capCy - capRy * 0.3, capRx * 0.62, capRy * 0.5, cap[1]);
  p.ellipse(cx + capRx * 0.5, capCy + capRy * 0.15, capRx * 0.42, capRy * 0.62, cap[2]);
  p.ellipse(cx, capCy + capRy * 0.62, capRx - 2, capRy * 0.34, cap[0]).rect(cx - capRx + 3, capCy + capRy * 0.6, capRx * 2 - 6, 3, '#a8908a');
  for (const [dx, dy, r] of [[-0.45, -0.25, 5], [0.05, -0.55, 6], [0.5, -0.2, 4], [-0.1, 0, 4], [-0.65, 0.15, 3]] as const) p.ellipse(cx + dx * capRx, capCy + dy * capRy, r, r * 0.8, '#fff4dc');
}

function paintMushroomGate(): Paint {
  const p = new Paint(GOAL_SIZE, GOAL_SIZE);
  const feet = 186;
  // A glow on the ground in front of the gate.
  p.fade(0.35, () => p.ellipse(96, 178, 56, 10, '#9ff4e0'));
  // Palisade of pale logs between the houses and the gate.
  for (const x0 of [56, 112]) {
    for (let x = x0; x < x0 + 24; x += 6) {
      const top = 130 + ((x / 6) % 2) * 5;
      p.rect(x, top, 5, feet - top, '#b99868').rect(x + 3, top, 2, feet - top, '#8a6a42').tri(x, top, x + 5, top, x + 2, top - 5, '#b99868');
    }
  }
  mushroomHouse(p, 36, 100, feet, ['#d9473f', '#ef7a62', '#a8302e'], 38, 30, 78);
  mushroomHouse(p, 158, 108, feet, ['#7a58c8', '#a888e8', '#5a3ea0'], 34, 27, 84);
  // Gate: two posts, a curved beam with a hanging sign, lanterns, and a lit path through it.
  p.rect(78, 104, 8, feet - 104, '#8a5a36').rect(106, 104, 8, feet - 104, '#8a5a36').rect(78, 104, 3, feet - 104, '#a87848').rect(111, 104, 3, feet - 104, '#6a4226');
  p.rect(86, 112, 20, feet - 112, '#2a2a3a');
  p.fade(0.9, () => p.ellipse(96, 160, 9, 24, '#6ee8cf'));
  p.rect(88, 176, 16, 10, '#c9b690');
  p.ellipse(96, 104, 22, 9, '#8a5a36').rect(74, 100, 44, 6, '#8a5a36').rect(74, 100, 44, 2, '#b98a58');
  p.line(86, 106, 86, 120, '#5a3a22', 1).line(106, 106, 106, 120, '#5a3a22', 1);
  p.rect(84, 120, 4, 6, '#ffe08a').rect(104, 120, 4, 6, '#ffe08a').fade(0.35, () => p.ellipse(86, 123, 8, 8, '#ffe08a').ellipse(106, 123, 8, 8, '#ffe08a'));
  p.rect(90, 112, 12, 9, '#3aa88a').tri(90, 121, 102, 121, 96, 126, '#3aa88a').ellipse(96, 116, 2, 2, '#f2c14e');
  // Banner pole with a pennant on top of the gate.
  p.line(96, 96, 96, 78, '#5a3a22', 2).tri(98, 78, 114, 84, 98, 90, '#3aa88a');
  // Little mushrooms and glowing spores.
  for (const [mx, c] of [[64, '#e0524a'], [128, '#5a9ae0'], [146, '#e0524a'], [14, '#f2c14e']] as const) {
    p.rect(mx, feet - 8, 3, 8, '#efe0c0').ellipse(mx + 1, feet - 9, 5, 4, c).rect(mx - 1, feet - 10, 2, 1, '#ffffff');
  }
  for (const [sx, sy] of [[70, 150], [120, 140], [96, 90], [12, 70], [176, 76], [88, 150], [104, 132]] as const) p.fade(0.8, () => p.rect(sx, sy, 3, 3, '#9ff4e0'));
  return p.outline();
}

// ---------------------------------------------------------------- the farmhouse (meadow defend core)

/** Roof rows from the ridge down: a triangle of terracotta with darker courses. */
function roofRows(p: Paint, ridgeY: number, eaveY: number, cx: number, halfEave: number, skip?: (x: number, y: number) => boolean): void {
  for (let y = ridgeY; y <= eaveY; y++) {
    const half = ((y - ridgeY) / (eaveY - ridgeY)) * halfEave;
    const course = Math.floor((y - ridgeY) / 5) % 2 === 0;
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
      if (skip?.(x, y)) continue;
      const shade = x > cx + half * 0.45 ? '#9a3a2a' : x < cx - half * 0.5 ? '#dd7a58' : course ? '#c4553a' : '#b34a32';
      p.rect(x, y, 1, 1, shade);
    }
  }
}

function paintFarmhouse(state: number): Paint {
  const p = new Paint(DEFEND_CELL, DEFEND_CELL);
  const feet = 122;
  const cx = 64;
  const hurt = state >= 1;
  const ruin = state >= 2;
  // Haystack and fence beside the house.
  p.ellipse(18, feet - 8, 11, 9, '#e6c24a').ellipse(15, feet - 11, 6, 5, '#f4dc78').rect(8, feet - 2, 20, 2, '#b8943a');
  if (!ruin) for (const fx of [100, 108, 116]) p.rect(fx, feet - 18 + (hurt && fx === 108 ? 8 : 0), 3, 18 - (hurt && fx === 108 ? 8 : 0), '#a87a48');
  p.rect(98, feet - 12, 22, 3, '#c4965c');
  // Stone foundation and plaster walls with timber beams.
  const wallTop = ruin ? 76 : 66;
  p.rect(24, 100, 80, feet - 100, '#9a9aa6').rect(24, 100, 80, 3, '#b8b8c4').rect(24, 112, 80, 1, '#7a7a88');
  p.rect(28, wallTop, 72, 100 - wallTop, '#ecd09a').rect(84, wallTop, 16, 100 - wallTop, '#d2b47c');
  for (const bx of [28, 62, 97]) p.rect(bx, wallTop, 3, 100 - wallTop, '#8a5a36');
  p.rect(28, 84, 72, 3, '#8a5a36');
  // Door and windows.
  p.rect(55, 82, 18, feet - 82, '#7a4a2a').ellipse(64, 82, 9, 6, '#7a4a2a').rect(58, 86, 12, feet - 86, '#9a6a40').rect(68, 104, 2, 2, '#f2c14e');
  if (ruin) p.rect(55, 82, 18, feet - 82, '#5a3820').line(58, 86, 70, 118, '#9a6a40', 3);
  for (const wx of [36, 82]) {
    p.rect(wx, 72, 12, 12, '#6a4226').rect(wx + 2, 74, 8, 8, hurt && wx === 82 ? '#2a2236' : '#ffd98a');
    if (!hurt) p.rect(wx + 5, 74, 2, 8, '#6a4226').rect(wx + 2, 77, 8, 2, '#6a4226');
  }
  // Roof: whole, with a hole and torn rows, or collapsed to one tilted slope.
  if (!ruin) {
    roofRows(p, 26, 66, cx, 50, hurt ? (x, y) => (x > 76 && x < 96 && y > 36 && y < 56) || (x < 44 && y > 50 && y < 58 && (x + y) % 3 === 0) : undefined);
    p.rect(14, 64, 100, 4, '#7a2e22').rect(14, 64, 100, 1, '#b34a32');
    if (hurt) {
      // The hole shows the dark attic and splintered rafters; smoke curls out.
      p.rect(78, 40, 16, 14, '#2a2236').line(76, 38, 82, 52, '#8a5a36', 2).line(96, 38, 90, 54, '#8a5a36', 2);
      p.fade(0.6, () => p.ellipse(88, 30, 6, 5, '#8a8a96').ellipse(94, 20, 7, 6, '#a0a0aa').ellipse(100, 10, 8, 6, '#b8b8c2'));
    } else {
      p.rect(86, 28, 11, 26, '#8a8a96').rect(84, 26, 15, 4, '#b0b0bc').rect(86, 28, 3, 26, '#a4a4b0');
      p.line(cx, 26, cx, 14, '#5a3a22', 2).tri(cx + 2, 14, cx + 16, 19, cx + 2, 24, '#e0524a');
    }
  } else {
    // Collapsed: one broken slope leaning on the left wall, rafters sticking up, rubble and embers.
    p.tri(18, 70, 70, 70, 28, 40, '#b34a32').tri(18, 70, 40, 70, 24, 52, '#dd7a58').line(70, 70, 82, 52, '#8a5a36', 3).line(96, 70, 88, 50, '#8a5a36', 3).line(100, 76, 104, 58, '#6a4226', 3);
    p.fade(0.65, () => p.ellipse(76, 44, 6, 5, '#8a8a96').ellipse(82, 32, 7, 6, '#a0a0aa').ellipse(88, 20, 8, 6, '#b8b8c2'));
    for (const [rx, ry, rw] of [[40, 104, 14], [74, 108, 12], [96, 106, 10], [56, 112, 12]] as const) p.rect(rx, ry, rw, 6, '#7a7a88').rect(rx + 1, ry - 2, rw - 4, 3, '#9a9aa6');
    p.rect(30, 98, 10, 4, '#8a5a36').rect(82, 100, 12, 3, '#6a4226');
    for (const [ex, ey] of [[48, 112], [78, 114], [90, 110]] as const) p.rect(ex, ey, 3, 3, '#ff8a3a').rect(ex + 1, ey - 1, 2, 2, '#ffd166');
  }
  if (hurt) {
    // Cracks and a missing plank; the wall's dark gap.
    p.line(40, 90, 48, 98, '#6a5a3a', 1).line(48, 98, 44, 104, '#6a5a3a', 1).line(92, 88, 86, 96, '#6a5a3a', 1);
    p.rect(30, 92, 9, 7, '#3a2a22').rect(30, 91, 9, 1, '#8a5a36');
  }
  return p.outline();
}

// ---------------------------------------------------------------- the glowing seed shrine (mushroom defend core)

function paintSeedShrine(state: number): Paint {
  const p = new Paint(DEFEND_CELL, DEFEND_CELL);
  const feet = 122;
  const cx = 64;
  const hurt = state >= 1;
  const ruin = state >= 2;
  const glow = ruin ? 0.14 : hurt ? 0.26 : 0.4;
  // The light the seed throws on the ground and the air.
  p.fade(glow, () => p.ellipse(cx, feet - 14, 52, 14, '#6ee8cf').ellipse(cx, 66, 34, 40, '#6ee8cf'));
  // A round stone platform with a worn rim and rune marks.
  p.ellipse(cx, feet - 8, 50, 12, '#4a5a58').ellipse(cx, feet - 11, 48, 10, '#6c7e7a').ellipse(cx, feet - 12, 40, 7, '#84988f');
  for (const a of [0.3, 1.3, 2.4, 3.6, 4.7, 5.6]) {
    const rx = cx + Math.cos(a) * 34;
    const ry = feet - 12 + Math.sin(a) * 6;
    p.rect(rx - 1, ry - 1, 3, 3, ruin ? '#3a5a52' : '#8ff0d8');
  }
  // Standing stones round the platform (one leans or falls when it is hurt).
  const stones: [number, number, number, number][] = [[14, 70, 12, 38], [102, 74, 12, 36], [32, 82, 10, 30], [86, 84, 10, 28]];
  stones.forEach(([sx, sy, sw, sh], i) => {
    const gone = (ruin && i % 2 === 0) || (hurt && i === 1);
    if (gone) {
      p.rect(sx - 2, feet - 12, sw + 6, 8, '#6c7e7a').rect(sx, feet - 15, sw, 5, '#84988f');
      return;
    }
    p.rect(sx, sy + (ruin ? 14 : 0), sw, sh - (ruin ? 14 : 0), '#6c7e7a').rect(sx, sy + (ruin ? 14 : 0), 3, sh - (ruin ? 14 : 0), '#8aa099').rect(sx + sw - 3, sy + (ruin ? 14 : 0), 3, sh - (ruin ? 14 : 0), '#4a5a58');
    p.rect(sx + sw / 2 - 1, sy + 8 + (ruin ? 14 : 0), 2, 8, ruin ? '#3a5a52' : '#8ff0d8');
  });
  // The pedestal.
  p.rect(48, 92, 32, feet - 98, '#59706a').rect(48, 92, 7, feet - 98, '#7a9288').rect(73, 92, 7, feet - 98, '#3e524e').rect(44, 90, 40, 6, '#84988f').rect(44, 94, 40, 2, '#4a5a58');
  p.rect(62, 100, 4, 14, ruin ? '#3a5a52' : '#8ff0d8');
  if (hurt) p.line(52, 98, 60, 112, '#2a3a38', 1).line(60, 112, 56, 118, '#2a3a38', 1);
  // The seed: a big glowing crystal; cracked when hurt, a few shards when almost gone.
  if (!ruin) {
    const body = hurt ? '#5cc0aa' : '#7ff2d4';
    p.ellipse(cx, 64, 18, 26, '#2a6a62').ellipse(cx, 64, 16, 24, body).ellipse(cx - 5, 56, 8, 13, hurt ? '#8ee0cc' : '#c8fff0').ellipse(cx - 6, 50, 3, 6, '#ffffff');
    p.tri(cx - 16, 70, cx - 8, 90, cx, 74, '#2a6a62').tri(cx + 16, 70, cx + 8, 90, cx, 74, '#2a6a62');
    if (hurt) {
      p.line(cx + 2, 42, cx + 8, 56, '#1a3a38', 2).line(cx + 8, 56, cx + 2, 68, '#1a3a38', 2).line(cx + 8, 56, cx + 15, 62, '#1a3a38', 1);
      p.tri(cx + 6, 40, cx + 16, 48, cx + 9, 54, '#1a3a38');
    }
  } else {
    for (const [sx, sy, s, c] of [[cx - 10, 80, 10, '#5cc0aa'], [cx + 4, 74, 12, '#7ff2d4'], [cx - 2, 86, 8, '#3a8a80'], [cx + 14, 84, 7, '#5cc0aa']] as const) {
      p.tri(sx, sy + s, sx + s * 0.6, sy - s, sx + s * 1.2, sy + s, c).tri(sx + s * 0.6, sy - s, sx + s * 1.2, sy + s, sx + s * 0.8, sy + s, '#2a6a62');
    }
    p.fade(0.7, () => p.ellipse(cx + 4, 76, 4, 6, '#ffffff'));
  }
  // Little mushrooms round the base: bright when whole, dull and bent when ruined.
  const caps = ruin ? ['#8a7a6a', '#7a6a5a', '#8a7a6a'] : hurt ? ['#c0524a', '#8a6ad0', '#c0524a'] : ['#e0524a', '#7a9af0', '#f2a14e'];
  [[22, feet - 6], [100, feet - 5], [78, feet - 3]].forEach(([mx, my], i) => {
    p.rect(mx, my - 8, 3, 8, '#efe0c0').ellipse(mx + 1, my - 9, 6, 4, caps[i]).rect(mx - 2, my - 10, 2, 1, '#ffffff').rect(mx + 2, my - 11, 2, 1, '#ffffff');
  });
  // Spores drifting up.
  if (!ruin) for (const [sx, sy] of [[44, 56], [84, 48], [64, 24], [36, 36], [92, 70]] as const) p.fade(hurt ? 0.5 : 0.85, () => p.rect(sx, sy, 3, 3, '#c8fff0'));
  return p.outline();
}

/** Draws the stand-ins for whichever of the four landmark images was not loaded as a painted file. */
export function makeObjectiveArt(scene: Phaser.Scene): void {
  const textures = scene.textures;
  if (!textures.exists(ESCORT_GOAL.meadow)) toTexture(scene, ESCORT_GOAL.meadow, paintCastleGate());
  if (!textures.exists(ESCORT_GOAL.mushroom)) toTexture(scene, ESCORT_GOAL.mushroom, paintMushroomGate());
  if (!textures.exists(DEFEND_CORE.meadow)) toSheet(scene, DEFEND_CORE.meadow, DEFEND_CELL, [0, 1, 2].map(paintFarmhouse));
  if (!textures.exists(DEFEND_CORE.mushroom)) toSheet(scene, DEFEND_CORE.mushroom, DEFEND_CELL, [0, 1, 2].map(paintSeedShrine));
}
