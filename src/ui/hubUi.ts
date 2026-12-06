import { signOut } from '../account';
import type { Character, LootReport } from '../characters';
import { characterById, charLevel } from '../characters';
import { CLASSES } from '../data/classes';
import type { HubSpotId } from '../data/hub';
import { POTION } from '../data/items';
import { TOWN_EXIT, TOWN_REF_H, TOWN_REF_W, TOWN_SPOTS } from '../data/town';
import type { ZoneStage } from '../data/zones';
import { skillDescKey, skillNameKey, type SkillId } from '../data/skills';
import { onLangChange, t } from '../i18n';
import type { HubNetStatus } from '../net/hubNet';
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
import { questPanel, questsReady } from './questPanel';
import { artIcon } from './kit';
import { headSquare, heroBust, heroResolution, smoothIfHd } from './preview';
import { settingsDialog, type SettingsTab } from './settingsDialog';
import { WorldMapUi, type WorldMapFocus } from './worldMap';
import './hub.css';
import './townHud.css';

/**
 * The town HUD (docs/07-ui.md "หน้าจอในเมือง", town reference v4 chosen by the owner 2026-12-06), an HTML layer over the
 * game. Every frame is the reference's own chrome (public/assets/town/ui_*.png from tools/town-v4.mjs); what shows in
 * the chrome's cut-outs is live:
 * - top left: the hero's own face, level, name and class, HP and EXP; coins under it;
 * - top right: notifications / mail / friends (not built yet: they say so), the menu (settings), the town's name, the
 *   online state in the channel slot, and the minimap of the real town (tap: world map);
 * - bottom: the message box (General shows system messages; Guild and Party chat are not built yet), the class's eight
 *   skills with their unlock levels and the carried potions (Q), and the seven-button menu.
 * The sample values baked into the reference (level 50, Asterion, CH.1, other players' chat) are never shown.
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
}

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
  guild: [{ key: 'hub.act.guild', soon: true }],
};

// ---------------------------------------------------------------- HUD layout (reference pixels)

/** [x1, y1, x2, y2] in reference pixels: on the 1536×1024 reference screen, or inside a piece. */
type Rect = readonly [number, number, number, number];
type PanelId = 'player' | 'coins' | 'utils' | 'townName' | 'channel' | 'mini' | 'chat' | 'skills' | 'menu';
interface Place {
  rect: Rect;
  /** Which screen edge the piece keeps its reference distance to. */
  ax: 'left' | 'right' | 'center';
  ay: 'top' | 'bottom';
}

/** Where each piece sits on the reference screen (docs/art-previews/town-reference-v4.json runtimeUiLayers). */
const WIDE: Record<PanelId, Place> = {
  player: { rect: [0, 0, 279, 92], ax: 'left', ay: 'top' },
  coins: { rect: [94, 94, 236, 118], ax: 'left', ay: 'top' },
  utils: { rect: [1181, 3, 1362, 51], ax: 'right', ay: 'top' },
  townName: { rect: [1372, 4, 1535, 45], ax: 'right', ay: 'top' },
  channel: { rect: [1467, 31, 1536, 62], ax: 'right', ay: 'top' },
  mini: { rect: [1365, 52, 1536, 227], ax: 'right', ay: 'top' },
  chat: { rect: [6, 860, 375, 1018], ax: 'left', ay: 'bottom' },
  skills: { rect: [515, 933, 1045, 1018], ax: 'center', ay: 'bottom' },
  menu: { rect: [1133, 937, 1536, 1020], ax: 'right', ay: 'bottom' },
};
/**
 * Phones held upright (narrower than NARROW_AT): the same pieces on a 560-wide frame. The town name steps aside, the
 * skill dock stands on the menu dock, and the message box folds to its tabs (tap General to open it).
 */
const NARROW_W = 560;
const NARROW_AT = 760;
const NARROW: Record<PanelId, Place | null> = {
  player: { rect: [0, 0, 279, 92], ax: 'left', ay: 'top' },
  coins: { rect: [94, 94, 236, 118], ax: 'left', ay: 'top' },
  utils: { rect: [379, 3, 560, 51], ax: 'right', ay: 'top' },
  townName: null,
  channel: { rect: [491, 54, 560, 85], ax: 'right', ay: 'top' },
  mini: { rect: [389, 86, 560, 261], ax: 'right', ay: 'top' },
  chat: { rect: [6, 686, 375, 844], ax: 'left', ay: 'bottom' },
  skills: { rect: [15, 848, 545, 933], ax: 'center', ay: 'bottom' },
  menu: { rect: [78, 937, 481, 1020], ax: 'right', ay: 'bottom' },
};
/** The folded message box shows only its tab row. */
const CHAT_TABS_H = 38;

