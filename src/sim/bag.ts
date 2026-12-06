import type { ClassId } from '../data/classes';
import { POTION } from '../data/items';
import {
  BAG_LIMIT,
  COIN_LIMIT,
  GEAR,
  MATERIALS,
  MATERIAL_IDS,
  MATERIAL_LIMIT,
  POTION_SHOP,
  RARITY_IDS,
  SLOT_IDS,
  isMaterialId,
  type FullStats,
  type MaterialId,
  type RarityId,
  type SlotId,
} from '../data/gear';
import { cleanItem, enhanceStep, sellValue, sumStats, wearProblem, type GearItem, type WearProblem } from './gear';
import type { RunRewards } from './loot';
import type { Rng } from './rng';

/**
 * One character's belongings: coins, materials, gear (worn or not) and carried potions. Pure rules on
 * plain data (no Phaser, no storage): src/characters.ts keeps the bag in the save, src/ui shows it.
 */
export interface Bag {
  coins: number;
  mats: Partial<Record<MaterialId, number>>;
  /** Every piece of gear owned, worn or not. */
  items: GearItem[];
  /** Which item (by id) is worn in each slot. A two-handed weapon sits in rightHand and leaves leftHand empty. */
  equipped: Partial<Record<SlotId, string>>;
  /** Potion bottles carried into the next run (at most POTION.max). */
  potions: number;
  nextId: number;
}

export function emptyBag(): Bag {
  // Every new character (and every old save, which had none) starts with the one bottle runs gave before the shop.
  return { coins: 0, mats: {}, items: [], equipped: {}, potions: POTION.start, nextId: 1 };
}

const clampInt = (value: unknown, min: number, max: number, fallback: number): number => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

/** Reads a bag from the save. Anything missing or broken is dropped, so old saves without a bag load fine. */
export function cleanBag(value: unknown): Bag {
  if (typeof value !== 'object' || value === null) return emptyBag();
  const v = value as Record<string, unknown>;
  const items: GearItem[] = [];
  const seen = new Set<string>();
  if (Array.isArray(v.items)) {
    for (const raw of v.items) {
      const item = cleanItem(raw);
      if (item && !seen.has(item.id) && items.length < BAG_LIMIT + SLOT_IDS.length) {
        seen.add(item.id);
        items.push(item);
      }
    }
  }
  const equipped: Partial<Record<SlotId, string>> = {};
  const eq = (typeof v.equipped === 'object' && v.equipped !== null ? v.equipped : {}) as Record<string, unknown>;
  const used = new Set<string>();
  for (const slot of SLOT_IDS) {
    const id = eq[slot];
    const item = typeof id === 'string' ? items.find((i) => i.id === id) : undefined;
    if (item && GEAR[item.base].slot === slot && !used.has(item.id)) {
      equipped[slot] = item.id;
      used.add(item.id);
    }
  }
  // A two-handed weapon and a left-hand piece never share (a hand-edited save could).
  const right = equipped.rightHand ? items.find((i) => i.id === equipped.rightHand) : undefined;
  if (right && GEAR[right.base].twoHanded) delete equipped.leftHand;
  const mats: Partial<Record<MaterialId, number>> = {};
  const rawMats = (typeof v.mats === 'object' && v.mats !== null ? v.mats : {}) as Record<string, unknown>;
  for (const [id, n] of Object.entries(rawMats)) {
    if (isMaterialId(id)) {
      const count = clampInt(n, 0, MATERIAL_LIMIT, 0);
      if (count > 0) mats[id] = count;
    }
  }
  const maxId = items.reduce((m, i) => Math.max(m, Number(i.id.replace(/\D/g, '')) || 0), 0);
  return {
    coins: clampInt(v.coins, 0, COIN_LIMIT, 0),
    mats,
    items,
    equipped,
    potions: clampInt(v.potions, 0, POTION.max, POTION.start),
    nextId: Math.max(clampInt(v.nextId, 1, 1e9, 1), maxId + 1),
  };
}

export function itemById(bag: Bag, id: string): GearItem | undefined {
  return bag.items.find((i) => i.id === id);
}

export function wornItem(bag: Bag, slot: SlotId): GearItem | undefined {
  const id = bag.equipped[slot];
  return id ? itemById(bag, id) : undefined;
}

export function isWorn(bag: Bag, id: string): boolean {
  return SLOT_IDS.some((slot) => bag.equipped[slot] === id);
}

export function wornItems(bag: Bag): GearItem[] {
  return SLOT_IDS.map((slot) => wornItem(bag, slot)).filter((i): i is GearItem => i !== undefined);
}

/** Bag slots in use: gear that is not worn (the worn pieces sit in their own 7 slots). */
export function bagUsed(bag: Bag): number {
  return bag.items.length - wornItems(bag).length;
}

