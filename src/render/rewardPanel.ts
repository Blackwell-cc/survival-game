import Phaser from 'phaser';
import { dropTableFor, exclusiveBases } from '../data/drops';
import { COIN_ICON, COIN_PILE_FROM, COIN_PILE_ICON, GEAR, MATERIALS, MATERIAL_IDS, RARITIES, RARITY_IDS, STAT_IDS, gearNameKey, materialNameKey, type GearBaseId, type RarityId } from '../data/gear';
import { COIN_RARITY, MATERIAL_RARITY, RARITY_LOOK } from '../data/rarityLook';
import { t } from '../i18n';
import type { AppliedRewards } from '../sim/bag';
import { itemStats, type GearItem } from '../sim/gear';
import { fmtSigned } from '../ui/gearUi';
import { itemSlot } from './itemSlot';
import { chestLook, gearIconFile } from './optionalArt';
import * as sfx from './sfx';
import { COLOR, textStyle } from './ui';

/**
 * The stage-clear reward screen (owner 2026-12-05, docs/06-items-economy.md "หน้ารางวัลหลังจบด่าน"): what the
 * run paid out, popping in one by one in rarity-coloured slots (Rare and above glow). On a boss stage
 * everything waits in a chest first: tap it and the items fly out. The chest is the one of the best rarity in the loot
 * (N39 ui_chest_<rarity>_*), and it opens in a burst of light in that rarity's colour (docs/07-ui.md "หีบรางวัล").
 *
 * It lives apart from hud.ts: the HUD hands over a small `RewardHost` and the loot that was already put in
 * the bag, and gets back the y under the block. Everything is drawn into one container, so the HUD can move
 * the whole thing when it centres the result panel.
 */

export interface RewardHost {
  scene: Phaser.Scene;
  /** Screen pixels per art pixel of the UI kit. */
  px: number;
  /** Depth of the block (above the panel). */
  depth: number;
  /** The short side of the screen in pixels (sizes the slots). */
  unit: number;
  /** The result screen's body font size. */
  body: number;
  /** Adds an object to the overlay, so it is removed with it and hidden from the world camera. */
  track<T extends Phaser.GameObjects.GameObject>(object: T): T;
}

export interface RewardOptions {
  /** The run was won: a boss stage then gives the chest. */
  won: boolean;
  /** The drop table's id (summary.dropId): which gear is the stage's exclusive rare, and whether a win gives the chest. */
  mapId: string;
  /** Short screens: smaller slots, no small print. */
  compact: boolean;
  /** Height the block may use, so the panel still fits the screen; the slots shrink to fit. */
  maxH: number;
}

interface Entry {
  kind: 'coin' | 'mat' | 'gear';
  icon: string;
  rarity: RarityId;
  /** Coins or pieces; gear is always 1. */
  count: number;
  name: string;
  /** The stage's own rare. */
  exclusive: boolean;
  /** Gear: its stats in one short line ("Attack +4 · HP +12"), shown when the player taps or points at the slot. */
  stats?: string;
}

/** A piece's three biggest stats in one line, in the game's usual stat order. */
function statLine(item: GearItem): string {
  const stats = itemStats(item);
  return STAT_IDS.filter((id) => stats[id] !== 0)
    .slice(0, 3)
    .map((id) => `${t(`stat.${id}`)} ${fmtSigned(id, stats[id])}`)
    .join(' · ');
}

const RARITY_RANK = (id: RarityId): number => RARITY_IDS.indexOf(id);

/** The stage name, shown under the ribbon (a zone stage passes its own name key). Returns the y under it. */
export function stageTitle(host: RewardHost, cx: number, y: number, mapId: string, nameKey?: string): number {
  const key = `stage.${mapId}`;
  const name = nameKey ? t(nameKey) : t(key) !== key ? t(key) : t(`hub.map.${mapId}`);
  const text = host.track(host.scene.add.text(cx, y, name, textStyle(host.body * 1.05, COLOR.accent, '600'))).setOrigin(0.5, 0).setDepth(host.depth);
  return y + text.height + host.body * 0.35;
}

