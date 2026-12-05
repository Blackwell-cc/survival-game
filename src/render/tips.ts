import Phaser from 'phaser';
import { t } from '../i18n';
import { kitFrame } from './uikit';
import { COLOR, textStyle, wrapText } from './ui';

/**
 * First-run tips (task C6, docs/03-stages-monsters.md "รอบแรกของตัวละครใหม่"): short hints that show one
 * at a time when the moment comes: move → pick up gems → the first level-up cards → the skill bar → the
 * first chest → low HP, drink a potion. A tip the player has seen never shows again on this device, even
 * for a new character. Players can turn tips off in Settings; turning them back on shows them all again.
 */

export type TipId = 'move' | 'gems' | 'cards' | 'skills' | 'chest' | 'potion';
const ORDER: readonly TipId[] = ['move', 'gems', 'cards', 'skills', 'chest', 'potion'];

const STORAGE_KEY = 'upclass.tips.v1';

function loadSeen(): Set<TipId> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(list) ? list.filter((id): id is TipId => ORDER.includes(id as TipId)) : []);
  } catch {
    return new Set();
  }
}

function saveSeen(seen: Set<TipId>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...seen]));
  } catch {
    // Not saving only means a tip may show again next time.
  }
}

/** Forgets which tips were seen, so they all show again (used when the player turns tips back on). */
export function resetTips(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to do.
  }
}

/** What the run looks like this frame; RunScene fills it in from the world. */
export interface TipInput {
  playing: boolean;
  choosing: boolean;
  moving: boolean;
  level: number;
  gemsOnField: number;
  chestOnField: boolean;
  hpShare: number;
  potions: number;
}

/** How long a tip stays at most, in seconds, if the player doesn't do the thing it asks. */
const MAX_SHOW: Record<TipId, number> = { move: 9, gems: 9, cards: 30, skills: 8, chest: 10, potion: 8 };
/** Seconds the tip must have been on screen before doing the thing closes it (so it can be read). */
const MIN_SHOW = 1.6;
const FADE_MS = 220;

export class RunTips {
  private readonly seen = loadSeen();
  private current: TipId | null = null;
  private shownFor = 0;
  private movedFor = 0;
  private startLevel = 1;
  private startPotions = 0;
  private wasChoosing = false;
  private cardsDone = false;
  // The first tip waits for the start banner to clear.
  private gap = 2.4;
  private view: Phaser.GameObjects.Container | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly add: <T extends Phaser.GameObjects.GameObject>(object: T) => T,
    private readonly px: () => number,
    private readonly enabled: boolean,
  ) {}

  /** Whether any tip is still to come (RunScene skips the long controls banner when the move tip will show). */
  get active(): boolean {
    return this.enabled && ORDER.some((id) => !this.seen.has(id));
  }

  update(dt: number, s: TipInput): void {
    if (!this.enabled) return;
    if (s.moving && s.playing) this.movedFor += dt;
    if (this.wasChoosing && !s.choosing) this.cardsDone = true;
    this.wasChoosing = s.choosing;

    if (this.current) {
      this.shownFor += dt;
      if (this.isDone(this.current, s) || this.shownFor >= MAX_SHOW[this.current]) this.finish();
      return;
    }
    this.gap -= dt;
    if (this.gap > 0) return;
    const next = ORDER.find((id) => !this.seen.has(id) && this.isDue(id, s));
    if (next) this.show(next, s);
  }

  /** Clears the tip on screen when the run ends or the screen size changes. */
  hide(): void {
    this.view?.destroy();
    this.view = null;
  }

  /** Redraws the tip on screen for a new screen size. */
  relayout(): void {
    if (this.current) this.draw(this.current);
  }

  private isDue(id: TipId, s: TipInput): boolean {
    switch (id) {
      case 'move':
        return s.playing;
      case 'gems':
        return s.playing && s.gemsOnField > 0 && s.level === 1;
      case 'cards':
        return s.choosing;
      case 'skills':
        return s.playing && this.cardsDone;
      case 'chest':
        return s.playing && s.chestOnField;
      case 'potion':
        return s.playing && s.hpShare < 0.5 && s.potions > 0;
    }
  }

  private isDone(id: TipId, s: TipInput): boolean {
    if (id === 'cards') return !s.choosing;
    if (this.shownFor < MIN_SHOW) return false;
    switch (id) {
      case 'move':
        return this.movedFor > 2;
      case 'gems':
        return s.level > this.startLevel || s.gemsOnField === 0;
      case 'skills':
        return false;
      case 'chest':
        return !s.chestOnField;
      case 'potion':
        return s.potions < this.startPotions || s.hpShare >= 0.5;
    }
  }

  private show(id: TipId, s: TipInput): void {
    this.current = id;
    this.shownFor = 0;
    this.startLevel = s.level;
    this.startPotions = s.potions;
    // Marked seen as soon as it shows, so quitting mid-tip doesn't repeat it.
    this.seen.add(id);
    saveSeen(this.seen);
    this.draw(id, true);
  }

  private finish(): void {
    this.current = null;
    this.gap = 1.5;
    const view = this.view;
    this.view = null;
    if (!view) return;
    this.scene.tweens.add({ targets: view, alpha: 0, y: view.y - 10, duration: FADE_MS, onComplete: () => view.destroy() });
  }

  private text(id: TipId): string {
    const touch = this.scene.sys.game.device.input.touch;
    if (id === 'move' || id === 'skills' || id === 'potion') return t(`tips.${id}.${touch ? 'touch' : 'keys'}`);
    return t(`tips.${id}`);
  }

  private draw(id: TipId, animate = false): void {
    this.hide();
    const { width: w, height: h } = this.scene.scale;
    const unit = Math.min(w, h);
    const px = this.px();
    const size = Math.round(Math.max(13, Math.min(18, unit * 0.026)));
    const maxW = Math.min(w - 32, 520);
    const label = this.scene.add.text(0, 0, t('tips.label'), textStyle(Math.round(size * 0.8), COLOR.accent, '600')).setOrigin(0.5, 0);
    const body = this.scene.add
      .text(0, 0, wrapText(this.text(id), size, '500', maxW - 40), textStyle(size, '#fff8e8', '500', { align: 'center', lineSpacing: 2 }))
      .setOrigin(0.5, 0);
    const padY = Math.round(size * 0.7);
    const boxW = Math.min(maxW, Math.max(label.width, body.width) + 44);
    const boxH = padY * 2 + label.height + 2 + body.height;
    label.setY(-boxH / 2 + padY);
    body.setY(label.y + label.height + 2);
    const frame = kitFrame(this.scene, 'ui_panel_dark', 0, 0, boxW, boxH, px).setAlpha(0.94);
    // Cards fill the middle of the screen, so the card tip sits at the very top; the rest sit under the progress bar.
    const y = id === 'cards' ? Math.round(boxH / 2 + 8) : Math.round(Math.max(h * 0.15, 8 * px + 64) + boxH / 2);
    const view = this.scene.add.container(Math.round(w / 2), y, [frame, label, body]).setDepth(1e8);
    this.add(view);
    this.view = view;
    if (animate) {
      view.setAlpha(0).setY(y - 12);
      this.scene.tweens.add({ targets: view, alpha: 1, y, duration: FADE_MS, ease: 'Quad.easeOut' });
    }
  }
}
