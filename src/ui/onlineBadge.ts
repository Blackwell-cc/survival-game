import { t } from '../i18n';
import type { HubNetStatus } from '../net/hubNet';
import { h } from './dom';
import './online.css';

/** The little "Online: 3" / "Offline" tag under the character card in the village (online prototype). */
export class OnlineBadge {
  private readonly root: HTMLDivElement;
  private readonly text: HTMLSpanElement;

  constructor() {
    this.text = h('span', { class: 'hub-online-text' });
    this.root = h('div', { id: 'hub-online', class: 'off', role: 'status' }, h('span', { class: 'hub-online-dot' }), this.text);
    document.body.append(this.root);
    this.set('connecting', 0);
  }

  set(status: HubNetStatus, count: number): void {
    this.root.className = status;
    if (status === 'online') this.text.textContent = t('hub.online.count', { n: count });
    else if (status === 'connecting') this.text.textContent = t('hub.online.connecting');
    else if (status === 'outdated') this.text.textContent = t('hub.online.outdated');
    else this.text.textContent = t('hub.online.offline');
    this.root.title = status === 'online' ? t('hub.online.tip') : '';
  }

  destroy(): void {
    this.root.remove();
  }
}
