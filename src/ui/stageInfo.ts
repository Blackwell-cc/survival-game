import { monsterNameKey } from '../data/monsters';
import { regularMonsters, type ZoneStage } from '../data/zones';
import { t } from '../i18n';
import type { StageRecord } from '../zoneProgress';
import { h, iconEl } from './dom';
import { ICON } from './icons';
import { stageIcon } from './stageIcons';

/**
 * The panel that opens when a stage's node is clicked: its name, theme, recommended level, monsters, boss, the drop
 * list and the Enter button (docs/03-stages-monsters.md "ก่อนลงด่าน").
 */

/** One line of the drop list. */
export interface DropRow {
  /** i18n key of the item's name. */
  nameKey: string;
  /** Chance as a percentage, or null when it is not a roll (a fixed reward). */
  rate: number | null;
  /** Colour class of the item's tier: common, rare, epic... (rarity colours come with the gear system). */
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
}

/**
 * The adapter between this panel and the item system: the drops a stage can give.
 * TODO(gear-economy): once `dropTable(stageId)` exists (claude/gear-economy-*), return its rows here instead. Until
 * then the panel lists what the run already drops today (chests) plus a "gear drops are coming" line.
 */
export function dropRows(stage: ZoneStage): DropRow[] {
  const rows: DropRow[] = [
    { nameKey: 'si.drop.gems', rate: null, rarity: 'common' },
    { nameKey: 'si.drop.crates', rate: null, rarity: 'common' },
    { nameKey: 'si.drop.woodChest', rate: null, rarity: 'uncommon' },
    { nameKey: 'si.drop.goldChest', rate: null, rarity: 'rare' },
  ];
  if (stage.boss) rows.push({ nameKey: 'si.drop.bossChest', rate: null, rarity: 'epic' });
  return rows;
}

export interface StageInfoOptions {
  stage: ZoneStage;
  /** null: not cleared yet. */
  record: StageRecord | null;
  charLevel: number;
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

  const drops = h(
    'ul',
    { class: 'si-drops' },
    dropRows(stage).map((row) =>
      h('li', { class: `si-drop ${row.rarity}` }, h('span', { class: 'si-drop-name' }, t(row.nameKey)), row.rate !== null ? h('span', { class: 'si-drop-rate' }, `${row.rate}%`) : null),
    ),
  );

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
    h('p', { class: 'si-note' }, t('si.dropsSoon')),
    h('div', { class: 'si-actions' }, h('button', { class: 'hub-btn', onclick: opts.onClose }, t('menu.close')), enter),
  );
}
