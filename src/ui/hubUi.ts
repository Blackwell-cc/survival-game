import { signOut } from '../account';
import type { Character, LootReport } from '../characters';
import { characterById, charLevel } from '../characters';
import { CLASSES } from '../data/classes';
import { GATE_X, HUB_H, HUB_GROUND, HUB_LAYOUT, HUB_SPOTS, HUB_W, TOWN, type HubSpotId } from '../data/hub';
import type { ZoneStage } from '../data/zones';
import { skillDescKey, skillNameKey, type SkillId } from '../data/skills';
import { onLangChange, t } from '../i18n';
import { skillIconUrl } from '../render/assets';
import { heroHead, heroRig, heroSheets } from '../render/heroTextures';
import { gearStats } from '../sim/bag';
import { charLevelFromExp } from '../sim/charLevel';
import { wornGearLook } from '../sim/gearLook';
import { powerScore, totalStats } from '../sim/power';
import { h, iconEl } from './dom';
import { bagPanel, lootPanel, merchantPanel, potionPanel, smithPanel, type GearCtx } from './gearPanels';
import { fmtCount, pixelIcon } from './gearUi';
import { ICON } from './icons';
import { hasTalk, talkDialog } from './talkDialog';
import { artIcon, kitArt } from './kit';
import { headSquare, heroBust, heroResolution, smoothIfHd } from './preview';
import { settingsDialog, type SettingsTab } from './settingsDialog';
import { WorldMapUi, type WorldMapFocus } from './worldMap';
import './hub.css';

/**
 * The town HUD (docs/07-ui.md "หน้าจอในเมือง"), an HTML layer over the game:
 * - top left: round portrait cut from the hero's own dressed sheet (so worn hats show), level badge, name,
 *   class, HP and EXP bars, and the power score under it;
 * - top right: coin pill and a round minimap (tap: world map);
 * - bottom centre: the class's skills, locked ones grey with their unlock level (tap: what it does);
 * - bottom right: the 2×4 menu dock; bottom left: the system message box.
 * Plus the talk prompt, NPC dialogs, the world map and the gear windows. The scene owns the rules.
 */

export interface HubUiHooks {
  interact(): void;
  /** Back to the title screens (character select, or sign-in after signing out). */
  leave(): void;
  /** Starts a run of this zone stage (the stage info panel's Enter button). */
  enterStage(stage: ZoneStage): void;
  closed(): void;
  click(): void;
  /** Worn gear may have changed (equip, take off, sell): the hero should show it. */
  gearChanged(): void;
  /**
   * Mail and gifts waiting for the player (docs/07-ui.md "ปุ่มกลมข้างจอ"). A side button shows only when its count is above
   * zero and `openInbox` exists: no fake buttons. Neither system exists yet, so the village passes neither.
   */
  inbox?(): { mail: number; gift: number };
  openInbox?(kind: InboxKind): void;
}

export type InboxKind = 'mail' | 'gift';

/** Minimap scale: world px per minimap px. */
const MINI = 14;
/** System messages kept in the box. */
const LOG_MAX = 40;

/** What each place offers. `soon` = shown but not built yet (the phase it is planned for). */
type Action = { key: string; soon?: true; run?: 'worldMap' | 'potion' | 'smith' | 'merchant' };
const ACTIONS: Record<HubSpotId, Action[]> = {
  guard: [{ key: 'hub.act.worldMap', run: 'worldMap' }],
  potion: [{ key: 'hub.act.buyPotion', run: 'potion' }],
  smith: [{ key: 'hub.act.enhance', run: 'smith' }],
  merchant: [{ key: 'hub.act.sell', run: 'merchant' }],
  market: [{ key: 'hub.act.market', soon: true }],
  quest: [],
  trainer: [{ key: 'hub.act.promote', soon: true }],
  wardrobe: [{ key: 'hub.act.wardrobe', soon: true }],
  elder: [],
  inn: [{ key: 'hub.act.rest', soon: true }],
};
const SAMPLE_QUESTS = ['hub.quest.slimes', 'hub.quest.king', 'hub.quest.gems'];

/** Codex's NPC portraits (art/prompts/23-npc-portraits.md, N14), shown in the talk box once the file exists. */
const PORTRAITS: Partial<Record<HubSpotId, string>> = {
  guard: 'portrait_npc_guard',
  potion: 'portrait_npc_apothecary',
  trainer: 'portrait_npc_trainer',
  smith: 'portrait_npc_blacksmith',
  wardrobe: 'portrait_npc_stylist',
  merchant: 'portrait_npc_merchant',
  elder: 'portrait_npc_elder',
  inn: 'portrait_npc_innkeeper',
};

