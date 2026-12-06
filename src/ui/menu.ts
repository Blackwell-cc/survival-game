import { currentAccount, signOut } from '../account';
import type { Character } from '../characters';
import { getLang, onLangChange, setLang, t, type Lang } from '../i18n';
import { h, iconEl } from './dom';
import { ICON } from './icons';
import { createScreen, type CreateState } from './createScreen';
import { bagPanel } from './gearPanels';
import { lobbyScreen } from './lobbyScreen';
import { loginScreen } from './loginScreen';
import { settingsDialog, VERSION, type SettingsTab } from './settingsDialog';
import { kitArt } from './kit';
import './menu.css';

export type Screen = 'login' | 'lobby' | 'create';

export interface MenuHooks {
  /** Starts a run with this character. */
  play(account: string, character: Character): void;
  /** Starts the prologue (C20) as this character's class, the level 99 Hero of Legend; nothing is saved. */
  prologue(character: Character): void;
  /** Click sound for buttons. */
  click(): void;
  /** Called whenever a different screen is shown, so the field behind can match it. */
  screenShown?(screen: Screen): void;
}

/** What the screens can ask of the menu. */
export interface MenuApi {
  readonly account: string;
  go(screen: Screen): void;
  play(character: Character): void;
  prologue(character: Character): void;
  toast(text: string): void;
  confirm(options: { title: string; body: string; ok: string; danger?: boolean }): Promise<boolean>;
  openSettings(tab?: SettingsTab): void;
  /** The bag and worn gear of one character, over the menu. */
  openGear(characterId: string): void;
  signOut(): void;
  click(): void;
  /** Called with the new viewport after each resize until the screen changes. */
  onResize(fn: () => void): void;
  /** Kept across language switches so a half-made character isn't lost. */
  createState: CreateState | null;
  logo(big?: boolean): HTMLElement;
  langSwitch(): HTMLElement;
}

export { VERSION };

/**
 * The menus that come before a run: sign-in, character select (the lobby, with settings) and character
 * creation. Plain HTML over the game canvas, which draws the field behind it (TitleScene).
 */
export class Menu implements MenuApi {
  createState: CreateState | null = null;
  private readonly root: HTMLDivElement;
  private screen: Screen;
  private resizeFns: (() => void)[] = [];
  private readonly stopLang: () => void;
  private readonly handleResize = () => this.resizeFns.forEach((fn) => fn());

  constructor(private readonly hooks: MenuHooks) {
    document.getElementById('menu')?.remove();
    this.root = h('div', { id: 'menu' });
    document.body.append(this.root);
    this.screen = currentAccount() ? 'lobby' : 'login';
    this.stopLang = onLangChange(() => this.render());
    window.addEventListener('resize', this.handleResize);
    this.render();
  }

  get account(): string {
    return currentAccount() ?? '';
  }

  destroy(): void {
    this.stopLang();
    window.removeEventListener('resize', this.handleResize);
    this.root.remove();
  }

  go(screen: Screen): void {
    if (screen !== 'create') this.createState = null;
    this.screen = screen;
    this.render();
    this.root.scrollTop = 0;
  }

  play(character: Character): void {
    this.hooks.play(this.account, character);
  }

  prologue(character: Character): void {
    this.hooks.prologue(character);
  }

  click(): void {
    this.hooks.click();
  }

  signOut(): void {
    signOut();
    this.go('login');
  }

  onResize(fn: () => void): void {
    this.resizeFns.push(fn);
  }

  private render(): void {
    this.resizeFns = [];
    if (this.screen !== 'login' && !currentAccount()) this.screen = 'login';
    const view = this.screen === 'login' ? loginScreen(this) : this.screen === 'lobby' ? lobbyScreen(this) : createScreen(this);
    this.root.replaceChildren(h('div', { class: 'm-backdrop' }), view);
    this.hooks.screenShown?.(this.screen);
  }

  logo(big = false): HTMLElement {
    // The X7 pixel logo when delivered; the text logo otherwise.
    const art = kitArt('ui_logo');
    if (art) return h('img', { class: `m-logo-art pixel${big ? ' big' : ''}`, src: art, alt: t('title.name'), draggable: 'false' });
    return h('div', { class: `m-logo${big ? ' big' : ''}`, role: 'img', 'aria-label': t('title.name') }, h('span', { class: 'm-logo-main' }, 'UP CLASS'), h('span', { class: 'm-logo-sub' }, 'ONLINE'));
  }

