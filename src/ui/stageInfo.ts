import type { ClassId } from '../data/classes';
import { monsterNameKey } from '../data/monsters';
import { regularMonsters, type ZoneStage } from '../data/zones';
import { t } from '../i18n';
import type { StageRecord } from '../zoneProgress';
import { h, iconEl } from './dom';
import { dropListEl } from './gearPanels';
import { ICON } from './icons';
import { stageIcon } from './stageIcons';

/**
 * The panel that opens when a stage's node is clicked: its name, theme, recommended level, monsters, boss, the drop
 * list and the Enter button (docs/03-stages-monsters.md "ก่อนลงด่าน"). The drop list is the gear system's own (dropListEl in
 * src/ui/gearPanels.ts): the stage's rare first, every line with a rate, and a tap on a piece opens its details.
 */

export interface StageInfoOptions {
  stage: ZoneStage;
  /** null: not cleared yet. */
  record: StageRecord | null;
  charLevel: number;
  /** The character's class: the drop list hides what it can't wear. */
  classId?: ClassId;
  /** Closed to the player (the stage before is not cleared): the panel opens only for admin testing. */
  locked: boolean;
  onEnter(): void;
  onClose(): void;
}

function minutes(seconds: number): string {
  const m = Math.max(1, Math.round(seconds / 60));
  return t('si.minutes', { n: m });
}

function stars(count: number): HTMLElement {
  return h(
    'span',
    { class: 'si-stars', 'aria-label': t('si.stars', { n: count }) },
    [1, 2, 3].map((i) => h('span', { class: `si-star${i <= count ? ' on' : ''}`, html: ICON.star })),
  );
}

export function buildStageInfo(opts: StageInfoOptions): HTMLElement {
  const { stage, record } = opts;
  const monsters = regularMonsters(stage);
  const underLevel = opts.charLevel < stage.recommendedLevel;
  const goal = t(`theme.${stage.theme}.goal`, { n: stage.def.objective?.kind === 'raid' ? stage.def.objective.needed : 0, m: stage.def.objective?.kind === 'raid' ? stage.def.objective.crates : 0 });

  const monsterList = h(
    'ul',
    { class: 'si-chips' },
    monsters.map((id) => h('li', { class: 'si-chip' }, t(monsterNameKey(id)))),
  );

  const drops = dropListEl(stage.dropId, { classId: opts.classId, level: opts.charLevel, typical: stage.typical });

  const enter = h(
    'button',
    { class: 'hub-btn primary si-enter', onclick: opts.onEnter, disabled: opts.locked },
    iconEl(ICON.play, 18),
    t('si.enter'),
  );

  return h(
    'div',
    { class: 'si-panel', role: 'dialog', 'aria-label': t(stage.nameKey) },
    h(
      'div',
      { class: 'si-head' },
      h('div', { class: `si-badge ${stage.theme === 'boss' || stage.theme === 'bigBoss' ? 'boss' : ''}` }, stageIcon(stage.icon, 'si-badge-icon')),
      h(
        'div',
        { class: 'si-title' },
        h('div', { class: 'si-name' }, `${stage.index}. ${t(stage.nameKey)}`),
        h('div', { class: 'si-theme' }, t(`theme.${stage.theme}`)),
      ),
      record ? h('div', { class: 'si-cleared' }, stars(record.stars), h('small', {}, t('si.cleared'))) : null,
    ),
    h(
      'div',
      { class: 'si-scroll' },
      h('p', { class: 'si-goal' }, goal),
      h(
        'div',
        { class: 'si-facts' },
        h('div', { class: `si-fact${underLevel ? ' warn' : ''}` }, h('small', {}, t('si.recommended')), h('b', {}, `Lv ${stage.recommendedLevel}`)),
        h('div', { class: 'si-fact' }, h('small', {}, t('si.time')), h('b', {}, stage.boss ? t('si.untilBoss') : minutes(stage.durationSec))),
        stage.boss ? h('div', { class: 'si-fact boss' }, h('small', {}, t('si.boss')), h('b', {}, t(monsterNameKey(stage.boss)))) : null,
      ),
      underLevel ? h('p', { class: 'si-warn' }, t('si.underLevel', { n: stage.recommendedLevel })) : null,
      h('div', { class: 'si-section' }, t('si.monsters')),
      monsterList,
      h('div', { class: 'si-section' }, t('si.drops')),
      drops,
    ),
    h('div', { class: 'si-actions' }, h('button', { class: 'hub-btn', onclick: opts.onClose }, t('menu.close')), enter),
  );
}
