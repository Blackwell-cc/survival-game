import { CLASSES } from '../data/classes';
import { POTION, itemNameKey, type ItemId } from '../data/items';
import { PASSIVES, PASSIVE_IDS, passiveNameKey, type PassiveId } from '../data/passives';
import { SLOT_LEVELS } from '../sim/progression';
import { MAX_SKILL_LEVEL, skillNameKey, type SkillId } from '../data/skills';
import { STAGE_IDS, stageNameKey, type StageId } from '../data/stages';
import { t } from '../i18n';
import { skillIconUrl } from '../render/assets';
import { MAX_CHAR_LEVEL } from '../sim/charLevel';
import type { World } from '../sim/world';
import './admin.css';
import { h, iconEl } from './dom';
import { ICON } from './icons';

/**
 * Admin panel for the testing phase: set levels, give or level any skill and passive, turn on god mode,
 * jump in time and speed the game up, so systems can be tried without playing a whole run.
 * Only on the dev server (`npm run dev`) or with `?admin` in the link. Remove or lock it before
 * accounts go online (phase 3), because it changes the game freely.
 */
export function adminAllowed(): boolean {
  if (import.meta.env.DEV) return true;
  try {
    return new URLSearchParams(window.location.search).has('admin');
  } catch {
    return false;
  }
}

export interface AdminActions {
  world: () => World;
  /** One real level-up with the normal cards (the panel closes first). */
  levelUpWithCards: () => void;
  /** A skill was just raised to its top level here: show the max-form moment. */
  skillMaxed: (id: SkillId) => void;
  speed: () => number;
  setSpeed: (speed: number) => void;
  /** Saves the character level to the active character; false when there is none. */
  saveCharLevel: (level: number) => boolean;
  /** The map being played, and a way to restart the run on any other map (no level needed: this is for testing). */
  currentMap: () => StageId;
  setMap: (mapId: StageId) => void;
  /** Called when the panel opens or closes (the run pauses while it is open). */
  openChanged: (open: boolean) => void;
}

const SPEEDS = [1, 2, 4] as const;

export class AdminPanel {
  private readonly actions: AdminActions;
  private readonly button: HTMLButtonElement;
  private readonly root: HTMLDivElement;
  private readonly body: HTMLDivElement;
  private note = '';
  private noteTimer = 0;
  isOpen = false;

  constructor(actions: AdminActions) {
    this.actions = actions;
    this.button = h('button', { class: 'a-open', type: 'button', onclick: () => this.toggle() }, iconEl(ICON.gear, 16), t('admin.button'));
    this.body = h('div', { class: 'a-body' });
    this.root = h(
      'div',
      { id: 'admin', role: 'dialog', 'aria-label': t('admin.title') },
      h(
        'div',
        { class: 'a-head' },
        h('div', {}, h('div', { class: 'a-title' }, t('admin.title')), h('div', { class: 'a-hint' }, t('admin.hint'))),
        h('button', { class: 'a-icon', type: 'button', 'aria-label': t('menu.close'), onclick: () => this.close() }, iconEl(ICON.close, 18)),
      ),
      this.body,
    );
    // Keys typed here must not move the hero or press skills.
    this.root.addEventListener('keydown', (event) => {
      if (event.key !== 'F2' && event.key !== 'Escape') event.stopPropagation();
    });
    this.root.hidden = true;
    document.body.append(this.button, this.root);
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  open(): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.root.hidden = false;
    this.button.classList.add('on');
    this.render();
    this.actions.openChanged(true);
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.hidden = true;
    this.button.classList.remove('on');
    this.actions.openChanged(false);
  }

  destroy(): void {
    window.clearTimeout(this.noteTimer);
    this.button.remove();
    this.root.remove();
  }

