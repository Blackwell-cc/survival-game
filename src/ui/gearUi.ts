import type { Character } from '../characters';
import { charLevel } from '../characters';
import {
  COIN_ICON,
  RARITY_IDS,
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
  type GearBase,
  gearClassNameKey,
  type GearBaseId,
  type MaterialId,
  type RarityId,
  type StatId,
  type Stats,
} from '../data/gear';
import { RARITY_LOOK } from '../data/rarityLook';
import { SETS, setMax, setNameKey, type SetId } from '../data/sets';
import { t } from '../i18n';
import { SLOT_SHADOW, gearIconFile, hasArt } from '../render/optionalArt';
import { wornItems } from '../sim/bag';
import { itemStats, mainStats, reqLevel, sellValue, setProgress, wearProblem, type GearItem } from '../sim/gear';
import { h, iconEl } from './dom';
import { ICON } from './icons';
import './gear.css';

/**
 * Shared pieces of the gear screens (bag, blacksmith, merchant, potion shop, loot report): icons,
 * item cells, stat text and the item tooltip. Screens themselves are in gearPanels.ts.
 */

export const iconUrl = (file: string): string => `assets/${file}.png`;

let themed = false;
/**
 * Hands the rarity colors (src/data/rarityLook.ts, the one place that defines them) to the stylesheet as CSS
 * variables, and switches the slots to the pixel frames once Codex's art exists. Cheap and safe to call often.
 */
export function applyRarityTheme(): void {
  if (themed || typeof document === 'undefined') return;
  themed = true;
  const root = document.documentElement;
  for (const id of RARITY_IDS) {
    const look = RARITY_LOOK[id];
    root.style.setProperty(`--rar-${id}-bg`, look.bg);
    root.style.setProperty(`--rar-${id}-bgl`, look.bgLight);
    root.style.setProperty(`--rar-${id}-rim`, look.rim);
    root.style.setProperty(`--rar-${id}-glow`, look.glow ?? 'transparent');
    if (hasArt(look.slotKey)) root.style.setProperty(`--rar-${id}-img`, `url(assets/${look.slotKey}.png)`);
  }
  if (RARITY_IDS.every((id) => hasArt(RARITY_LOOK[id].slotKey))) root.classList.add('slot-art');
}

/** A pixel icon at a whole-number scale of its 32 px art. */
export function pixelIcon(file: string, size = 32): HTMLImageElement {
  return h('img', { class: 'gp-ico', src: iconUrl(file), width: size, height: size, alt: '', draggable: 'false' });
}

/** The icon of a piece of gear (its own art once delivered, else the stand-in). */
export function gearIcon(base: GearBase, size = 32): HTMLImageElement {
  return pixelIcon(gearIconFile(base), size);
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
  applyRarityTheme();
  const def = GEAR[item.base];
  const cell = h(
    'button',
    {
      class: `gp-cell r-${item.rarity}${opts.selected ? ' sel' : ''}${opts.dim ? ' dim' : ''}`,
      type: 'button',
      'aria-label': `${itemTitle(item)}, ${t(rarityNameKey(item.rarity))}`,
      onclick: opts.onclick,
    },
    gearIcon(def, opts.size ?? 48),
    item.plus > 0 ? h('span', { class: 'gp-plus' }, `+${item.plus}`) : null,
    opts.worn ? h('span', { class: 'gp-worn' }, iconEl(ICON.check, 12)) : null,
    def.twoHanded ? h('span', { class: 'gp-twohand' }, t('gear.twoHandShort')) : null,
    opts.mark === 'better' ? h('span', { class: 'gp-better', title: t('gear.better') }, '▲') : null,
  );
  tip?.attach(cell, item);
  return cell;
}

/** An empty equipment slot. */
export function emptySlot(slot: string, label: string, note?: string): HTMLElement {
  // Codex's shadow of the item that goes here (N9) once it exists; the dashed frame and the label under it work without.
  const shadow = SLOT_SHADOW[slot as keyof typeof SLOT_SHADOW];
  return h(
    'div',
    { class: 'gp-cell empty', 'data-slot': slot },
    shadow && hasArt(shadow) ? h('img', { class: 'gp-shadow', src: iconUrl(shadow), alt: '', draggable: 'false' }) : null,
    h('span', { class: 'gp-slot-name' }, label),
    note ? h('span', { class: 'gp-slot-note' }, note) : null,
  );
}

