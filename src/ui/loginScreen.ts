import { GUEST, isValidAccountName, lastAccountName, signIn } from '../account';
import { t } from '../i18n';
import { h, iconEl } from './dom';
import { ICON } from './icons';
import { iconButton, VERSION, type MenuApi } from './menu';

/**
 * Sign-in. A stand-in until real accounts (phase 3): any valid name signs in, the password is not
 * checked or kept, and the name only separates characters on this device.
 */
export function loginScreen(menu: MenuApi): HTMLElement {
  const nameInput = h('input', {
    type: 'text',
    name: 'username',
    autocomplete: 'username',
    maxlength: 16,
    placeholder: t('menu.login.namePlaceholder'),
    value: lastAccountName(),
    'aria-label': t('menu.login.name'),
  });
  const passInput = h('input', {
    type: 'password',
    name: 'password',
    autocomplete: 'current-password',
    placeholder: t('menu.login.passPlaceholder'),
    'aria-label': t('menu.login.pass'),
  });
  const remember = h('input', { type: 'checkbox', checked: true });
  const hint = h('div', { class: 'm-hint' });
  const nameBox = h('label', { class: 'm-input' }, iconEl(ICON.user, 20), nameInput);

  const enter = (name: string) => {
    passInput.value = ''; // never kept anywhere
    menu.click();
    signIn(name, remember.checked);
    menu.go('lobby');
  };

  const form = h(
    'form',
    {
      class: 'm-form',
      novalidate: true,
      onsubmit: (e: Event) => {
        e.preventDefault();
        const name = nameInput.value.trim();
        if (!isValidAccountName(name) || name.toLowerCase() === GUEST) {
          nameBox.classList.add('bad');
          hint.className = 'm-hint bad';
          hint.textContent = t('menu.login.badName');
          nameInput.focus();
          return;
        }
        enter(name);
      },
    },
    nameBox,
    h('label', { class: 'm-input' }, iconEl(ICON.lock, 20), passInput),
    h('label', { class: 'm-check' }, remember, t('menu.login.remember')),
    hint,
    h('button', { class: 'm-btn primary wide', type: 'submit' }, t('menu.login.submit')),
  );
  nameInput.addEventListener('input', () => {
    nameBox.classList.remove('bad');
    hint.className = 'm-hint';
    hint.textContent = '';
  });

  const soon = () => menu.toast(t('menu.login.soon'));
  const view = h(
    'div',
    { class: 'm-login' },
    h('div', { class: 'm-login-top' }, iconButton(ICON.gear, t('menu.settings'), () => menu.openSettings()), menu.langSwitch()),
    menu.logo(true),
    h('p', { class: 'm-tagline' }, t('title.tagline')),
    h(
      'div',
      { class: 'm-panel' },
      h('div', { class: 'm-ribbon' }, t('menu.login.title')),
      form,
      h('div', { class: 'm-or', style: 'margin:12px 0' }, t('menu.login.or')),
      h('button', { class: 'm-btn wide', type: 'button', onclick: () => enter(GUEST) }, iconEl(ICON.play, 18), t('menu.login.guest')),
      h('div', { class: 'm-links', style: 'margin-top:12px' }, h('button', { class: 'm-link', type: 'button', onclick: soon }, t('menu.login.register')), h('button', { class: 'm-link', type: 'button', onclick: soon }, t('menu.login.forgot'))),
      h('div', { class: 'm-proto' }, t('menu.login.prototype')),
    ),
    h('div', { class: 'm-version' }, `${VERSION} · ${t('title.build')}`),
  );
  // Focus after the screen is on the page; not on touch screens, where it would pop up the keyboard.
  if (window.matchMedia('(pointer: fine)').matches) {
    requestAnimationFrame(() => (nameInput.value ? passInput : nameInput).focus({ preventScroll: true }));
  }
  return view;
}