function entriesOf(loot: AppliedRewards, exclusive: readonly GearBaseId[]): Entry[] {
  const out: Entry[] = [];
  if (loot.coins > 0) out.push({ kind: 'coin', icon: loot.coins >= COIN_PILE_FROM ? COIN_PILE_ICON : COIN_ICON, rarity: COIN_RARITY, count: loot.coins, name: t('coin'), exclusive: false });
  for (const id of MATERIAL_IDS) {
    const n = loot.mats[id] ?? 0;
    if (n > 0) out.push({ kind: 'mat', icon: MATERIALS[id].icon, rarity: MATERIAL_RARITY[id], count: n, name: t(materialNameKey(id)), exclusive: false });
  }
  // Gear last, the best piece at the very end: the pop-ins build up to it.
  const gear = loot.items
    .map<Entry>((item) => ({ kind: 'gear', icon: gearIconFile(GEAR[item.base]), rarity: item.rarity, count: 1, name: t(gearNameKey(item.base)), exclusive: exclusive.includes(item.base), stats: statLine(item) }))
    .sort((a, b) => RARITY_RANK(a.rarity) - RARITY_RANK(b.rarity) || Number(a.exclusive) - Number(b.exclusive));
  return [...out, ...gear];
}

/** A star badge for the stage's own rare. */
function starPoints(r: number): Phaser.Math.Vector2[] {
  const points: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.42;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push(new Phaser.Math.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius));
  }
  return points;
}

/**
 * Lays the block out from `y0` and returns the y under it. `loot` is what the bag took in (so the
 * screen never promises something that was not stored); gear sold because the bag was full is a line of text.
 */
