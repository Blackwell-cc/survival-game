import type { HubSpotId } from '../data/hub';
import { NPC_TALK, type TalkTopic } from '../data/npcTalk';
import { t } from '../i18n';
import { h, iconEl } from './dom';
import { ICON } from './icons';
import { kitArt } from './kit';
import './talk.css';

/**
 * The village talk window (docs/07-ui.md "คุยกับ NPC"): a greeting, 2–4 topics that are each read once and then
 * ticked, and an ending with a "What you learned" note and an End talk button. No more endless "Another tip".
 *
 * Codex's N41 pieces (art/prompts/51-dialog-talk-window.md) dress it when they exist: ui_dialog_frame,
 * ui_dialog_nameplate, ui_dialog_portrait_frame, ui_dialog_choice(_hover/_read), ui_dialog_note, ui_dialog_next and the
 * town buttons. talk.css has a plain CSS look for each until then.
 */

export interface TalkOptions {
  npc: HubSpotId;
  /** Which character is talking: topics already asked stay ticked for them until the page reloads. */
  characterId: string;
  heroName: string;
  portrait: string | null;
  /** The NPC's own buttons (open shop, world map…), shown beside Goodbye / End talk. */
  actions: HTMLElement[];
  /** Extra content under an answer (the trainer's skill list). */
  extra(kind: NonNullable<TalkTopic['extra']>): HTMLElement | null;
  click(): void;
  close(): void;
  /** A topic was read: its summary line, for the message log. */
  learned(note: string): void;
}

/** Topics asked per character and NPC, kept for this visit to the game (not saved). */
const asked = new Map<string, Set<string>>();

/** Letters revealed per tick of the typing effect, and the tick in ms. */
const TYPE_STEP = 2;
const TYPE_MS = 24;

export function hasTalk(npc: HubSpotId): boolean {
  return (NPC_TALK[npc]?.length ?? 0) > 0;
}

