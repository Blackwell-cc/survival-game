import { loadSettings, saveSettings } from '../settings';

/**
 * Full screen (Settings → Graphics). Browsers only allow it from a tap or key press, so the saved choice
 * is applied on the first tap after the game loads. iPhones have no full screen for web pages: the
 * option is hidden there (`canFullscreen`).
 */

export function canFullscreen(): boolean {
  return typeof document !== 'undefined' && document.fullscreenEnabled === true && typeof document.documentElement.requestFullscreen === 'function';
}

export function isFullscreen(): boolean {
  return document.fullscreenElement !== null;
}

/** Turns full screen on or off now (call from a click) and remembers the choice. */
export function setFullscreen(on: boolean): void {
  saveSettings({ fullscreen: on });
  if (!canFullscreen()) return;
  if (on && !isFullscreen()) void document.documentElement.requestFullscreen().catch(() => undefined);
  else if (!on && isFullscreen()) void document.exitFullscreen().catch(() => undefined);
}

/** Once at start: keep the setting in step with Esc/F11, and re-enter full screen on the first tap if it was on. */
export function installFullscreen(): void {
  if (!canFullscreen()) return;
  document.addEventListener('fullscreenchange', () => {
    if (loadSettings().fullscreen !== isFullscreen()) saveSettings({ fullscreen: isFullscreen() });
  });
  const first = () => {
    window.removeEventListener('pointerup', first, true);
    window.removeEventListener('keyup', first, true);
    if (loadSettings().fullscreen && !isFullscreen()) void document.documentElement.requestFullscreen().catch(() => undefined);
  };
  window.addEventListener('pointerup', first, true);
  window.addEventListener('keyup', first, true);
}