export function buildRewardBlock(host: RewardHost, cx: number, y0: number, innerW: number, loot: AppliedRewards, opts: RewardOptions): number {
  const { scene, px } = host;
  const table = dropTableFor(opts.mapId);
  const entries = entriesOf(loot, exclusiveBases(table));
  const root = host.track(scene.add.container(cx, y0)).setDepth(host.depth);
  const endless: Phaser.Tweens.Tween[] = [];
  root.once('destroy', () => {
    for (const tween of endless) tween.stop();
  });
  const text = (x: number, y: number, content: string, size: number, color: string, weight = 'normal'): Phaser.GameObjects.Text => {
    const obj = scene.add.text(x, y, content, textStyle(size, color, weight, { wordWrap: { width: innerW } })).setOrigin(0.5, 0);
    root.add(obj);
    return obj;
  };

  const small = host.body * (opts.compact ? 0.8 : 0.9);
  let top = 0;
  if (!opts.compact) top += text(0, 0, t('reward.rewards'), small * 0.9, COLOR.muted, '600').height + 3;

  if (entries.length === 0) {
    top += text(0, top, t('reward.none'), small, COLOR.muted).height;
    if (loot.soldCount > 0) top += text(0, top + 4, t('reward.sold', { count: loot.soldCount, n: loot.soldCoins }), small * 0.9, COLOR.danger).height + 4;
    return y0 + top + 4;
  }

  // Small print under the slots: what the tapped slot is (the best find until then), and the full-bag note.
  const caption = text(0, 0, '', small, COLOR.text, '600');
  const sold = loot.soldCount > 0 ? text(0, 0, t('reward.sold', { count: loot.soldCount, n: loot.soldCoins }), small * 0.85, COLOR.danger) : null;
  const reserved = top + caption.height + 4 + (sold ? sold.height + 4 : 0);

  // Slot size: as big as fits the width and the height we were given.
  const gap = Math.max(6, Math.round(px * 3));
  const biggest = opts.compact ? 44 : Math.max(52, Math.min(88, Math.round(host.unit * 0.11)));
  const smallest = 30;
  const grid = (size: number): { cols: number; rows: number; h: number } => {
    const cols = Math.max(1, Math.floor((innerW + gap) / (size + gap)));
    const rows = Math.ceil(entries.length / cols);
    return { cols, rows, h: rows * size + (rows - 1) * gap };
  };
  let size = biggest;
  while (size > smallest && grid(size).h > opts.maxH - reserved) size -= 4;
  const { cols, h: gridH } = grid(size);

  // The chest of a boss stage waits in the same space the slots will take.
  const chest = opts.won && table.boss;
  let hint: Phaser.GameObjects.Text | null = null;
  // The chest matches the best thing inside it; drawn at a whole multiple of its own pixel size (40 / 64 / 48 px).
  const chestRarity = entries.reduce<RarityId>((top, e) => (RARITY_RANK(e.rarity) > RARITY_RANK(top) ? e.rarity : top), 'common');
  const look = chestLook(chestRarity);
  const chestBase = look.size;
  let chestScale = 1;
  let areaH = gridH;
  if (chest) {
    hint = text(0, 0, t('reward.tapChest'), small, COLOR.accent, '600');
    const room = opts.maxH - reserved - hint.height - 8;
    const most = chestBase <= 40 ? 3 : 2;
    chestScale = Math.max(1, Math.min(most, Math.floor(room / chestBase)));
    areaH = Math.max(gridH, chestBase * chestScale + hint.height + 8);
  }
  const gridTop = top + (areaH - gridH) / 2;
  caption.setY(top + areaH + 4);
  sold?.setY(caption.y + caption.height + 4);

  // ---- slots
  const iconSize = ((): number => {
    const target = size * 0.74;
    return target >= 32 ? 32 * Math.floor(target / 32) : Math.round(target);
  })();
  let best = -1;
  entries.forEach((entry, i) => {
    if (entry.kind === 'gear' && (best < 0 || RARITY_RANK(entry.rarity) >= RARITY_RANK(entries[best]!.rarity))) best = i;
  });
  const showCaption = (entry: Entry | null, detail = false): void => {
    if (!entry) {
      caption.setText('');
      return;
    }
    const color = RARITIES[entry.rarity].color;
    caption.setScale(1);
    if (detail && entry.kind === 'gear' && entry.stats) {
      // One line, shrunk to fit, so it never pushes into the lines under it.
      caption.setWordWrapWidth(null).setText(`${entry.name}  ·  ${entry.stats}`).setColor(color);
      if (caption.width > innerW) caption.setScale(innerW / caption.width);
      return;
    }
    caption.setWordWrapWidth(innerW);
    const label = entry.kind === 'gear' ? t('loot.best', { name: entry.name }) : `${entry.name}  ×${entry.count.toLocaleString()}`;
    caption.setText(entry.kind === 'gear' && entry.exclusive ? `${t('reward.exclusive')}  ${entry.name}` : label).setColor(color);
  };
  const defaultCaption = (): void => showCaption(best >= 0 ? entries[best]! : null);
  caption.setAlpha(0);

  const makeSlot = (entry: Entry): Phaser.GameObjects.Container => {
    const slot = itemSlot(scene, entry.rarity, size, px);
    const glow = slot.glow;
    if (glow) {
      endless.push(scene.tweens.add({ targets: glow, alpha: entry.rarity === 'legendary' ? 0.45 : 0.6, duration: entry.rarity === 'legendary' ? 700 : 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
    }
    if (scene.textures.exists(entry.icon)) slot.root.add(scene.add.image(0, -size * 0.03, entry.icon).setDisplaySize(iconSize, iconSize));
    if (entry.kind !== 'gear') {
      const content = entry.kind === 'coin' ? t('reward.coins', { n: entry.count }) : `×${entry.count}`;
      const label = scene.add.text(size / 2 - 3, size / 2 - 1, content, textStyle(Math.max(11, Math.round(size * 0.24)), '#ffffff', '600')).setOrigin(1, 1);
      label.setStroke('#14111c', Math.max(3, Math.round(size * 0.07)));
      if (label.width > size - 6) label.setScale((size - 6) / label.width);
      slot.root.add(label);
    }
    if (entry.exclusive) {
      const star = scene.add.graphics();
      const r = Math.max(6, Math.round(size * 0.14));
      star.fillStyle(0x14111c, 1).fillPoints(starPoints(r + 2), true).fillStyle(0xffe08a, 1).fillPoints(starPoints(r), true);
      star.setPosition(-size / 2 + r + 3, -size / 2 + r + 3);
      slot.root.add(star);
    }
    const hit = scene.add.rectangle(0, 0, size, size, 0x000000, 0.001).setInteractive();
    hit.on('pointerover', () => showCaption(entry, true));
    hit.on('pointerdown', () => showCaption(entry, true));
    hit.on('pointerout', defaultCaption);
    slot.root.add(hit);
    return slot.root;
  };

  const reveal = (delay: number): void => {
    const step = Math.min(150, Math.max(70, 1400 / entries.length));
    entries.forEach((entry, i) => {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, entries.length - row * cols);
      const x = (i - row * cols - (inRow - 1) / 2) * (size + gap);
      const y = gridTop + row * (size + gap) + size / 2;
      const slot = makeSlot(entry).setPosition(x, y).setScale(0).setAlpha(0);
      root.add(slot);
      const rare = RARITY_RANK(entry.rarity) >= RARITY_RANK('rare');
      scene.tweens.add({
        targets: slot,
        scale: 1,
        alpha: 1,
        delay: delay + i * step,
        duration: 300,
        ease: 'Back.easeOut',
        onStart: () => {
          sfx.play(entry.kind === 'gear' ? (RARITY_RANK(entry.rarity) >= RARITY_RANK('epic') ? 'fanfare' : 'item') : 'gem');
          if (!rare) return;
          // A ring spreads from a good find.
          const ring = scene.add.graphics().setPosition(x, y);
          ring.lineStyle(Math.max(2, px), parseInt((RARITY_LOOK[entry.rarity].glow ?? RARITY_LOOK[entry.rarity].rim).slice(1), 16), 0.9).strokeRect(-size / 2, -size / 2, size, size);
          root.add(ring);
          scene.tweens.add({ targets: ring, scale: 1.7, alpha: 0, duration: 460, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
        },
      });
    });
    scene.tweens.add({ targets: caption, alpha: 1, delay: delay + entries.length * step + 250, duration: 260, onStart: defaultCaption });
  };

  // ---- the chest (boss stages), else straight to the pop-ins
  if (!chest || !hint) {
    reveal(250);
    return y0 + reserved + areaH + 4;
  }
  const chestKey = look.closed;
  const openKey = look.open;
  const chestSize = chestBase * chestScale;
  const rank = RARITY_RANK(chestRarity);
  const light = parseInt((RARITY_LOOK[chestRarity].glow ?? RARITY_LOOK[chestRarity].rim).slice(1), 16);
  const chestY = top + (areaH - hint.height - 8) / 2;
  hint.setY(top + areaH - hint.height);
  const shine = scene.add.graphics();
  shine.fillStyle(light, 0.14 + rank * 0.03).fillCircle(0, 0, chestSize * 0.8).fillStyle(light, 0.12 + rank * 0.02).fillCircle(0, 0, chestSize * 0.55);
  shine.setPosition(0, chestY);
  root.add(shine);
  endless.push(scene.tweens.add({ targets: shine, scale: 1.18, alpha: 0.6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
  const box = scene.add.image(0, chestY, chestKey).setDisplaySize(chestSize, chestSize);
  root.add(box);
  endless.push(scene.tweens.add({ targets: hint, alpha: 0.45, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
  endless.push(scene.tweens.add({ targets: box, y: chestY - 3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
  let opened = false;
  const open = (): void => {
    if (opened) return;
    opened = true;
    box.disableInteractive();
    for (const tween of endless.splice(0)) tween.stop();
    hint.setVisible(false);
    shine.setVisible(false);
    box.setY(chestY);
    sfx.play('chest');
    // Better chests shake longer before they burst.
    scene.tweens.add({
      targets: box,
      x: { from: -4, to: 4 },
      duration: 55,
      yoyo: true,
      repeat: 4 + rank,
      onComplete: () => {
        box.setX(0).setTexture(openKey).setDisplaySize(chestSize, chestSize);
        if (rank >= RARITY_RANK('epic')) sfx.play('fanfare');
        // Light in the chest's rarity colour: rays that turn and fade, a ring, and a soft flash.
        const rays = scene.add.graphics().setPosition(0, chestY);
        const count = 6 + rank * 2;
        const reach = chestSize * (1.1 + rank * 0.15);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          const w = Math.PI / (count * 2.2);
          rays.fillStyle(light, 0.5).fillTriangle(0, 0, Math.cos(a - w) * reach, Math.sin(a - w) * reach, Math.cos(a + w) * reach, Math.sin(a + w) * reach);
        }
        rays.setScale(0.3);
        root.add(rays);
        scene.tweens.add({ targets: rays, scale: 1, angle: 40, duration: 900 + rank * 120, ease: 'Cubic.easeOut' });
        scene.tweens.add({ targets: rays, alpha: 0, delay: 350 + rank * 80, duration: 600, onComplete: () => rays.destroy() });
        const ring = scene.add.circle(0, chestY, chestSize * 0.4).setStrokeStyle(Math.max(2, px), light, 0.9);
        root.add(ring);
        scene.tweens.add({ targets: ring, scale: 2.6, alpha: 0, duration: 520, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
        const flash = scene.add.circle(0, chestY, chestSize * 0.45, light, 0.75);
        root.add(flash);
        scene.tweens.add({ targets: flash, scale: 3, alpha: 0, duration: 420, ease: 'Cubic.easeOut', onComplete: () => flash.destroy() });
        root.bringToTop(box);
        scene.tweens.add({ targets: box, scale: box.scale * 1.15, duration: 160, yoyo: true });
        scene.tweens.add({ targets: box, alpha: 0, delay: 520, duration: 280 });
        reveal(380);
      },
    });
  };
  box.setInteractive({ useHandCursor: true }).on('pointerdown', open);
  hint.setInteractive({ useHandCursor: true }).on('pointerdown', open);
  return y0 + reserved + areaH + 4;
}