/** Minimap: reference pixels to minimap pixels, and the round window's centre and radius in the minimap piece. */
const MINI_K = 0.14;
const MINI_C: readonly [number, number] = [85.5, 88.5];
const MINI_R = 73;

type MenuId = 'character' | 'bag' | 'skills' | 'quests' | 'guild' | 'friends' | 'settings';
/** The menu dock's seven buttons, in the reference's order; `soon` ones are not built yet and say so. */
const MENU: { id: MenuId; soon?: true }[] = [{ id: 'character' }, { id: 'bag' }, { id: 'skills' }, { id: 'quests' }, { id: 'guild', soon: true }, { id: 'friends', soon: true }, { id: 'settings' }];
type UtilId = 'notification' | 'mail' | 'social' | 'menu';
const UTILS: { id: UtilId; rect: Rect; soon?: true }[] = [
  { id: 'notification', rect: [0, 1, 46, 48], soon: true },
  { id: 'mail', rect: [46, 1, 92, 48], soon: true },
  { id: 'social', rect: [92, 1, 137, 48], soon: true },
  { id: 'menu', rect: [136, 0, 181, 48] },
];
type ChatTab = 'general' | 'guild' | 'party';
/** The chat tabs: the button, and the patch that covers the reference's baked Thai word with ours. */
const CHAT_TABS: { id: ChatTab; rect: Rect; label: Rect; soon?: true }[] = [
  { id: 'general', rect: [8, 2, 98, 36], label: [20, 9, 88, 30] },
  { id: 'guild', rect: [98, 2, 180, 34], label: [106, 8, 174, 29], soon: true },
  { id: 'party', rect: [180, 2, 265, 34], label: [188, 8, 258, 29], soon: true },
];

type LogKind = 'system' | 'loot' | 'level' | 'tip';

const box = ([x1, y1, x2, y2]: Rect) => `left:${x1}px;top:${y1}px;width:${x2 - x1}px;height:${y2 - y1}px`;
const chrome = (file: string, rect: Rect, className = 'v4-chrome') => h('img', { class: className, src: `assets/town/${file}.png`, alt: '', draggable: 'false', style: box(rect) });

/** Labels on fixed chrome patches: a long name (English "Character", "Dawnbreak Village") shrinks to fit, never cut off. */
const FIT_LABELS = '.v4-menu-label, .v4-town-name, .v4-tab-label, .v4-channel-text';
function fitText(el: HTMLElement): void {
  el.style.fontSize = '';
  if (!el.clientWidth) return;
  const style = getComputedStyle(el);
  const room = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const range = document.createRange();
  range.selectNodeContents(el);
  // The text's own width (a centred grid cell hides overflow on the left from scrollWidth).
  const width = range.getBoundingClientRect().width / (el.getBoundingClientRect().width / el.offsetWidth || 1);
  if (width > room) el.style.fontSize = `${Math.max(8, Math.floor(parseFloat(style.fontSize) * (room / width) * 10) / 10)}px`;
}

export class HubUi {
  private readonly root: HTMLDivElement;
  private readonly hud: HTMLDivElement;
  /** Runs once when the open window closes (the zone map after the loot window). */
  private afterClose: (() => void) | null = null;
  private readonly prompt: HTMLButtonElement;
  private readonly bannerEl: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private readonly joyBase: HTMLDivElement;
  private readonly joyKnob: HTMLDivElement;
  private readonly miniMap: HTMLCanvasElement;
  private skillTip: HTMLDivElement | null = null;
  private tipSkill: SkillId | null = null;
  private panel: HTMLElement | null = null;
  private panelKind = '';
  private bannerTimer = 0;
  private toastTimer = 0;
  private heroAt: [number, number] = [TOWN_REF_W / 2, TOWN_REF_H / 2];
  private log: { text: string; kind: LogKind }[] = [];
  private narrow = false;
  private chatOpen = true;
  private unread = 0;
  private channel: { status: HubNetStatus; count: number } = { status: 'connecting', count: 0 };
  private readonly stopLang: () => void;

