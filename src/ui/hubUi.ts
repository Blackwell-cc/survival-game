import type { Character, LootReport } from '../characters';
import { characterById, charLevel } from '../characters';
import { CLASSES } from '../data/classes';
import { GATE_X, HUB_H, HUB_GROUND, HUB_LAYOUT, HUB_SPOTS, HUB_W, TOWN, WORLD_MAPS, type HubSpotId } from '../data/hub';
import { skillNameKey } from '../data/skills';
import { t } from '../i18n';
import { adminAllowed } from './adminPanel';
import { h, iconEl } from './dom';
import { bagPanel, lootPanel, merchantPanel, potionPanel, smithPanel, type GearCtx } from './gearPanels';
import { fmtCount, pixelIcon } from './gearUi';
import { ICON } from './icons';
import './hub.css';

/**
 * The village's HTML layer over the game: the character card, buttons, a minimap, the talk prompt,
 * NPC dialogs and the world map. The scene owns the rules; this only shows things and reports clicks.
 */

export interface HubUiHooks {
  interact(): void;
  leave(): void;
  depart(mapId: string): void;
  closed(): void;
  soundOn(): boolean;
  toggleSound(): void;
  click(): void;
}

const SOUND_ON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
const SOUND_OFF = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
const MAP_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>';

/** Minimap scale: world px per minimap px. */
const MINI = 18;

/** What each place offers. `soon` = shown but not built yet (the phase it is planned for). */
type Action = { key: string; soon?: true; run?: 'worldMap' | 'tip' | 'potion' | 'smith' | 'merchant' };
const ACTIONS: Record<HubSpotId, Action[]> = {
  guard: [{ key: 'hub.act.worldMap', run: 'worldMap' }],
  potion: [{ key: 'hub.act.buyPotion', run: 'potion' }],
  smith: [{ key: 'hub.act.enhance', run: 'smith' }],
  merchant: [{ key: 'hub.act.sell', run: 'merchant' }],
  market: [{ key: 'hub.act.market', soon: true }],
  quest: [],
  trainer: [{ key: 'hub.act.promote', soon: true }],
  wardrobe: [{ key: 'hub.act.wardrobe', soon: true }],
  elder: [{ key: 'hub.act.tip', run: 'tip' }],
  inn: [{ key: 'hub.act.rest', soon: true }],
};
const TIP_COUNT = 4;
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

export class HubUi {
  private readonly root: HTMLDivElement;
  private readonly prompt: HTMLButtonElement;
  private readonly bannerEl: HTMLDivElement;
  private readonly heroDot: HTMLDivElement;
  private readonly mini: HTMLDivElement;
  private readonly soundBtn: HTMLButtonElement;
  private readonly joyBase: HTMLDivElement;
  private readonly joyKnob: HTMLDivElement;
  private readonly header: HTMLDivElement;
  private readonly coins: HTMLSpanElement;
  private panel: HTMLElement | null = null;
  private panelKind = '';
  private bannerTimer = 0;
  private tip = 0;

  /** `who` is the character whose bag the village shows and changes. */
  constructor(
    private readonly hooks: HubUiHooks,
    private readonly who: { account: string; characterId: string },
  ) {
    this.header = h('div', { class: 'hub-card' });
    this.soundBtn = h('button', { class: 'hub-icon-btn', onclick: () => this.toggleSound() });
    const mapBtn = h('button', { class: 'hub-icon-btn', 'aria-label': t('hub.ui.map'), title: t('hub.ui.map'), onclick: () => this.toggleMinimap() }, iconEl(MAP_ICON, 22));
    this.coins = h('span', { class: 'hub-bag-coins' });
    const bagBtn = h('button', { class: 'hub-icon-btn hub-bag-btn', 'aria-label': t('hub.ui.bag'), title: t('hub.ui.bag'), onclick: () => { this.hooks.click(); this.toggleBag(); } }, iconEl(ICON.bag, 22), this.coins);
    const leaveBtn = h('button', { class: 'hub-btn small', onclick: () => this.confirmLeave() }, iconEl(ICON.user, 18), t('hub.ui.characters'));
    this.heroDot = h('div', { class: 'hub-mini-hero' });
    const canvas = h('canvas', { class: 'hub-mini-canvas', width: Math.round(HUB_W / MINI), height: Math.round(HUB_H / MINI) });
    drawMinimap(canvas);
    this.mini = h('div', { class: 'hub-mini' }, canvas, this.heroDot);
    if (window.innerWidth < 720) this.mini.classList.add('hidden');
    this.prompt = h('button', { class: 'hub-prompt hidden', onclick: () => this.hooks.interact() });
    this.bannerEl = h('div', { class: 'hub-banner hidden' });
    this.joyBase = h('div', { class: 'hub-joy hidden' });
    this.joyKnob = h('div', { class: 'hub-joy-knob hidden' });
    this.root = h(
      'div',
      { id: 'hub-ui' },
      h('div', { class: 'hub-top' }, this.header, h('div', { class: 'hub-top-right' }, bagBtn, mapBtn, this.soundBtn, leaveBtn)),
      this.mini,
      this.bannerEl,
      this.prompt,
      this.joyBase,
      this.joyKnob,
    );
    document.body.append(this.root);
    this.refreshSound();
    this.refreshCoins();
  }

