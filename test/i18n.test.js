import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANGS, pickLang } from '../src/i18n/index.js';
import { PAPERS, PRINTERS } from '../src/profiles.js';

const keys = (o, p = '') =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, p + k + '.') : [p + k])).sort();

test('every language has the same keys', () => {
  const en = keys(LANGS.en);
  for (const [code, d] of Object.entries(LANGS)) assert.deepEqual(keys(d), en, code);
});

test('every paper and printer has a name in every language', () => {
  for (const d of Object.values(LANGS)) {
    for (const k of Object.keys(PAPERS)) assert.ok(d.papers[k] && d.paperSize[k], k);
    for (const k of Object.keys(PRINTERS)) assert.ok(d.printers[k], k);
  }
});

test('every data-t in index.html exists', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const [, k] of html.matchAll(/data-t="([^"]+)"/g)) assert.equal(typeof LANGS.en[k], 'string', k);
});

test('language choice', () => {
  assert.equal(pickLang(null, { languages: ['tr-TR', 'en'] }), 'tr');
  assert.equal(pickLang(null, { languages: ['de-DE'] }), 'en');
  assert.equal(pickLang('tr', { languages: ['en'] }), 'tr');
  assert.equal(pickLang(null, undefined), 'en');
});