function npcPortrait(id: HubSpotId): string | null {
  const file = PORTRAITS[id];
  return file && __PUBLIC_ASSETS__.includes(`${file}.png`) ? `assets/${file}.png` : null;
}

/** The menu dock, in order (2 rows of 4). Icons: Codex's N38 file, else a stand-in pixel icon or SVG. */
type DockId = 'character' | 'bag' | 'skills' | 'worldmap' | 'quests' | 'friends' | 'guild' | 'settings';
const DOCK: { id: DockId; fallback: string | { file: string }; soon?: true }[] = [
  { id: 'character', fallback: { file: 'icon_gear_helm_iron' } },
  { id: 'bag', fallback: ICON.bag },
  { id: 'skills', fallback: { file: 'icon_gear_spellbook' } },
  { id: 'worldmap', fallback: ICON.map },
  { id: 'quests', fallback: ICON.scroll, soon: true },
  { id: 'friends', fallback: ICON.friends, soon: true },
  { id: 'guild', fallback: ICON.flag, soon: true },
  { id: 'settings', fallback: ICON.gear },
];

type LogKind = 'system' | 'loot' | 'level' | 'tip';

/** A phone held upright, or any small window: the compact layout in hub.css. */
const isNarrow = () => window.innerWidth < 720;

export class HubUi {
  private readonly root: HTMLDivElement;
  private readonly hud: HTMLDivElement;
  private readonly prompt: HTMLButtonElement;
  private readonly bannerEl: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private readonly joyBase: HTMLDivElement;
  private readonly joyKnob: HTMLDivElement;
  private readonly miniMap: HTMLCanvasElement;
  private miniView: HTMLButtonElement | null = null;
  private skillTip: HTMLDivElement | null = null;
  private tipSkill: SkillId | null = null;
  private panel: HTMLElement | null = null;
  private panelKind = '';
  private bannerTimer = 0;
  private toastTimer = 0;
  private heroAt: [number, number] = [GATE_X, TOWN.bottom];
  private log: { text: string; kind: LogKind }[] = [];
  private chatOpen = !isNarrow();
  private dockOpen = false;
  private miniShown = !isNarrow();
  private unread = 0;
  private readonly stopLang: () => void;

  /** `who` is the character whose bag the village shows and changes. */
  constructor(
    private readonly hooks: HubUiHooks,
    private readonly who: { account: string; characterId: string },
  ) {
    this.miniMap = h('canvas', { class: 'hud-mini-map', width: Math.round(HUB_W / MINI), height: Math.round(HUB_H / MINI) });
    drawMinimap(this.miniMap);
    this.hud = h('div', { class: 'hud' });
    this.prompt = h('button', { class: 'hub-prompt hidden', onclick: () => this.hooks.interact() });
    this.bannerEl = h('div', { class: 'hub-banner hidden' });
    this.toastEl = h('div', { class: 'hud-toast hidden', role: 'status' });
    this.joyBase = h('div', { class: 'hub-joy hidden' });
    this.joyKnob = h('div', { class: 'hub-joy-knob hidden' });
    this.root = h('div', { id: 'hub-ui' }, this.hud, this.bannerEl, this.toastEl, this.prompt, this.joyBase, this.joyKnob);
    document.body.append(this.root);
    // A tap anywhere else closes the skill description.
    this.root.addEventListener('pointerdown', (e) => {
      if (this.skillTip && !(e.target as HTMLElement).closest('.hud-skillbar, .hud-skilltip')) this.hideSkillTip();
    });
    this.stopLang = onLangChange(() => this.render());
    this.render();
  }

  get isOpen(): boolean {
    return this.panel !== null;
  }

  destroy(): void {
    window.clearTimeout(this.bannerTimer);
    window.clearTimeout(this.toastTimer);
    this.stopLang();
    this.root.remove();
  }

  private character(): Character | null {
    return characterById(this.who.account, this.who.characterId);
  }

  // ---------------------------------------------------------------- the HUD

  /** Builds every HUD piece from the saved character (again after a language change, level or gear change). */
  render(): void {
    const c = this.character();
    if (!c) return;
    this.hideSkillTip();
    this.miniView = null;
    this.hud.replaceChildren(this.playerFrame(c), this.topRight(c), this.skillBar(c), this.dock(), this.chatBox());
    this.hud.classList.toggle('dock-open', this.dockOpen);
    this.setMinimapHero(...this.heroAt);
  }

