import { characterById } from '../characters';
import { adminAllowed } from './adminPanel';
import { MAP_GRID, ZONES, zoneById, type ZoneDef, type ZoneId, type ZoneStage, type ZoneStageId } from '../data/zones';
import { t } from '../i18n';
import { clearedCount, currentZone, loadProgress, nextToPlay, stageOpen, zoneLock } from '../zoneProgress';
import { h, iconEl } from './dom';
import { ICON } from './icons';
import { stageIcon } from './stageIcons';
import { buildStageInfo } from './stageInfo';
import { buildZoneMap } from './zoneMap';
import './worldMap.css';

/**
 * The adventure map (docs/03-stages-monsters.md "แผนที่โลก"): the world with its big zones → one zone's ten stages →
 * a stage's info panel → Enter. HubUi shows `element` in its overlay; this class owns everything inside it. Progress
 * comes from src/zoneProgress.ts, zones and stages from src/data/zones.ts.
 */

export interface WorldMapOptions {
  account: string;
  characterId: string;
  charLevel: number;
  /** Starts the run of a stage. */
  onEnter(stage: ZoneStage): void;
  /** Leaves the map (back to the village). */
  onClose(): void;
  onClick(): void;
}

export interface WorldMapFocus {
  zone?: ZoneId;
  stage?: ZoneStageId;
}

const pct = (value: number, total: number) => `${((value / total) * 100).toFixed(3)}%`;

export class WorldMapUi {
  readonly element: HTMLElement;
  private readonly body: HTMLElement;
  private sheet: HTMLElement | null = null;
  /** Admin testing only: treat every zone and stage as open. */
  private unlockAll = false;
  private zone: ZoneId | null = null;
  private focus: ZoneStageId | undefined;

  constructor(private readonly opts: WorldMapOptions) {
    this.body = h('div', { class: 'wm-body' });
    this.element = h('div', { class: 'wm-root' }, this.body);
  }

  /** Shows the world map, or straight a zone (back from a run) with its next stage glowing. */
  open(focus: WorldMapFocus = {}): void {
    this.focus = focus.stage;
    if (focus.zone && zoneById(focus.zone)) this.showZone(focus.zone);
    else this.showWorld();
  }

  // ---------------------------------------------------------------- world map

  private showWorld(): void {
    this.closeSheet();
    this.zone = null;
    const { account, characterId, charLevel } = this.opts;
    const progress = loadProgress(account, characterId);
    const here = currentZone(progress, charLevel);

    const canvas = h('div', { class: 'wm-canvas world', style: `aspect-ratio:${MAP_GRID.w}/${MAP_GRID.h}` });
    const img = h('img', { class: 'wm-bg', src: 'assets/ui_worldmap.png', alt: '', draggable: 'false' });
    img.addEventListener('error', () => {
      img.remove();
      canvas.classList.add('wm-noart');
    }, { once: true });
    canvas.append(img);
    const hint = h('p', { class: 'wm-hint' }, t('wm.pick'));

    // The village, where you came from (not clickable).
    canvas.append(h('div', { class: 'wm-home', style: `left:${pct(160, MAP_GRID.w)};top:${pct(150, MAP_GRID.h)}` }, h('span', { class: 'wm-label' }, t('wm.village'))));

    for (const zone of ZONES) {
      const lock = this.unlockAll && zone.ready ? null : zoneLock(progress, zone, charLevel);
      const done = clearedCount(progress, zone);
      const marker = h(
        'button',
        {
          class: `wm-zone ${lock ? 'locked' : 'open'}${zone.id === here && !lock ? ' here' : ''}${lock === 'soon' ? ' soon' : ''}`,
          style: `left:${pct(zone.marker.x, MAP_GRID.w)};top:${pct(zone.marker.y, MAP_GRID.h)}`,
          'aria-label': t(zone.nameKey),
          onclick: () => {
            this.opts.onClick();
            if (lock) hint.textContent = this.lockText(zone, lock);
            else this.showZone(zone.id);
          },
        },
        h('span', { class: 'wm-pin' }, lock ? stageIcon('locked', 'wm-lock-icon') : stageIcon(zone.id === 'meadow' ? 'slime' : 'defend', 'wm-symbol')),
        h('span', { class: 'wm-label' }, t(zone.nameKey)),
        h('span', { class: 'wm-sublabel' }, lock === 'soon' ? t('wm.soon') : lock === 'level' ? t('wm.lv', { n: zone.unlockLevel }) : `${done}/${zone.stages.length}`),
      );
      canvas.append(marker);
    }

    this.body.replaceChildren(
      h(
        'div',
        { class: 'wm-view' },
        h(
          'div',
          { class: 'wm-head' },
          h('button', { class: 'hub-btn small', onclick: () => this.opts.onClose() }, iconEl(ICON.back, 18), t('wm.stay')),
          h('div', { class: 'wm-head-text' }, h('div', { class: 'wm-title' }, t('hub.map.title')), h('div', { class: 'wm-sub' }, t('wm.sub'))),
          this.adminToggle(),
        ),
        canvas,
        hint,
      ),
    );
  }

