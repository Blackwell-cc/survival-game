import { createCharacter, listCharacters, MAX_CHARACTERS, NAME_LIMITS, nameProblem, visibleLength } from '../characters';
import { APPEARANCE_OPTIONS, DEFAULT_APPEARANCE, type Appearance, type AppearanceKey } from '../data/appearance';
import { CLASSES, type ClassId } from '../data/classes';
import { CLASS_ROSTER, PROMOTION_LEVEL, type RosterEntry, type RosterId } from '../data/classInfo';
import { t } from '../i18n';
import { skillIconUrl } from '../render/assets';
import { heroShowsLooks } from '../render/heroTextures';
import { swatchColor } from '../render/heroStyle';
import { h, iconEl } from './dom';
import { ICON } from './icons';
import { kitArt } from './kit';
import { fitScale, fitStage, iconButton, type MenuApi } from './menu';
import { HeroPreview, previewSize } from './preview';

/** The half-made character, kept by the menu so a language switch doesn't lose it. */
export interface CreateState {
  step: 1 | 2;
  roster: RosterId;
  look: Appearance;
  name: string;
  /** Running or standing, and facing, in the step-2 preview. */
  anim: 'idle' | 'run';
}

/**
 * Every first class's 192 px showcase (HERO5, art/prompts/58): the three that aren't playable yet show theirs too,
 * marked "coming soon".
 */
const SHOWCASE: Record<RosterId, string> = {
  warrior: 'assets/hero_warrior_default_showcase.png',
  mage: 'assets/hero_mage_default_showcase.png',
  archer: 'assets/hero_archer_default_showcase.png',
  assassin: 'assets/hero_assassin_default_showcase.png',
  cleric: 'assets/hero_cleric_default_showcase.png',
};

/** The class's big 192 px showcase art (the select screen stands it on the stone dais too). */
export function showcaseUrl(classId: ClassId): string {
  return SHOWCASE[classId];
}
/** Lowest row of the HERO5 showcase figures' feet, for standing them on the dais. */
export const SHOWCASE_FEET_Y = 185;

/** Where the 72 px class list portrait window starts on each 192 px showcase: the head with its hat. */
const PORTRAIT_OFFSET: Record<RosterId, string> = {
  warrior: '-47px -12px',
  mage: '-44px -14px',
  archer: '-55px -12px',
  assassin: '-58px -12px',
  cleric: '-68px -14px',
};

/** Character creation in two steps, like the owner's mock-up: 01 pick a class, 02 looks and name. */
export function createScreen(menu: MenuApi): HTMLElement {
  if (listCharacters(menu.account).length >= MAX_CHARACTERS) {
    queueMicrotask(() => menu.go('lobby'));
    return h('div');
  }
  const state: CreateState = (menu.createState ??= { step: 1, roster: 'warrior', look: { ...DEFAULT_APPEARANCE }, name: '', anim: 'idle' });
  const entry = CLASS_ROSTER.find((r) => r.id === state.roster) ?? CLASS_ROSTER[0];
  return state.step === 1 ? classStep(menu, state, entry) : looksStep(menu, state, entry);
}

function header(menu: MenuApi, step: 1 | 2): HTMLElement {
  const pill = (n: 1 | 2, label: string) =>
    h('div', { class: `m-step${step === n ? ' on' : step > n ? ' done' : ''}` }, h('b', {}, `0${n}`), label);
  return h(
    'header',
    { class: 'm-head' },
    h('div', { class: 'm-head-side' }, menu.logo()),
    h('div', { class: 'm-head-side center', style: 'justify-content:center;flex:none' }, h('div', { class: 'm-steps' }, pill(1, t('menu.create.step1')), h('span', { class: 'm-step-line' }), pill(2, t('menu.create.step2')))),
    h('div', { class: 'm-head-side right' }, iconButton(ICON.gear, t('menu.settings'), () => menu.openSettings()), menu.langSwitch()),
  );
}

function title(): HTMLElement {
  return h('div', { class: 'm-title' }, h('h1', {}, t('menu.create.title')), h('p', {}, t('menu.create.subtitle')));
}

