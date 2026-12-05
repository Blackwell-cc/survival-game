import { freeCraft } from '../adminFlags';
import { characterById, charLevel, saveCharacters, type Character, type LootReport } from '../characters';
import { ATK_PER_CHAR_LEVEL, CLASSES, HP_PER_CHAR_LEVEL, classNameKey, type ClassId } from '../data/classes';
import {
  BAG_LIMIT,
  COIN_ICON,
  GEAR,
  MATERIALS,
  MATERIAL_IDS,
  MAX_PLUS,
  POTION_SHOP,
  RARITY_IDS,
  RARITIES,
  SLOT_IDS,
  STAT_IDS,
  gearNameKey,
  materialNameKey,
  rarityNameKey,
  slotNameKey,
  statNameKey,
  type GearBaseId,
  type MaterialId,
  type RarityId,
  type SlotId,
  type StatId,
} from '../data/gear';
import type { DropTable } from '../data/drops';
import { setNameKey, type SetId } from '../data/sets';
import { POTION } from '../data/items';
import { t } from '../i18n';
import { SHEETS } from '../render/assets';
import { heroCell, heroSheets, sheetInfo } from '../render/heroTextures';
import { CLASS_LOOK } from '../render/looks';
import * as sfx from '../render/sfx';
import {
  buyPotions,
  enhanceItem,
  enhanceNeed,
  equip,
  gearStats,
  bagUsed,
  isWorn,
  itemById,
  leftHandBlocked,
  matCount,
  sellAllUpTo,
  sellItem,
  sellMaterial,
  unequip,
  wornItem,
  wornItems,
} from '../sim/bag';
import { mainStats, reqLevel, sellValue, setProgress, wearProblem, type GearItem } from '../sim/gear';
import { wornGearLook } from '../sim/gearLook';
import { dropTable, type DropEntry } from '../sim/loot';
import { Rng } from '../sim/rng';
import { h, iconEl } from './dom';
import { applyRarityTheme, coinLabel, emptySlot, fmtChance, fmtSigned, fmtValue, gearIcon, itemCard, itemCell, itemTitle, looksBetter, matLabel, openItemPopup, pixelIcon, previewItem, setBlock, Tooltip, wearerOf, type WearerInfo } from './gearUi';
import { ICON } from './icons';
import './gear.css';

/**
 * The gear screens (docs/06-items-economy.md): the bag with worn gear, the blacksmith, the merchant, the
 * potion shop and the loot report after a run. Each builds a self-updating panel for one character; the
 * place that shows it (the village or the character-select menu) supplies GearCtx.
 */
export interface GearCtx {
  account: string;
  characterId: string;
  /** Closes the panel. */
  close(): void;
  /** The bag changed (coins, gear, potions): the place showing the panel may refresh its own display. */
  changed(): void;
}

function character(ctx: GearCtx): Character {
  const c = characterById(ctx.account, ctx.characterId);
  if (!c) throw new Error('gear panel: character not found');
  return c;
}

/** Saves after a change and tells the place showing the panel. */
function commit(ctx: GearCtx): void {
  saveCharacters(ctx.account);
  ctx.changed();
}

const click = () => sfx.play('select');

function head(title: string, c: Character, ctx: GearCtx): HTMLElement {
  return h(
    'div',
    { class: 'gp-head' },
    h('div', { class: 'gp-title' }, title),
    h('div', { class: 'gp-who' }, `${c.name} · ${t('menu.lv', { n: charLevel(c) })}`),
    coinLabel(c.bag.coins, 'big'),
    h('button', { class: 'gp-x', type: 'button', 'aria-label': t('gear.close'), onclick: () => { click(); ctx.close(); } }, iconEl(ICON.close, 20)),
  );
}

function materialRow(c: Character): HTMLElement {
  const chips = MATERIAL_IDS.map((id) => matLabel(id, matCount(c.bag, id), matCount(c.bag, id) === 0 ? 'zero' : ''));
  chips.push(h('span', { class: 'gp-mat', title: t('item.potion') }, pixelIcon('icon_item_potion', 24), h('b', {}, `×${c.bag.potions}/${POTION.max}`)));
  return h('div', { class: 'gp-mats' }, chips);
}

/** The class's base stats at this character level, for the stat table. */
function baseStats(c: Character): Record<StatId, number> {
  const def = CLASSES[c.classId];
  const lv = charLevel(c);
  return {
    hp: Math.round(def.maxHp * (1 + HP_PER_CHAR_LEVEL * (lv - 1))),
    atk: Math.round(def.atk * (1 + ATK_PER_CHAR_LEVEL * (lv - 1)) * 10) / 10,
    def: def.def,
    speed: def.speed,
    crit: def.crit,
    cdr: def.cdr,
    magnet: 0,
  };
}

