import { adminAllowed } from './ui/adminPanel';

/**
 * Testing switches the village admin panel (src/ui/hubAdmin.ts) turns on, read by the screens they change. They only work
 * where the admin panel does (the dev server or `?admin`), so a stale value can never leak into a normal visit.
 */

const FREE_CRAFT_KEY = 'upclass.admin.freeCraft';

let freeCraftOn: boolean | null = null;

/** Enhancing (and any crafting to come) takes no coins and no materials. Kept between reloads while testing. */
export function freeCraft(): boolean {
  if (!adminAllowed()) return false;
  if (freeCraftOn === null) {
    try {
      freeCraftOn = localStorage.getItem(FREE_CRAFT_KEY) === '1';
    } catch {
      freeCraftOn = false;
    }
  }
  return freeCraftOn;
}

export function setFreeCraft(on: boolean): void {
  freeCraftOn = on;
  try {
    localStorage.setItem(FREE_CRAFT_KEY, on ? '1' : '0');
  } catch {
    // Not remembering the switch after a reload is acceptable.
  }
}