  /** Call after the character's gear, coins or level changed. */
  refresh(): void {
    this.render();
  }

  private playerFrame(c: Character): HTMLElement {
    const level = charLevel(c);
    const exp = charLevelFromExp(c.exp);
    const stats = totalStats(c.classId, level, gearStats(c.bag, c.classId, level));
    const ringArt = kitArt('ui_hud_portrait');
    const bar = (kind: 'hp' | 'exp', icon: HTMLElement, share: number, text: string, label: string) =>
      h(
        'div',
        { class: `hud-bar ${kind}`, role: 'meter', 'aria-label': label, 'aria-valuenow': Math.round(share * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 },
        h('span', { class: 'hud-bar-ico' }, icon),
        h('span', { class: 'hud-track' }, h('i', { style: `width:${Math.round(Math.min(1, Math.max(0, share)) * 100)}%` }), h('em', {}, text)),
      );
    return h(
      'div',
      { class: 'hud-player' },
      h(
        'button',
        { class: 'hud-portrait', 'aria-label': t('hud.menu.character'), onclick: () => this.dockAction('character') },
        h('span', { class: 'hud-face' }, faceCanvas(c)),
        ringArt ? h('img', { class: 'hud-ring pixel', src: ringArt, alt: '' }) : null,
        h('span', { class: 'hud-level', title: t('menu.lv', { n: level }) }, h('small', {}, 'Lv'), String(level)),
      ),
      h(
        'div',
        { class: 'hud-plate k-dark' },
        h('div', { class: 'hud-name' }, h('b', {}, c.name), h('span', {}, t(`class.${c.classId}.name`))),
        bar('hp', artIcon('icon_hud_hp', ICON.heart, 16), 1, `${fmtCount(stats.hp)} / ${fmtCount(stats.hp)}`, t('hud.hp')),
        bar('exp', artIcon('icon_hud_exp', ICON.star, 16), exp.need ? exp.into / exp.need : 1, exp.need ? `${fmtCount(exp.into)} / ${fmtCount(exp.need)}` : t('menu.char.maxLevel'), t('hud.exp')),
      ),
      h('div', { class: 'hud-power', title: t('hud.powerNote') }, artIcon('icon_hud_power', ICON.sword, 18), h('span', {}, t('hud.power')), h('b', {}, fmtCount(powerScore(stats)))),
    );
  }

  private topRight(c: Character): HTMLElement {
    const frame = kitArt('ui_minimap_frame');
    this.miniView = h(
      'button',
      { class: `hud-mini${this.miniShown ? '' : ' folded'}`, 'aria-label': t('hud.minimap'), title: t('hud.minimap'), onclick: () => this.dockAction('worldmap') },
      h('span', { class: 'hud-mini-clip' }, this.miniMap, h('span', { class: 'hud-mini-hero' })),
      frame ? h('img', { class: 'hud-mini-frame pixel', src: frame, alt: '' }) : null,
    );
    return h(
      'div',
      { class: 'hud-top-right' },
      h('div', { class: 'hud-pill', title: t('hud.coins') }, pixelIcon('icon_coin', 20), h('b', {}, fmtCount(c.bag.coins))),
      h(
        'button',
        {
          class: 'hud-round hud-mini-toggle',
          'aria-label': t('hud.minimap'),
          'aria-pressed': String(this.miniShown),
          onclick: () => {
            this.hooks.click();
            this.miniShown = !this.miniShown;
            this.miniView?.classList.toggle('folded', !this.miniShown);
          },
        },
        artIcon('icon_menu_worldmap', ICON.map, 22),
      ),
      this.miniView,
      this.sideButtons(),
    );
  }

  /** Round mail / gift buttons under the minimap, each only while something is waiting behind it. */
  private sideButtons(): HTMLElement | null {
    const counts = this.hooks.inbox?.();
    const open = this.hooks.openInbox;
    if (!counts || !open) return null;
    const kinds = (['mail', 'gift'] as const).filter((kind) => counts[kind] > 0);
    if (kinds.length === 0) return null;
    return h(
      'div',
      { class: 'hud-side' },
      kinds.map((kind) =>
        h(
          'button',
          {
            class: `hud-round hud-side-${kind}`,
            'aria-label': `${t(`hud.side.${kind}`)} (${counts[kind]})`,
            title: t(`hud.side.${kind}`),
            onclick: () => (this.hooks.click(), open(kind)),
          },
          artIcon(`icon_menu_${kind}`, kind === 'mail' ? ICON.scroll : ICON.star, 22),
          h('span', { class: 'hud-side-count' }, counts[kind] > 99 ? '99+' : String(counts[kind])),
        ),
      ),
    );
  }

  private skillBar(c: Character): HTMLElement {
    const def = CLASSES[c.classId];
    const level = charLevel(c);
    const skills = [{ id: def.basic, unlock: 1, basic: true }, ...def.skills.map((s) => ({ ...s, basic: false }))];
    const lock = () => artIcon('icon_lock', ICON.lock, 16);
    return h(
      'div',
      { class: 'hud-skillbar k-dark', role: 'toolbar', 'aria-label': t('hud.menu.skills') },
      skills.map((s) => {
        const locked = s.unlock > level;
        const name = t(skillNameKey(s.id));
        return h(
          'button',
          {
            class: `hud-skill${locked ? ' locked' : ''}${s.basic ? ' basic' : ''}`,
            'aria-label': locked ? `${name} · ${t('menu.lv', { n: s.unlock })}` : name,
            onclick: (e: Event) => {
              this.hooks.click();
              this.toggleSkillTip(s.id, s.unlock, s.basic, locked, e.currentTarget as HTMLElement);
            },
          },
          h('img', { src: skillIconUrl(s.id), alt: '', draggable: 'false' }),
          locked ? h('span', { class: 'hud-skill-lock' }, lock(), h('small', {}, t('menu.lv', { n: s.unlock }))) : null,
        );
      }),
    );
  }

  private toggleSkillTip(id: SkillId, unlock: number, basic: boolean, locked: boolean, anchor: HTMLElement): void {
    if (this.tipSkill === id) return this.hideSkillTip();
    this.hideSkillTip();
    this.tipSkill = id;
    const tip = h(
      'div',
      { class: 'hud-skilltip k-dark', role: 'tooltip' },
      h('div', { class: 'hud-skilltip-head' }, h('img', { src: skillIconUrl(id), alt: '' }), h('b', {}, t(skillNameKey(id))), basic ? h('span', { class: 'hud-tag' }, t('menu.create.basic')) : null),
      h('p', {}, t(skillDescKey(id))),
      h('div', { class: `hud-skilltip-foot${locked ? ' locked' : ''}` }, locked ? t('hud.skill.locked', { n: unlock }) : t('hud.skill.ready')),
    );
    this.skillTip = tip;
    this.hud.append(tip);
    // Centred over the tapped slot, kept on screen.
    const a = anchor.getBoundingClientRect();
    const w = tip.offsetWidth;
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, a.left + a.width / 2 - w / 2));
    tip.style.left = `${left}px`;
    tip.style.bottom = `${window.innerHeight - a.top + 10}px`;
  }

  private hideSkillTip(): void {
    this.skillTip?.remove();
    this.skillTip = null;
    this.tipSkill = null;
  }

  private dock(): HTMLElement {
    const grid = h(
      'div',
      { class: 'hud-dock-grid' },
      DOCK.map((d) =>
        h(
          'button',
          { class: `hud-dock-btn d-${d.id}${d.soon ? ' soon' : ''}`, onclick: () => this.dockAction(d.id) },
          h('span', { class: 'hud-dock-ico' }, artIcon(`icon_menu_${d.id}`, d.fallback, 32)),
          h('span', { class: 'hud-dock-label' }, t(`hud.menu.${d.id}`)),
          d.soon ? h('span', { class: 'hud-soon' }, t('hub.soon')) : null,
        ),
      ),
    );
    const toggle = h(
      'button',
      {
        class: 'hud-round hud-dock-toggle',
        'aria-label': t('hud.menu'),
        'aria-expanded': String(this.dockOpen),
        onclick: () => {
          this.hooks.click();
          this.dockOpen = !this.dockOpen;
          this.hud.classList.toggle('dock-open', this.dockOpen);
          toggle.setAttribute('aria-expanded', String(this.dockOpen));
        },
      },
      iconEl(ICON.menu, 24),
    );
    return h('nav', { class: 'hud-dock', 'aria-label': t('hud.menu') }, toggle, grid);
  }

  private dockAction(id: DockId): void {
    this.hooks.click();
    this.dockOpen = false;
    this.hud.classList.remove('dock-open');
    const c = this.character();
    if (!c) return;
    switch (id) {
      case 'character':
        return this.show(this.characterSheet(c), 'character');
      case 'bag':
        return this.openBag();
      case 'skills':
        return this.show(this.skillsSheet(c), 'skills');
      case 'worldmap':
        return this.openWorldMap(c);
      case 'settings':
        return this.openSettings();
      default:
        this.toast(t('hud.soonMsg', { name: t(`hud.menu.${id}`) }));
        this.addLog(t('hud.soonMsg', { name: t(`hud.menu.${id}`) }), 'system');
    }
  }

  private chatBox(): HTMLElement {
    const list = h('ul', { class: 'hud-chat-list', 'aria-live': 'polite' }, this.log.map((m) => h('li', { class: `k-${m.kind}` }, h('b', {}, t(`hud.log.${m.kind}`)), m.text)));
    const box = h(
      'section',
      { class: `hud-chat k-dark${this.chatOpen ? '' : ' closed'}`, 'aria-label': t('hud.chat') },
      h(
        'button',
        {
          class: 'hud-chat-head',
          'aria-expanded': String(this.chatOpen),
          onclick: () => {
            this.hooks.click();
            this.chatOpen = !this.chatOpen;
            if (this.chatOpen) this.unread = 0;
            this.render();
          },
        },
        artIcon('icon_menu_chat', ICON.chat, 18),
        h('span', {}, t('hud.chat')),
        !this.chatOpen && this.unread > 0 ? h('i', { class: 'hud-dot' }, String(Math.min(this.unread, 9))) : null,
        h('span', { class: 'hud-chat-chev' }, iconEl(ICON.chevron, 16)),
      ),
      list,
    );
    requestAnimationFrame(() => (list.scrollTop = list.scrollHeight));
    return box;
  }

  /** Adds a line to the system message box (loot, level up, tips, "coming soon"). */
  addLog(text: string, kind: LogKind = 'system'): void {
    this.log.push({ text, kind });
    if (this.log.length > LOG_MAX) this.log.shift();
    if (!this.chatOpen) this.unread++;
    const list = this.hud.querySelector('.hud-chat');
    if (list) list.replaceWith(this.chatBox());
  }

  private toast(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.remove('hidden');
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('in');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.add('hidden'), 2200);
  }

  // ---------------------------------------------------------------- windows from the dock

  private characterSheet(c: Character): HTMLElement {
    const level = charLevel(c);
    const exp = charLevelFromExp(c.exp);
    const gear = gearStats(c.bag, c.classId, level);
    const stats = totalStats(c.classId, level, gear);
    const bust = heroBust(c.classId, c.look, wornGearLook(c.bag));
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    const rows: [string, string, number][] = [
      ['HP', fmtCount(stats.hp), gear.hp],
      ['ATK', String(stats.atk), gear.atk],
      ['DEF', String(stats.def), gear.def],
      ['SPD', String(stats.speed), gear.speed],
      ['CRIT', pct(stats.crit), gear.crit],
      ['CDR', pct(stats.cdr), gear.cdr],
    ];
    return h(
      'div',
      { class: 'hub-dialog hud-sheet', role: 'dialog', 'aria-label': t('hud.menu.character') },
      h('div', { class: 'hud-sheet-title' }, t('hud.menu.character')),
      h(
        'div',
        { class: 'hud-sheet-top' },
        h('span', { class: 'hud-sheet-bust' }, bust),
        h(
          'div',
          {},
          h('div', { class: 'hub-dialog-name' }, c.name),
          h('div', { class: 'hub-dialog-place' }, `${t(`class.${c.classId}.name`)} · ${t('menu.lv', { n: level })}`),
          h('div', { class: 'hud-sheet-exp' }, h('i', { style: `width:${exp.need ? Math.round((exp.into / exp.need) * 100) : 100}%` })),
          h('div', { class: 'hud-sheet-small' }, exp.need ? `EXP ${fmtCount(exp.into)} / ${fmtCount(exp.need)}` : t('menu.char.maxLevel')),
          h('div', { class: 'hud-sheet-power' }, artIcon('icon_hud_power', ICON.sword, 18), t('hud.power'), h('b', {}, fmtCount(powerScore(stats)))),
        ),
      ),
      h(
        'div',
        { class: 'hud-sheet-stats' },
        rows.map(([label, value, bonus]) => h('div', {}, h('span', {}, label), h('b', {}, value), bonus > 0 ? h('i', {}, '+') : null)),
      ),
      h('p', { class: 'hud-sheet-small' }, t('hud.sheetNote')),
      h(
        'div',
        { class: 'hub-dialog-actions' },
        h('button', { class: 'hub-btn primary', onclick: () => (this.hooks.click(), this.openBag()) }, iconEl(ICON.bag, 18), t('menu.char.openBag')),
        h('button', { class: 'hub-btn', onclick: () => this.close() }, t('menu.close')),
      ),
    );
  }

  private skillsSheet(c: Character): HTMLElement {
    const def = CLASSES[c.classId];
    const level = charLevel(c);
    const skills = [{ id: def.basic, unlock: 1, basic: true }, ...def.skills.map((s) => ({ ...s, basic: false }))];
    return h(
      'div',
      { class: 'hub-dialog hud-sheet', role: 'dialog', 'aria-label': t('hud.menu.skills') },
      h('div', { class: 'hud-sheet-title' }, t('hud.menu.skills')),
      h(
        'ul',
        { class: 'hud-skill-list' },
        skills.map((s) => {
          const locked = s.unlock > level;
          return h(
            'li',
            { class: locked ? 'locked' : '' },
            h('img', { src: skillIconUrl(s.id), alt: '' }),
            h(
              'div',
              {},
              h('b', {}, t(skillNameKey(s.id)), s.basic ? h('span', { class: 'hud-tag' }, t('menu.create.basic')) : null),
              h('p', {}, t(skillDescKey(s.id))),
            ),
            h('span', { class: 'hub-tag' }, locked ? t('hub.trainer.at', { n: s.unlock }) : t('hub.trainer.learned')),
          );
        }),
      ),
      h('div', { class: 'hub-dialog-actions' }, h('button', { class: 'hub-btn', onclick: () => this.close() }, t('menu.close'))),
    );
  }

  /** The settings window (Sound / Graphics / Game / Account). */
  openSettings(tab?: SettingsTab): void {
    const dim = settingsDialog({
      account: this.who.account,
      tab,
      click: () => this.hooks.click(),
      close: () => this.close(),
      // A language change has already rebuilt the HUD (onLangChange); open the window again on the same tab.
      reopen: (again) => this.openSettings(again),
      signOut: () => {
        signOut();
        this.hooks.leave();
      },
      changeCharacter: () => this.hooks.leave(),
    });
    this.show(dim, 'settings', false);
  }

  // ---------------------------------------------------------------- prompt, banner, minimap, joystick

  setPrompt(text: string | null): void {
    if (!text) {
      this.prompt.classList.add('hidden');
      return;
    }
    this.prompt.replaceChildren(h('span', { class: 'hub-key' }, 'E'), text);
    this.prompt.classList.remove('hidden');
  }

  banner(title: string, sub?: string): void {
    this.bannerEl.replaceChildren(h('div', { class: 'hub-banner-title' }, title));
    if (sub) this.bannerEl.append(h('div', { class: 'hub-banner-sub' }, sub));
    this.bannerEl.classList.remove('hidden', 'out');
    // restart the entrance animation
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('in');
    window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => this.bannerEl.classList.add('out'), 3200);
  }

  /** Keeps the hero in the middle of the round minimap. */
  setMinimapHero(x: number, y: number): void {
    this.heroAt = [x, y];
    if (!this.miniView) return;
    const clip = this.miniView.firstElementChild as HTMLElement | null;
    const size = clip?.clientWidth ?? 0;
    if (!size) return;
    this.miniMap.style.transform = `translate(${(size / 2 - x / MINI).toFixed(1)}px, ${(size / 2 - y / MINI).toFixed(1)}px)`;
  }

  drawJoystick(active: boolean, ox: number, oy: number, x: number, y: number, radius: number): void {
    this.joyBase.classList.toggle('hidden', !active);
    this.joyKnob.classList.toggle('hidden', !active);
    if (!active) return;
    this.joyBase.style.cssText = `left:${ox - radius}px;top:${oy - radius}px;width:${radius * 2}px;height:${radius * 2}px`;
    const dx = x - ox;
    const dy = y - oy;
    const d = Math.hypot(dx, dy);
    const k = d > radius ? radius / d : 1;
    this.joyKnob.style.cssText = `left:${ox + dx * k - 22}px;top:${oy + dy * k - 22}px`;
  }

  // ---------------------------------------------------------------- NPC dialogs and gear windows

  /** Opens the dialog of a shopkeeper, board or townsperson. */
  openSpot(id: HubSpotId, character: Character): void {
    const actions = ACTIONS[id].map((action) => {
      if (action.soon) {
        return h('button', { class: 'hub-btn', disabled: true }, t(action.key), h('span', { class: 'hub-soon' }, t('hub.soon')));
      }
      return h(
        'button',
        {
          class: 'hub-btn primary',
          onclick: () => {
            this.hooks.click();
            if (action.run === 'worldMap') this.openWorldMap(character);
            else if (action.run === 'potion') this.show(potionPanel(this.gearCtx()), 'shop');
            else if (action.run === 'smith') this.show(smithPanel(this.gearCtx()), 'shop');
            else if (action.run === 'merchant') this.show(merchantPanel(this.gearCtx()), 'shop');
          },
        },
        t(action.key),
      );
    });
    const portrait = npcPortrait(id);
    // People talk (greeting → topics → what you learned → End talk); the quest and market boards are plain notices.
    if (hasTalk(id)) {
      this.show(
        talkDialog({
          npc: id,
          characterId: character.id,
          heroName: character.name,
          portrait,
          actions,
          extra: (kind) => (kind === 'skills' ? this.trainerSkills(character) : null),
          click: () => this.hooks.click(),
          close: () => this.close(),
          learned: (note) => this.addLog(note, 'tip'),
        }),
      );
      return;
    }
    const body: (HTMLElement | null)[] = [];
    if (id === 'quest') {
      body.push(
        h(
          'ul',
          { class: 'hub-list' },
          SAMPLE_QUESTS.map((key) => h('li', {}, h('span', {}, t(key)), h('span', { class: 'hub-soon' }, t('hub.soon')))),
        ),
      );
    }
    this.show(
      h(
        'div',
        { class: portrait ? 'hub-dialog has-portrait' : 'hub-dialog', role: 'dialog' },
        portrait ? h('img', { class: 'hub-dialog-portrait', src: portrait, alt: '' }) : null,
        h('div', { class: 'hub-dialog-head' }, h('span', { class: 'hub-dialog-name' }, t(`hub.npc.${id}.role`)), h('span', { class: 'hub-dialog-place' }, t(`hub.npc.${id}.place`))),
        h('p', { class: 'hub-dialog-text' }, t(`hub.npc.${id}.line`)),
        ...body,
        h('div', { class: 'hub-dialog-actions' }, ...actions, h('button', { class: 'hub-btn', onclick: () => this.close() }, t('hub.ui.bye'))),
      ),
    );
  }

  /** The trainer's list: every skill of the hero's class, learned or the level it unlocks at. */
  private trainerSkills(character: Character): HTMLElement {
    const level = charLevel(character);
    return h(
      'ul',
      { class: 'hub-list' },
      CLASSES[character.classId].skills.map((s) =>
        h(
          'li',
          { class: s.unlock <= level ? 'done' : 'locked' },
          h('span', {}, t(skillNameKey(s.id))),
          h('span', { class: 'hub-tag' }, s.unlock <= level ? t('hub.trainer.learned') : t('hub.trainer.at', { n: s.unlock })),
        ),
      ),
    );
  }

  /**
   * The adventure map: world → zone → stage info (src/ui/worldMap.ts). `focus` opens a zone straight away, for coming
   * back from a run with the next stage glowing.
   */
  openWorldMap(character: Character, focus?: WorldMapFocus): void {
    const map = new WorldMapUi({
      account: this.who.account,
      characterId: character.id,
      charLevel: charLevel(character),
      onEnter: (stage) => this.hooks.enterStage(stage),
      onClose: () => this.close(),
      onClick: () => this.hooks.click(),
    });
    this.show(map.element);
    map.open(focus);
  }

  /** The bag: worn gear, stats and everything carried. */
  openBag(): void {
    this.show(bagPanel(this.gearCtx()), 'bag');
  }

  /** Opens the bag, or closes it when it is already the open panel (the I key and the bag button). */
  toggleBag(): void {
    if (this.panelKind === 'bag') this.close();
    else if (!this.panel) this.openBag();
  }

  /** What the last run paid out; also noted in the message box. */
  openLoot(loot: LootReport): void {
    const mats = Object.values(loot.mats).reduce((sum, n) => sum + (n ?? 0), 0);
    this.addLog(t('hud.log.lootLine', { coins: fmtCount(loot.coins + loot.soldCoins), items: loot.items.length, mats }), 'loot');
    this.show(lootPanel(this.gearCtx(), loot, { openBag: () => this.openBag() }), 'loot');
  }

  close(): void {
    if (!this.panel) return;
    this.panel.remove();
    this.panel = null;
    this.panelKind = '';
    this.root.classList.remove('has-window');
    this.hooks.closed();
  }

  private gearCtx(): GearCtx {
    return {
      account: this.who.account,
      characterId: this.who.characterId,
      close: () => this.close(),
      changed: () => {
        this.render();
        this.hooks.gearChanged();
      },
    };
  }

  /** Shows a window over the town; `wrap` puts it in the dimmed overlay (the settings window brings its own). */
  private show(content: HTMLElement, kind = 'dialog', wrap = true): void {
    this.panel?.remove();
    this.hideSkillTip();
    this.panelKind = kind;
    this.prompt.classList.add('hidden');
    const panel = wrap ? h('div', { class: 'hub-overlay', onclick: (e: Event) => e.target === panel && this.close() }, content) : content;
    this.panel = panel;
    this.root.append(panel);
    // Floating tools (the testing-only admin button) step aside while a window is up.
    this.root.classList.add('has-window');
  }
}

