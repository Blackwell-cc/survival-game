import { charLevel, deleteCharacter, listCharacters, markLastRunSeen, MAX_CHARACTERS, selectCharacter, selectedCharacter, type Character } from '../characters';
import { ATK_PER_CHAR_LEVEL, CLASSES, HP_PER_CHAR_LEVEL, classNameKey, type ClassId } from '../data/classes';
import { SLOT_IDS, slotNameKey } from '../data/gear';
import { CLASS_ROSTER } from '../data/classInfo';
import { t } from '../i18n';
import { skillIconUrl } from '../render/assets';
import { charLevelFromExp } from '../sim/charLevel';
import { gearStats, wornItem } from '../sim/bag';
import { wornGearLook } from '../sim/gearLook';
import { h, iconEl } from './dom';
import { coinLabel, emptySlot, itemCell, itemTitle } from './gearUi';
import { ICON } from './icons';
import { artIcon, kitArt } from './kit';
import { powerScore, totalStats } from '../sim/power';
import { accountChip, clock, fitScale, fitStage, iconButton, type MenuApi } from './menu';
import { HeroPreview, heroBust, heroResolution, previewCanvasSize, previewFeetRow, previewSize } from './preview';
import { SHOWCASE_FEET_Y, showcaseUrl } from './createScreen';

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
      slots.push(h('button', { class: 'm-card empty', onclick: startCreate }, artIcon('ui_plus', ICON.plus, 24), t('menu.lobby.newSlot')));
      continue;
    }
    const on = character.id === chosen?.id;
    const art = h('span', { class: 'm-card-art' }, heroBust(character.classId, character.look, wornGearLook(character.bag)));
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
    // Codex's stone dais (N39). Blowing the 46 px run sprite up to this size turned it into blocks (owner,
    // 2026-12-05), so a class on the old 64 px sheets shows its 192 px showcase there. A class on the sharper sheets
    // (HERO5, 192 px drawn at half size) stands its live preview on the dais at 1–2 CSS px per sheet pixel (150–300 px
    // tall), which also shows worn gear. Without the dais art it keeps the old preview with its own small pedestal.
    const pedestalArt = kitArt('ui_select_pedestal');
    const res = heroResolution(chosen.classId);
    const level = charLevelFromExp(chosen.exp);
    const report = chosen.lastRun && !chosen.lastRun.seen ? lastRunReport(chosen) : null;
    if (report) markLastRunSeen(account, chosen.id);
    let stage: HTMLElement;
    let tools: HTMLElement;
    let size: { w: number; h: number; min: number; max: number };
    let guess: () => number;
    let scaleStage: (s: number) => void;
    if (pedestalArt && res > 1) {
      const pedestal = h('img', { class: 'm-pedestal pixel', src: pedestalArt, alt: '', draggable: 'false' });
      const preview = new HeroPreview(res, false);
      preview.show(chosen.classId, chosen.look, wornGearLook(chosen.bag));
      stage = h('div', { class: 'm-stage has-pedestal' }, pedestal, preview.canvas);
      tools = h(
        'div',
        { class: 'm-stage-tools' },
        h('button', { class: 'm-btn small', onclick: () => preview.toggleAnim() }, iconEl(ICON.run, 18), t('menu.preview.anim')),
        h('button', { class: 'm-btn small', onclick: () => preview.toggleFlip() }, iconEl(ICON.flip, 18), t('menu.preview.turn')),
      );
      // s = CSS px per sheet pixel. The dais (96×32) is drawn at the same scale, its top face centre (row
      // PEDESTAL_TOP) under the feet: about as wide as the hero, like the showcase on it.
      const feet = previewFeetRow(chosen.classId);
      scaleStage = (s: number) => {
        preview.setScale(s * res);
        pedestal.style.cssText = `width:${96 * s}px;margin-top:${(feet - PEDESTAL_TOP) * s}px`;
      };
      const canvas = previewCanvasSize(chosen.classId);
      size = { w: canvas.w, h: Math.max(canvas.h, feet - PEDESTAL_TOP + 32), min: 1, max: 2 };
      guess = () => fitScale(window.innerWidth - 40, window.innerHeight * 0.48, size.w, size.h, 1, 2);
    } else if (pedestalArt) {
      const pedestal = h('img', { class: 'm-pedestal pixel', src: pedestalArt, alt: '', draggable: 'false' });
      const art = h('img', { class: 'm-showcase pixel', src: showcaseUrl(chosen.classId), alt: chosen.name, draggable: 'false' });
      let flipped = false;
      stage = h('div', { class: 'm-stage has-pedestal' }, pedestal, art);
      tools = h(
        'div',
        { class: 'm-stage-tools' },
        h('button', { class: 'm-btn small', onclick: () => art.classList.toggle('flip', (flipped = !flipped)) }, iconEl(ICON.flip, 18), t('menu.preview.turn')),
      );
      // The dais is drawn 1.5x the showcase scale (whole pixels) so it is a little wider than the hero;
      // its top face centre (row PEDESTAL_TOP) sits under the showcase feet.
      const daisScale = (s: number) => Math.max(1, Math.round(s * 1.5));
      scaleStage = (s: number) => {
        art.style.width = art.style.height = `${192 * s}px`;
        const d = daisScale(s);
        pedestal.style.cssText = `width:${96 * d}px;margin-top:${SHOWCASE_FEET_Y * s - PEDESTAL_TOP * d}px`;
      };
      size = { w: 192, h: SHOWCASE_FEET_Y + 26, min: 1, max: 2 };
      guess = () => fitScale(window.innerWidth - 40, window.innerHeight * 0.48, size.w, size.h, 1, 2);
    } else {
      const preview = new HeroPreview(previewScale(chosen.classId), true);
      preview.show(chosen.classId, chosen.look, wornGearLook(chosen.bag));
      stage = h('div', { class: 'm-stage' }, preview.canvas);
      tools = h(
        'div',
        { class: 'm-stage-tools' },
        h('button', { class: 'm-btn small', onclick: () => preview.toggleAnim() }, iconEl(ICON.run, 18), t('menu.preview.anim')),
        h('button', { class: 'm-btn small', onclick: () => preview.toggleFlip() }, iconEl(ICON.flip, 18), t('menu.preview.turn')),
      );
      scaleStage = (s: number) => preview.setScale(s);
      size = { ...previewSize(chosen.classId), min: 2, max: 6 };
      guess = () => previewScale(chosen.classId);
    }
    center = h('section', { class: 'm-center' }, report, h('div', { class: 'm-banner' }, chosen.name), stage, tools);
    scaleStage(guess());
    fitStage(menu, center, stage, size, guess, scaleStage);
    right = characterPanel(menu, chosen, level);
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
    // The prologue (C20): play this class as the level 99 legend at the dragon's lair gate; it saves nothing.
    chosen ? h('button', { class: 'm-btn', title: t('menu.lobby.prologueHint'), onclick: () => menu.prologue(chosen) }, iconEl(ICON.flame, 20), t('menu.lobby.prologue')) : null,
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
function previewScale(classId: ClassId): number {
  const size = previewSize(classId);
  return fitScale(window.innerWidth - 40, window.innerHeight * 0.48, size.w, size.h, 2, 6);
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
  const loot = run.loot;
  if (loot && (loot.coins > 0 || loot.items.length > 0)) parts.push(t('menu.lobby.gotLoot', { coins: loot.coins.toLocaleString(), items: loot.items.length }));
  return h('div', { class: 'm-report', role: 'status' }, parts);
}