  private lockText(zone: ZoneDef, lock: 'soon' | 'level' | 'previous'): string {
    if (lock === 'soon') return t('wm.lock.soon', { name: t(zone.nameKey) });
    if (lock === 'level') return t('wm.lock.level', { name: t(zone.nameKey), n: zone.unlockLevel });
    const before = zone.after ? zoneById(zone.after) : null;
    return t('wm.lock.previous', { name: t(zone.nameKey), before: before ? t(before.nameKey) : '' });
  }

  /** Testing only (dev server or ?admin): a switch that opens every zone and stage. */
  private adminToggle(): HTMLElement | null {
    if (!adminAllowed()) return null;
    const box = h('input', { type: 'checkbox', onchange: () => {
      this.unlockAll = box.checked;
      if (this.zone) this.showZone(this.zone);
      else this.showWorld();
    } });
    box.checked = this.unlockAll;
    return h('label', { class: 'wm-admin' }, box, t('wm.admin.unlockAll'));
  }

  // ---------------------------------------------------------------- zone map

  private showZone(id: ZoneId): void {
    const zone = zoneById(id);
    if (!zone) return;
    this.closeSheet();
    this.zone = id;
    const progress = loadProgress(this.opts.account, this.opts.characterId);
    const view = buildZoneMap({
      zone,
      progress,
      unlockAll: this.unlockAll,
      focus: this.focus,
      onBack: () => {
        this.opts.onClick();
        this.focus = undefined;
        this.showWorld();
      },
      onPick: (stage) => this.showStage(stage),
    });
    const head = view.querySelector('.wm-head');
    const toggle = this.adminToggle();
    if (head && toggle) head.append(toggle);
    this.body.replaceChildren(view);
    // Keyboard and screen readers: put the cursor on the stage to play next.
    const next = nextToPlay(progress, zone);
    const target = (this.focus && view.querySelector<HTMLElement>(`[data-stage="${this.focus}"]`)) ?? (next && view.querySelector<HTMLElement>(`[data-stage="${next.id}"]`));
    target?.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- stage info

  private showStage(stage: ZoneStage): void {
    this.opts.onClick();
    this.closeSheet();
    const progress = loadProgress(this.opts.account, this.opts.characterId);
    const open = this.unlockAll || stageOpen(progress, stage);
    const panel = buildStageInfo({
      stage,
      record: progress[stage.id] ?? null,
      charLevel: this.opts.charLevel,
      classId: characterById(this.opts.account, this.opts.characterId)?.classId,
      locked: !open,
      onEnter: () => {
        this.opts.onClick();
        this.opts.onEnter(stage);
      },
      onClose: () => {
        this.opts.onClick();
        this.closeSheet();
      },
    });
    const sheet = h('div', { class: 'wm-sheet', onclick: (e: Event) => e.target === sheet && this.closeSheet() }, panel);
    this.sheet = sheet;
    this.element.append(sheet);
    panel.querySelector<HTMLElement>('.si-enter')?.focus({ preventScroll: true });
  }

  private closeSheet(): void {
    this.sheet?.remove();
    this.sheet = null;
  }
}