export function bagFull(bag: Bag): boolean {
  return bagUsed(bag) >= BAG_LIMIT;
}

export function matCount(bag: Bag, id: MaterialId): number {
  return bag.mats[id] ?? 0;
}

/** Stats the worn gear gives this character. Pieces it can't wear (wrong class or too low level) count for nothing. */
export function gearStats(bag: Bag, classId: ClassId, charLevel: number): FullStats {
  return sumStats(wornItems(bag).filter((i) => wearProblem(i, classId, charLevel) === null));
}

// ---------------------------------------------------------------- wearing

export type EquipResult = { ok: true; removed: GearItem[] } | { ok: false; reason: WearProblem | 'missing' | 'full' };

/** Puts an item on. Whatever it replaces goes back to the bag (it stays in `items`); a two-handed weapon also clears the left hand. */
export function equip(bag: Bag, id: string, classId: ClassId, charLevel: number): EquipResult {
  const item = itemById(bag, id);
  if (!item) return { ok: false, reason: 'missing' };
  const problem = wearProblem(item, classId, charLevel);
  if (problem) return { ok: false, reason: problem };
  const def = GEAR[item.base];
  // Pieces that would go back into the bag (a two-handed weapon can push out two); the bag must have room for the extra one.
  const freed = new Set<SlotId>([def.slot]);
  if (def.twoHanded) freed.add('leftHand');
  const right = wornItem(bag, 'rightHand');
  if (def.slot === 'leftHand' && right && GEAR[right.base].twoHanded) freed.add('rightHand');
  const pushedOut = [...freed].filter((slot) => {
    const old = wornItem(bag, slot);
    return old !== undefined && old.id !== id;
  }).length;
  if (pushedOut > 1 && bagUsed(bag) + pushedOut - 1 > BAG_LIMIT) return { ok: false, reason: 'full' };
  const removed: GearItem[] = [];
  const clear = (slot: SlotId) => {
    const old = wornItem(bag, slot);
    if (old && old.id !== id) removed.push(old);
    delete bag.equipped[slot];
  };
  clear(def.slot);
  if (def.twoHanded) clear('leftHand');
  if (def.slot === 'leftHand') {
    const right = wornItem(bag, 'rightHand');
    if (right && GEAR[right.base].twoHanded) clear('rightHand');
  }
  bag.equipped[def.slot] = id;
  return { ok: true, removed };
}

/** Takes a piece off and puts it in the bag. Returns false when it stays on because the bag has no room. */
export function unequip(bag: Bag, slot: SlotId): boolean {
  if (!bag.equipped[slot]) return true;
  if (bagFull(bag)) return false;
  delete bag.equipped[slot];
  return true;
}

/** Whether the left hand is blocked by a two-handed weapon. */
export function leftHandBlocked(bag: Bag): boolean {
  const right = wornItem(bag, 'rightHand');
  return !!right && !!GEAR[right.base].twoHanded;
}

// ---------------------------------------------------------------- coins, materials, taking rewards in

export function addCoins(bag: Bag, n: number): void {
  bag.coins = Math.max(0, Math.min(COIN_LIMIT, bag.coins + Math.floor(n)));
}

export function addMaterial(bag: Bag, id: MaterialId, n: number): void {
  const next = Math.max(0, Math.min(MATERIAL_LIMIT, matCount(bag, id) + Math.floor(n)));
  if (next > 0) bag.mats[id] = next;
  else delete bag.mats[id];
}

/** What the bag took in from a run: stored gear (with ids) and anything sold on the spot because the bag was full. */
export interface AppliedRewards {
  coins: number;
  mats: Partial<Record<MaterialId, number>>;
  items: GearItem[];
  soldCount: number;
  soldCoins: number;
}

/** Takes a run's rewards into the bag. Gear that doesn't fit is sold at once, so nothing is ever lost silently. */
export function applyRewards(bag: Bag, rewards: RunRewards): AppliedRewards {
  const applied: AppliedRewards = { coins: rewards.coins, mats: {}, items: [], soldCount: 0, soldCoins: 0 };
  addCoins(bag, rewards.coins);
  for (const id of MATERIAL_IDS) {
    const n = rewards.mats[id] ?? 0;
    if (n > 0) {
      addMaterial(bag, id, n);
      applied.mats[id] = n;
    }
  }
  // Best pieces first, so when the bag fills up it is a common piece that gets sold, never the boss's legendary.
  const best = [...rewards.items].sort((a, b) => RARITY_IDS.indexOf(b.rarity) - RARITY_IDS.indexOf(a.rarity));
  for (const item of best) {
    if (bagUsed(bag) >= BAG_LIMIT) {
      const coins = sellValue(item);
      addCoins(bag, coins);
      applied.soldCount++;
      applied.soldCoins += coins;
      continue;
    }
    const stored: GearItem = { ...item, id: `g${bag.nextId++}`, subs: item.subs.map((s) => ({ ...s })) };
    bag.items.push(stored);
    applied.items.push(stored);
  }
  return applied;
}