function emblem(entry: RosterEntry, size = 34): HTMLElement {
  // Codex's class crest (X7) when delivered; the coloured shield with a strength icon otherwise.
  const art = kitArt(`ui_class_${entry.id}`);
  if (art) return h('div', { class: 'm-emblem art' }, h('img', { class: 'pixel', src: art, alt: '' }));
  return h('div', { class: 'm-emblem', style: `background:${entry.color}` }, iconEl(ICON[entry.strengths[0]], size));
}

function portrait(entry: RosterEntry): HTMLElement {
  const el = h('span', { class: 'm-card-art' });
  el.style.backgroundImage = `url("${SHOWCASE[entry.id]}")`;
  el.style.backgroundPosition = PORTRAIT_OFFSET[entry.id];
  return el;
}

// ---------------------------------------------------------------------------------------------------
// Step 1: class

function classStep(menu: MenuApi, state: CreateState, entry: RosterEntry): HTMLElement {
  const choose = (next: RosterEntry) => {
    if (next.id === state.roster) return;
    menu.click();
    state.roster = next.id;
    if (next.classId) state.look = { ...DEFAULT_APPEARANCE };
    menu.go('create');
  };
  const list = h(
    'div',
    { class: 'm-list' },
    CLASS_ROSTER.map((r) => {
      const on = r.id === entry.id;
      return h(
        'button',
        { class: `m-card${on ? ' on' : ''}${r.classId ? '' : ' locked'}`, 'aria-pressed': String(on), onclick: () => choose(r) },
        portrait(r),
        h(
          'span',
          { class: 'm-card-body' },
          h('span', { class: 'm-card-name' }, t(`classInfo.${r.id}.name`)),
          h('span', { class: 'm-card-sub' }, r.classId ? t(`classInfo.${r.id}.role`) : h('span', { class: 'm-badge' }, iconEl(ICON.lock, 12), t('menu.create.soon'))),
        ),
        on ? h('span', { class: 'm-card-mark' }, iconEl(ICON.check, 28)) : null,
      );
    }),
  );
  const left = h('aside', { class: 'm-panel m-left' }, h('div', { class: 'm-ribbon' }, t('menu.create.pickClass')), list);

  // Center: the class showcase art, big.
  const art = h('img', { class: 'pixel', alt: t(`classInfo.${entry.id}.name`), src: SHOWCASE[entry.id], draggable: 'false' });
  const sizeArt = (s: number) => {
    art.style.width = art.style.height = `${192 * s}px`;
  };
  const guessArt = () => fitScale(window.innerWidth - 40, window.innerHeight * 0.45, 192, 192, 1, 2);
  sizeArt(guessArt());
  const stage = h('div', { class: 'm-stage' }, art);
  const center = h(
    'section',
    { class: 'm-center' },
    h('div', { class: 'm-banner' }, t(`classInfo.${entry.id}.en`).toUpperCase()),
    stage,
    entry.classId ? null : h('div', { class: 'm-report' }, iconEl(ICON.lock, 20), t('menu.create.soonLong')),
  );
  fitStage(menu, center, stage, { w: 192, h: 192, min: 1, max: 2 }, guessArt, sizeArt);

  const right = classInfoPanel(entry);
  const back = () => {
    menu.click();
    menu.go('lobby');
  };
  const next = () => {
    if (!entry.classId) return;
    menu.click();
    state.step = 2;
    menu.go('create');
  };
  const foot = h(
    'footer',
    { class: 'm-foot' },
    h('button', { class: 'm-btn', onclick: back }, iconEl(ICON.back, 20), t('menu.back')),
    h('div', { class: 'm-foot-info' }, t('menu.create.chosen'), h('strong', {}, t(`classInfo.${entry.id}.name`))),
    h('span', { class: 'm-foot-sep' }),
    h('button', { class: 'm-btn primary', disabled: !entry.classId, onclick: next }, t('menu.create.next'), iconEl(ICON.next, 22)),
  );
  return h('div', { class: 'm-screen' }, header(menu, 1), title(), left, center, right, foot);
}

const STAT_MAX = { maxHp: 200, atk: 20, def: 40, speed: 150 };

