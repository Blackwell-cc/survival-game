import { getLang, setLang, t, type Lang } from '../i18n';
import { getMusicVolume, setMusicVolume } from '../render/music';
import * as sfx from '../render/sfx';
import { resetTips } from '../render/tips';
import { loadSettings, saveSettings, type Quality } from '../settings';
import { h, iconEl } from './dom';
import { canFullscreen, isFullscreen, setFullscreen } from './fullscreen';
import { ICON } from './icons';
import { artIcon, kitArt } from './kit';
import './settings.css';

/**
 * The settings window (docs/07-ui.md "หน้าตั้งค่า"): four tabs, Sound / Graphics / Game / Account. Opened from
 * the title screens (src/ui/menu.ts) and from the town's menu dock (src/ui/hubUi.ts). Every choice is saved
 * at once (src/settings.ts, music.ts, sfx.ts). Graphics choices change what the next run draws.
 */

export type SettingsTab = 'sound' | 'graphics' | 'game' | 'account';
const TABS: SettingsTab[] = ['sound', 'graphics', 'game', 'account'];

export const VERSION = 'v0.2.0-dev';

export interface SettingsCtx {
  /** The signed-in name ('guest' for a guest). */
  account: string;
  click(): void;
  /** Takes the window away (the dialog has already cleaned up its key handler). */
  close(): void;
  /** Opens the window again on this tab, e.g. after the language changed and the screen behind was rebuilt. */
  reopen(tab: SettingsTab): void;
  signOut(): void;
  /** Back to character select; only in town (on the title screens you are already there). */
  changeCharacter?: () => void;
  tab?: SettingsTab;
}

const TAB_ICON: Record<SettingsTab, { file: string; svg: string }> = {
  sound: { file: 'icon_set_sound_on', svg: ICON.sound },
  graphics: { file: 'icon_set_graphics', svg: ICON.picture },
  game: { file: 'icon_set_gameplay', svg: ICON.pad },
  account: { file: 'icon_set_account', svg: ICON.key },
};