  /** A short message under the title (saved, slots full …). */
  private say(text: string): void {
    this.note = text;
    window.clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => {
      this.note = '';
      if (this.isOpen) this.render();
    }, 2500);
  }

  private render(): void {
    const world = this.actions.world();
    const p = world.player;
    const scroll = this.body.scrollTop;
    const change = (fn: () => void) => () => {
      fn();
      this.render();
    };
    const stepper = (value: string, minus: () => void, plus: () => void, extra: HTMLElement[] = []) =>
      h(
        'div',
        { class: 'a-step' },
        h('button', { type: 'button', class: 'a-btn small', 'aria-label': '−', onclick: change(minus) }, '−'),
        h('span', { class: 'a-val' }, value),
        h('button', { type: 'button', class: 'a-btn small', 'aria-label': '+', onclick: change(plus) }, '+'),
        ...extra,
      );
    const button = (label: string, onclick: () => void, cls = '') => h('button', { type: 'button', class: `a-btn ${cls}`, onclick: change(onclick) }, label);

    // ---- map (restarts the run on that map; the scene closes the panel)
    const mapSection = h(
      'section',
      {},
      h('h3', {}, t('admin.map')),
      h(
        'div',
        { class: 'a-row buttons' },
        ...STAGE_IDS.map((id) =>
          h('button', { type: 'button', class: `a-btn${id === this.actions.currentMap() ? ' on' : ''}`, onclick: () => this.actions.setMap(id) }, t(stageNameKey(id))),
        ),
      ),
    );

    // ---- levels
    const levels = h(
      'section',
      {},
      h('h3', {}, t('admin.levels')),
      h(
        'div',
        { class: 'a-row' },
        h('span', { class: 'a-label' }, t('admin.runLevel')),
        stepper(String(p.level), () => world.adminSetLevel(p.level - 1), () => world.adminSetLevel(p.level + 1), [
          button('+5', () => world.adminSetLevel(p.level + 5), 'small'),
          button('+10', () => world.adminSetLevel(p.level + 10), 'small'),
        ]),
      ),
      h('button', { type: 'button', class: 'a-btn wide', onclick: () => this.actions.levelUpWithCards() }, t('admin.levelUpCards')),
      h(
        'div',
        { class: 'a-row' },
        h('span', { class: 'a-label' }, t('admin.charLevel')),
        stepper(String(p.charLevel), () => world.adminSetCharLevel(p.charLevel - 1), () => world.adminSetCharLevel(p.charLevel + 1), [
          button('+10', () => world.adminSetCharLevel(p.charLevel + 10), 'small'),
          button('Max', () => world.adminSetCharLevel(MAX_CHAR_LEVEL), 'small'),
        ]),
      ),
      button(t('admin.saveCharLevel'), () => this.say(t(this.actions.saveCharLevel(p.charLevel) ? 'admin.saved' : 'admin.noCharacter')), 'wide'),
    );

    // ---- skills: the basic attack, then every class skill (locked ones too)
    const skillIds: SkillId[] = [p.basic.id, ...CLASSES[p.classId].skills.map((s) => s.id)];
    const levelOf = (id: SkillId) => (p.basic.id === id ? p.basic.level : (p.skills.find((s) => s.id === id)?.level ?? 0));
    const setSkill = (id: SkillId, level: number) => {
      const before = levelOf(id);
      if (!world.adminSetSkill(id, level)) this.say(t('admin.slotsFull'));
      else if (before < MAX_SKILL_LEVEL && levelOf(id) >= MAX_SKILL_LEVEL) this.actions.skillMaxed(id);
    };
    const skills = h(
      'section',
      {},
      h('h3', {}, t('admin.skills'), h('span', { class: 'a-sub' }, t('admin.slotsUsed', { n: p.skills.length, max: SLOT_LEVELS.length }))),
      ...skillIds.map((id) => {
        const level = levelOf(id);
        const basic = p.basic.id === id;
        const tag = basic ? t('admin.basic') : level > 0 ? t('admin.inSlot', { n: p.skills.findIndex((s) => s.id === id) + 1 }) : t('admin.notOwned');
        return h(
          'div',
          { class: `a-row skill${level >= MAX_SKILL_LEVEL ? ' maxed' : ''}${level === 0 ? ' off' : ''}` },
          h('img', { class: 'a-icon-img', src: skillIconUrl(id), alt: '' }),
          h('span', { class: 'a-label' }, t(skillNameKey(id)), h('small', {}, tag)),
          stepper(level === 0 ? '–' : `${level}/${MAX_SKILL_LEVEL}`, () => setSkill(id, level - 1), () => setSkill(id, level + 1), [
            button('Max', () => setSkill(id, MAX_SKILL_LEVEL), 'small'),
          ]),
        );
      }),
      h(
        'div',
        { class: 'a-row buttons' },
        button(t('admin.allMax'), () => {
          for (const id of skillIds) if (levelOf(id) > 0) setSkill(id, MAX_SKILL_LEVEL);
        }),
        button(t('admin.clearSkills'), () => {
          for (const s of [...p.skills]) world.adminSetSkill(s.id, 0);
        }),
      ),
    );

    // ---- passives
    const passiveLevel = (id: PassiveId) => p.passives.find((s) => s.id === id)?.level ?? 0;
    const passives = h(
      'section',
      {},
      h('h3', {}, t('admin.passives')),
      ...PASSIVE_IDS.map((id) => {
        const level = passiveLevel(id);
        const max = PASSIVES[id].maxLevel;
        return h(
          'div',
          { class: `a-row${level === 0 ? ' off' : ''}` },
          h('span', { class: 'a-label' }, t(passiveNameKey(id))),
          stepper(level === 0 ? '–' : `${level}/${max}`, () => world.adminSetPassive(id, level - 1), () => world.adminSetPassive(id, level + 1), [
            button('Max', () => world.adminSetPassive(id, max), 'small'),
          ]),
        );
      }),
    );

    // ---- chests and items (the panel closes so the run goes on and the item flies to the hero)
    const give = (item: ItemId) => button(t(itemNameKey(item)), () => {
      world.adminGiveItem(item);
      this.close();
    });
    const items = h(
      'section',
      {},
      h('h3', {}, t('admin.items'), h('span', { class: 'a-sub' }, t('admin.potions', { n: p.potions, max: POTION.max }))),
      h(
        'div',
        { class: 'a-row buttons' },
        button(t('admin.chestWood'), () => {
          world.adminSpawnChest('wood');
          this.close();
        }),
        button(t('admin.chestGold'), () => {
          world.adminSpawnChest('gold');
          this.close();
        }),
        button(t('admin.crates'), () => {
          world.adminSpawnCrates();
          this.close();
        }),
      ),
      h('div', { class: 'a-row buttons' }, give('potion'), give('bigGem'), give('bread')),
      h('div', { class: 'a-row buttons' }, give('magnet'), give('bomb')),
    );

    // ---- battle
    const nextSwarm = world.adminNextSwarmAt();
    const speed = this.actions.speed();
    const battle = h(
      'section',
      {},
      h('h3', {}, t('admin.battle')),
      h(
        'label',
        { class: 'a-row toggle' },
        h('input', {
          type: 'checkbox',
          checked: world.godMode,
          onchange: (event: Event) => {
            world.godMode = (event.target as HTMLInputElement).checked;
            this.render();
          },
        }),
        h('span', { class: 'a-label' }, t('admin.god')),
      ),
      h(
        'div',
        { class: 'a-row buttons' },
        button(t('admin.heal'), () => world.adminHeal()),
        button(t('admin.killAll'), () => world.adminKillAll()),
      ),
      h(
        'div',
        { class: 'a-row buttons' },
        button(t('admin.nextSwarm'), () => {
          if (nextSwarm !== null) world.adminJumpTo(nextSwarm - 2);
        }, nextSwarm === null ? 'disabled' : ''),
        button(t('admin.toBoss'), () => world.adminJumpTo(world.stage.bossAt - 2), world.time >= world.stage.bossAt ? 'disabled' : ''),
      ),
      h(
        'div',
        { class: 'a-row' },
        h('span', { class: 'a-label' }, t('admin.speed')),
        h(
          'div',
          { class: 'a-seg' },
          ...SPEEDS.map((s) => button(`×${s}`, () => this.actions.setSpeed(s), s === speed ? 'on small' : 'small')),
        ),
      ),
      h('p', { class: 'a-status' }, t('admin.status', { time: clock(world.time), n: world.enemies.filter((e) => e.alive).length, hp: Math.ceil(p.hp), max: p.maxHp })),
    );

    this.body.replaceChildren(...(this.note ? [h('div', { class: 'a-note' }, this.note)] : []), mapSection, levels, skills, passives, items, battle);
    this.body.scrollTop = scroll;
  }
}

function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
