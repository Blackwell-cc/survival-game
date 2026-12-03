import { charLevel, deleteCharacter, listCharacters, markLastRunSeen, MAX_CHARACTERS, selectCharacter, selectedCharacter, type Character } from '../characters';
import { ATK_PER_CHAR_LEVEL, CLASSES, HP_PER_CHAR_LEVEL, classNameKey } from '../data/classes';
import { CLASS_ROSTER } from '../data/classInfo';
import { t } from '../i18n';
import { skillIconUrl } from '../render/assets';
import { charLevelFromExp } from '../sim/charLevel';
import { h, iconEl } from './dom';
import { ICON } from './icons';
import { accountChip, clock, fitScale, fitStage, iconButton, type MenuApi } from './menu';
import { HeroPreview, heroBust, PREVIEW_SIZE } from './preview';

/** Character select: the account's characters, the chosen one up close, settings, and the way into a run. */
export function lobbyScreen(menu: MenuApi): HTMLElement {
  const account = menu.account;
  const characters = listCharacters(account);
  const chosen = selectedCharacter(account);
  const full = characters.length >= MAX_CHARACTERS;

  const pick = (character: Character) => {
    if (character.id === chosen?.id) return;
    menu.click();
    selectCharacter(account, character.id);
    menu.go('lobby');
  };
  const startCreate = () => {
    menu.click();
    menu.go('create');
  };

  // ----- Left: character slots -----
  const slots: HTMLElement[] = [];
  for (let i = 0; i < MAX_CHARACTERS; i++) {
    const character = characters[i];
    if (!character) {
      slots.push(h('button', { class: 'm-card empty', onclick: startCreate }, iconEl(ICON.plus, 22), t('menu.lobby.newSlot')));
      continue;
    }
    const on = character.id === chosen?.id;
    const art = h('span', { class: 'm-card-art' }, heroBust(character.classId, character.look));
    slots.push(
      h(
        'button',
        { class: `m-card${on ? ' on' : ''}`, 'aria-pressed': String(on), onclick: () => pick(character) },
        art,
        h(
          'span',
          { class: 'm-card-body' },
          h('span', { class: 'm-card-name' }, character.name),
          h('span', { class: 'm-card-sub' }, `${t(classNameKey(character.classId))} · ${t('menu.lv', { n: charLevel(character) })}`),
        ),
        on ? h('span', { class: 'm-card-mark' }, iconEl(ICON.check, 26)) : null,
      ),
    );
  }
  const left = h(
    'aside',
    { class: 'm-panel m-left' },
    h('div', { class: 'm-ribbon' }, t('menu.lobby.characters', { n: characters.length, max: MAX_CHARACTERS })),
    h('div', { class: 'm-list' }, slots),
    h('p', { class: 'm-note' }, t('menu.lobby.slotNote', { max: MAX_CHARACTERS })),
  );

  // ----- Center and right: the chosen character -----
  let center: HTMLElement;
  let right: HTMLElement | null = null;
  if (chosen) {
    const preview = new HeroPreview(previewScale());
    preview.show(chosen.classId, chosen.look);
    const level = charLevelFromExp(chosen.exp);
    const report = chosen.lastRun && !chosen.lastRun.seen ? lastRunReport(chosen) : null;
    if (report) markLastRunSeen(account, chosen.id);
    const stage = h('div', { class: 'm-stage' }, preview.canvas);
    center = h(
      'section',
      { class: 'm-center' },
      report,
      h('div', { class: 'm-banner' }, chosen.name),
      stage,
      h(
        'div',
        { class: 'm-stage-tools' },
        h('button', { class: 'm-btn small', onclick: () => preview.toggleAnim() }, iconEl(ICON.run, 18), t('menu.preview.anim')),
        h('button', { class: 'm-btn small', onclick: () => preview.toggleFlip() }, iconEl(ICON.flip, 18), t('menu.preview.turn')),
      ),
    );
    fitStage(menu, center, stage, { ...PREVIEW_SIZE, min: 2, max: 6 }, previewScale, (s) => preview.setScale(s));
    right = characterPanel(chosen, level);
  } else {
    center = h(
      'section',
      { class: 'm-center' },
      h(
        'div',
        { class: 'm-panel', style: 'max-width:440px;text-align:center' },
        h('div', { class: 'm-ribbon' }, t('menu.lobby.emptyTitle')),
        h('p', { class: 'm-desc' }, t('menu.lobby.emptyBody')),
        h('button', { class: 'm-btn primary', style: 'margin-top:14px', onclick: startCreate }, iconEl(ICON.plus, 20), t('menu.lobby.create')),
      ),
    );
  }

  // ----- Footer -----
  const remove = async () => {
    if (!chosen) return;
    menu.click();
    const ok = await menu.confirm({
      title: t('menu.lobby.deleteTitle'),
      body: t('menu.lobby.deleteBody', { name: chosen.name }),
      ok: t('menu.lobby.delete'),
      danger: true,
    });
    if (!ok) return;
    deleteCharacter(account, chosen.id);
    menu.toast(t('menu.lobby.deleted', { name: chosen.name }));
    menu.go('lobby');
  };
  const foot = h(
    'footer',
    { class: 'm-foot' },
    h('button', { class: 'm-btn', onclick: () => menu.signOut() }, iconEl(ICON.logout, 20), t('menu.signOut')),
    chosen ? h('button', { class: 'm-btn danger', onclick: remove }, iconEl(ICON.trash, 20), t('menu.lobby.delete')) : null,
    h('div', { class: 'm-foot-info' }, t('menu.lobby.stage'), h('strong', {}, t('stage.slimeField'))),
    h('span', { class: 'm-foot-sep' }),
    chosen
      ? h('button', { class: 'm-btn primary', onclick: () => menu.play(chosen) }, t('menu.lobby.play'), iconEl(ICON.play, 22))
      : h('button', { class: 'm-btn primary', disabled: full, onclick: startCreate }, iconEl(ICON.plus, 22), t('menu.lobby.create')),
  );
  // Keyboard: Enter starts the run.
  const view = h(
    'div',
    { class: 'm-screen' },
    h(
      'header',
      { class: 'm-head' },
      h('div', { class: 'm-head-side' }, menu.logo()),
      h('div', { class: 'm-head-side right' }, accountChip(account), iconButton(ICON.gear, t('menu.settings'), () => menu.openSettings()), menu.langSwitch()),
    ),
    h('div', { class: 'm-title' }, h('h1', {}, t('menu.lobby.title')), h('p', {}, t('menu.lobby.subtitle'))),
    left,
    center,
    right,
    foot,
  );
  return view;
}