// ---------------------------------------------------------------- tooltip

/** What an item is compared against in its tooltip. */
export interface WearerInfo {
  classId: Character['classId'];
  level: number;
  /** What is worn now, for the set counts (2/3) on an item. */
  worn?: readonly GearItem[];
}

export function wearerOf(character: Character): WearerInfo {
  return { classId: character.classId, level: charLevel(character), worn: wornItems(character.bag) };
}

/** A preview of a piece that has not dropped (no id yet): its stats at a tier and rarity, extras unrolled. */
export function previewItem(base: GearBaseId, tier: number, rarity: RarityId): GearItem {
  return { id: '', base, tier, rarity, plus: 0, subs: [] };
}

/** "HP +15, Defense +2" for a set bonus line. */
export function statsText(stats: Stats): string {
  return STAT_IDS.filter((stat) => stats[stat])
    .map((stat) => `${t(statNameKey(stat))} ${fmtSigned(stat, stats[stat] ?? 0)}`)
    .join(', ');
}

/**
 * One set: its name with how many pieces are worn (of the biggest bonus), plain or special, its zone and class, the
 * pieces (worn ones lit; a two-handed great weapon is marked 2H, it takes the weapon and off-hand slots), and the
 * 2/3/4/5-piece bonuses, which stack, lit when active.
 */
export function setBlock(id: SetId, worn: readonly GearItem[]): HTMLElement {
  const set = SETS[id];
  const progress = setProgress(worn).find((p) => p.set.id === id);
  const count = progress?.count ?? 0;
  const who = set.classes ? set.classes.map((c) => t(gearClassNameKey(c))).join(' / ') : t('set.anyClass');
  return h(
    'div',
    { class: `gp-set ${set.grade}` },
    h('div', { class: 'gp-set-name' }, t('set.line', { name: t(setNameKey(id)), n: count, max: setMax(id) })),
    h('div', { class: 'gp-set-meta' }, h('span', { class: `gp-set-tag ${set.grade}` }, t(`set.grade.${set.grade}`)), ` ${t(`zone.${set.zone}`)} · ${who}`),
    h(
      'ul',
      { class: 'gp-set-pieces' },
      set.pieces.map((piece) =>
        h('li', { class: progress?.have.has(piece) ? 'on' : '' }, t(gearNameKey(piece)), GEAR[piece].twoHanded ? h('small', { title: t('set.twoHand') }, ` ${t('gear.twoHandShort')}`) : null),
      ),
    ),
    set.bonuses.map((b) => h('div', { class: `gp-set-bonus${count >= b.pieces ? ' on' : ''}` }, h('b', {}, t('set.bonus', { n: b.pieces })), ' ', statsText(b.stats))),
  );
}

