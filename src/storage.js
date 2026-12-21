// Everything is kept in this browser's localStorage. Nothing leaves the device.

import { DEFAULT_PAPER, DEFAULT_PRINTER, DEFAULT_PROCESS, PAPERS, PRINTERS } from './profiles.js';

export const KEY = 'labelDesk.v1';
export const HIST_MAX = 60;

export const defaults = () => ({
  labels: [], // {id, name, src, w, h, file} waiting to be printed; file = name in the chosen folder
  paper: DEFAULT_PAPER,
  printer: DEFAULT_PRINTER,
  used: [false, false, false, false], // cut slots of the sheet in the printer
  risky: false, // also use risky slots
  hist: [], // printed labels {name, date, paper}
  process: { ...DEFAULT_PROCESS },
  lang: null, // null = follow the browser
  deleteAfter: false, // delete folder files after printing
});

// Labels are only ever PNG images made by the app itself. Anything else in storage
// (a broken or tampered record) is dropped instead of being put into the page.
const PNG = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
const okLabel = (l) =>
  !!l && typeof l.src === 'string' && PNG.test(l.src) && typeof l.name === 'string' &&
  Number.isFinite(l.w) && Number.isFinite(l.h) && (l.file == null || typeof l.file === 'string');

/** Forget everything Label Desk keeps in localStorage. */
export function wipe(ls = globalThis.localStorage) {
  try {
    ls.removeItem(KEY);
  } catch (e) {
    /* nothing stored */
  }
}

/** Fill in missing fields and drop unknown profile ids. */
export function migrate(raw) {
  const s = { ...defaults(), ...(raw || {}) };
  if (!PAPERS[s.paper]) s.paper = DEFAULT_PAPER;
  if (!PRINTERS[s.printer]) s.printer = DEFAULT_PRINTER;
  s.process = { ...DEFAULT_PROCESS, ...(s.process || {}) };
  s.labels = Array.isArray(s.labels) ? s.labels.filter(okLabel) : [];
  s.hist = Array.isArray(s.hist) ? s.hist.filter((h) => h && typeof h.name === 'string' && typeof h.date === 'string') : [];
  if (!Array.isArray(s.used)) s.used = [];
  return s;
}

export function load(ls = globalThis.localStorage) {
  try {
    const cur = ls.getItem(KEY);
    if (cur) return migrate(JSON.parse(cur));
  } catch (e) {
    /* broken record: start fresh */
  }
  return defaults();
}

/** Returns false if the browser refused to store (usually full). */
export function save(s, ls = globalThis.localStorage) {
  try {
    ls.setItem(KEY, JSON.stringify(s));
    return true;
  } catch (e) {
    return false;
  }
}

/** Settings only, for export and import as JSON. */
export const SETTING_KEYS = ['paper', 'printer', 'risky', 'process', 'lang', 'deleteAfter'];
export const exportSettings = (s) => JSON.stringify(Object.fromEntries(SETTING_KEYS.map((k) => [k, s[k]])), null, 2);
export function importSettings(s, text) {
  const obj = JSON.parse(text);
  const picked = Object.fromEntries(SETTING_KEYS.filter((k) => k in obj).map((k) => [k, obj[k]]));
  return migrate({ ...s, ...picked });
}
