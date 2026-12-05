import { ITEM_HAT, ITEM_OFFHAND, ITEM_OUTFIT, ITEM_WEAPON, NO_GEAR_LOOK, type GearLook } from '../data/gearLooks';
import { wornItem, type Bag } from './bag';

/**
 * Which looks a hero's worn gear shows (docs/06 "แสดงของที่สวมบนตัวละคร"). Plain data, no Phaser, so the
 * server can work it out too. A slot with nothing worn, a ring, or a piece without a look yet gives null:
 * the class's own look for that part. The left hand is the exception: once a weapon is worn, an empty left
 * hand shows empty ('none'), so a two-hander or a lone sword never comes with the class's shield.
 */
export function wornGearLook(bag: Bag): GearLook {
  const base = (slot: Parameters<typeof wornItem>[1]) => wornItem(bag, slot)?.base;
  const right = base('rightHand');
  const left = base('leftHand');
  const head = base('head');
  const body = base('body');
  const legs = base('legs');
  const feet = base('feet');
  return {
    ...NO_GEAR_LOOK,
    weapon: (right && ITEM_WEAPON[right]) ?? null,
    offhand: left ? (ITEM_OFFHAND[left] ?? null) : right ? 'none' : null,
    hat: (head && ITEM_HAT[head]) ?? null,
    body: (body && ITEM_OUTFIT[body]) ?? null,
    legs: (legs && ITEM_OUTFIT[legs]) ?? null,
    feet: (feet && ITEM_OUTFIT[feet]) ?? null,
  };
}
