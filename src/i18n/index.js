import en from './en.js';
import tr from './tr.js';

export const LANGS = { en, tr };

/** English by default; Turkish when the browser prefers it. */
export function pickLang(saved, nav = globalThis.navigator) {
  if (saved && LANGS[saved]) return saved;
  const list = (nav && (nav.languages || [nav.language])) || [];
  return /^tr\b/i.test(list[0] || '') ? 'tr' : 'en';
}