  get isOpen(): boolean {
    return this.panel !== null;
  }

  destroy(): void {
    window.clearTimeout(this.bannerTimer);
    this.root.remove();
  }

  setHeader(name: string, className: string, level: number): void {
    this.header.replaceChildren(
      h('div', { class: 'hub-card-level' }, h('small', {}, 'Lv'), String(level)),
      h('div', { class: 'hub-card-text' }, h('div', { class: 'hub-card-name' }, name), h('div', { class: 'hub-card-class' }, className)),
    );
  }

  refreshSound(): void {
    const on = this.hooks.soundOn();
    this.soundBtn.replaceChildren(iconEl(on ? SOUND_ON : SOUND_OFF, 22));
    this.soundBtn.setAttribute('aria-label', t(on ? 'hub.ui.soundOff' : 'hub.ui.soundOn'));
    this.soundBtn.title = t(on ? 'hub.ui.soundOff' : 'hub.ui.soundOn');
  }

  /** The coin count under the bag button. */
  refreshCoins(): void {
    const bag = characterById(this.who.account, this.who.characterId)?.bag;
    this.coins.replaceChildren(pixelIcon('icon_coin', 16), fmtCount(bag?.coins ?? 0));
  }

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

  setMinimapHero(x: number, y: number): void {
    this.heroDot.style.transform = `translate(${(x / MINI).toFixed(1)}px, ${(y / MINI).toFixed(1)}px)`;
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

  /** Opens the dialog of a shopkeeper, board or townsperson. */
  openSpot(id: HubSpotId, character: Character): void {
    const body: (HTMLElement | null)[] = [];
    let text = t(`hub.npc.${id}.line`);
    if (id === 'elder') text = t(`hub.tip.${this.tip}`);
    if (id === 'quest') {
      body.push(
        h(
          'ul',
          { class: 'hub-list' },
          SAMPLE_QUESTS.map((key) => h('li', {}, h('span', {}, t(key)), h('span', { class: 'hub-soon' }, t('hub.soon')))),
        ),
      );
    }
    if (id === 'trainer') {
      const level = charLevel(character);
      body.push(
        h(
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
        ),
      );
    }
    const textEl = h('p', { class: 'hub-dialog-text' }, text);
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
            if (action.run === 'worldMap') this.openWorldMap(charLevel(character));
            else if (action.run === 'potion') this.show(potionPanel(this.gearCtx()), 'shop');
            else if (action.run === 'smith') this.show(smithPanel(this.gearCtx()), 'shop');
            else if (action.run === 'merchant') this.show(merchantPanel(this.gearCtx()), 'shop');
            else if (action.run === 'tip') {
              this.tip = (this.tip + 1) % TIP_COUNT;
              textEl.textContent = t(`hub.tip.${this.tip}`);
            }
          },
        },
        t(action.key),
      );
    });
    const portrait = npcPortrait(id);
    this.show(
      h(
        'div',
        { class: portrait ? 'hub-dialog has-portrait' : 'hub-dialog', role: 'dialog' },
        portrait ? h('img', { class: 'hub-dialog-portrait', src: portrait, alt: '' }) : null,
        h('div', { class: 'hub-dialog-head' }, h('span', { class: 'hub-dialog-name' }, t(`hub.npc.${id}.role`)), h('span', { class: 'hub-dialog-place' }, t(`hub.npc.${id}.place`))),
        textEl,
        ...body,
        h('div', { class: 'hub-dialog-actions' }, ...actions, h('button', { class: 'hub-btn', onclick: () => this.close() }, t('hub.ui.bye'))),
      ),
    );
  }

  /** The world map: every map in order, locked by character level; only ready maps can be entered. */
  openWorldMap(level: number): void {
    const cards = WORLD_MAPS.map((map, i) => {
      const open = map.ready && level >= map.level;
      let foot: HTMLElement;
      if (open) {
        foot = h('button', { class: 'hub-btn primary', onclick: () => this.hooks.depart(map.id) }, t('hub.map.go'), iconEl(ICON.play, 18));
      } else if (level < map.level) {
        const lock = h('div', { class: 'hub-map-lock' }, iconEl(ICON.lock, 16), t('hub.map.unlockAt', { n: map.level }));
        // Testing only (dev server or ?admin): enter a locked map anyway.
        foot = map.ready && adminAllowed() ? h('div', {}, lock, h('button', { class: 'hub-btn small admin-go', onclick: () => this.hooks.depart(map.id) }, t('hub.map.goAdmin'))) : lock;
      } else {
        foot = h('div', { class: 'hub-map-lock' }, t('hub.soon'));
      }
      return h(
        'div',
        { class: `hub-map-card${open ? ' open' : ''}` },
        h('div', { class: 'hub-map-num' }, String(i + 1)),
        h('div', { class: 'hub-map-name' }, t(`hub.map.${map.id}`)),
        h('div', { class: 'hub-map-info' }, t('hub.map.level', { n: map.level })),
        h('div', { class: 'hub-map-info' }, t(`hub.map.${map.id}.boss`)),
        foot,
      );
    });
    this.show(
      h(
        'div',
        { class: 'hub-worldmap', role: 'dialog' },
        h('div', { class: 'hub-worldmap-head' }, iconEl(ICON.globe, 26), h('div', {}, h('div', { class: 'hub-worldmap-title' }, t('hub.map.title')), h('div', { class: 'hub-worldmap-sub' }, t('hub.map.sub')))),
        h('div', { class: 'hub-map-grid' }, ...cards),
        h('div', { class: 'hub-dialog-actions' }, h('button', { class: 'hub-btn', onclick: () => this.close() }, t('hub.map.stay'))),
      ),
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

  /** What the last run paid out. */
  openLoot(loot: LootReport): void {
    this.show(lootPanel(this.gearCtx(), loot, { openBag: () => this.openBag() }), 'loot');
  }

  close(): void {
    if (!this.panel) return;
    this.panel.remove();
    this.panel = null;
    this.panelKind = '';
    this.hooks.closed();
  }

  private gearCtx(): GearCtx {
    return { account: this.who.account, characterId: this.who.characterId, close: () => this.close(), changed: () => this.refreshCoins() };
  }

  private show(content: HTMLElement, kind = 'dialog'): void {
    this.panel?.remove();
    this.panelKind = kind;
    this.prompt.classList.add('hidden');
    const panel = h('div', { class: 'hub-overlay', onclick: (e: Event) => e.target === panel && this.close() }, content);
    this.panel = panel;
    this.root.append(panel);
  }

  private confirmLeave(): void {
    this.hooks.click();
    this.show(
      h(
        'div',
        { class: 'hub-dialog', role: 'dialog' },
        h('div', { class: 'hub-dialog-head' }, h('span', { class: 'hub-dialog-name' }, t('hub.leave.title'))),
        h('p', { class: 'hub-dialog-text' }, t('hub.leave.body')),
        h('div', { class: 'hub-dialog-actions' }, h('button', { class: 'hub-btn primary', onclick: () => this.hooks.leave() }, t('hub.leave.yes')), h('button', { class: 'hub-btn', onclick: () => this.close() }, t('hub.leave.no'))),
      ),
    );
  }

  private toggleSound(): void {
    this.hooks.toggleSound();
    this.refreshSound();
  }

  private toggleMinimap(): void {
    this.hooks.click();
    this.mini.classList.toggle('hidden');
  }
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
    ctx.arc(spot.x * s, spot.y * s, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // the adventure gate
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(GATE_X * s, TOWN.top * s - 7);
  ctx.lineTo(GATE_X * s - 5, TOWN.top * s + 1);
  ctx.lineTo(GATE_X * s + 5, TOWN.top * s + 1);
  ctx.fill();
}