  /** `who` is the character whose bag the town shows and changes. */
  constructor(
    private readonly hooks: HubUiHooks,
    private readonly who: { account: string; characterId: string },
  ) {
    this.miniMap = h('canvas', { class: 'v4-mini-map', width: Math.round(TOWN_REF_W * MINI_K * 2), height: Math.round(TOWN_REF_H * MINI_K * 2) });
    drawMinimap(this.miniMap);
    this.hud = h('div', { class: 'hud v4-hud' });
    this.prompt = h('button', { class: 'hub-prompt hidden', onclick: () => this.hooks.interact() });
    this.bannerEl = h('div', { class: 'hub-banner hidden' });
    this.toastEl = h('div', { class: 'hud-toast hidden', role: 'status' });
    this.joyBase = h('div', { class: 'hub-joy hidden' });
    this.joyKnob = h('div', { class: 'hub-joy-knob hidden' });
    this.root = h('div', { id: 'hub-ui' }, this.hud, this.bannerEl, this.toastEl, this.prompt, this.joyBase, this.joyKnob);
    document.body.append(this.root);
    // A tap anywhere else closes the skill description.
    this.root.addEventListener('pointerdown', (e) => {
      if (this.skillTip && !(e.target as HTMLElement).closest('.v4-skills, .hud-skilltip')) this.hideSkillTip();
    });
    this.narrow = window.innerWidth < NARROW_AT;
    this.chatOpen = !this.narrow;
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
    this.hud.replaceChildren(this.playerPanel(c), this.coinsPanel(c), this.utilsPanel(), this.townNamePanel(), this.channelPanel(), this.miniPanel(), this.chatPanel(), this.skillsPanel(c), this.menuPanel());
    this.layout();
    this.setMinimapHero(...this.heroAt);
    this.setChannel(this.channel.status, this.channel.count);
    for (const el of this.hud.querySelectorAll<HTMLElement>(FIT_LABELS)) fitText(el);
    // The game font (Prompt) may arrive after the first draw, at another width: fit again once it has.
    document.fonts?.ready.then(() => this.hud.querySelectorAll<HTMLElement>(FIT_LABELS).forEach(fitText));
  }

  /** Call after the character's gear, coins or level changed. */
  refresh(): void {
    this.render();
  }

