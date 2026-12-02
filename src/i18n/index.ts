import en from './en.json';
import th from './th.json';

export type Lang = 'th' | 'en';

const dictionaries: Record<Lang, Record<string, string>> = { th, en };
const STORAGE_KEY = 'game.lang';
const listeners = new Set<(lang: Lang) => void>();

function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'th' || saved === 'en') return saved;
  } catch {
    // Storage can be blocked (private mode, embedded previews); fall back to the browser language.
  }
  return navigator.language.toLowerCase().startsWith('th') ? 'th' : 'en';
}

let current: Lang = detectLang();
document.documentElement.lang = current;

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Not persisting the choice is acceptable.
  }
  listeners.forEach((listener) => listener(lang));
}

/** Subscribes to language changes; returns an unsubscribe function. */
export function onLangChange(listener: (lang: Lang) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Looks up a UI string, falling back to English, then to the key itself. `{name}` placeholders are filled from vars. */
export function t(key: string, vars?: Record<string, string | number>): string {
  let text = dictionaries[current][key] ?? dictionaries.en[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}