function classInfoPanel(entry: RosterEntry): HTMLElement {
  const def = entry.classId ? CLASSES[entry.classId] : null;
  const stats = def
    ? h(
        'div',
        { class: 'm-stats' },
        (
          [
            [t('stat.short.hp'), def.maxHp / STAT_MAX.maxHp],
            [t('stat.short.atk'), def.atk / STAT_MAX.atk],
            [t('stat.short.def'), def.def / STAT_MAX.def],
            [t('stat.short.speed'), def.speed / STAT_MAX.speed],
          ] as const
        ).flatMap(([label, share]) => [h('b', {}, label), h('div', { class: 'm-bar' }, h('i', { style: `width:${Math.min(100, Math.round(share * 100))}%` })), h('span')]),
      )
    : null;
  return h(
    'aside',
    { class: 'm-panel m-right' },
    h(
      'div',
      { class: 'm-info-head' },
      emblem(entry),
      h('div', {}, h('div', { class: 'm-info-name' }, t(`classInfo.${entry.id}.name`)), h('div', { class: 'm-info-sub' }, t(`classInfo.${entry.id}.en`).toUpperCase())),
      entry.beginner ? h('span', { class: 'm-tag' }, iconEl(ICON.sprout, 16), t('menu.create.beginner')) : null,
    ),
    h('p', { class: 'm-desc' }, t(`classInfo.${entry.id}.desc`)),
    h('div', { class: 'm-section' }, h('span', {}, t('menu.create.strengths'))),
    h(
      'div',
      { class: 'm-rows' },
      entry.strengths.map((icon, i) => h('div', { class: 'm-row' }, h('span', { class: `m-row-ico ${icon}` }, iconEl(ICON[icon], 20)), t(`classInfo.${entry.id}.strength${i + 1}`))),
    ),
    stats ? h('div', { class: 'm-section' }, h('span', {}, t('menu.char.stats'))) : null,
    stats,
    h('div', { class: 'm-section' }, h('span', {}, t('menu.create.path'))),
    h(
      'div',
      { class: 'm-tree' },
      h('div', { class: 'm-tree-root' }, emblem(entry, 18), t(`classInfo.${entry.id}.name`)),
      h('div', { class: 'm-tree-fork' }),
      entry.branches.map((b) => h('div', { class: 'm-branch' }, h('b', {}, t(`branch.${b}.name`)), h('span', {}, t(`branch.${b}.desc`)))),
    ),
    h('div', { class: 'm-note' }, t('menu.create.pathNote', { lv: PROMOTION_LEVEL })),
  );
}

// ---------------------------------------------------------------------------------------------------
// Step 2: looks and name

const STEPPER_KEYS: AppearanceKey[] = ['hairStyle', 'face'];
const SWATCH_KEYS: ('skin' | 'hairColor' | 'eyeColor')[] = ['skin', 'hairColor', 'eyeColor'];

