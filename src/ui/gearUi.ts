import type { Character } from '../characters';
import { charLevel } from '../characters';
import { classNameKey } from '../data/classes';
import {
  COIN_ICON,
  COIN_PILE_FROM,
  COIN_PILE_ICON,
  GEAR,
  MATERIALS,
  RARITIES,
  STAT_FORMAT,
  STAT_IDS,
  gearNameKey,
  materialNameKey,
  rarityNameKey,
  slotNameKey,
  statNameKey,
  type FullStats,
  type MaterialId,
  type StatId,
} from '../data/gear';
import { t } from '../i18n';
import { itemStats, mainStats, reqLevel, sellValue, wearProblem, type GearItem } from '../sim/gear';
import { h, iconEl } from './dom';
import { ICON } from './icons';
import './gear.css';

/**
 * Shared pieces of the gear screens (bag, blacksmith, merchant, potion shop, loot report): icons,
 * item cells, stat text and the item tooltip. Screens themselves are in gearPanels.ts.
 */

export const iconUrl = (file: string): string => `assets/${file}.png`;

/** A pixel icon at a whole-number scale of its 32 px art. */
export function pixelIcon(file: string, size = 32): HTMLImageElement {
  return h('img', { class: 'gp-ico', src: iconUrl(file), width: size, height: size, alt: '', draggable: 'false' });
}

export function itemTitle(item: GearItem): string {
  return `${item.plus > 0 ? `+${item.plus} ` : ''}${t(gearNameKey(item.base))}`;
}

export function fmtValue(stat: StatId, value: number): string {
  switch (STAT_FORMAT[stat]) {
    case 'int':
      return String(Math.round(value));
    case 'dec':
      return String(Math.round(value * 10) / 10);
    case 'pct':
      return `${Math.round(value * 100)}%`;
    case 'pct1':
      return `${Math.round(value * 1000) / 10}%`;
  }
}

export function fmtSigned(stat: StatId, value: number): string {
  return `${value < 0 ? '−' : '+'}${fmtValue(stat, Math.abs(value))}`;
}

export function fmtCount(n: number): string {
  return Math.round(n).toLocaleString();
}

/** Coins with the coin icon (the pile for big amounts). */
export function coinLabel(n: number, className = ''): HTMLSpanElement {
  return h('span', { class: `gp-coins ${className}`.trim() }, pixelIcon(n >= COIN_PILE_FROM ? COIN_PILE_ICON : COIN_ICON, 24), h('b', {}, fmtCount(n)));
}

export function matLabel(id: MaterialId, n: number, className = ''): HTMLSpanElement {
  return h('span', { class: `gp-mat ${className}`.trim(), title: t(materialNameKey(id)) }, pixelIcon(MATERIALS[id].icon, 24), h('b', {}, `×${fmtCount(n)}`));
}

// ---------------------------------------------------------------- cells

export interface CellOpts {
  size?: number;
  selected?: boolean;
  worn?: boolean;
  /** Greyed: the character can't wear it. */
  dim?: boolean;
  /** A mark in the corner, such as an up arrow for a better piece. */
  mark?: 'better';
  onclick?: () => void;
}

/** One item in a frame colored by its rarity, with its + level in the corner. */
export function itemCell(item: GearItem, tip: Tooltip | null, opts: CellOpts = {}): HTMLButtonElement {
  const def = GEAR[item.base];
  const cell = h(
    'button',
    {
      class: `gp-cell r-${item.rarity}${opts.selected ? ' sel' : ''}${opts.dim ? ' dim' : ''}`,
      type: 'button',
      'aria-label': `${itemTitle(item)}, ${t(rarityNameKey(item.rarity))}`,
      onclick: opts.onclick,
    },
    pixelIcon(def.icon, opts.size ?? 48),
    item.plus > 0 ? h('span', { class: 'gp-plus' }, `+${item.plus}`) : null,
    opts.worn ? h('span', { class: 'gp-worn' }, iconEl(ICON.check, 12)) : null,
    def.twoHanded ? h('span', { class: 'gp-twohand' }, '2H') : null,
    opts.mark === 'better' ? h('span', { class: 'gp-better', title: t('gear.better') }, '▲') : null,
  );
  tip?.attach(cell, item);
  return cell;
}

/** An empty equipment slot. */
export function emptySlot(slot: string, label: string, note?: string): HTMLElement {
  return h('div', { class: 'gp-cell empty', 'data-slot': slot }, h('span', { class: 'gp-slot-name' }, label), note ? h('span', { class: 'gp-slot-note' }, note) : null);
}

// ---------------------------------------------------------------- tooltip

/** What an item is compared against in its tooltip. */
export interface WearerInfo {
  classId: Character['classId'];
  level: number;
}

export function wearerOf(character: Character): WearerInfo {
  return { classId: character.classId, level: charLevel(character) };
}