  /**
   * Places every piece for the window size: the reference layout scaled evenly (1 at 1536×1024, between 0.5 and 1.6),
   * each piece keeping its distance to its own screen edge; on narrow phones the stacked layout. Call on resize.
   */
  layout(): void {
    const w = window.innerWidth;
    const hgt = window.innerHeight;
    // The stacked layout is for phones held upright; a phone on its side keeps the wide layout, scaled down to fit.
    const narrow = w < NARROW_AT && hgt > w;
    if (narrow !== this.narrow) {
      this.narrow = narrow;
      this.chatOpen = !narrow;
      this.render();
      return;
    }
    const s = narrow ? clamp(w / NARROW_W, 0.5, 1.2) : clamp(Math.min(w / TOWN_REF_W, hgt / TOWN_REF_H), 0.4, 1.6);
    const frameW = narrow ? NARROW_W : TOWN_REF_W;
    const places = narrow ? NARROW : WIDE;
    this.hud.classList.toggle('narrow', narrow);
    let chatTop = hgt;
    for (const el of this.hud.querySelectorAll<HTMLElement>('[data-panel]')) {
      const id = el.dataset.panel as PanelId;
      const place = places[id];
      el.classList.toggle('hidden', !place);
      if (!place) continue;
      const [x1, y1, , y2] = place.rect;
      // The folded message box keeps its bottom edge where the open box has it.
      const top = id === 'chat' && !this.chatOpen ? y2 - CHAT_TABS_H : y1;
      const left = place.ax === 'left' ? x1 * s : place.ax === 'right' ? w - (frameW - x1) * s : w / 2 + (x1 - frameW / 2) * s;
      const y = place.ay === 'top' ? top * s : hgt - (TOWN_REF_H - top) * s;
      el.style.transform = `translate(${left.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
      if (id === 'chat') chatTop = y;
    }
    // The talk prompt stands just above the skill dock (on phones, above the message box).
    const skillsTop = hgt - (TOWN_REF_H - (places.skills?.rect[1] ?? 933)) * s;
    const above = narrow ? Math.min(chatTop, skillsTop) : skillsTop;
    this.root.style.setProperty('--v4-prompt-bottom', `${Math.round(hgt - above + 10)}px`);
  }

  /** A HUD piece: its own reference-sized box, placed and scaled by layout(). */
  private piece(id: PanelId, size: Rect, extraClass: string, ...children: (HTMLElement | null)[]): HTMLDivElement {
    const [x1, y1, x2, y2] = size;
    return h('div', { class: `v4-panel v4-${id} ${extraClass}`.trim(), 'data-panel': id, style: `width:${x2 - x1}px;height:${y2 - y1}px` }, ...children);
  }

  private playerPanel(c: Character): HTMLElement {
    const level = charLevel(c);
    const exp = charLevelFromExp(c.exp);
    const stats = totalStats(c.classId, level, gearStats(c.bag, c.classId, level));
    const bar = (kind: 'hp' | 'exp', rect: Rect, share: number, text: string, label: string) =>
      h(
        'div',
        { class: `v4-bar ${kind}`, style: box(rect), role: 'meter', 'aria-label': label, 'aria-valuenow': Math.round(share * 100), 'aria-valuemin': 0, 'aria-valuemax': 100, title: `${label} ${text}` },
        h('i', { style: `width:${Math.round(clamp(share, 0, 1) * 100)}%` }),
        h('em', {}, text),
      );
    return this.piece(
      'player',
      WIDE.player.rect,
      '',
      // Live content first, the frame over it (its cut-outs show the content), the portrait ring on top.
      h('span', { class: 'v4-back', style: box([90, 13, 264, 37]) }),
      h('div', { class: 'v4-name', style: box([96, 15, 259, 35]) }, h('b', {}, t('hud.levelShort', { n: level })), h('span', {}, c.name), h('small', {}, t(`class.${c.classId}.name`))),
      bar('hp', [119, 39, 262, 57], 1, `${fmtCount(stats.hp)} / ${fmtCount(stats.hp)}`, t('hud.hp')),
      bar('exp', [119, 60, 262, 78], exp.need ? exp.into / exp.need : 1, exp.need ? `${fmtCount(exp.into)} / ${fmtCount(exp.need)}` : t('menu.char.maxLevel'), t('hud.exp')),
      h('button', { class: 'v4-face', style: box([7, 7, 86, 86]), 'aria-label': t('hud.menu.character'), title: t('hud.menu.character'), onclick: () => this.menuAction('character') }, faceCanvas(c)),
      chrome('ui_player-hud', [0, 0, 279, 92]),
      chrome('ui_portrait_ring', [-1, -1, 94, 94]),
    );
  }

  private coinsPanel(c: Character): HTMLElement {
    const stats = totalStats(c.classId, charLevel(c), gearStats(c.bag, c.classId, charLevel(c)));
    return this.piece(
      'coins',
      WIDE.coins.rect,
      '',
      h('div', { class: 'v4-pill', title: t('hud.coins') }, pixelIcon('icon_coin', 16), h('b', {}, fmtCount(c.bag.coins))),
      h('div', { class: 'v4-pill power', title: t('hud.powerNote') }, artIcon('icon_hud_power', ICON.sword, 14), h('b', {}, fmtCount(powerScore(stats)))),
    );
  }

  private utilsPanel(): HTMLElement {
    return this.piece(
      'utils',
      WIDE.utils.rect,
      '',
      ...UTILS.map((u) =>
        h(
          'button',
          {
            class: `v4-util${u.soon ? ' soon' : ''}`,
            style: box(u.rect),
            'aria-label': t(`hud.util.${u.id}`),
            'aria-disabled': u.soon ? 'true' : null,
            title: u.soon ? t('hud.soonMsg', { name: t(`hud.util.${u.id}`) }) : t(`hud.util.${u.id}`),
            onclick: () => {
              this.hooks.click();
              if (u.soon) this.soon(t(`hud.util.${u.id}`));
              else this.openSettings();
            },
          },
          h('img', { src: `assets/town/ui_top-${u.id}.png`, alt: '', draggable: 'false' }),
        ),
      ),
    );
  }

  private townNamePanel(): HTMLElement {
    return this.piece('townName', WIDE.townName.rect, '', h('span', { class: 'v4-back', style: box([6, 3, 158, 39]) }), h('div', { class: 'v4-town-name', style: box([12, 5, 152, 37]) }, t('hub.banner.town')), chrome('ui_town-name', [0, 0, 163, 41]));
  }

  private channelPanel(): HTMLElement {
    return this.piece(
      'channel',
      WIDE.channel.rect,
      '',
      h('span', { class: 'v4-back', style: box([6, 3, 56, 28]) }),
      h('button', { class: 'v4-channel-btn', style: box([2, 2, 67, 29]), onclick: () => (this.hooks.click(), this.toast(this.channelTip())) }, h('span', { class: 'v4-channel-text', style: box([9, 3, 50, 26]) })),
      chrome('ui_channel', [0, 0, 69, 31]),
    );
  }

  /** The online state in the channel slot (src/net/hubOnline.ts); there are no channels yet, so it shows who is here. */
  setChannel(status: HubNetStatus, count: number): void {
    this.channel = { status, count };
    const el = this.hud.querySelector<HTMLElement>('.v4-channel');
    const text = el?.querySelector<HTMLElement>('.v4-channel-text');
    if (!el || !text) return;
    el.dataset.status = status;
    text.textContent = status === 'online' ? String(count) : status === 'connecting' ? '…' : t('hud.channel.solo');
    el.title = this.channelTip();
    fitText(text);
  }

  private channelTip(): string {
    const { status, count } = this.channel;
    if (status === 'online') return `${t('hub.online.count', { n: count })} · ${t('hub.online.tip')}`;
    if (status === 'connecting') return t('hub.online.connecting');
    if (status === 'outdated') return t('hub.online.outdated');
    return t('hud.channel.soloTip');
  }

  private miniPanel(): HTMLElement {
    const [cx, cy] = MINI_C;
    return this.piece(
      'mini',
      WIDE.mini.rect,
      '',
      h(
        'button',
        { class: 'v4-mini-btn', style: box([cx - MINI_R, cy - MINI_R, cx + MINI_R, cy + MINI_R]), 'aria-label': t('hud.minimap'), title: t('hud.minimap'), onclick: () => this.menuAction('worldmap') },
        this.miniMap,
        h('span', { class: 'v4-mini-hero' }),
      ),
      chrome('ui_minimap_ring', [0, 0, 171, 175]),
    );
  }

  private chatPanel(): HTMLElement {
    const list = h('ul', { class: 'v4-chat-list', 'aria-live': 'polite' }, this.log.map((m) => h('li', { class: `k-${m.kind}` }, h('b', {}, `[${t(`hud.log.${m.kind}`)}]`), ' ', m.text)));
    const tabs = CHAT_TABS.map((tab) => {
      const [lx1, ly1, lx2, ly2] = tab.label;
      const [bx, by] = tab.rect;
      const active = tab.id === 'general';
      return h(
        'button',
        {
          class: `v4-tab${active ? ' active' : ''}${tab.soon ? ' soon' : ''}`,
          style: box(tab.rect),
          'aria-disabled': tab.soon ? 'true' : null,
          'aria-expanded': active ? String(this.chatOpen) : null,
          title: tab.soon ? t('hud.chat.soonTab', { name: t(`hud.chat.${tab.id}`) }) : t('hud.chat.generalTip'),
          onclick: () => {
            this.hooks.click();
            if (tab.soon) return this.soon(t(`hud.chat.${tab.id}`));
            // General opens and folds the box (folding matters on phones).
            this.chatOpen = !this.chatOpen;
            if (this.chatOpen) this.unread = 0;
            this.render();
          },
        },
        h('span', { class: 'v4-tab-label', style: box([lx1 - bx, ly1 - by, lx2 - bx, ly2 - by]) }, t(`hud.chat.${tab.id}`)),
        active && !this.chatOpen && this.unread > 0 ? h('i', { class: 'v4-dot' }, String(Math.min(this.unread, 9))) : null,
      );
    });
    const panel = this.piece(
      'chat',
      WIDE.chat.rect,
      this.chatOpen ? '' : 'folded',
      h('div', { class: 'v4-back v4-chat-back', style: box([12, 38, 360, 119]) }, list),
      h('span', { class: 'v4-back', style: box([40, 119, 350, 147]) }),
      h('input', { class: 'v4-chat-input', style: box([46, 122, 346, 144]), disabled: true, placeholder: t('hud.chat.placeholder'), 'aria-label': t('hud.chat.placeholder') }),
      chrome('ui_chat-full', [0, 0, 369, 158]),
      ...tabs,
    );
    if (this.chatOpen) requestAnimationFrame(() => (list.scrollTop = list.scrollHeight));
    return panel;
  }

  /** Adds a line to the message box (loot, level up, tips, "coming soon"). */
  addLog(text: string, kind: LogKind = 'system'): void {
    this.log.push({ text, kind });
    if (this.log.length > LOG_MAX) this.log.shift();
    if (!this.chatOpen) this.unread++;
    const old = this.hud.querySelector('.v4-chat');
    if (!old) return;
    old.replaceWith(this.chatPanel());
    this.layout();
  }

  private skillsPanel(c: Character): HTMLElement {
    const level = charLevel(c);
    const slots = CLASSES[c.classId].skills.slice(0, 8);
    const potions = c.bag.potions;
    return this.piece(
      'skills',
      WIDE.skills.rect,
      '',
      h('span', { class: 'v4-back', style: box([26, 56, 428, 78]) }),
      chrome('ui_skill-dock', [0, 0, 530, 85]),
      // The carried potions, at the lower right of the Q box (tools/town-v4.mjs mended the box where the sample count was).
      h('em', { class: 'v4-potion-count', style: box([484, 56, 509, 73]) }, `x${potions}`),
      ...slots.map((s, i) => {
        const locked = s.unlock > level;
        const name = t(skillNameKey(s.id));
        const x = 19 + 52 * i;
        return h(
          'button',
          {
            class: `v4-slot${locked ? ' locked' : ''}`,
            style: box([x, 16, x + 42, 77]),
            'aria-label': locked ? `${name} · ${t('hud.skill.locked', { n: s.unlock })}` : name,
            onclick: (e: Event) => {
              this.hooks.click();
              this.toggleSkillTip(s.id, s.unlock, false, locked, e.currentTarget as HTMLElement);
            },
          },
          h('span', { class: 'v4-slot-frame' }, h('img', { src: skillIconUrl(s.id), alt: '', draggable: 'false' }), locked ? h('span', { class: 'v4-slot-lock' }, iconEl(ICON.lock, 14), h('small', {}, t('hud.levelShort', { n: s.unlock }))) : null),
          h('span', { class: 'v4-slot-key' }, String(i + 1)),
        );
      }),
      h('button', {
        class: 'v4-potion',
        style: box([447, 4, 528, 80]),
        'aria-label': t('hud.potionTip', { n: potions, max: POTION.max }),
        title: t('hud.potionTip', { n: potions, max: POTION.max }),
        onclick: () => (this.hooks.click(), this.toast(t('hud.potionTip', { n: potions, max: POTION.max }))),
      }),
    );
  }

  private menuPanel(): HTMLElement {
    // A gold count on the Quests button while rewards wait on the board.
    const c = this.character();
    const ready = c ? questsReady(this.who.account, c) : 0;
    return this.piece(
      'menu',
      WIDE.menu.rect,
      '',
      chrome('ui_menu-dock', [0, 0, 403, 83]),
      ...MENU.map((m, i) => {
        const cx = 32.5 + 57 * i;
        return h(
          'button',
          {
            class: `v4-menu-btn${m.soon ? ' soon' : ''}`,
            style: box([cx - 28, 3, cx + 28, 79]),
            'aria-disabled': m.soon ? 'true' : null,
            title: m.soon ? t('hud.soonMsg', { name: t(`hud.menu.${m.id}`) }) : t(`hud.menu.${m.id}`),
            onclick: () => this.menuAction(m.id),
          },
          h('span', { class: 'v4-menu-label' }, t(`hud.menu.${m.id}`)),
          m.id === 'quests' && ready > 0 ? h('span', { class: 'v4-menu-badge', 'aria-label': t('quest.readyBadge', { n: ready }) }, String(ready)) : null,
        );
      }),
    );
  }

  private menuAction(id: MenuId | 'worldmap'): void {
    this.hooks.click();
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
      case 'quests':
        return this.openQuests();
      case 'settings':
        return this.openSettings();
      default:
        this.soon(t(`hud.menu.${id}`));
    }
  }

  /** A feature that is not built yet: say so (toast and message box) instead of opening anything fake. */
  private soon(name: string): void {
    this.toast(t('hud.soonMsg', { name }));
    this.addLog(t('hud.soonMsg', { name }), 'system');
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

  private toast(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.remove('hidden');
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('in');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.add('hidden'), 2200);
  }

  // ---------------------------------------------------------------- windows from the menu

  private characterSheet(c: Character): HTMLElement {
    const level = charLevel(c);
    const exp = charLevelFromExp(c.exp);
    const gear = gearStats(c.bag, c.classId, level);
    const stats = totalStats(c.classId, level, gear);
    const bust = heroBust(c.classId, c.look, wornGearLook(c.bag));
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    const rows: [string, string, number][] = [
      [t('stat.short.hp'), fmtCount(stats.hp), gear.hp],
      [t('stat.short.atk'), String(stats.atk), gear.atk],
      [t('stat.short.def'), String(stats.def), gear.def],
      [t('stat.short.speed'), String(stats.speed), gear.speed],
      [t('stat.short.crit'), pct(stats.crit), gear.crit],
      [t('stat.short.cdr'), pct(stats.cdr), gear.cdr],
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

  /** Keeps the hero (reference pixels) in the middle of the round minimap. */
  setMinimapHero(x: number, y: number): void {
    this.heroAt = [x, y];
    this.miniMap.style.transform = `translate(${(MINI_R - x * MINI_K).toFixed(1)}px, ${(MINI_R - y * MINI_K).toFixed(1)}px)`;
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

  /** Opens the dialog of a shopkeeper, board or townsperson; `portrait` is the keeper's head (town NPC sheet). */
  openSpot(id: HubSpotId, character: Character, portrait: string | null): void {
    // The board by the fountain is the quest window itself.
    if (id === 'quest') return this.openQuests();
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

  /** The quest board: journey, daily quests and their rewards (src/ui/questPanel.ts). */
  openQuests(): void {
    this.show(
      questPanel({
        account: this.who.account,
        characterId: this.who.characterId,
        close: () => this.close(),
        changed: () => {
          this.render();
          this.hooks.gearChanged();
        },
      }),
      'quests',
    );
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
  openLoot(loot: LootReport, then: (() => void) | null = null): void {
    const mats = Object.values(loot.mats).reduce((sum, n) => sum + (n ?? 0), 0);
    this.addLog(t('hud.log.lootLine', { coins: fmtCount(loot.coins + loot.soldCoins), items: loot.items.length, mats }), 'loot');
    this.show(lootPanel(this.gearCtx(), loot, { openBag: () => this.openBag() }), 'loot');
    // Kept until a window closes (also when the player looks in the bag first).
    this.afterClose = then;
  }

  close(): void {
    if (!this.panel) return;
    this.panel.remove();
    this.panel = null;
    this.panelKind = '';
    this.root.classList.remove('has-window');
    this.hud.inert = false;
    this.hooks.closed();
    const after = this.afterClose;
    this.afterClose = null;
    after?.();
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
    // Keys belong to the window now: a HUD button that kept focus after a click must not be "pressed" again by
    // Space or Enter, and the HUD can't be tabbed into behind the window.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.hud.inert = true;
    panel.tabIndex = -1;
    panel.focus({ preventScroll: true });
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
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

/** The real town from above, small (the city plate the scene draws), with the keepers and the way out over the bridge. */
function drawMinimap(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const k = canvas.width / TOWN_REF_W;
  ctx.fillStyle = '#2c4a2a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const plate = new Image();
  plate.onload = () => {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(plate, 0, 0, canvas.width, canvas.height);
    for (const spot of TOWN_SPOTS) {
      ctx.fillStyle = spot.sheet ? '#ffd166' : '#fff6dc';
      ctx.strokeStyle = '#2a1a10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(spot.at[0] * k, (spot.at[1] - 10) * k, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // The way out: an arrow down the bridge.
    const ex = ((TOWN_EXIT.x1 + TOWN_EXIT.x2) / 2) * k;
    const ey = (TOWN_EXIT.y1 - 30) * k;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(ex, ey + 14);
    ctx.lineTo(ex - 11, ey);
    ctx.lineTo(ex + 11, ey);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  plate.src = 'assets/town/town_city.png';
}
