import { freeCraft, setFreeCraft } from '../adminFlags';
import { characterById, charLevel, saveCharacters, type Character } from '../characters';
import { DROP_TABLES, dropTableFor } from '../data/drops';
import {
  BAG_LIMIT,
  COIN_LIMIT,
  GEAR,
  GEAR_IDS,
  MATERIALS,
  MATERIAL_IDS,
  MATERIAL_LIMIT,
  MAX_PLUS,
  RARITIES,
  RARITY_IDS,
  SLOT_IDS,
  TIERS,
  gearNameKey,
  materialNameKey,
  rarityNameKey,
  slotNameKey,
  type GearBaseId,
  type MaterialId,
  type RarityId,
  type SlotId,
} from '../data/gear';
import { POTION } from '../data/items';
import { SETS, SET_IDS, setNameKey, type SetId } from '../data/sets';
import { ZONES } from '../data/zones';
import { t } from '../i18n';
import { addCoins, addMaterial, applyRewards, bagFull, bagUsed, emptyBag, equip, matCount } from '../sim/bag';
import { MAX_CHAR_LEVEL, charExpForLevel } from '../sim/charLevel';
import { rollItem, type GearItem } from '../sim/gear';
import { rollRewards, type RunFacts } from '../sim/loot';
import { Rng } from '../sim/rng';
import { adminClearAllStages, adminForgetStages } from '../zoneProgress';
import './admin.css';
import { h, iconEl } from './dom';
import { fmtCount, itemTitle, pixelIcon } from './gearUi';
import './hubAdmin.css';
import { ICON } from './icons';

/**
 * Admin tools for the village (testing only, owner 2026-12-05): so gear, enhancing and the map can be tried without farming.
 * A floating "Admin" button and the F9 key open a panel that can add coins, gear (any piece, any rarity and + level, or a whole
 * set), every material, potions and a loot chest (the rewards of a cleared stage), set the character level, switch free
 * enhancing on, open every stage and clear the bag. It works on the character the village is showing and saves it.
 * Self-contained on purpose: the village scene only mounts it (src/scenes/HubScene.ts), and only where `adminAllowed()` is
 * true (the dev server or `?admin`); the in-run admin panel (src/ui/adminPanel.ts) stays separate.
 */

export interface HubAdminOptions {
  account: string;
  characterId: string;
  /** The panel just opened: the village closes its own windows so none is left stale underneath. */
  opened(): void;
  /** The character changed (level, gear, coins): the village refreshes its header and the hero's look. */
  changed(): void;
}

const COIN_STEPS = [1_000, 10_000, 100_000] as const;
const MAT_AMOUNTS = [10, 100, 999] as const;

/** Every stage of the finished zones, for the loot chest's stage list. */
const CHEST_STAGES = ZONES.filter((z) => z.ready).flatMap((z) => z.stages);

/** The tier a piece drops in: the first drop table that lists it (so a mushroom piece is tier 2); a set's zone is the fallback. */
const tierCache = new Map<GearBaseId, number>();
function autoTier(base: GearBaseId): number {
  const known = tierCache.get(base);
  if (known !== undefined) return known;
  let tier = 0;
  for (const table of Object.values(DROP_TABLES)) {
    if (table.items.some((e) => e.base === base) || table.rares.some((r) => r.base === base)) {
      tier = table.tier;
      break;
    }
  }
  if (tier === 0) {
    const set = GEAR[base].set;
    tier = set && SETS[set].zone === 'mushroom' ? 2 : 1;
  }
  tierCache.set(base, tier);
  return tier;
}

const clamp = (n: number, min: number, max: number): number => Math.max(min, Math.min(max, Math.floor(n)));

const wearableBy = (classes: readonly string[] | null, classId: string): boolean => classes === null || classes.includes(classId);

