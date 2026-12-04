import { getLang, setLang, t, type Lang } from '../i18n';
import * as sfx from '../render/sfx';
import { loadSettings, saveSettings } from '../settings';
import { h, iconEl } from './dom';
import { ICON } from './icons';
import { accountChip, VERSION, type MenuApi } from './menu';

/** Camera presets: how many world pixels fit across the short side of the screen (see RunScene). */
const VIEW_PRESETS = [
  { id: 'near', size: 420 },
  { id: 'normal', size: 560 },
  { id: 'far', size: 760 },
] as const;

/** Settings: language, sound, skill mode, level-up cards, camera distance, and the signed-in name. */
export function settingsDialog(menu: MenuApi, close: () => void): HTMLElement {
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') done();
  };
  const done = () => {
    document.removeEventListener('keydown', onKey);
    close();
  };
  document.addEventListener('keydown', onKey);

  /** A row of mutually exclusive buttons. */
  const segmented = <T extends string>(options: { id: T; label: string }[], current: () => T, pick: (id: T) => void) => {
    const box = h('div', { class: 'm-seg', role: 'group' });
    const draw = () =>
      box.replaceChildren(
        ...options.map((o) =>
          h('button', {
            class: current() === o.id ? 'on' : '',
            'aria-pressed': String(current() === o.id),
            onclick: () => {
              pick(o.id);
              menu.click();
              draw();
            },
          }, o.label),
        ),
      );
    draw();
    return box;
  };

  const closestView = () => {
    const size = loadSettings().viewSize;
    return VIEW_PRESETS.reduce((a, b) => (Math.abs(b.size - size) < Math.abs(a.size - size) ? b : a)).id;
  };
  const row = (label: string, note: string | null, control: HTMLElement) => h('div', { class: 'm-setting' }, h('div', {}, label, note ? h('small', {}, note) : null), control);

  const dim = h(
    'div',
    { class: 'm-dim', onclick: (e: Event) => e.target === dim && done() },
    h(
      'div',
      { class: 'm-panel m-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('menu.settings') },
      h('button', { class: 'm-iconbtn m-close', 'aria-label': t('menu.close'), onclick: done }, iconEl(ICON.close, 18)),
      h('div', { class: 'm-ribbon' }, t('menu.settings')),
      row(
        t('settings.language'),
        null,
        // Changing language rebuilds the screen underneath; the dialog stays and keeps its own labels until reopened.
        segmented<Lang>([{ id: 'th', label: 'ไทย' }, { id: 'en', label: 'English' }], getLang, (lang) => {
          setLang(lang);
          done();
          menu.openSettings();
        }),
      ),
      row(
        t('menu.set.sound'),
        null,
        segmented<'on' | 'off'>([{ id: 'on', label: t('menu.on') }, { id: 'off', label: t('menu.off') }], () => (sfx.isMuted() ? 'off' : 'on'), (id) => sfx.setMuted(id === 'off')),
      ),
      row(
        t('menu.set.skills'),
        t('menu.set.skillsNote'),
        segmented<'auto' | 'manual'>([{ id: 'auto', label: t('skillbar.auto') }, { id: 'manual', label: t('skillbar.manual') }], () => (loadSettings().autoCast ? 'auto' : 'manual'), (id) => saveSettings({ autoCast: id === 'auto' })),
      ),
      row(
        t('menu.set.cards'),
        t('menu.set.cardsNote'),
        segmented<'spin' | 'instant'>([{ id: 'spin', label: t('menu.set.cards.spin') }, { id: 'instant', label: t('menu.set.cards.instant') }], () => (loadSettings().spinCards ? 'spin' : 'instant'), (id) => saveSettings({ spinCards: id === 'spin' })),
      ),
      row(
        t('menu.set.camera'),
        t('menu.set.cameraNote'),
        segmented(VIEW_PRESETS.map((p) => ({ id: p.id, label: t(`menu.set.camera.${p.id}`) })), closestView, (id) => saveSettings({ viewSize: VIEW_PRESETS.find((p) => p.id === id)?.size ?? 560 })),
      ),
      h(
        'div',
        { class: 'm-setting', style: 'border-bottom:0' },
        h('div', {}, t('menu.set.account'), h('small', {}, t('menu.set.accountNote'))),
        accountChip(menu.account),
      ),
      h(
        'div',
        { class: 'm-dialog-actions' },
        h('button', { class: 'm-btn', onclick: () => (done(), menu.signOut()) }, iconEl(ICON.logout, 20), t('menu.signOut')),
        h('button', { class: 'm-btn primary', onclick: done }, t('menu.done')),
      ),
      h('div', { class: 'm-small m-muted', style: 'text-align:center;margin-top:10px' }, `UP Class Online ${VERSION}`),
    ),
  );
  return dim;
}