/** Preview size on narrow screens, where the page scrolls. */
function previewScale(): number {
  return fitScale(window.innerWidth - 40, window.innerHeight * 0.48, PREVIEW_SIZE.w, PREVIEW_SIZE.h, 2, 6);
}

function lastRunReport(character: Character): HTMLElement | null {
  const run = character.lastRun;
  if (!run) return null;
  const parts: (HTMLElement | string)[] = [iconEl(ICON.star, 22), t('menu.lobby.gotExp', { n: run.exp.toLocaleString() })];
  if (run.levelAfter > run.levelBefore) {
    parts.push(h('span', { class: 'up' }, t('menu.lobby.levelUp', { from: run.levelBefore, to: run.levelAfter })));
    const fresh = CLASSES[character.classId].skills.filter((s) => s.unlock > run.levelBefore && s.unlock <= run.levelAfter);
    if (fresh.length > 0) parts.push(t('menu.lobby.newSkills', { skills: fresh.map((s) => t(`skill.${s.id}.name`)).join(', ') }));
  }
  return h('div', { class: 'm-report', role: 'status' }, parts);
}

const STAT_MAX = { hp: 200, atk: 20, def: 40, speed: 150, crit: 0.2, cdr: 0.3 };

function characterPanel(character: Character, level: { level: number; into: number; need: number }): HTMLElement {
  const def = CLASSES[character.classId];
  const roster = CLASS_ROSTER.find((r) => r.classId === character.classId);
  const lv = level.level;
  const hp = Math.round(def.maxHp * (1 + HP_PER_CHAR_LEVEL * (lv - 1)));
  const atk = Math.round(def.atk * (1 + ATK_PER_CHAR_LEVEL * (lv - 1)) * 10) / 10;
  const stats: [string, number, number, string][] = [
    ['HP', hp, hp / STAT_MAX.hp, String(hp)],
    ['ATK', atk, atk / STAT_MAX.atk, String(atk)],
    ['DEF', def.def, def.def / STAT_MAX.def, String(def.def)],
    ['SPD', def.speed, def.speed / STAT_MAX.speed, String(def.speed)],
    ['CRIT', def.crit, def.crit / STAT_MAX.crit, `${Math.round(def.crit * 100)}%`],
    ['CDR', def.cdr, def.cdr / STAT_MAX.cdr, `${Math.round(def.cdr * 100)}%`],
  ];
  const skills = [{ id: def.basic, unlock: 1, basic: true }, ...def.skills.map((s) => ({ ...s, basic: false }))];
  return h(
    'aside',
    { class: 'm-panel m-right' },
    h(
      'div',
      { class: 'm-info-head' },
      h('div', { class: 'm-emblem', style: roster ? `background:${roster.color}` : '' }, iconEl(ICON[roster?.strengths[0] ?? 'sun'], 34)),
      h('div', {}, h('div', { class: 'm-info-name' }, t(classNameKey(character.classId))), h('div', { class: 'm-info-sub' }, t('menu.lv', { n: lv }))),
    ),
    h('div', { class: 'm-section' }, h('span', {}, t('menu.char.exp'))),
    h('div', { class: 'm-bar xp' }, h('i', { style: `width:${level.need ? Math.round((level.into / level.need) * 100) : 100}%` })),
    h('div', { class: 'm-small m-muted', style: 'margin-top:4px;text-align:right' }, level.need ? `${level.into.toLocaleString()} / ${level.need.toLocaleString()}` : t('menu.char.maxLevel')),
    h('div', { class: 'm-section' }, h('span', {}, t('menu.char.stats'))),
    h(
      'div',
      { class: 'm-stats' },
      stats.flatMap(([label, , share, text]) => [h('b', {}, label), h('div', { class: 'm-bar' }, h('i', { style: `width:${Math.min(100, Math.round(share * 100))}%` })), h('span', {}, text)]),
    ),
    h('div', { class: 'm-section' }, h('span', {}, t('menu.char.skills'))),
    h(
      'div',
      { class: 'm-skills' },
      skills.map((s) => {
        const locked = s.unlock > lv;
        const name = t(`skill.${s.id}.name`);
        return h(
          'div',
          { class: `m-skill${locked ? ' locked' : ''}${s.basic ? ' basic' : ''}`, title: locked ? `${name} · ${t('menu.lv', { n: s.unlock })}` : name },
          h('img', { src: skillIconUrl(s.id), alt: name, draggable: 'false' }),
          locked ? h('div', { class: 'm-skill-lock' }, iconEl(ICON.lock, 16), t('menu.lv', { n: s.unlock })) : null,
        );
      }),
    ),
    h('div', { class: 'm-section' }, h('span', {}, t('menu.char.records'))),
    h(
      'div',
      { class: 'm-records' },
      record(String(character.runs), t('menu.char.runs')),
      record(String(character.wins), t('menu.char.wins')),
      record(String(character.bestKills), t('menu.char.bestKills')),
      record(character.fastestWin === null ? '–' : clock(character.fastestWin), t('menu.char.fastest')),
    ),
  );
}

function record(value: string, label: string): HTMLElement {
  return h('div', { class: 'm-record' }, h('b', {}, value), h('span', {}, label));
}