export class HubAdmin {
  private readonly opts: HubAdminOptions;
  private readonly button: HTMLButtonElement;
  private readonly root: HTMLDivElement;
  private readonly body: HTMLDivElement;
  private readonly onKey: (event: KeyboardEvent) => void;
  private readonly rng = new Rng(Math.floor(Math.random() * 2 ** 31));
  private note = '';
  private noteTimer = 0;
  private armed: string | null = null;
  private armTimer = 0;
  isOpen = false;

  // What the forms hold between redraws.
  private allClasses = false;
  private slot: SlotId | 'all' = 'all';
  private base: GearBaseId | null = null;
  private setId: SetId | null = null;
  private rarity: RarityId = 'epic';
  private plus = 5;
  /** 0 = automatic (by the zone that drops the piece), else 1..5. */
  private tier = 0;
  private matAmount: number = MAT_AMOUNTS[1];
  private chestStage: string = CHEST_STAGES[0]?.id ?? '';

  constructor(opts: HubAdminOptions) {
    this.opts = opts;
    this.button = h('button', { class: 'ha-open', type: 'button', title: 'F9', onclick: () => this.toggle() }, iconEl(ICON.gear, 16), t('admin.button'));
    this.body = h('div', { class: 'a-body' });
    this.root = h(
      'div',
      { id: 'admin', class: 'ha-panel', role: 'dialog', 'aria-label': t('admin.title') },
      h(
        'div',
        { class: 'a-head' },
        h('div', {}, h('div', { class: 'a-title' }, t('admin.title')), h('div', { class: 'a-hint' }, t('hadmin.hint'))),
        h('button', { class: 'a-icon', type: 'button', 'aria-label': t('menu.close'), onclick: () => this.close() }, iconEl(ICON.close, 18)),
      ),
      this.body,
    );
    // Keys typed in the panel must not walk the hero or open the bag.
    this.root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') this.close();
      else if (event.key !== 'F9') event.stopPropagation();
    });
    this.root.hidden = true;
    this.onKey = (event) => {
      if (event.key !== 'F9') return;
      event.preventDefault();
      this.toggle();
    };
    window.addEventListener('keydown', this.onKey);
    document.body.append(this.button, this.root);
    this.syncButton();
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  open(): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.root.hidden = false;
    this.button.classList.add('on');
    this.opts.opened();
    this.render();
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.hidden = true;
    this.button.classList.remove('on');
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKey);
    window.clearTimeout(this.noteTimer);
    window.clearTimeout(this.armTimer);
    this.button.remove();
    this.root.remove();
  }

  /** The button shows a dot while free enhancing is on, so it is never forgotten. */
  private syncButton(): void {
    this.button.classList.toggle('free', freeCraft());
  }

  private char(): Character | null {
    return characterById(this.opts.account, this.opts.characterId);
  }

  /** A short message floating over the bottom of the panel. */
  private say(text: string): void {
    this.note = text;
    window.clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => {
      this.note = '';
      if (this.isOpen) this.render();
    }, 3500);
  }

  /** Saves the character, tells the village, shows a message and redraws. */
  private commit(message?: string): void {
    saveCharacters(this.opts.account);
    this.opts.changed();
    if (message) this.say(message);
    this.render();
  }

  /** A button that asks for a second tap within 3 seconds before it does something that can't be undone. */
  private confirmed(id: string, action: () => void): () => void {
    return () => {
      if (this.armed === id) {
        window.clearTimeout(this.armTimer);
        this.armed = null;
        action();
        return;
      }
      this.armed = id;
      window.clearTimeout(this.armTimer);
      this.armTimer = window.setTimeout(() => {
        this.armed = null;
        if (this.isOpen) this.render();
      }, 3000);
      this.render();
    };
  }

  // ---------------------------------------------------------------- actions

  private setLevel(level: number): void {
    const c = this.char();
    if (!c) return;
    c.exp = charExpForLevel(clamp(level, 1, MAX_CHAR_LEVEL));
    this.commit();
  }

  private giveCoins(n: number): void {
    const c = this.char();
    if (!c) return;
    addCoins(c.bag, n);
    this.commit();
  }

  private makeItem(base: GearBaseId): GearItem {
    const item = rollItem(base, this.tier === 0 ? autoTier(base) : this.tier, this.rarity, this.rng);
    item.plus = this.plus;
    return item;
  }

  private store(c: Character, item: GearItem): void {
    item.id = `g${c.bag.nextId++}`;
    c.bag.items.push(item);
  }

  /** Puts the piece on when this character can wear it; returns the reason when it can't. */
  private wear(c: Character, item: GearItem): 'ok' | 'class' | 'level' {
    const out = equip(c.bag, item.id, c.classId, charLevel(c));
    if (out.ok) return 'ok';
    return out.reason === 'class' ? 'class' : 'level';
  }

  private spawnPiece(wear: boolean): void {
    const c = this.char();
    if (!c || !this.base) return;
    if (bagFull(c.bag)) return this.say(t('hadmin.bagFull', { n: BAG_LIMIT }));
    const item = this.makeItem(this.base);
    this.store(c, item);
    const name = `${t(rarityNameKey(item.rarity))} ${itemTitle(item)}`;
    if (!wear) return this.commit(t('hadmin.gave', { name }));
    const worn = this.wear(c, item);
    this.commit(worn === 'ok' ? t('hadmin.gaveWorn', { name }) : t(worn === 'class' ? 'hadmin.noWear.class' : 'hadmin.noWear.level', { name, n: TIERS[item.tier - 1]?.reqLevel ?? 1 }));
  }

  private spawnSet(wear: boolean): void {
    const c = this.char();
    if (!c || !this.setId) return;
    const def = SETS[this.setId];
    if (def.pieces.length > BAG_LIMIT - bagUsed(c.bag)) return this.say(t('hadmin.bagFull', { n: BAG_LIMIT }));
    let worn = 0;
    for (const base of def.pieces) {
      const item = this.makeItem(base);
      this.store(c, item);
      // A two-handed alternate would push the one-handed weapon and the off-hand out again, so it only goes into the bag.
      if (wear && !GEAR[base].twoHanded && this.wear(c, item) === 'ok') worn++;
    }
    const name = t(setNameKey(def.id));
    this.commit(wear ? t('hadmin.gaveSetWorn', { name, worn, n: def.pieces.length }) : t('hadmin.gaveSet', { name, n: def.pieces.length }));
  }

  private giveMaterials(ids: readonly MaterialId[]): void {
    const c = this.char();
    if (!c) return;
    for (const id of ids) addMaterial(c.bag, id, this.matAmount);
    this.commit(ids.length > 1 ? t('hadmin.gaveMats', { n: this.matAmount }) : t('hadmin.gaveMat', { n: this.matAmount, name: t(materialNameKey(ids[0])) }));
  }

  /** Rolls what a win of the chosen stage pays (the same code a finished run uses) and puts it in the bag. */
  private openChests(times: number): void {
    const c = this.char();
    const stage = CHEST_STAGES.find((s) => s.id === this.chestStage);
    if (!c || !stage) return;
    const kills = Object.values(stage.typical.killsBy).reduce((sum, n) => sum + n, 0);
    const facts: RunFacts = { won: true, classId: c.classId, kills, killsBy: { ...stage.typical.killsBy }, elites: stage.typical.elites, chests: stage.typical.chests };
    const table = dropTableFor(stage.dropId);
    let coins = 0;
    let gear = 0;
    let sold = 0;
    const best: string[] = [];
    for (let k = 0; k < times; k++) {
      const applied = applyRewards(c.bag, rollRewards(facts, table, this.rng));
      coins += applied.coins;
      gear += applied.items.length + applied.soldCount;
      sold += applied.soldCount;
      for (const item of applied.items) if (RARITY_IDS.indexOf(item.rarity) >= RARITY_IDS.indexOf('rare')) best.push(`${t(rarityNameKey(item.rarity))} ${itemTitle(item)}`);
    }
    const parts = [t('hadmin.chestResult', { n: times, coins: fmtCount(coins), gear })];
    if (sold > 0) parts.push(t('hadmin.chestSold', { n: sold }));
    if (best.length > 0) parts.push(t('hadmin.chestBest', { list: best.slice(0, 4).join(', ') + (best.length > 4 ? ' …' : '') }));
    this.commit(parts.join(' · '));
  }

  // ---------------------------------------------------------------- drawing

  private render(): void {
    const c = this.char();
    const scroll = this.body.scrollTop;
    this.syncButton();
    if (!c) {
      this.body.replaceChildren(h('p', { class: 'a-status' }, t('admin.noCharacter')));
      return;
    }
    const bag = c.bag;
    const level = charLevel(c);
    const change = (fn: () => void) => () => {
      fn();
      this.render();
    };
    const button = (label: string, onclick: () => void, cls = '') => h('button', { type: 'button', class: `a-btn ${cls}`.trim(), onclick }, label);
    const stepper = (value: string, minus: () => void, plus: () => void, extra: HTMLElement[] = []) =>
      h(
        'div',
        { class: 'a-step' },
        h('button', { type: 'button', class: 'a-btn small', 'aria-label': '−', onclick: minus }, '−'),
        h('span', { class: 'a-val' }, value),
        h('button', { type: 'button', class: 'a-btn small', 'aria-label': '+', onclick: plus }, '+'),
        ...extra,
      );
    const select = (options: { value: string; label: string }[], value: string, onchange: (value: string) => void) =>
      h(
        'select',
        { class: 'ha-select', onchange: (event: Event) => onchange((event.target as HTMLSelectElement).value) },
        options.map((o) => h('option', { value: o.value, selected: o.value === value }, o.label)),
      );
    const labelled = (label: string, control: HTMLElement) => h('div', { class: 'a-row' }, h('span', { class: 'a-label' }, label), control);

    // ---- level
    const levelSection = h(
      'section',
      {},
      h('h3', {}, t('admin.charLevel'), h('span', { class: 'a-sub' }, `${c.name} · ${t(`class.${c.classId}.name`)}`)),
      h(
        'div',
        { class: 'a-row' },
        h('span', { class: 'a-label' }, t('menu.lv', { n: level })),
        stepper(String(level), () => this.setLevel(level - 1), () => this.setLevel(level + 1), [
          button('+10', () => this.setLevel(level + 10), 'small'),
          button('Max', () => this.setLevel(MAX_CHAR_LEVEL), 'small'),
          button('1', () => this.setLevel(1), 'small'),
        ]),
      ),
    );

    // ---- coins
    const coinsSection = h(
      'section',
      {},
      h('h3', {}, t('coin'), h('span', { class: 'a-sub' }, fmtCount(bag.coins))),
      h(
        'div',
        { class: 'a-row buttons' },
        ...COIN_STEPS.map((n) => button(`+${fmtCount(n)}`, () => this.giveCoins(n), 'small')),
        button('Max', () => this.giveCoins(COIN_LIMIT), 'small'),
        button('0', () => this.giveCoins(-bag.coins), 'small'),
      ),
    );

    // ---- gear: one piece
    const pieces = GEAR_IDS.filter((id) => (this.slot === 'all' || GEAR[id].slot === this.slot) && (this.allClasses || wearableBy(GEAR[id].classes, c.classId)));
    if (!this.base || !pieces.includes(this.base)) this.base = pieces[0] ?? null;
    const sets = SET_IDS.filter((id) => this.allClasses || wearableBy(SETS[id].classes, c.classId));
    if (!this.setId || !sets.includes(this.setId)) this.setId = sets[0] ?? null;
    const gearSection = h(
      'section',
      {},
      h('h3', {}, t('hadmin.gear'), h('span', { class: 'a-sub' }, t('hadmin.bagUsed', { n: bagUsed(bag), max: BAG_LIMIT }))),
      h(
        'label',
        { class: 'a-row toggle' },
        h('input', { type: 'checkbox', checked: this.allClasses, onchange: (event: Event) => change(() => (this.allClasses = (event.target as HTMLInputElement).checked))() }),
        h('span', { class: 'a-label' }, t('hadmin.allClasses')),
      ),
      select(
        [{ value: 'all', label: t('hadmin.allSlots') }, ...SLOT_IDS.map((s) => ({ value: s, label: t(slotNameKey(s)) }))],
        this.slot,
        (v) => change(() => (this.slot = v as SlotId | 'all'))(),
      ),
      select(
        pieces.map((id) => ({ value: id, label: `${t(gearNameKey(id))}${GEAR[id].set ? ` · ${t(setNameKey(GEAR[id].set as SetId))}` : ''}` })),
        this.base ?? '',
        (v) => {
          this.base = v as GearBaseId;
        },
      ),
      h(
        'div',
        { class: 'ha-stack' },
        h('span', { class: 'a-label' }, t('hadmin.rarity')),
        h(
          'div',
          { class: 'ha-seg wide' },
          ...RARITY_IDS.map((r) =>
            h('button', { type: 'button', class: `a-btn small${r === this.rarity ? ' on' : ''}`, style: r === this.rarity ? `color:${RARITIES[r].color};border-color:${RARITIES[r].color}` : '', onclick: change(() => (this.rarity = r)) }, t(rarityNameKey(r))),
          ),
        ),
      ),
      labelled(t('hadmin.plus'), stepper(`+${this.plus}`, change(() => (this.plus = clamp(this.plus - 1, 0, MAX_PLUS))), change(() => (this.plus = clamp(this.plus + 1, 0, MAX_PLUS))), [button('+5', change(() => (this.plus = 5)), 'small'), button('+10', change(() => (this.plus = MAX_PLUS)), 'small')])),
      labelled(
        t('hadmin.tier'),
        select(
          [{ value: '0', label: t('hadmin.tierAuto') }, ...TIERS.map((tier, i) => ({ value: String(i + 1), label: t('hadmin.tierN', { n: i + 1, lv: tier.reqLevel }) }))],
          String(this.tier),
          (v) => {
            this.tier = clamp(Number(v), 0, TIERS.length);
          },
        ),
      ),
      h('div', { class: 'a-row buttons' }, button(t('hadmin.spawn'), () => this.spawnPiece(false), this.base ? '' : 'disabled'), button(t('hadmin.spawnWear'), () => this.spawnPiece(true), this.base ? '' : 'disabled')),
      h('div', { class: 'a-sub-title' }, t('hadmin.wholeSet')),
      select(
        sets.map((id) => ({ value: id, label: `${t(setNameKey(id))} (${t(`set.grade.${SETS[id].grade}`)})` })),
        this.setId ?? '',
        (v) => {
          this.setId = v as SetId;
        },
      ),
      h('div', { class: 'a-row buttons' }, button(t('hadmin.spawnSet'), () => this.spawnSet(false), this.setId ? '' : 'disabled'), button(t('hadmin.spawnSetWear'), () => this.spawnSet(true), this.setId ? '' : 'disabled')),
    );

    // ---- materials
    const matsSection = h(
      'section',
      {},
      h('h3', {}, t('hadmin.mats'), h('span', { class: 'a-sub' }, t('hadmin.matLimit', { n: fmtCount(MATERIAL_LIMIT) }))),
      h(
        'div',
        { class: 'a-row' },
        h('span', { class: 'a-label' }, t('hadmin.amount')),
        h('div', { class: 'ha-seg' }, ...MAT_AMOUNTS.map((n) => button(`+${n}`, change(() => (this.matAmount = n)), `small${n === this.matAmount ? ' on' : ''}`))),
      ),
      button(t('hadmin.allMats', { n: this.matAmount }), () => this.giveMaterials(MATERIAL_IDS), 'wide'),
      h(
        'div',
        { class: 'ha-mats' },
        ...MATERIAL_IDS.map((id) =>
          h('button', { type: 'button', class: 'a-btn ha-mat', title: t(materialNameKey(id)), onclick: () => this.giveMaterials([id]) }, pixelIcon(MATERIALS[id].icon, 22), h('span', { class: 'ha-mat-name' }, t(materialNameKey(id))), h('b', {}, `×${fmtCount(matCount(bag, id))}`)),
        ),
      ),
    );

    // ---- potions
    const setPotions = (n: number) => {
      bag.potions = clamp(n, 0, POTION.max);
      this.commit();
    };
    const potionsSection = h(
      'section',
      {},
      h('h3', {}, t('hadmin.potions')),
      h('div', { class: 'a-row' }, h('span', { class: 'a-label' }, t('admin.potions', { n: bag.potions, max: POTION.max })), stepper(String(bag.potions), () => setPotions(bag.potions - 1), () => setPotions(bag.potions + 1), [button('Max', () => setPotions(POTION.max), 'small')])),
    );

    // ---- loot chest
    const chestSection = h(
      'section',
      {},
      h('h3', {}, t('hadmin.chest')),
      h('p', { class: 'a-status' }, t('hadmin.chestHint')),
      select(
        CHEST_STAGES.map((s) => ({ value: s.id, label: `${t(`zone.${s.zone}`)} ${s.index}. ${t(s.nameKey)}` })),
        this.chestStage,
        (v) => {
          this.chestStage = v;
        },
      ),
      h('div', { class: 'a-row buttons' }, button(t('hadmin.chestOpen', { n: 1 }), () => this.openChests(1)), button(t('hadmin.chestOpen', { n: 10 }), () => this.openChests(10))),
    );

    // ---- switches and the map
    const switchSection = h(
      'section',
      {},
      h('h3', {}, t('hadmin.switches')),
      h(
        'label',
        { class: 'a-row toggle' },
        h('input', {
          type: 'checkbox',
          checked: freeCraft(),
          onchange: (event: Event) => {
            setFreeCraft((event.target as HTMLInputElement).checked);
            this.render();
          },
        }),
        h('span', { class: 'a-label' }, t('hadmin.freeCraft'), h('small', {}, t('hadmin.freeNote'))),
      ),
    );
    const mapSection = h(
      'section',
      {},
      h('h3', {}, t('hadmin.stages')),
      button(t('hadmin.clearStages'), () => this.commit(t('hadmin.clearedN', { n: adminClearAllStages(this.opts.account, this.opts.characterId) })), 'wide'),
      button(t('hadmin.forgetStages'), () => {
        adminForgetStages(this.opts.account, this.opts.characterId);
        this.commit(t('hadmin.forgot'));
      }, 'wide'),
      h('p', { class: 'a-status' }, t('hadmin.stagesNote')),
    );

    // ---- clearing the bag (two taps each)
    const danger = (id: string, label: string, action: () => void) => h('button', { type: 'button', class: `a-btn wide danger${this.armed === id ? ' armed' : ''}`, onclick: this.confirmed(id, action) }, this.armed === id ? t('hadmin.confirm') : label);
    const bagSection = h(
      'section',
      {},
      h('h3', {}, t('hadmin.bag')),
      danger('gear', t('hadmin.clearGear'), () => {
        bag.items = [];
        bag.equipped = {};
        this.commit(t('hadmin.clearedGear'));
      }),
      danger('mats', t('hadmin.clearMats'), () => {
        bag.mats = {};
        this.commit(t('hadmin.clearedMats'));
      }),
      danger('all', t('hadmin.resetBag'), () => {
        Object.assign(bag, emptyBag());
        this.commit(t('hadmin.clearedAll'));
      }),
    );

    this.body.replaceChildren(...(this.note ? [h('div', { class: 'a-note' }, this.note)] : []), levelSection, coinsSection, gearSection, matsSection, potionsSection, chestSection, switchSection, mapSection, bagSection);
    this.body.scrollTop = scroll;
  }
}
