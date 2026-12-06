import { characterById, charLevel, questContext, saveCharacters, type Character } from '../characters';
import { MATERIAL_IDS, materialNameKey } from '../data/gear';
import { DAILY_BONUS, JOURNEY, type QuestGoal, type QuestReward } from '../data/quests';
import { zoneById, zoneStageById } from '../data/zones';
import { t } from '../i18n';
import { claim, questBoard, readyCount, type QuestView } from '../quests';
import * as sfx from '../render/sfx';
import { h, iconEl } from './dom';
import { coinLabel, fmtCount, matLabel } from './gearUi';
import { ICON } from './icons';
import './quest.css';

/**
 * The quest board window (src/quests.ts): the current journey quest, the day's three quests and the all-three bonus,
 * each with its progress and a Claim button once done. Opened from the Quests menu button and the board by the fountain.
 */

export interface QuestCtx {
  account: string;
  characterId: string;
  close(): void;
  /** Coins or materials changed: the town refreshes its coin display and the button badge. */
  changed(): void;
}

/** Rewards waiting to be claimed, for the badge on the Quests button. Saves a day turnover it finds. */
export function questsReady(account: string, character: Character): number {
  const day = character.quests.day;
  const n = readyCount(character.quests, character.id, questContext(account, character));
  if (character.quests.day !== day) saveCharacters(account);
  return n;
}

export function goalText(goal: QuestGoal): string {
  switch (goal.kind) {
    case 'clear': {
      const stage = zoneStageById(goal.stage);
      const zone = stage ? zoneById(stage.zone) : null;
      return t('quest.goal.clear', { zone: zone ? t(zone.nameKey) : '', n: stage?.index ?? 0, stage: stage ? t(stage.nameKey) : goal.stage });
    }
    case 'survive':
      return t('quest.goal.survive', { min: Math.floor(goal.n / 60), sec: String(goal.n % 60).padStart(2, '0') });
    default:
      return t(`quest.goal.${goal.kind}`, { n: fmtCount(goal.n) });
  }
}

function rewardChips(reward: QuestReward): HTMLElement {
  return h(
    'div',
    { class: 'qp-reward' },
    h('span', { class: 'qp-reward-label' }, t('quest.reward')),
    reward.coins > 0 ? coinLabel(reward.coins) : null,
    MATERIAL_IDS.flatMap((id) => {
      const n = reward.mats?.[id] ?? 0;
      return n > 0 ? [matLabel(id, n)] : [];
    }),
  );
}

/** "50 coins, Enhance Stone ×1" for the message after a claim. */
function rewardText(reward: QuestReward): string {
  const parts = reward.coins > 0 ? [t('quest.coins', { n: fmtCount(reward.coins) })] : [];
  for (const id of MATERIAL_IDS) {
    const n = reward.mats?.[id] ?? 0;
    if (n > 0) parts.push(`${t(materialNameKey(id))} ×${fmtCount(n)}`);
  }
  return parts.join(', ');
}

export function questPanel(ctx: QuestCtx): HTMLElement {
  const root = h('div', { class: 'gp qp', role: 'dialog', 'aria-label': t('quest.title') });
  let message: string | null = null;

  const character = (): Character => {
    const c = characterById(ctx.account, ctx.characterId);
    if (!c) throw new Error('quest panel: character not found');
    return c;
  };

  const take = (which: string) => () => {
    const c = character();
    const reward = claim(c.quests, c.id, questContext(ctx.account, c), which);
    if (!reward) return;
    sfx.play('levelUp');
    saveCharacters(ctx.account);
    message = t('quest.claimed', { what: rewardText(reward) });
    ctx.changed();
    render();
  };

  const card = (q: QuestView, which: string, title: string | null): HTMLElement => {
    const pct = Math.round((Math.min(q.progress, q.need) / Math.max(1, q.need)) * 100);
    const state = q.claimed ? 'claimed' : q.done ? 'done' : '';
    return h(
      'div',
      { class: `qp-card ${state}`.trim() },
      h(
        'div',
        { class: 'qp-card-main' },
        title ? h('div', { class: 'qp-card-title' }, title) : null,
        h('div', { class: 'qp-goal' }, goalText(q.def.goal)),
        h(
          'div',
          { class: 'qp-progress' },
          h('div', { class: 'qp-bar' }, h('i', { style: `width:${pct}%` })),
          h('span', {}, q.need > 1 ? `${fmtCount(Math.min(q.progress, q.need))} / ${fmtCount(q.need)}` : q.done ? t('quest.doneShort') : '0 / 1'),
        ),
        rewardChips(q.def.reward),
      ),
      q.claimed
        ? h('span', { class: 'qp-stamp' }, iconEl(ICON.check, 18), t('quest.claimedTag'))
        : h('button', { class: `gp-btn${q.done ? ' primary' : ''}`, type: 'button', disabled: !q.done, onclick: take(which) }, q.done ? t('quest.claim') : t('quest.inProgress')),
    );
  };

  const render = () => {
    const c = character();
    const day = c.quests.day;
    const board = questBoard(c.quests, c.id, questContext(ctx.account, c));
    if (c.quests.day !== day) saveCharacters(ctx.account);
    const step = Math.min(c.quests.journey + 1, JOURNEY.length);
    const bonusDone = c.quests.bonus;
    root.replaceChildren(
      h(
        'div',
        { class: 'gp-head' },
        h('div', { class: 'gp-title' }, t('quest.title')),
        h('div', { class: 'gp-who' }, `${c.name} · ${t('menu.lv', { n: charLevel(c) })}`),
        coinLabel(c.bag.coins, 'big'),
        h('button', { class: 'gp-x', type: 'button', 'aria-label': t('gear.close'), onclick: () => (sfx.play('select'), ctx.close()) }, iconEl(ICON.close, 20)),
      ),
      h(
        'div',
        { class: 'qp-body' },
        h(
          'section',
          { class: 'qp-col' },
          h('div', { class: 'qp-sec' }, t('quest.journey'), h('small', {}, t('quest.step', { n: step, of: JOURNEY.length }))),
          board.journey
            ? card(board.journey, 'journey', t(`quest.journey.${board.journey.def.id}`))
            : h('p', { class: 'gp-note' }, t('quest.journeyDone')),
          h('p', { class: 'gp-note' }, t('quest.journeyNote')),
        ),
        h(
          'section',
          { class: 'qp-col' },
          h('div', { class: 'qp-sec' }, t('quest.daily'), h('small', {}, t('quest.resets'))),
          board.daily.map((q) => card(q, q.def.id, null)),
          h(
            'div',
            { class: `qp-card bonus ${bonusDone ? 'claimed' : board.bonusReady ? 'done' : ''}`.trim() },
            h('div', { class: 'qp-card-main' }, h('div', { class: 'qp-card-title' }, t('quest.bonus')), rewardChips(DAILY_BONUS)),
            bonusDone
              ? h('span', { class: 'qp-stamp' }, iconEl(ICON.check, 18), t('quest.claimedTag'))
              : h('button', { class: `gp-btn${board.bonusReady ? ' primary' : ''}`, type: 'button', disabled: !board.bonusReady, onclick: take('bonus') }, t('quest.claim')),
          ),
        ),
      ),
      ...(message ? [h('div', { class: 'gp-result ok', role: 'status' }, message)] : []),
    );
  };
  render();
  return root;
}