/** Row of the N39 pedestal art (96×32) where the hero's feet stand: the middle of its top face (row 15 of the delivered art). */
const PEDESTAL_TOP = 15;

const STAT_MAX = { hp: 200, atk: 20, def: 40, speed: 150, crit: 0.2, cdr: 0.3 };

function characterPanel(menu: MenuApi, character: Character, level: { level: number; into: number; need: number }): HTMLElement {
  const def = CLASSES[character.classId];
  const roster = CLASS_ROSTER.find((r) => r.classId === character.classId);
  const lv = level.level;
  const hp = Math.round(def.maxHp * (1 + HP_PER_CHAR_LEVEL * (lv - 1)));
  const atk = Math.round(def.atk * (1 + ATK_PER_CHAR_LEVEL * (lv - 1)) * 10) / 10;
  // What the worn gear adds counts too (docs/06-items-economy.md).
  const gear = gearStats(character.bag, character.classId, lv);
  const totals = { hp: hp + gear.hp, atk: Math.round((atk + gear.atk) * 10) / 10, def: def.def + gear.def, speed: def.speed + gear.speed, crit: def.crit + gear.crit, cdr: def.cdr + gear.cdr };
  const stats: [string, number, number, string][] = [
    [t('stat.short.hp'), totals.hp, totals.hp / STAT_MAX.hp, String(totals.hp)],
    [t('stat.short.atk'), totals.atk, totals.atk / STAT_MAX.atk, String(totals.atk)],
    [t('stat.short.def'), totals.def, totals.def / STAT_MAX.def, String(totals.def)],
    [t('stat.short.speed'), totals.speed, totals.speed / STAT_MAX.speed, String(totals.speed)],
    [t('stat.short.crit'), totals.crit, totals.crit / STAT_MAX.crit, `${Math.round(totals.crit * 100)}%`],
    [t('stat.short.cdr'), totals.cdr, totals.cdr / STAT_MAX.cdr, `${Math.round(totals.cdr * 100)}%`],
  ];
  const skills = [{ id: def.basic, unlock: 1, basic: true }, ...def.skills.map((s) => ({ ...s, basic: false }))];
  const power = powerScore(totalStats(character.classId, lv, gear));
  const crest = kitArt(`ui_class_${character.classId}`);
  return h(
    'aside',
    { class: 'm-panel m-right' },
    h(
      'div',
      { class: 'm-info-head' },
      crest
        ? h('div', { class: 'm-emblem art' }, h('img', { class: 'pixel', src: crest, alt: '' }))
        : h('div', { class: 'm-emblem', style: roster ? `background:${roster.color}` : '' }, iconEl(ICON[roster?.strengths[0] ?? 'sun'], 34)),
      h(
        'div',
        {},
        h('div', { class: 'm-info-name' }, t(classNameKey(character.classId))),
        h('div', { class: 'm-info-sub' }, t('menu.lv', { n: lv })),
        h('div', { class: 'm-power', title: t('hud.powerNote') }, artIcon('icon_hud_power', ICON.sword, 18), t('hud.power'), h('b', {}, power.toLocaleString())),
      ),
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
    h('div', { class: 'm-section' }, h('span', {}, t('menu.char.gear'))),
    wornStrip(menu, character),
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

/** The seven slots with what is worn in each, a coin count and the way into the bag. */
function wornStrip(menu: MenuApi, character: Character): HTMLElement {
  const open = () => {
    menu.click();
    menu.openGear(character.id);
  };
  const cells = SLOT_IDS.map((slot) => {
    const item = wornItem(character.bag, slot);
    if (!item) return emptySlot(slot, t(slotNameKey(slot)));
    const cell = itemCell(item, null, { size: 32, onclick: open });
    cell.title = itemTitle(item);
    return cell;
  });
  return h('div', {}, h('div', { class: 'gp-strip' }, cells), h('div', { class: 'gp-strip-foot' }, coinLabel(character.bag.coins), h('button', { class: 'm-btn small', onclick: open }, iconEl(ICON.bag, 18), t('menu.char.openBag'))));
}

function record(value: string, label: string): HTMLElement {
  return h('div', { class: 'm-record' }, h('b', {}, value), h('span', {}, label));
}