/** The full description of one item, for a tooltip or a detail card. */
export function itemCard(item: GearItem, who: WearerInfo, compare?: GearItem | null): HTMLElement {
  const def = GEAR[item.base];
  const rarity = RARITIES[item.rarity];
  const main = mainStats(item);
  const own = itemStats(item);
  const worn = compare ? itemStats(compare) : null;
  const rows: HTMLElement[] = [];
  const addRow = (stat: StatId, value: number, extra: boolean) => {
    const delta = worn ? value - worn[stat] : 0;
    rows.push(
      h(
        'div',
        { class: `gp-row${extra ? ' extra' : ''}` },
        h('span', {}, t(statNameKey(stat))),
        h('b', {}, fmtSigned(stat, value)),
        worn ? h('i', { class: delta > 0 ? 'up' : delta < 0 ? 'down' : '' }, delta === 0 ? '=' : `${delta > 0 ? '▲' : '▼'}${fmtValue(stat, Math.abs(delta))}`) : null,
      ),
    );
  };
  for (const stat of STAT_IDS) if (main[stat] !== undefined) addRow(stat, main[stat] ?? 0, false);
  for (const sub of item.subs) addRow(sub.stat, sub.value, true);
  // A stat the worn piece gives and this one doesn't is lost by swapping.
  if (worn) {
    for (const stat of STAT_IDS) {
      if (own[stat] === 0 && worn[stat] > 0) {
        rows.push(h('div', { class: 'gp-row lost' }, h('span', {}, t(statNameKey(stat))), h('b', {}, '–'), h('i', { class: 'down' }, `▼${fmtValue(stat, worn[stat])}`)));
      }
    }
  }
  const problem = wearProblem(item, who.classId, who.level);
  const classes = def.classes;
  return h(
    'div',
    { class: `gp-card r-${item.rarity}` },
    h('div', { class: 'gp-card-top' }, pixelIcon(def.icon, 48), h('div', {}, h('div', { class: 'gp-name', style: `color:${rarity.color}` }, itemTitle(item)), h('div', { class: 'gp-sub' }, `${t(rarityNameKey(item.rarity))} · ${t(slotNameKey(def.slot))} · ${t('gear.tier', { n: item.tier })}`))),
    def.twoHanded ? h('div', { class: 'gp-note' }, t('gear.twoHanded')) : null,
    h('div', { class: 'gp-rows' }, rows),
    h(
      'div',
      { class: `gp-req${problem === 'class' ? ' bad' : ''}` },
      classes ? t('gear.classOnly', { class: classes.map((c) => t(classNameKey(c))).join(' / ') }) : t('gear.anyClass'),
    ),
    reqLevel(item) > 1 ? h('div', { class: `gp-req${problem === 'level' ? ' bad' : ''}` }, t('gear.needLevel', { n: reqLevel(item) })) : null,
    h('div', { class: 'gp-price' }, t('gear.sellPrice'), coinLabel(sellValue(item))),
  );
}

/** A floating tooltip that follows the mouse over item cells (touch screens use the detail card instead). */
export class Tooltip {
  readonly el: HTMLDivElement;

  constructor(private readonly who: () => WearerInfo, private readonly compareTo: (item: GearItem) => GearItem | null = () => null) {
    this.el = h('div', { class: 'gp-tip hidden', role: 'tooltip' });
  }

  attach(target: HTMLElement, item: GearItem): void {
    target.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.el.replaceChildren(itemCard(item, this.who(), this.compareTo(item)));
      this.el.classList.remove('hidden');
      this.place(e.clientX, e.clientY);
    });
    target.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') this.place(e.clientX, e.clientY);
    });
    target.addEventListener('pointerleave', () => this.hide());
  }

  hide(): void {
    this.el.classList.add('hidden');
  }

  private place(x: number, y: number): void {
    const el = this.el;
    const pad = 14;
    const w = el.offsetWidth;
    const hgt = el.offsetHeight;
    let left = x + pad;
    let top = y + pad;
    if (left + w > window.innerWidth - 8) left = Math.max(8, x - w - pad);
    if (top + hgt > window.innerHeight - 8) top = Math.max(8, window.innerHeight - hgt - 8);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }
}

// ---------------------------------------------------------------- upgrade hint

/** Whether an item is an upgrade over what is worn in its slot (a rough "more total stat value" check, for the little arrow). */
export function looksBetter(item: GearItem, worn: GearItem | undefined, who: WearerInfo): boolean {
  if (wearProblem(item, who.classId, who.level) !== null) return false;
  if (!worn) return true;
  return power(item) > power(worn) * 1.02;
}

/** One number for "how much this piece is worth": each stat weighted by how much a point of it matters. */
function power(item: GearItem): number {
  const s: FullStats = itemStats(item);
  return s.hp * 0.25 + s.atk * 6 + s.def * 1 + s.speed * 0.8 + s.crit * 300 + s.cdr * 300 + s.magnet * 40;
}