/**
 * The hero's head cut from the dressed idle sheet (the same cache the scene draws): a 30×30 game-pixel square on the
 * 64 px sheets, the measured head with its hat on HERO5. The canvas keeps every sheet pixel; CSS sets the shown size.
 */
function faceCanvas(c: Character): HTMLCanvasElement {
  const sheet = heroSheets(c.classId, c.look, wornGearLook(c.bag)).idle;
  if (heroHead(c.classId)) {
    const { x, y, size } = headSquare(c.classId, 0.92);
    const canvas = h('canvas', { class: 'pixel', width: size, height: size });
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sheet, x, y, size, size, 0, 0, size, size);
    }
    return smoothIfHd(canvas, c.classId);
  }
  const r = heroResolution(c.classId);
  const size = 30 * r;
  const canvas = h('canvas', { class: 'pixel', width: size, height: size });
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  const rig = heroRig(c.classId);
  const sx = Math.round(rig.brim[0] - size / 2);
  const sy = Math.max(0, rig.neckY + 5 * r - size);
  ctx.drawImage(sheet, sx, sy, size, size, 0, 0, size, size);
  return canvas;
}

/** The village from above, small: forest, town, roads, walls, buildings and places to visit. */
function drawMinimap(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const s = 1 / MINI;
  ctx.fillStyle = '#2f5a2a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#5c9a48';
  ctx.fillRect(TOWN.left * s, TOWN.top * s, (TOWN.right - TOWN.left) * s, (TOWN.bottom - TOWN.top) * s);
  for (const shape of HUB_GROUND) {
    ctx.fillStyle = shape.mat === 'cobble' ? '#d8cfbf' : '#b89464';
    ctx.strokeStyle = ctx.fillStyle;
    if ('line' in shape) {
      ctx.lineWidth = Math.max(2, shape.width * s);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      shape.line.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x * s, y * s) : ctx.lineTo(x * s, y * s)));
      ctx.stroke();
    } else if ('circle' in shape) {
      ctx.beginPath();
      ctx.arc(shape.circle[0] * s, shape.circle[1] * s, shape.r * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(shape.rect[0] * s, shape.rect[1] * s, shape.rect[2] * s, shape.rect[3] * s);
    }
  }
  ctx.strokeStyle = '#6b4426';
  ctx.lineWidth = 2;
  ctx.strokeRect(TOWN.left * s, TOWN.top * s, (TOWN.right - TOWN.left) * s, (TOWN.bottom - TOWN.top) * s);
  // gate gaps
  ctx.fillStyle = '#d8cfbf';
  for (const y of [TOWN.top, TOWN.bottom]) ctx.fillRect((GATE_X - 50) * s, y * s - 2, 100 * s, 4);
  const BUILDINGS: Record<string, string> = { house: '#b8543c', houseBlue: '#3f66a6', inn: '#3f7d44', potionShop: '#7d4aa6', smithy: '#4e5062', guildHall: '#3f66a6', wardrobeTent: '#e07aa8', stallRed: '#c23a3a', stallBlue: '#3f78c8', stallGreen: '#4a9a4a', fountain: '#4aa0d8' };
  for (const piece of HUB_LAYOUT) {
    const color = BUILDINGS[piece.kind];
    if (!color) continue;
    const w = piece.kind === 'guildHall' ? 240 : piece.kind.startsWith('stall') ? 100 : piece.kind === 'fountain' ? 170 : 140;
    ctx.fillStyle = color;
    ctx.fillRect((piece.x - w / 2) * s, (piece.y - 80) * s, w * s, 80 * s);
  }
  for (const spot of HUB_SPOTS) {
    ctx.fillStyle = spot.id === 'guard' ? '#ffd166' : '#fff6dc';
    ctx.beginPath();
    ctx.arc(spot.x * s, spot.y * s, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // the adventure gate
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(GATE_X * s, TOWN.top * s - 8);
  ctx.lineTo(GATE_X * s - 6, TOWN.top * s + 1);
  ctx.lineTo(GATE_X * s + 6, TOWN.top * s + 1);
  ctx.fill();
}