function looksStep(menu: MenuApi, state: CreateState, entry: RosterEntry): HTMLElement {
  const classId = entry.classId ?? 'warrior';
  const account = menu.account;
  const preview = new HeroPreview(previewScale(classId));
  preview.show(classId, state.look);
  if (state.anim === 'run') preview.setAnim('run');

  const refreshers: (() => void)[] = [];
  const update = () => {
    preview.show(classId, state.look);
    refreshers.forEach((fn) => fn());
  };
  const set = <K extends AppearanceKey>(key: K, value: Appearance[K]) => {
    state.look = { ...state.look, [key]: value };
    menu.click();
    update();
  };

  // ----- Left: appearance options -----
  const stepper = (key: AppearanceKey) => {
    const options = APPEARANCE_OPTIONS[key] as readonly string[];
    const out = h('output', { 'aria-live': 'polite' });
    const show = () => {
      out.textContent = t(`look.${key}.${state.look[key]}`);
    };
    show();
    refreshers.push(show);
    const move = (by: number) => {
      const i = options.indexOf(state.look[key]);
      set(key, options[(i + by + options.length) % options.length] as Appearance[typeof key]);
    };
    return h(
      'div',
      { class: 'm-opt' },
      h('div', { class: 'm-opt-head' }, t(`look.${key}`)),
      h(
        'div',
        { class: 'm-stepper' },
        h('button', { 'aria-label': t('menu.prev'), onclick: () => move(-1) }, iconEl(ICON.back, 18)),
        out,
        h('button', { 'aria-label': t('menu.nextOption'), onclick: () => move(1) }, iconEl(ICON.next, 18)),
      ),
    );
  };
  const swatches = (key: 'skin' | 'hairColor' | 'eyeColor') => {
    const options = APPEARANCE_OPTIONS[key] as readonly string[];
    const label = h('span');
    const buttons = options.map((id) => {
      const b = h('button', {
        class: `m-swatch${id === 'default' ? ' default' : ''}`,
        title: t(`look.${key}.${id}`),
        'aria-label': t(`look.${key}.${id}`),
        onclick: () => set(key, id as Appearance[typeof key]),
      });
      b.style.background = swatchColor(classId, key, id);
      return b;
    });
    const show = () => {
      label.textContent = t(`look.${key}.${state.look[key]}`);
      buttons.forEach((b, i) => {
        const on = options[i] === state.look[key];
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
    };
    show();
    refreshers.push(show);
    return h('div', { class: 'm-opt' }, h('div', { class: 'm-opt-head' }, t(`look.${key}`), label), h('div', { class: 'm-swatches' }, buttons));
  };
  const randomize = () => {
    const look = { ...state.look } as Record<AppearanceKey, string>;
    for (const key of [...STEPPER_KEYS, ...SWATCH_KEYS]) {
      const options = APPEARANCE_OPTIONS[key] as readonly string[];
      look[key] = options[Math.floor(Math.random() * options.length)];
    }
    state.look = look as unknown as Appearance;
    menu.click();
    update();
  };
  const reset = () => {
    state.look = { ...DEFAULT_APPEARANCE };
    menu.click();
    update();
  };
  // The new HERO5 art can't take the looks yet: the choices stay visible but locked, with a note, so they don't seem broken.
  const showsLooks = heroShowsLooks(classId);
  const options = h(
    'div',
    { class: `m-opt-list${showsLooks ? '' : ' locked'}` },
    STEPPER_KEYS.map(stepper),
    SWATCH_KEYS.map(swatches),
    h(
      'div',
      { class: 'm-opt-tools' },
      h('button', { class: 'm-btn small', onclick: randomize }, iconEl(ICON.dice, 18), t('menu.create.random')),
      h('button', { class: 'm-btn small', onclick: reset }, iconEl(ICON.reset, 18), t('menu.create.reset')),
    ),
  );
  if (!showsLooks) {
    options.setAttribute('aria-disabled', 'true');
    options.querySelectorAll('button').forEach((b) => (b.disabled = true));
  }
  const left = h(
    'aside',
    { class: 'm-panel m-left' },
    h('div', { class: 'm-ribbon' }, t('menu.create.looks')),
    showsLooks ? null : h('div', { class: 'm-note m-looks-later' }, iconEl(ICON.lock, 16), t('menu.create.looksLater')),
    options,
  );

  // ----- Center: preview and name -----
  const nameInput = h('input', {
    type: 'text',
    maxlength: 24,
    autocomplete: 'off',
    spellcheck: 'false',
    placeholder: t('menu.create.namePlaceholder'),
    value: state.name,
    'aria-label': t('menu.create.name'),
  });
  const count = h('span', { class: 'm-input-count' });
  const nameBox = h('label', { class: 'm-input' }, iconEl(ICON.user, 20), nameInput, count);
  const hint = h('div', { class: 'm-hint', 'aria-live': 'polite' });
  const checkName = (showErrors: boolean): boolean => {
    const name = nameInput.value.trim();
    state.name = nameInput.value;
    const problem = name === '' ? 'short' : nameProblem(account, name);
    count.textContent = `${visibleLength(name)}/${NAME_LIMITS.max}`;
    const bad = problem !== null && (showErrors || (name !== '' && problem !== 'short'));
    nameBox.classList.toggle('bad', bad);
    hint.className = `m-hint${bad ? ' bad' : ''}`;
    hint.textContent = bad ? t(`menu.create.name.${problem}`, NAME_LIMITS) : t('menu.create.nameRule', NAME_LIMITS);
    return problem === null;
  };
  nameInput.addEventListener('input', () => checkName(false));
  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') create();
  });
  checkName(false);

  const stage = h('div', { class: 'm-stage' }, preview.canvas);
  const center = h(
    'section',
    { class: 'm-center' },
    h('div', { class: 'm-banner' }, t(`classInfo.${entry.id}.en`).toUpperCase()),
    stage,
    h(
      'div',
      { class: 'm-stage-tools' },
      h('button', {
        class: 'm-btn small',
        onclick: () => {
          state.anim = state.anim === 'idle' ? 'run' : 'idle';
          preview.setAnim(state.anim);
        },
      }, iconEl(ICON.run, 18), t('menu.preview.anim')),
      h('button', { class: 'm-btn small', onclick: () => preview.toggleFlip() }, iconEl(ICON.flip, 18), t('menu.preview.turn')),
    ),
    h('div', { class: 'm-name-field' }, h('div', { class: 'm-label' }, t('menu.create.name')), nameBox, hint),
  );
  fitStage(menu, center, stage, { ...previewSize(classId), min: 2, max: 6 }, () => previewScale(classId), (s) => preview.setScale(s));

  // ----- Right: what this character starts with -----
  const def = CLASSES[classId];
  const skills = [{ id: def.basic, unlock: 1, basic: true }, ...def.skills.map((s) => ({ ...s, basic: false }))];
  const right = h(
    'aside',
    { class: 'm-panel m-right' },
    h(
      'div',
      { class: 'm-info-head' },
      emblem(entry),
      h('div', {}, h('div', { class: 'm-info-name' }, t(`classInfo.${entry.id}.name`)), h('div', { class: 'm-info-sub' }, t('menu.lv', { n: 1 }))),
    ),
    h('p', { class: 'm-desc' }, t(`classInfo.${entry.id}.desc`)),
    h('div', { class: 'm-section' }, h('span', {}, t('menu.create.startSkills'))),
    h(
      'div',
      { class: 'm-rows' },
      skills.map((s) => {
        const locked = s.unlock > 1;
        return h(
          'div',
          { class: 'm-row' },
          h('div', { class: `m-skill${locked ? ' locked' : ''}${s.basic ? ' basic' : ''}`, style: 'width:40px;flex:none' }, h('img', { src: skillIconUrl(s.id), alt: '', draggable: 'false' })),
          h('span', { style: 'flex:1' }, t(`skill.${s.id}.name`), s.basic ? h('span', { class: 'm-small m-muted' }, ` · ${t('menu.create.basic')}`) : null),
          locked ? h('span', { class: 'm-badge' }, iconEl(ICON.lock, 12), t('menu.lv', { n: s.unlock })) : null,
        );
      }),
    ),
    h('div', { class: 'm-note' }, t('menu.create.skillNote')),
  );

  // ----- Footer -----
  const back = () => {
    menu.click();
    state.step = 1;
    menu.go('create');
  };
  function create(): void {
    if (!checkName(true)) {
      nameInput.focus();
      return;
    }
    const character = createCharacter(account, nameInput.value.trim(), classId, state.look);
    if (!character) {
      menu.toast(t('menu.create.failed'));
      return;
    }
    menu.click();
    menu.go('lobby');
    menu.toast(t('menu.create.done', { name: character.name }));
  }
  const foot = h(
    'footer',
    { class: 'm-foot' },
    h('button', { class: 'm-btn', onclick: back }, iconEl(ICON.back, 20), t('menu.back')),
    h('div', { class: 'm-foot-info' }, t('menu.create.chosen'), h('strong', {}, t(`classInfo.${entry.id}.name`))),
    h('span', { class: 'm-foot-sep' }),
    h('button', { class: 'm-btn primary', onclick: create }, iconEl(ICON.check, 22), t('menu.create.submit')),
  );
  return h('div', { class: 'm-screen' }, header(menu, 2), title(), left, center, right, foot);
}

/** Preview size on narrow screens, where the page scrolls: 2–6 CSS px per game pixel. */
function previewScale(classId: ClassId): number {
  const size = previewSize(classId);
  return fitScale(window.innerWidth - 40, window.innerHeight * 0.42, size.w, size.h, 2, 6);
}