function statTable(c: Character): HTMLElement {
  const base = baseStats(c);
  const gear = gearStats(c.bag, c.classId, charLevel(c));
  return h(
    'div',
    { class: 'gp-stats' },
    STAT_IDS.map((stat) =>
      h(
        'div',
        { class: 'gp-stat' },
        h('span', {}, t(statNameKey(stat))),
        h('b', {}, fmtValue(stat, base[stat] + gear[stat])),
        h('i', { class: gear[stat] > 0 ? 'up' : '' }, gear[stat] > 0 ? fmtSigned(stat, gear[stat]) : ''),
      ),
    ),
  );
}

const SLOT_ORDER = new Map(SLOT_IDS.map((s, i) => [s, i]));
const RARITY_ORDER = new Map(RARITY_IDS.map((r, i) => [r, i]));

/** Gear first by slot, then best rarity and highest + first. */
function sortGear(items: GearItem[]): GearItem[] {
  return [...items].sort(
    (a, b) =>
      (SLOT_ORDER.get(GEAR[a.base].slot) ?? 0) - (SLOT_ORDER.get(GEAR[b.base].slot) ?? 0) ||
      b.tier - a.tier ||
      (RARITY_ORDER.get(b.rarity) ?? 0) - (RARITY_ORDER.get(a.rarity) ?? 0) ||
      b.plus - a.plus,
  );
}

// ---------------------------------------------------------------- the bag

type SortMode = 'type' | 'rarity';

/** Gear by best rarity first, then tier, + level and slot. */
function sortByRarity(items: GearItem[]): GearItem[] {
  return [...items].sort(
    (a, b) =>
      (RARITY_ORDER.get(b.rarity) ?? 0) - (RARITY_ORDER.get(a.rarity) ?? 0) ||
      b.tier - a.tier ||
      b.plus - a.plus ||
      (SLOT_ORDER.get(GEAR[a.base].slot) ?? 0) - (SLOT_ORDER.get(GEAR[b.base].slot) ?? 0),
  );
}

/** Adds children to an element, skipping the empty ones (a plain append() rejects null). */
function put(parent: Element, ...children: (Node | string | null | false)[]): void {
  for (const child of children) if (child !== null && child !== false) parent.append(child);
}

type Selection = { kind: 'item'; id: string } | { kind: 'slot'; slot: SlotId } | null;

/** Selling something good or enhanced asks twice. */
const needsSellConfirm = (item: GearItem): boolean => item.plus > 0 || RARITY_ORDER.get(item.rarity)! >= RARITY_ORDER.get('rare')!;

const idleUrls = new WeakMap<HTMLCanvasElement, string>();

/** The character's idle sheet with its looks and worn gear, as an image URL (the class sheet if it can't be drawn). */
function heroIdleUrl(c: Character): string {
  try {
    const sheet = heroSheets(c.classId, c.look, wornGearLook(c.bag)).idle;
    let url = idleUrls.get(sheet);
    if (!url) {
      url = sheet.toDataURL();
      idleUrls.set(sheet, url);
    }
    return url;
  } catch {
    return SHEETS[CLASS_LOOK[c.classId].idle].url;
  }
}

/** The idle animation's frame count and loop time, and smooth scaling on the half-size sheets (CSS variables). */
function heroIdleStyle(c: Character): string {
  try {
    const { frames, fps } = sheetInfo(c.classId, 'idle');
    const smooth = heroCell(c.classId) > 64 ? 'image-rendering:auto;' : '';
    return `--frames:${frames};--loop:${(frames / fps).toFixed(3)}s;${smooth}`;
  } catch {
    return '';
  }
}

/** The character on the left: its picture standing in a frame, wearing its gear, with its level and class. */
function heroEl(c: Character): HTMLElement {
  return h(
    'div',
    { class: 'gp-hero' },
    h('div', { class: 'gp-hero-sprite', style: `background-image:url(${heroIdleUrl(c)});${heroIdleStyle(c)}`, 'aria-hidden': 'true' }),
    h('div', { class: 'gp-hero-name' }, c.name),
    h('div', { class: 'gp-hero-lv' }, `${t(classNameKey(c.classId))} · ${t('menu.lv', { n: charLevel(c) })}`),
  );
}

/**
 * The character window and the bag (owner 2026-12-05, docs/06 "กระเป๋าและหน้าข้อมูลตัวละคร"): on the left the
 * character with its 7 slots around it, total stats and the set bonuses that are on; in the middle the
 * 40-slot bag (sort by type or rarity) with money and materials under it; on the right the detail of the
 * picked item with Wear / Take off / Sell, compared with what is worn.
 */
