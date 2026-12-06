import { MAP_GRID, type ZoneDef, type ZoneStage } from '../data/zones';
import { t } from '../i18n';
import { clearedCount, isCleared, nextToPlay, stageOpen, type ZoneProgress } from '../zoneProgress';
import { h, iconEl } from './dom';
import { ICON } from './icons';
import { artImg, stageIcon } from './stageIcons';

/**
 * A zone's map (docs/03-stages-monsters.md "กดลงโซน = แผนที่โซน"): the painted island (ui_zonemap_<zone>.png) with the
 * ten stage nodes on it at their grid points, joined by a path. Each node wears the symbol of what the stage is,
 * cleared stages show stars, closed ones a padlock, and the stage to play next glows. Without the painted map the
 * stage nodes sit on a drawn path.
 */

export interface ZoneMapOptions {
  zone: ZoneDef;
  progress: ZoneProgress;
  /** Admin testing: every stage counts as open. */
  unlockAll: boolean;
  /** The node to put the cursor on and glow (defaults to the next stage to play). */
  focus?: string;
  onBack(): void;
  onPick(stage: ZoneStage): void;
}

const pct = (value: number, total: number) => `${((value / total) * 100).toFixed(3)}%`;

/** The dotted path through the nodes, drawn only when there is no painted map to carry its own. */
function fallbackPath(zone: ZoneDef): SVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${MAP_GRID.w} ${MAP_GRID.h}`);
  svg.setAttribute('class', 'wm-path');
  svg.setAttribute('preserveAspectRatio', 'none');
  const line = document.createElementNS(ns, 'polyline');
  line.setAttribute('points', zone.stages.map((s) => `${s.node.x},${s.node.y}`).join(' '));
  svg.append(line);
  return svg;
}

function node(stage: ZoneStage, progress: ZoneProgress, open: boolean, glow: boolean, onPick: () => void): HTMLElement {
  const record = progress[stage.id] ?? null;
  const boss = stage.theme === 'boss' || stage.theme === 'bigBoss';
  const state = record ? 'cleared' : open ? 'open' : 'locked';
  const medal = artImg(boss ? 'ui_stage_node_boss' : 'ui_stage_node', 'wm-medal', () => h('span', { class: 'wm-medal wm-medal-fallback' }));
  const button = h(
    'button',
    {
      class: `wm-node ${state}${boss ? ' boss' : ''}${glow ? ' next' : ''}`,
      style: `left:${pct(stage.node.x, MAP_GRID.w)};top:${pct(stage.node.y, MAP_GRID.h)}`,
      'aria-label': `${stage.index}. ${t(stage.nameKey)}${open ? '' : ` (${t('zm.locked')})`}`,
      'data-stage': stage.id,
      onclick: onPick,
    },
    medal,
    stageIcon(stage.icon, 'wm-symbol'),
    record ? h('span', { class: 'wm-stars' }, Array.from({ length: record.stars }, () => h('span', { class: 'wm-star', html: ICON.star }))) : null,
    !open && !record ? h('span', { class: 'wm-lock' }, stageIcon('locked', 'wm-lock-icon')) : null,
    h('span', { class: 'wm-num' }, String(stage.index)),
    h('span', { class: 'wm-label' }, t(stage.nameKey)),
  );
  return button;
}

export function buildZoneMap(opts: ZoneMapOptions): HTMLElement {
  const { zone, progress } = opts;
  const next = nextToPlay(progress, zone);
  const glowId = opts.focus && zone.stages.some((s) => s.id === opts.focus && !isCleared(progress, s.id)) ? opts.focus : next?.id;

  const canvas = h('div', { class: 'wm-canvas zone', style: `aspect-ratio:${MAP_GRID.w}/${MAP_GRID.h}` });
  const noArt = () => {
    canvas.classList.add('wm-noart');
    canvas.prepend(fallbackPath(zone));
  };
  if (zone.mapArt) {
    const img = h('img', { class: 'wm-bg', src: `assets/${zone.mapArt}.png`, alt: '', draggable: 'false' });
    img.addEventListener('error', () => {
      img.remove();
      noArt();
    }, { once: true });
    canvas.append(img);
  } else {
    noArt();
  }
  for (const stage of zone.stages) {
    const open = opts.unlockAll || stageOpen(progress, stage);
    canvas.append(node(stage, progress, open, stage.id === glowId, () => opts.onPick(stage)));
  }

  const done = clearedCount(progress, zone);
  return h(
    'div',
    { class: 'wm-view' },
    h(
      'div',
      { class: 'wm-head' },
      h('button', { class: 'hub-btn small', onclick: opts.onBack }, iconEl(ICON.back, 18), t('zm.back')),
      h('div', { class: 'wm-head-text' }, h('div', { class: 'wm-title' }, t(zone.nameKey)), h('div', { class: 'wm-sub' }, t('zm.sub', { a: zone.levels[0], b: zone.levels[1] }))),
      h('div', { class: 'wm-count' }, h('b', {}, `${done}/${zone.stages.length}`), h('small', {}, t('zm.cleared'))),
    ),
    canvas,
    h('p', { class: 'wm-hint' }, next ? t('zm.next', { name: `${next.index}. ${t(next.nameKey)}` }) : t('zm.allClear')),
  );
}