  langSwitch(): HTMLElement {
    const langs: Lang[] = ['th', 'en'];
    return h(
      'div',
      { class: 'm-lang', role: 'group', 'aria-label': t('settings.language') },
      langs.map((lang) =>
        h('button', { class: getLang() === lang ? 'on' : '', 'aria-pressed': String(getLang() === lang), onclick: () => setLang(lang) }, lang.toUpperCase()),
      ),
    );
  }

  toast(text: string): void {
    this.root.querySelector('.m-toast')?.remove();
    const el = h('div', { class: 'm-toast', role: 'status' }, text);
    this.root.append(el);
    setTimeout(() => el.remove(), 2700);
  }

  confirm(options: { title: string; body: string; ok: string; danger?: boolean }): Promise<boolean> {
    return new Promise((resolve) => {
      const close = (answer: boolean) => {
        dim.remove();
        document.removeEventListener('keydown', onKey);
        resolve(answer);
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') close(false);
      };
      const okButton = h('button', { class: `m-btn ${options.danger ? 'danger' : 'primary'}`, onclick: () => close(true) }, options.ok);
      const dim = h(
        'div',
        { class: 'm-dim', onclick: (e: Event) => e.target === dim && close(false) },
        h(
          'div',
          { class: 'm-panel m-dialog', role: 'alertdialog', 'aria-modal': 'true' },
          h('div', { class: 'm-ribbon' }, options.title),
          h('p', { class: 'm-desc' }, options.body),
          h('div', { class: 'm-dialog-actions' }, h('button', { class: 'm-btn', onclick: () => close(false) }, t('menu.cancel')), okButton),
        ),
      );
      document.addEventListener('keydown', onKey);
      this.root.append(dim);
      okButton.focus();
    });
  }

  openSettings(tab?: SettingsTab): void {
    const dim = settingsDialog({
      account: this.account,
      tab,
      click: () => this.click(),
      close: () => dim.remove(),
      // A language change rebuilds the screen behind; the window comes back on top of the new one.
      reopen: (again) => this.openSettings(again),
      signOut: () => this.signOut(),
    });
    this.root.append(dim);
  }

  openGear(characterId: string): void {
    // The menu behind is redrawn when the bag closes, so the worn gear and stats it shows are current.
    const close = () => {
      dim.remove();
      document.removeEventListener('keydown', onKey);
      this.render();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    const dim: HTMLDivElement = h('div', { class: 'gp-dim', onclick: (e: Event) => e.target === dim && close() }, bagPanel({ account: this.account, characterId, close, changed: () => undefined }));
    document.addEventListener('keydown', onKey);
    this.root.append(dim);
  }
}

/** Header button with an icon only. */
export function iconButton(icon: string, label: string, onclick: () => void): HTMLButtonElement {
  return h('button', { class: 'm-iconbtn', title: label, 'aria-label': label, onclick }, iconEl(icon, 22));
}

/** The signed-in name with a person icon. */
export function accountChip(account: string): HTMLElement {
  const name = account === 'guest' ? t('menu.guest') : account;
  return h('span', { class: 'm-chip', title: name }, h('span', { class: 'm-chip-ico' }, iconEl(ICON.user, 18)), h('span', { class: 'm-chip-name' }, name));
}

/** Seconds as m:ss. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Whole-number scale for pixel art that fits the space available. */
export function fitScale(width: number, height: number, artW: number, artH: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.floor(Math.min(width / artW, height / artH))));
}

/** Matches the wide layout in menu.css, where the screen fits the window and the center has a fixed height. */
const isFitLayout = () => window.innerWidth > 1080 && window.innerHeight >= 600;

/**
 * Keeps the art on a center stage as big as the room allows. In the wide layout it measures what the
 * other parts of the center column leave; elsewhere the page scrolls, so `guess` (from the window
 * size) is used. Runs once after the screen is on the page and again on every resize.
 */
export function fitStage(menu: MenuApi, center: HTMLElement, stage: HTMLElement, art: { w: number; h: number; min: number; max: number }, guess: () => number, apply: (scale: number) => void): void {
  const fit = () => {
    if (!center.isConnected) return;
    if (!isFitLayout()) return apply(guess());
    const others = Array.from(center.children).filter((k): k is HTMLElement => k !== stage && k instanceof HTMLElement);
    const gap = parseFloat(getComputedStyle(center).rowGap) || 0;
    const room = center.clientHeight - others.reduce((sum, k) => sum + k.offsetHeight, 0) - gap * others.length;
    apply(fitScale(center.clientWidth, room, art.w, art.h, art.min, art.max));
  };
  menu.onResize(fit);
  requestAnimationFrame(fit);
}