export function bagPanel(ctx: GearCtx): HTMLElement {
  applyRarityTheme();
  const root = h('div', { class: 'gp gp-bag', role: 'dialog', 'aria-label': t('gear.title') });
  let selection: Selection = null;
  let sort: SortMode = 'type';
  let note = '';
  let confirmSell: string | null = null;
  const who = (): WearerInfo => wearerOf(character(ctx));
  const tip = new Tooltip(who, (item) => {
    const worn = wornItem(character(ctx).bag, GEAR[item.base].slot);
    return worn && worn.id !== item.id ? worn : null;
  });
  const pick = (next: Selection) => {
    click();
    selection = next;
    note = '';
    confirmSell = null;
    render();
    root.querySelector('.gp-detail')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const render = () => {
    const c = character(ctx);
    const bag = c.bag;
    const info = who();
    const worn = wornItems(bag);

    // ----- the character with seven slots around it
    const slotCell = (slot: SlotId): HTMLElement => {
      const item = wornItem(bag, slot);
      let cell: HTMLElement;
      if (item) {
        cell = itemCell(item, tip, { size: 40, selected: selection?.kind === 'slot' && selection.slot === slot, onclick: () => pick({ kind: 'slot', slot }) });
      } else if (slot === 'leftHand' && leftHandBlocked(bag)) {
        const right = wornItem(bag, 'rightHand');
        cell = h('div', { class: 'gp-cell empty held' }, right ? gearIcon(GEAR[right.base], 40) : null, h('span', { class: 'gp-slot-note' }, t('gear.twoHandShort')));
      } else {
        cell = emptySlot(slot, t(slotNameKey(slot)));
      }
      return h('div', { class: `gp-slot s-${slot}` }, cell, h('span', { class: 'gp-slot-label' }, t(slotNameKey(slot))));
    };
    const doll = h('div', { class: 'gp-doll' }, SLOT_IDS.map(slotCell), heroEl(c));

    // ----- the bag: exactly BAG_LIMIT slots, filled in the chosen order
    const unworn = (sort === 'rarity' ? sortByRarity : sortGear)(bag.items.filter((i) => !isWorn(bag, i.id)));
    const cells: HTMLElement[] = unworn.map((item) =>
      itemCell(item, tip, {
        size: 40,
        selected: selection?.kind === 'item' && selection.id === item.id,
        dim: wearProblem(item, info.classId, info.level) !== null,
        mark: looksBetter(item, wornItem(bag, GEAR[item.base].slot), info) ? 'better' : undefined,
        onclick: () => pick({ kind: 'item', id: item.id }),
      }),
    );
    while (cells.length < BAG_LIMIT) cells.push(h('div', { class: 'gp-cell blank', 'aria-hidden': 'true' }));
    const sortBar = h(
      'div',
      { class: 'gp-tabs', role: 'tablist', 'aria-label': t('gear.sort') },
      h('span', { class: 'gp-sort-label' }, t('gear.sort')),
      (['type', 'rarity'] as SortMode[]).map((mode) =>
        h('button', { class: `gp-tab${mode === sort ? ' on' : ''}`, type: 'button', role: 'tab', 'aria-selected': String(mode === sort), onclick: () => { click(); sort = mode; render(); } }, t(`gear.sort.${mode}`)),
      ),
    );

    // ----- the detail card with its buttons
    let selectedItem: GearItem | undefined;
    if (selection?.kind === 'item') selectedItem = itemById(bag, selection.id);
    else if (selection?.kind === 'slot') selectedItem = wornItem(bag, selection.slot);
    const detail = h('div', { class: 'gp-detail' });
    if (!selectedItem) {
      detail.append(h('div', { class: 'gp-hint' }, bag.items.length === 0 ? t('gear.empty') : t('gear.pick')));
    } else {
      const item = selectedItem;
      const slot = GEAR[item.base].slot;
      const wornNow = isWorn(bag, item.id);
      const compare = wornNow ? null : (wornItem(bag, slot) ?? null);
      detail.append(itemCard(item, info, compare));
      if (wornNow) {
        put(
          detail,
          h(
            'button',
            {
              class: 'gp-btn',
              type: 'button',
              onclick: () => {
                click();
                if (unequip(bag, slot)) {
                  selection = { kind: 'item', id: item.id };
                  note = '';
                  commit(ctx);
                } else {
                  note = t('gear.bagFullNote');
                }
                render();
              },
            },
            t('gear.unequip'),
          ),
        );
      } else {
        const problem = wearProblem(item, info.classId, info.level);
        const swapsLeft = GEAR[item.base].twoHanded && !!wornItem(bag, 'leftHand');
        const asking = confirmSell === item.id;
        put(
          detail,
          h(
            'button',
            {
              class: 'gp-btn primary',
              type: 'button',
              disabled: problem !== null,
              onclick: () => {
                sfx.play('item');
                const result = equip(bag, item.id, info.classId, info.level);
                if (result.ok) {
                  selection = { kind: 'slot', slot };
                  note = result.removed.length > 0 ? t('gear.swapped', { name: result.removed.map(itemTitle).join(', ') }) : '';
                  commit(ctx);
                } else if (result.reason === 'full') {
                  note = t('gear.bagFullNote');
                }
                confirmSell = null;
                render();
              },
            },
            t('gear.equip'),
          ),
          h(
            'button',
            {
              class: `gp-btn${asking ? ' danger' : ''}`,
              type: 'button',
              onclick: () => {
                if (needsSellConfirm(item) && !asking) {
                  click();
                  confirmSell = item.id;
                  render();
                  return;
                }
                const coins = sellItem(bag, item.id);
                if (coins !== null) {
                  sfx.play('gem');
                  selection = null;
                  confirmSell = null;
                  note = t('gear.sold', { n: coins });
                  commit(ctx);
                }
                render();
              },
            },
            asking ? t('gear.sellConfirm', { n: sellValue(item) }) : t('gear.sell', { n: sellValue(item) }),
          ),
          problem ? h('div', { class: 'gp-warn' }, problem === 'class' ? t('gear.cannotClass') : t('gear.cannotLevel', { n: reqLevel(item) })) : swapsLeft ? h('div', { class: 'gp-note' }, t('gear.twoHandedWarn')) : null,
        );
      }
    }
    if (note) detail.append(h('div', { class: 'gp-note ok' }, note));

    // ----- stats and the set bonuses that are on
    const sets = setProgress(worn);
    const setSection = h(
      'div',
      { class: 'gp-sets' },
      h('div', { class: 'gp-sec' }, t('gear.sets')),
      sets.length > 0 ? sets.map((p) => setBlock(p.set.id, worn)) : h('div', { class: 'gp-hint small' }, t('gear.noSets')),
    );

    root.replaceChildren(
      head(t('gear.title'), c, ctx),
      h(
        'div',
        { class: 'gp-body' },
        h('section', { class: 'gp-dollsec' }, h('div', { class: 'gp-sec' }, t('gear.worn')), doll),
        h('section', { class: 'gp-statsec' }, h('div', { class: 'gp-sec' }, t('gear.stats')), statTable(c), setSection),
        h(
          'section',
          { class: 'gp-mid' },
          h('div', { class: 'gp-sec' }, t('gear.bag'), h('small', {}, t('gear.count', { n: bagUsed(bag), max: BAG_LIMIT }))),
          sortBar,
          h('div', { class: 'gp-grid bag' }, cells),
          h('div', { class: 'gp-wallet' }, coinLabel(bag.coins, 'big'), materialRow(c)),
        ),
        h('section', { class: 'gp-right' }, detail),
      ),
      tip.el,
    );
  };
  render();
  return root;
}

// ---------------------------------------------------------------- blacksmith

/** Pick a piece of gear and try for its next + (docs/06 "ตีบวก"). */
export function smithPanel(ctx: GearCtx): HTMLElement {
  const root = h('div', { class: 'gp gp-smith', role: 'dialog', 'aria-label': t('smith.title') });
  const rng = new Rng(Math.floor(Math.random() * 2 ** 31));
  let selectedId: string | null = null;
  let result: { kind: 'ok' | 'fail' | 'drop'; text: string } | null = null;
  const tip = new Tooltip(() => wearerOf(character(ctx)));

  const render = () => {
    const c = character(ctx);
    const bag = c.bag;
    const all = [...wornItems(bag), ...sortGear(bag.items.filter((i) => !isWorn(bag, i.id)))];
    if (!selectedId || !itemById(bag, selectedId)) selectedId = all[0]?.id ?? null;
    const item = selectedId ? itemById(bag, selectedId) : undefined;

    const grid = h(
      'div',
      { class: 'gp-grid' },
      all.map((i) => itemCell(i, tip, { size: 40, worn: isWorn(bag, i.id), selected: i.id === selectedId, onclick: () => { click(); selectedId = i.id; result = null; render(); root.querySelector('.gp-forge')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } })),
    );

    const panel = h('div', { class: 'gp-forge' });
    if (!item) {
      panel.append(h('div', { class: 'gp-hint' }, t('smith.nothing')));
    } else {
      // Admin testing switch (src/adminFlags.ts): enhancing then takes no coins and no materials.
      const free = freeCraft();
      const need = enhanceNeed(bag, item, free);
      const now = mainStats(item);
      const next = need ? mainStats({ ...item, plus: item.plus + 1 }) : null;
      const rows = (Object.keys(now) as StatId[]).map((stat) =>
        h('div', { class: 'gp-row' }, h('span', {}, t(statNameKey(stat))), h('b', {}, fmtSigned(stat, now[stat] ?? 0)), next ? h('i', { class: 'up' }, `→ ${fmtSigned(stat, next[stat] ?? 0)}`) : null),
      );
      const needRow = (icon: HTMLElement, name: string, have: number, want: number) =>
        h('div', { class: `gp-need${have < want && !free ? ' lack' : ''}` }, icon, h('span', {}, name), h('b', {}, `${have.toLocaleString()} / ${want.toLocaleString()}`));
      const costs: HTMLElement[] = [];
      if (need) {
        costs.push(needRow(pixelIcon('icon_coin', 24), t('coin'), bag.coins, need.coins));
        costs.push(needRow(pixelIcon(MATERIALS.enhanceStone.icon, 24), t(materialNameKey('enhanceStone')), matCount(bag, 'enhanceStone'), need.stones));
        if (need.mat) costs.push(needRow(pixelIcon(MATERIALS[need.mat.id].icon, 24), t(materialNameKey(need.mat.id)), matCount(bag, need.mat.id), need.mat.n));
      }
      const lacking = need && !need.canPay;
      put(
        panel,
        h(
          'div',
          { class: `gp-anvil r-${item.rarity}${result ? ` flash-${result.kind}` : ''}` },
          gearIcon(GEAR[item.base], 64),
          h('div', {}, h('div', { class: 'gp-name', style: `color:${RARITIES[item.rarity].color}` }, itemTitle(item)), h('div', { class: 'gp-sub' }, `${t(rarityNameKey(item.rarity))} · ${t(slotNameKey(GEAR[item.base].slot))}`)),
          h('div', { class: 'gp-plusbig' }, `+${item.plus}`),
        ),
        need
          ? h('div', { class: 'gp-sec' }, t('smith.to', { n: need.target }))
          : h('div', { class: 'gp-sec' }, t('smith.maxed', { max: MAX_PLUS })),
        h('div', { class: 'gp-rows' }, rows),
        need && free ? h('div', { class: 'gp-note' }, t('smith.adminFree')) : null,
        need ? h('div', { class: 'gp-needs' }, costs) : null,
        need
          ? h(
              'div',
              { class: 'gp-chance' },
              h('span', {}, t('smith.chance')),
              h('b', { class: need.chance >= 1 ? 'sure' : '' }, need.chance >= 1 ? t('smith.sure') : `${Math.round(need.chance * 100)}%`),
            )
          : null,
        need && need.chance < 1 ? h('div', { class: 'gp-note' }, need.dropOnFail ? t('smith.failDrop') : t('smith.failKeep')) : null,
        need
          ? h(
              'button',
              {
                class: 'gp-btn primary big',
                type: 'button',
                disabled: !need.canPay,
                onclick: () => {
                  const out = enhanceItem(bag, item.id, rng, free);
                  if (out.status === 'success') {
                    sfx.play('levelUp');
                    result = { kind: 'ok', text: t('smith.success', { n: out.item.plus }) };
                  } else if (out.status === 'fail') {
                    sfx.play('hurt');
                    result = { kind: out.dropped ? 'drop' : 'fail', text: out.dropped ? t('smith.failedDrop', { n: out.item.plus }) : t('smith.failed') };
                  }
                  commit(ctx);
                  render();
                },
              },
              lacking ? t('smith.lacks') : t('smith.go', { n: need.target }),
            )
          : null,
      );
      if (result) panel.append(h('div', { class: `gp-result ${result.kind}`, role: 'status' }, result.text));
    }

    root.replaceChildren(
      head(t('smith.title'), c, ctx),
      h(
        'div',
        { class: 'gp-body two' },
        h('section', { class: 'gp-mid' }, h('div', { class: 'gp-sec' }, t('smith.pick')), all.length > 0 ? grid : h('div', { class: 'gp-hint' }, t('smith.nothing')), materialRow(c)),
        h('section', { class: 'gp-right' }, panel),
      ),
      tip.el,
    );
  };
  render();
  return root;
}

// ---------------------------------------------------------------- merchant

/** Sells gear and materials for coins. Worn gear can't be sold: take it off first. */
export function merchantPanel(ctx: GearCtx): HTMLElement {
  const root = h('div', { class: 'gp gp-sell', role: 'dialog', 'aria-label': t('sell.title') });
  let tab: 'gear' | 'mats' = 'gear';
  let selectedId: string | null = null;
  let armed: string | null = null;
  let message = '';
  const tip = new Tooltip(() => wearerOf(character(ctx)));

  const render = () => {
    const c = character(ctx);
    const bag = c.bag;
    const items = sortGear(bag.items.filter((i) => !isWorn(bag, i.id)));
    if (!selectedId || !items.some((i) => i.id === selectedId)) selectedId = items[0]?.id ?? null;
    const item = selectedId ? items.find((i) => i.id === selectedId) : undefined;
    const tabs = h(
      'div',
      { class: 'gp-tabs', role: 'tablist' },
      (['gear', 'mats'] as const).map((k) =>
        h('button', { class: `gp-tab${k === tab ? ' on' : ''}`, type: 'button', role: 'tab', 'aria-selected': String(k === tab), onclick: () => { click(); tab = k; armed = null; message = ''; render(); } }, t(`sell.tab.${k}`)),
      ),
    );

    let body: HTMLElement;
    if (tab === 'gear') {
      const sweep = (rarity: 'common' | 'good') => {
        const list = items.filter((i) => RARITY_IDS.indexOf(i.rarity) <= RARITY_IDS.indexOf(rarity) && i.plus === 0);
        return { count: list.length, coins: list.reduce((sum, i) => sum + sellValue(i), 0) };
      };
      const cheap = sweep('good');
      const grid = h('div', { class: 'gp-grid' }, items.map((i) => itemCell(i, tip, { size: 40, selected: i.id === selectedId, onclick: () => { click(); selectedId = i.id; armed = null; message = ''; render(); root.querySelector('.gp-detail')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } })));
      const side = h('div', { class: 'gp-detail' });
      if (item) {
        const risky = RARITY_IDS.indexOf(item.rarity) >= RARITY_IDS.indexOf('rare') || item.plus > 0;
        const sure = armed === item.id;
        side.append(
          itemCard(item, wearerOf(c), null),
          h(
            'button',
            {
              class: `gp-btn ${sure ? 'danger' : 'primary'}`,
              type: 'button',
              onclick: () => {
                if (risky && !sure) {
                  click();
                  armed = item.id;
                  render();
                  return;
                }
                const got = sellItem(bag, item.id);
                armed = null;
                if (got !== null) {
                  sfx.play('gem');
                  message = t('sell.sold', { name: itemTitle(item), n: got });
                  commit(ctx);
                }
                render();
              },
            },
            sure ? t('sell.sure', { n: sellValue(item) }) : t('sell.sell', { n: sellValue(item) }),
          ),
        );
      } else {
        side.append(h('div', { class: 'gp-hint' }, t('sell.noGear')));
      }
      side.append(
        h(
          'button',
          {
            class: 'gp-btn',
            type: 'button',
            disabled: cheap.count === 0,
            onclick: () => {
              const out = sellAllUpTo(bag, 'good');
              if (out.count > 0) {
                sfx.play('gem');
                message = t('sell.soldMany', { count: out.count, n: out.coins });
                commit(ctx);
              }
              armed = null;
              render();
            },
          },
          t('sell.sweep', { count: cheap.count, n: cheap.coins }),
        ),
        h('div', { class: 'gp-note' }, t('sell.sweepNote')),
      );
      body = h('div', { class: 'gp-body two' }, h('section', { class: 'gp-mid' }, h('div', { class: 'gp-sec' }, t('sell.gearHint')), items.length > 0 ? grid : h('div', { class: 'gp-hint' }, t('sell.noGear'))), h('section', { class: 'gp-right' }, side));
    } else {
      const rows = MATERIAL_IDS.map((id) => {
        const have = matCount(bag, id);
        const price = MATERIALS[id].sell;
        const sell = (n: number) => () => {
          const got = sellMaterial(bag, id, n);
          if (got > 0) {
            sfx.play('gem');
            message = t('sell.sold', { name: t(materialNameKey(id)), n: got });
            commit(ctx);
          }
          render();
        };
        return h(
          'div',
          { class: 'gp-matrow' },
          pixelIcon(MATERIALS[id].icon, 32),
          h('div', { class: 'gp-matname' }, h('b', {}, t(materialNameKey(id))), h('small', {}, price > 0 ? t('sell.each', { n: price }) : t('sell.noPrice'))),
          h('b', { class: 'gp-matcount' }, `×${have.toLocaleString()}`),
          price > 0
            ? h('div', { class: 'gp-matbtns' }, h('button', { class: 'gp-btn small', type: 'button', disabled: have < 1, onclick: sell(1) }, t('sell.one')), h('button', { class: 'gp-btn small', type: 'button', disabled: have < 1, onclick: sell(have) }, t('sell.all', { n: have * price })))
            : null,
        );
      });
      body = h('div', { class: 'gp-body one' }, h('section', { class: 'gp-mid' }, h('div', { class: 'gp-sec' }, t('sell.matsHint')), h('div', { class: 'gp-matlist' }, rows)));
    }
    root.replaceChildren(...[head(t('sell.title'), c, ctx), tabs, body, message ? h('div', { class: 'gp-result ok', role: 'status' }, message) : null, tip.el].filter((n): n is HTMLElement => n !== null));
  };
  render();
  return root;
}

// ---------------------------------------------------------------- potion shop

export function potionPanel(ctx: GearCtx): HTMLElement {
  const root = h('div', { class: 'gp gp-potion', role: 'dialog', 'aria-label': t('potion.title') });
  let message: { text: string; ok: boolean } | null = null;

  const render = () => {
    const c = character(ctx);
    const bag = c.bag;
    const room = POTION.max - bag.potions;
    const fill = Math.min(room, Math.floor(bag.coins / POTION_SHOP.price));
    const buy = (n: number) => () => {
      const out = buyPotions(bag, n);
      if (out.ok) {
        sfx.play('potion');
        message = { text: t('potion.bought', { n: out.bought, cost: out.cost }), ok: true };
        commit(ctx);
      } else {
        message = { text: out.reason === 'full' ? t('potion.full') : t('potion.noCoins'), ok: false };
      }
      render();
    };
    const bottles = h(
      'div',
      { class: 'gp-bottles' },
      Array.from({ length: POTION.max }, (_, i) => h('div', { class: `gp-bottle${i < bag.potions ? ' on' : ''}` }, pixelIcon('icon_item_potion', 48))),
    );
    root.replaceChildren(
      head(t('potion.title'), c, ctx),
      h(
        'div',
        { class: 'gp-body one' },
        h(
          'section',
          { class: 'gp-mid center' },
          h('p', { class: 'gp-lead' }, t('potion.info', { heal: Math.round(POTION.heal * 100), cd: POTION.cooldown, max: POTION.max })),
          bottles,
          h('div', { class: 'gp-carry' }, t('potion.carry', { n: bag.potions, max: POTION.max })),
          h('div', { class: 'gp-price' }, t('potion.price'), coinLabel(POTION_SHOP.price)),
          h(
            'div',
            { class: 'gp-actions' },
            h('button', { class: 'gp-btn primary', type: 'button', disabled: room <= 0, onclick: buy(1) }, t('potion.buy1')),
            h('button', { class: 'gp-btn', type: 'button', disabled: room <= 1, onclick: buy(room) }, t('potion.fill', { n: room * POTION_SHOP.price })),
          ),
          fill < room && room > 0 ? h('div', { class: 'gp-note' }, t('potion.noCoinsHint')) : null,
          message ? h('div', { class: `gp-result ${message.ok ? 'ok' : 'fail'}`, role: 'status' }, message.text) : null,
        ),
      ),
    );
  };
  render();
  return root;
}

// ---------------------------------------------------------------- loot report

/** What the last run paid out, with the pieces that beat the worn ones marked. */
export function lootPanel(ctx: GearCtx, loot: LootReport, actions: { openBag(): void }): HTMLElement {
  const root = h('div', { class: 'gp gp-loot', role: 'dialog', 'aria-label': t('loot.title') });
  const c = character(ctx);
  const info = wearerOf(c);
  const tip = new Tooltip(() => wearerOf(character(ctx)), (item) => wornItem(character(ctx).bag, GEAR[item.base].slot) ?? null);
  const items = sortGear(loot.items.filter((i) => itemById(c.bag, i.id)));
  const mats = MATERIAL_IDS.filter((id) => (loot.mats[id] ?? 0) > 0);
  const best = [...items].sort((a, b) => (RARITY_IDS.indexOf(b.rarity) - RARITY_IDS.indexOf(a.rarity)) || b.tier - a.tier)[0];
  root.append(
    h('div', { class: 'gp-head' }, h('div', { class: 'gp-title' }, t('loot.title')), h('div', { class: 'gp-who' }, c.lastRun?.won ? t('loot.won') : t('loot.lost')), h('button', { class: 'gp-x', type: 'button', 'aria-label': t('gear.close'), onclick: () => { click(); ctx.close(); } }, iconEl(ICON.close, 20))),
    h(
      'div',
      { class: 'gp-body one' },
      h(
        'section',
        { class: 'gp-mid' },
        h('div', { class: 'gp-lootline' }, coinLabel(loot.coins, 'big'), mats.map((id) => matLabel(id, loot.mats[id] ?? 0))),
        items.length > 0
          ? h(
              'div',
              { class: 'gp-grid loot' },
              items.map((item, k) =>
                h('div', { class: 'gp-pop', style: `animation-delay:${Math.min(k, 12) * 70}ms` }, itemCell(item, tip, { size: 64, mark: looksBetter(item, wornItem(c.bag, GEAR[item.base].slot), info) ? 'better' : undefined })),
              ),
            )
          : h('div', { class: 'gp-hint' }, t('loot.noGear')),
        best ? h('div', { class: 'gp-bestline', style: `color:${RARITIES[best.rarity].color}` }, t('loot.best', { name: itemTitle(best) })) : null,
        loot.soldCount > 0 ? h('div', { class: 'gp-note' }, t('loot.sold', { count: loot.soldCount, n: loot.soldCoins })) : null,
        h('div', { class: 'gp-actions' }, h('button', { class: 'gp-btn primary', type: 'button', onclick: () => { click(); actions.openBag(); } }, t('loot.openBag')), h('button', { class: 'gp-btn', type: 'button', onclick: () => { click(); ctx.close(); } }, t('loot.ok'))),
      ),
    ),
    tip.el,
  );
  return root;
}


// ---------------------------------------------------------------- what a stage drops

export interface DropListOpts {
  /** Hides the pieces this class can't wear and works out the rates for it. */
  classId?: ClassId;
  /** Character level, to mark pieces that are too high to wear yet. */
  level?: number;
  /** What a typical win of this stage looks like, when it differs from the table's own (zone stages). */
  typical?: DropTable['typical'];
}

/** Little square in a rarity's frame color, before the rarity name (a colored name would vanish on the light panel). */
const rarityDot = (r: RarityId): HTMLElement => h('i', { class: 'gp-dot', style: `background:${RARITIES[r].color}` });

/**
 * The list of what a stage drops with a rate on every line (owner 2026-12-05): first the Common and Good pieces
 * (the set pieces apart), then the rares grouped by rarity with the rarest last, each with its own small chance
 * (shown as 0.6%, 0.15%, never 0%); the stage's own pieces stand out in gold. Then materials and coins. Tap a piece
 * for its detail (the rarity switches in the popup). Reusable: the stage info panel puts this inside itself;
 * `dropListPanel` wraps it as a window.
 */
export function dropListEl(stageId: string, opts: DropListOpts = {}): HTMLElement {
  applyRarityTheme();
  const list = dropTable(stageId, opts.classId, opts.typical);
  const root = h('div', { class: 'gp-drops' });
  const who: WearerInfo | null = opts.classId ? { classId: opts.classId, level: opts.level ?? 1, worn: [] } : null;
  const rows = (entries: DropEntry[], className = ''): HTMLElement[] =>
    entries.map((e) => {
      const base = e.id as GearBaseId;
      const rarities = e.rarities ?? ['common'];
      const byRarity = e.byRarity ?? {};
      const cell = itemCell(previewItem(base, list.tier, rarities[0]), null, {
        size: 40,
        onclick: () => {
          click();
          openItemPopup(root, { base, tier: list.tier }, { who, rarities, chances: byRarity, onClose: click });
        },
      });
      // Pieces that come in more than one rarity show the chance of each; a rare shows its one rarity name.
      const sub: (HTMLElement | string)[] = [];
      for (const r of rarities) sub.push(rarityDot(r), `${t(rarityNameKey(r))}${rarities.length > 1 ? ` ${fmtChance(byRarity[r] ?? e.chance)}` : ''}  `);
      sub.push(`· ${t(slotNameKey(GEAR[base].slot))}`);
      if (e.set && className !== 'set') sub.push(` · ${t(setNameKey(e.set))}`);
      return h(
        'div',
        { class: `gp-drop ${className} ${e.exclusive ? 'excl' : ''}`.trim() },
        cell,
        h('div', { class: 'gp-drop-text' }, h('b', {}, t(gearNameKey(base))), h('small', {}, sub), e.exclusive ? h('small', { class: 'gp-excl-tag' }, `★ ${t('drops.exclusiveTag')}`) : null),
        h('span', { class: 'gp-drop-rate' }, fmtChance(e.chance)),
      );
    });

  const gear = list.entries.filter((e) => e.kind === 'gear');
  const pool = gear.filter((e) => !e.rare);
  const rares = gear.filter((e) => e.rare);
  const sets = [...new Set(pool.map((e) => e.set).filter((s): s is SetId => !!s))];
  const plain = pool.filter((e) => !e.set);

  for (const setId of sets) {
    put(root, h('div', { class: 'gp-sec green' }, t('drops.setPieces', { name: t(setNameKey(setId)) })), ...rows(pool.filter((e) => e.set === setId), 'set'));
  }
  if (plain.length > 0) put(root, h('div', { class: 'gp-sec' }, t('drops.pool')), ...rows(plain));

  // Rares, grouped by rarity, the rarest last (the stage's own pieces first inside their group).
  if (rares.length > 0) put(root, h('div', { class: 'gp-drop-note raresnote' }, t('drops.raresNote')));
  for (const r of RARITY_IDS) {
    const group = rares.filter((e) => e.rarities?.[0] === r).sort((a, b) => Number(!!b.exclusive) - Number(!!a.exclusive) || b.chance - a.chance);
    if (group.length > 0) put(root, h('div', { class: `gp-sec rr-${r}` }, rarityDot(r), t(`drops.tier.${r}`)), ...rows(group, 'rare'));
  }

  const coin = list.entries.find((e) => e.kind === 'coin');
  const mats = list.entries.filter((e) => e.kind === 'mat');
  const chips: HTMLElement[] = [];
  if (coin?.amount) chips.push(h('span', { class: 'gp-mat', title: t('drops.coins') }, pixelIcon(COIN_ICON, 24), h('b', {}, t('drops.coinRange', { lo: coin.amount[0], hi: coin.amount[1] }))));
  for (const e of mats) {
    const id = e.id as MaterialId;
    chips.push(h('span', { class: 'gp-mat', title: t(materialNameKey(id)) }, pixelIcon(MATERIALS[id].icon, 24), h('b', {}, `${t(materialNameKey(id))} ${fmtChance(e.chance)}`)));
  }
  put(root, h('div', { class: 'gp-sec' }, t('drops.mats')), h('div', { class: 'gp-mats' }, chips));
  put(root, list.bossChest ? h('div', { class: 'gp-drop-note chest' }, t('drops.chest')) : null, h('div', { class: 'gp-drop-note' }, t('drops.footnote')));
  return root;
}

/** The drop list as a window with a title and close button. */
export function dropListPanel(stageId: string, opts: DropListOpts & { close(): void }): HTMLElement {
  return h(
    'div',
    { class: 'gp gp-droppanel', role: 'dialog', 'aria-label': t('drops.title') },
    h('div', { class: 'gp-head' }, h('div', { class: 'gp-title' }, t('drops.title')), h('div', { class: 'gp-who' }, t(`stage.${stageId}`)), h('button', { class: 'gp-x', type: 'button', 'aria-label': t('gear.close'), onclick: () => { click(); opts.close(); } }, iconEl(ICON.close, 20))),
    dropListEl(stageId, opts),
  );
}