/** The full description of one item, for a tooltip or a detail card. */
export function itemCard(item: GearItem, who: WearerInfo | null, compare?: GearItem | null): HTMLElement {
  // An item with no id has not dropped: it is a preview of the piece at this tier and rarity (drop lists).
  const preview = item.id === '';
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
  if (preview && RARITIES[item.rarity].subs > 0) {
    rows.push(h('div', { class: 'gp-row extra' }, h('span', {}, t('gear.randomExtras', { n: RARITIES[item.rarity].subs }))));
  }
  // A stat the worn piece gives and this one doesn't is lost by swapping.
  if (worn) {
    for (const stat of STAT_IDS) {
      if (own[stat] === 0 && worn[stat] > 0) {
        rows.push(h('div', { class: 'gp-row lost' }, h('span', {}, t(statNameKey(stat))), h('b', {}, '–'), h('i', { class: 'down' }, `▼${fmtValue(stat, worn[stat])}`)));
      }
    }
  }
  const problem = who ? wearProblem(item, who.classId, who.level) : null;
  const classes = def.classes;
  return h(
    'div',
    { class: `gp-card r-${item.rarity}` },
    h('div', { class: 'gp-card-top' }, gearIcon(def, 48), h('div', {}, h('div', { class: 'gp-name', style: `color:${rarity.color}` }, itemTitle(item)), h('div', { class: 'gp-sub' }, `${t(rarityNameKey(item.rarity))} · ${t(slotNameKey(def.slot))} · ${t('gear.tier', { n: item.tier })}`))),
    def.twoHanded ? h('div', { class: 'gp-note' }, t('gear.twoHanded')) : null,
    h('div', { class: 'gp-rows' }, rows),
    def.set ? setBlock(def.set, who?.worn ?? []) : null,
    h(
      'div',
      { class: `gp-req${problem === 'class' ? ' bad' : ''}` },
      classes ? t('gear.classOnly', { class: classes.map((c) => t(gearClassNameKey(c))).join(' / ') }) : t('gear.anyClass'),
    ),
    reqLevel(item) > 1 ? h('div', { class: `gp-req${problem === 'level' ? ' bad' : ''}` }, t('gear.needLevel', { n: reqLevel(item) })) : null,
    preview ? null : h('div', { class: 'gp-price' }, t('gear.sellPrice'), coinLabel(sellValue(item))),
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

/**
 * A drop chance as text: 100%, 18%, 4.5%, 0.8%, 0.15%, 0.05%. Small chances keep their decimals, so it never reads 0%
 * (anything below 0.01% shows as <0.01%).
 */
export function fmtChance(p: number): string {
  if (p >= 0.995) return '100%';
  if (p >= 0.1) return `${Math.round(p * 100)}%`;
  const pct = p * 100;
  if (pct < 0.01) return '<0.01%';
  const text = pct >= 1 ? pct.toFixed(1) : pct.toFixed(2);
  return `${text.replace(/\.?0+$/, '')}%`;
}

// ---------------------------------------------------------------- reusable popup

export interface PopupOpts {
  /** Who is looking: marks "can't wear" and counts worn set pieces. Left out = just the item. */
  who?: WearerInfo | null;
  /** A worn piece to compare with (shown green/red). */
  compare?: GearItem | null;
  /** For a piece that has not dropped: the rarities it can come in, which the popup lets the reader switch between. */
  rarities?: readonly RarityId[];
  /** For a piece that has not dropped: the chance (0..1) of getting it in each rarity from the stage being looked at. */
  chances?: Partial<Record<RarityId, number>>;
  onClose?: () => void;
}

/**
 * The item detail box as a popup over `host` (a dim backdrop, the card, a close button). Reusable anywhere:
 * the bag, the drop list of a stage, the shops. Pass a real item, or `{ base, tier }` to preview a piece that
 * has not dropped (its rarity switches between opts.rarities). Click outside or Escape closes it.
 * Returns the popup element (already added to host).
 */
export function openItemPopup(host: HTMLElement, what: GearItem | { base: GearBaseId; tier: number }, opts: PopupOpts = {}): HTMLElement {
  applyRarityTheme();
  const pop = h('div', { class: 'gp-popup', role: 'dialog' });
  const rarities = opts.rarities && opts.rarities.length > 0 ? opts.rarities : null;
  let rarity: RarityId = rarities?.[rarities.length - 1] ?? 'common';
  const close = () => {
    document.removeEventListener('keydown', onKey, true);
    pop.remove();
    opts.onClose?.();
  };
  const onKey = (e: KeyboardEvent) => {
    // The popup was removed with its window (without its own close): stop listening, leave the key alone.
    if (!pop.isConnected) {
      document.removeEventListener('keydown', onKey, true);
      return;
    }
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  };
  const render = () => {
    const item = 'id' in what ? what : previewItem(what.base, what.tier, rarity);
    const chance = 'id' in what ? undefined : opts.chances?.[rarity];
    const chips =
      !('id' in what) && rarities && rarities.length > 1
        ? h(
            'div',
            { class: 'gp-popup-chips' },
            rarities.map((r) =>
              h('button', { class: `gp-chip r-${r}${r === rarity ? ' on' : ''}`, type: 'button', onclick: () => { rarity = r; render(); } }, t(rarityNameKey(r))),
            ),
          )
        : null;
    pop.replaceChildren(
      h(
        'div',
        { class: 'gp-popup-box' },
        h('button', { class: 'gp-x small', type: 'button', 'aria-label': t('gear.close'), onclick: close }, iconEl(ICON.close, 16)),
        chips,
        chance !== undefined ? h('div', { class: 'gp-popup-chance' }, t('drops.chance', { rate: fmtChance(chance) })) : null,
        itemCard(item, opts.who ?? null, opts.compare),
      ),
    );
  };
  pop.addEventListener('click', (e) => {
    if (e.target === pop) close();
  });
  document.addEventListener('keydown', onKey, true);
  render();
  host.append(pop);
  return pop;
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