export function talkDialog(o: TalkOptions): HTMLElement {
  const topics = NPC_TALK[o.npc] ?? [];
  const key = `${o.characterId}:${o.npc}`;
  const read = asked.get(key) ?? new Set<string>();
  asked.set(key, read);
  const base = `talk.${o.npc}`;

  let ended = false;
  /** Pages still to show for the current answer, and what to do once the last one is read. */
  let queue: string[] = [];
  let afterQueue: (() => void) | null = null;
  let typing: number | null = null;
  let fullText = '';

  const you = h('p', { class: 'talk-you hidden' });
  const text = h('p', { class: 'talk-text' });
  const nextArt = kitArt('ui_dialog_next');
  const next = h(
    'button',
    { class: 'talk-next hidden', 'aria-label': t('talk.ui.more'), title: t('talk.ui.more'), onclick: (e: Event) => (e.stopPropagation(), advance()) },
    nextArt ? h('img', { class: 'pixel', src: nextArt, alt: '' }) : iconEl(ICON.chevron, 22),
  );
  const speech = h('div', { class: 'talk-speech', 'aria-live': 'polite', onclick: () => advance() }, you, text, next);
  const extraBox = h('div', { class: 'talk-extra' });
  const topicLabel = h('div', { class: 'talk-topics-label' }, t('talk.ui.topics'));
  const topicList = h('div', { class: 'talk-topics', role: 'list' });
  const note = h('div', { class: 'talk-note hidden' });
  const byeBtn = h('button', { class: 'hub-btn talk-bye', onclick: () => goodbye() }, t('hub.ui.bye'));
  const actionRow = h('div', { class: 'hub-dialog-actions talk-actions' }, ...o.actions, byeBtn);

  /** Shows one line with the typing effect; tapping the text finishes it at once. */
  function say(line: string): void {
    stopTyping();
    fullText = line;
    const letters = Array.from(line);
    let shown = 0;
    text.textContent = '';
    typing = window.setInterval(() => {
      if (!text.isConnected && shown > 0) return stopTyping();
      shown = Math.min(letters.length, shown + TYPE_STEP);
      text.textContent = letters.slice(0, shown).join('');
      if (shown >= letters.length) stopTyping();
    }, TYPE_MS);
  }
  function stopTyping(): void {
    if (typing !== null) window.clearInterval(typing);
    typing = null;
    text.textContent = fullText;
  }

  /** Taps on the speech: finish typing, else the next page. */
  function advance(): void {
    if (typing !== null) return stopTyping();
    if (queue.length > 0) {
      o.click();
      say(queue.shift() ?? '');
      next.classList.toggle('hidden', queue.length === 0 && !afterQueue);
      return;
    }
    if (afterQueue) {
      const then = afterQueue;
      afterQueue = null;
      next.classList.add('hidden');
      o.click();
      then();
    }
  }

  /** Speaks several pages; `then` runs after the player taps past the last one (or at once when null). */
  function speak(pages: string[], then: (() => void) | null): void {
    queue = pages.slice(1);
    afterQueue = then;
    say(pages[0] ?? '');
    next.classList.toggle('hidden', queue.length === 0 && !then);
  }

  function drawTopics(): void {
    const left = topics.filter((tp) => !read.has(tp.id));
    topicLabel.classList.toggle('hidden', ended || left.length === 0);
    topicList.replaceChildren(
      ...(ended
        ? []
        : topics.map((tp) => {
            const done = read.has(tp.id);
            return h(
              'button',
              {
                class: `talk-topic${done ? ' read' : ''}`,
                role: 'listitem',
                disabled: done,
                'aria-label': done ? `${t(`${base}.${tp.id}.q`)} (${t('talk.ui.read')})` : null,
                onclick: () => ask(tp),
              },
              h('span', { class: 'talk-topic-mark', 'aria-hidden': 'true' }, done ? iconEl(ICON.check, 16) : null),
              h('span', { class: 'talk-topic-text' }, t(`${base}.${tp.id}.q`)),
            );
          })),
    );
  }

  function ask(tp: TalkTopic): void {
    if (read.has(tp.id) || ended) return;
    o.click();
    you.textContent = `${t('talk.ui.you')}: ${t(`${base}.${tp.id}.q`)}`;
    you.classList.remove('hidden');
    extraBox.replaceChildren();
    read.add(tp.id);
    o.learned(t(`${base}.${tp.id}.note`));
    const pages = tp.pages === 2 ? [t(`${base}.${tp.id}.a`), t(`${base}.${tp.id}.b`)] : [t(`${base}.${tp.id}.a`)];
    const allRead = topics.every((x) => read.has(x.id));
    // The topics stay in view (this one now ticked); after the last one the arrow leads into the goodbye.
    drawTopics();
    if (allRead) topicLabel.classList.add('hidden');
    const extra = tp.extra ? o.extra(tp.extra) : null;
    if (extra) extraBox.replaceChildren(extra);
    speak(pages, allRead ? () => end(t(`${base}.bye`)) : null);
  }

  /** The ending: a closing line, the summary note and End talk. */
  function end(line: string): void {
    ended = true;
    you.classList.add('hidden');
    extraBox.replaceChildren();
    queue = [];
    afterQueue = null;
    next.classList.add('hidden');
    say(line);
    drawTopics();
    const notes = topics.filter((tp) => read.has(tp.id)).map((tp) => h('li', {}, t(`${base}.${tp.id}.note`)));
    note.replaceChildren(h('div', { class: 'talk-note-title' }, iconEl(ICON.sun, 16), t('talk.ui.learned')), h('ul', {}, ...notes));
    note.classList.toggle('hidden', notes.length === 0);
    byeBtn.textContent = t('talk.ui.end');
    byeBtn.classList.add('primary');
    byeBtn.focus({ preventScroll: true });
  }

  function goodbye(): void {
    o.click();
    if (ended || read.size === 0) {
      stopTyping();
      o.close();
      return;
    }
    end(t(`${base}.bye`));
  }

  // ---- build
  // The N41 portrait frame is a 9-slice drawn by talk.css over this box.
  const portrait = o.portrait ? h('div', { class: 'talk-portrait' }, h('img', { class: 'talk-portrait-img pixel', src: o.portrait, alt: '' })) : null;
  const nameplate = h(
    'div',
    { class: 'talk-nameplate' },
    h('b', {}, t(`hub.npc.${o.npc}.role`)),
    h('small', {}, t(`hub.npc.${o.npc}.place`)),
  );
  const window_ = h(
    'div',
    { class: `hub-dialog talk-window${portrait ? ' has-portrait' : ''}`, role: 'dialog', 'aria-label': t(`hub.npc.${o.npc}.role`) },
    h('div', { class: 'talk-top' }, portrait, speech),
    extraBox,
    topicLabel,
    topicList,
    note,
    actionRow,
  );
  const root = h('div', { class: 'talk-wrap' }, nameplate, window_);

  if (topics.every((tp) => read.has(tp.id))) {
    end(t(`${base}.again`));
  } else {
    say(t(`${base}.hello`, { name: o.heroName }));
    drawTopics();
  }
  return root;
}