export function settingsDialog(ctx: SettingsCtx): HTMLElement {
  let tab: SettingsTab = ctx.tab ?? 'sound';
  const onKey = (e: KeyboardEvent) => {
    // Another window replaced this one without closing it: stop listening, leave the key alone.
    if (!body.isConnected) {
      document.removeEventListener('keydown', onKey, true);
      return;
    }
    if (e.key === 'Escape') {
      e.stopPropagation();
      done();
    }
  };
  const done = () => {
    document.removeEventListener('keydown', onKey, true);
    ctx.close();
  };
  document.addEventListener('keydown', onKey, true);

  const body = h('div', { class: 'set-body', role: 'tabpanel' });
  const tabBar = h('div', { class: 'set-tabs', role: 'tablist' });
  const drawTabs = () =>
    tabBar.replaceChildren(
      ...TABS.map((id) =>
        h(
          'button',
          {
            class: `set-tab${id === tab ? ' on' : ''}`,
            role: 'tab',
            'aria-selected': String(id === tab),
            onclick: () => {
              if (id === tab) return;
              ctx.click();
              tab = id;
              drawTabs();
              drawBody();
            },
          },
          artIcon(TAB_ICON[id].file, TAB_ICON[id].svg, 22),
          h('span', {}, t(`set.tab.${id}`)),
        ),
      ),
    );
  const drawBody = () => body.replaceChildren(...PAGES[tab]());

  // ---------------------------------------------------------------- controls

  const row = (icon: { file: string; svg: string } | null, label: string, note: string | null, control: HTMLElement) =>
    h(
      'div',
      { class: 'set-row' },
      icon ? h('span', { class: 'set-row-ico' }, artIcon(icon.file, icon.svg, 24)) : h('span', { class: 'set-row-ico empty' }),
      h('div', { class: 'set-row-text' }, h('span', {}, label), note ? h('small', {}, note) : null),
      control,
    );

  /** A row of mutually exclusive buttons. */
  const segmented = <T extends string>(options: { id: T; label: string }[], current: () => T, pick: (id: T) => void) => {
    const box = h('div', { class: 'set-seg', role: 'radiogroup' });
    const draw = () =>
      box.replaceChildren(
        ...options.map((o) =>
          h('button', {
            class: current() === o.id ? 'on' : '',
            role: 'radio',
            'aria-checked': String(current() === o.id),
            onclick: () => {
              if (current() === o.id) return;
              ctx.click();
              pick(o.id);
              draw();
            },
          }, o.label),
        ),
      );
    draw();
    return box;
  };

  /** On/off switch (N37 ui_toggle_on/off when delivered, else drawn in CSS). */
  const toggle = (label: string, current: () => boolean, set: (on: boolean) => void) => {
    const button = h('button', { class: 'set-toggle', role: 'switch', 'aria-label': label });
    const draw = (on = current()) => {
      button.classList.toggle('on', on);
      button.setAttribute('aria-checked', String(on));
      button.replaceChildren(h('i', {}), h('b', {}, on ? t('menu.on') : t('menu.off')));
    };
    button.addEventListener('click', () => {
      // Draw what was asked for: some changes (full screen) only happen a moment later.
      const want = !current();
      set(want);
      ctx.click();
      draw(want);
    });
    // Full screen can also change from outside (the Esc key, the browser): follow it while the switch is on screen.
    const follow = () => (button.isConnected ? draw() : document.removeEventListener('fullscreenchange', follow));
    document.addEventListener('fullscreenchange', follow);
    draw();
    return button;
  };

  /** Checkbox for a list of yes/no choices (N37 ui_check_on/off when delivered, else drawn in CSS). */
  const check = (label: string, current: () => boolean, set: (on: boolean) => void) => {
    const button = h('button', { class: 'set-check', role: 'checkbox', 'aria-label': label });
    const draw = () => {
      const on = current();
      const art = kitArt(on ? 'ui_check_on' : 'ui_check_off');
      button.classList.toggle('on', on);
      button.setAttribute('aria-checked', String(on));
      button.replaceChildren(art ? h('img', { class: 'pixel', src: art, alt: '' }) : on ? iconEl(ICON.check, 20) : '');
    };
    button.addEventListener('click', () => {
      set(!current());
      ctx.click();
      draw();
    });
    draw();
    return button;
  };

  /** 0–100% slider: a pixel track and knob over an invisible native range input (keyboard and screen readers). */
  const slider = (label: string, get: () => number, set: (v: number) => void) => {
    const fill = h('i', { class: 'set-slider-fill' });
    const knob = h('b', { class: 'set-slider-knob' });
    const value = h('output', { class: 'set-slider-value' });
    const input = h('input', { type: 'range', min: '0', max: '100', step: '5', 'aria-label': label });
    const draw = () => {
      const pct = Math.round(get() * 100);
      input.value = String(pct);
      fill.style.width = `${pct}%`;
      knob.style.left = `${pct}%`;
      value.textContent = `${pct}%`;
    };
    input.addEventListener('input', () => {
      set(Number(input.value) / 100);
      draw();
    });
    input.addEventListener('change', () => ctx.click());
    draw();
    return h('div', { class: 'set-slider' }, h('div', { class: 'set-slider-track' }, fill, knob, input), value);
  };

  const settings = () => loadSettings();

  // ---------------------------------------------------------------- pages

  const PAGES: Record<SettingsTab, () => HTMLElement[]> = {
    sound: () => [
      row(
        { file: sfx.isMuted() ? 'icon_set_sound_off' : 'icon_set_sound_on', svg: sfx.isMuted() ? ICON.soundOff : ICON.sound },
        t('set.mute'),
        t('set.muteNote'),
        toggle(t('set.mute'), () => sfx.isMuted(), (on) => {
          sfx.setMuted(on);
          drawBody();
        }),
      ),
      row({ file: 'icon_set_music', svg: ICON.music }, t('menu.set.music'), null, slider(t('menu.set.music'), getMusicVolume, setMusicVolume)),
      row(
        { file: 'icon_set_sound_on', svg: ICON.sound },
        t('set.sfx'),
        null,
        slider(t('set.sfx'), () => settings().sfxVolume, (v) => {
          saveSettings({ sfxVolume: v });
          sfx.play('select');
        }),
      ),
    ],
    graphics: () => [
      row(
        { file: 'icon_set_graphics', svg: ICON.picture },
        t('set.quality'),
        t('set.qualityNote'),
        segmented<Quality>(
          [
            { id: 'low', label: t('set.q.low') },
            { id: 'medium', label: t('set.q.medium') },
            { id: 'high', label: t('set.q.high') },
          ],
          () => settings().quality,
          (quality) => saveSettings({ quality }),
        ),
      ),
      row(null, t('set.shake'), t('set.shakeNote'), check(t('set.shake'), () => settings().shake, (shake) => saveSettings({ shake }))),
      row(null, t('set.numbers'), t('set.numbersNote'), check(t('set.numbers'), () => settings().damageNumbers, (damageNumbers) => saveSettings({ damageNumbers }))),
      canFullscreen()
        ? row({ file: 'icon_set_fullscreen', svg: ICON.expand }, t('set.fullscreen'), null, toggle(t('set.fullscreen'), isFullscreen, (on) => setFullscreen(on)))
        : h('p', { class: 'set-note' }, t('set.noFullscreen')),
    ],
    game: () => [
      row(
        { file: 'icon_set_language', svg: ICON.globe },
        t('settings.language'),
        null,
        // The screen behind rebuilds in the new language; the window opens again on this tab.
        segmented<Lang>([{ id: 'th', label: 'ไทย' }, { id: 'en', label: 'English' }], getLang, (lang) => {
          done();
          setLang(lang);
          ctx.reopen('game');
        }),
      ),
      row(
        { file: 'icon_set_gameplay', svg: ICON.pad },
        t('menu.set.skills'),
        t('menu.set.skillsNote'),
        segmented<'auto' | 'manual'>([{ id: 'auto', label: t('skillbar.auto') }, { id: 'manual', label: t('skillbar.manual') }], () => (settings().autoCast ? 'auto' : 'manual'), (id) => saveSettings({ autoCast: id === 'auto' })),
      ),
      row(
        null,
        t('menu.set.cards'),
        t('menu.set.cardsNote'),
        segmented<'spin' | 'instant'>([{ id: 'spin', label: t('menu.set.cards.spin') }, { id: 'instant', label: t('menu.set.cards.instant') }], () => (settings().spinCards ? 'spin' : 'instant'), (id) => saveSettings({ spinCards: id === 'spin' })),
      ),
      row(
        null,
        t('menu.set.tips'),
        t('menu.set.tipsNote'),
        toggle(t('menu.set.tips'), () => settings().tips, (on) => {
          // Turning tips back on shows every tip again.
          if (on && !settings().tips) resetTips();
          saveSettings({ tips: on });
        }),
      ),
    ],
    // Before sign-in (title screen) there is no account yet: only the version line.
    account: () => (<(HTMLElement | null)[]>[
      ctx.account ? null : h('p', { class: 'set-note' }, t('set.notSignedIn')),
      !ctx.account ? null : row(
        { file: 'icon_set_account', svg: ICON.key },
        t('menu.set.account'),
        t('menu.set.accountNote'),
        h('span', { class: 'set-chip' }, iconEl(ICON.user, 18), ctx.account === 'guest' ? t('menu.guest') : ctx.account),
      ),
      ctx.changeCharacter
        ? row(
            { file: 'icon_menu_character', svg: ICON.user },
            t('set.changeChar'),
            t('set.changeCharNote'),
            h('button', { class: 'k-btn set-btn', onclick: () => (ctx.click(), done(), ctx.changeCharacter?.()) }, t('set.changeCharGo')),
          )
        : null,
      !ctx.account ? null : row(
        { file: 'icon_set_logout', svg: ICON.logout },
        t('menu.signOut'),
        t('set.signOutNote'),
        h('button', { class: 'k-btn set-btn danger', onclick: () => (ctx.click(), done(), ctx.signOut()) }, t('menu.signOut')),
      ),
      h('p', { class: 'set-version' }, `${t('title.name')} ${VERSION}`),
    ]).filter((el): el is HTMLElement => el !== null),
  };

  drawTabs();
  drawBody();
  const closeArt = kitArt('ui_close');
  const dim = h(
    'div',
    { class: 'set-dim', onclick: (e: Event) => e.target === dim && done() },
    h(
      'div',
      { class: 'set-window k-dark', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('menu.settings') },
      h('div', { class: 'set-header k-plaque' }, h('span', {}, t('menu.settings'))),
      h(
        'button',
        { class: 'set-close', 'aria-label': t('menu.close'), onclick: () => (ctx.click(), done()) },
        closeArt ? h('img', { class: 'pixel', src: closeArt, alt: '' }) : iconEl(ICON.close, 18),
      ),
      tabBar,
      body,
      h('div', { class: 'set-foot' }, h('button', { class: 'k-btn set-btn primary', onclick: () => (ctx.click(), done()) }, t('menu.done'))),
    ),
  );
  return dim;
}