// ---------------------------------------------------------------- merchant

/** Sells one unworn item. Returns the coins, or null when it is worn or missing. */
export function sellItem(bag: Bag, id: string): number | null {
  const item = itemById(bag, id);
  if (!item || isWorn(bag, id)) return null;
  const coins = sellValue(item);
  bag.items = bag.items.filter((i) => i.id !== id);
  addCoins(bag, coins);
  return coins;
}

/** Sells every unworn, unenhanced item of this rarity or lower. */
export function sellAllUpTo(bag: Bag, rarity: RarityId): { count: number; coins: number } {
  const limit = RARITY_IDS.indexOf(rarity);
  let count = 0;
  let coins = 0;
  for (const item of [...bag.items]) {
    if (RARITY_IDS.indexOf(item.rarity) <= limit && item.plus === 0 && !isWorn(bag, item.id)) {
      const got = sellItem(bag, item.id);
      if (got !== null) {
        count++;
        coins += got;
      }
    }
  }
  return { count, coins };
}

/** Sells up to n of a material. Returns the coins. */
export function sellMaterial(bag: Bag, id: MaterialId, n: number): number {
  const price = MATERIALS[id].sell;
  const count = Math.min(Math.floor(n), matCount(bag, id));
  if (price <= 0 || count <= 0) return 0;
  addMaterial(bag, id, -count);
  addCoins(bag, count * price);
  return count * price;
}

// ---------------------------------------------------------------- potion shop

export type BuyResult = { ok: true; bought: number; cost: number } | { ok: false; reason: 'full' | 'coins' };

/** Buys potions up to the carry limit (POTION.max). */
export function buyPotions(bag: Bag, n: number): BuyResult {
  const room = POTION.max - bag.potions;
  if (room <= 0) return { ok: false, reason: 'full' };
  const want = Math.min(Math.max(1, Math.floor(n)), room);
  const affordable = Math.min(want, Math.floor(bag.coins / POTION_SHOP.price));
  if (affordable <= 0) return { ok: false, reason: 'coins' };
  const cost = affordable * POTION_SHOP.price;
  bag.coins -= cost;
  bag.potions += affordable;
  return { ok: true, bought: affordable, cost };
}

// ---------------------------------------------------------------- blacksmith

export type EnhanceOutcome =
  | { status: 'success'; item: GearItem }
  | { status: 'fail'; item: GearItem; dropped: boolean }
  | { status: 'max' | 'missing' | 'coins' | 'materials' };

export interface EnhanceNeed {
  coins: number;
  stones: number;
  mat?: { id: MaterialId; n: number };
}

/**
 * What the next + costs, and whether the bag can pay. null at +10. `free` is the admin testing switch
 * (src/adminFlags.ts): the cost is still reported, but nothing is lacking and nothing is taken.
 */
export function enhanceNeed(bag: Bag, item: GearItem, free = false): (EnhanceNeed & { chance: number; target: number; dropOnFail: boolean; canPay: boolean; lacks: ('coins' | 'stones' | MaterialId)[] }) | null {
  const step = enhanceStep(item);
  if (!step) return null;
  const lacks: ('coins' | 'stones' | MaterialId)[] = [];
  if (!free) {
    if (bag.coins < step.coinsDue) lacks.push('coins');
    if (matCount(bag, 'enhanceStone') < step.stones) lacks.push('stones');
    if (step.mat && matCount(bag, step.mat.id) < step.mat.n) lacks.push(step.mat.id);
  }
  return { coins: step.coinsDue, stones: step.stones, mat: step.mat, chance: step.chance, target: step.target, dropOnFail: !!step.dropOnFail, canPay: lacks.length === 0, lacks };
}

/** One try at the next +. The cost is paid whatever happens (unless `free`, the admin testing switch); gear never breaks. */
export function enhanceItem(bag: Bag, id: string, rng: Rng, free = false): EnhanceOutcome {
  const item = itemById(bag, id);
  if (!item) return { status: 'missing' };
  const need = enhanceNeed(bag, item, free);
  if (!need) return { status: 'max' };
  if (!need.canPay) return { status: need.lacks.includes('coins') ? 'coins' : 'materials' };
  if (!free) {
    bag.coins -= need.coins;
    addMaterial(bag, 'enhanceStone', -need.stones);
    if (need.mat) addMaterial(bag, need.mat.id, -need.mat.n);
  }
  if (rng.next() < need.chance) {
    item.plus = need.target;
    return { status: 'success', item };
  }
  const dropped = need.dropOnFail && item.plus > 0;
  if (dropped) item.plus--;
  return { status: 'fail', item, dropped };
}
