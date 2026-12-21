import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, save, migrate, exportSettings, importSettings, wipe, KEY } from '../src/storage.js';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';

const mem = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

test('fresh start and round trip', () => {
  const ls = mem();
  const s = load(ls);
  assert.equal(s.paper, 'a4q');
  s.labels.push({ id: 'a', name: 'x', src: PNG, w: 1, h: 1 });
  assert.equal(save(s, ls), true);
  assert.equal(load(ls).labels.length, 1);
});

test('broken or unknown data falls back to defaults', () => {
  const ls = mem();
  ls.setItem(KEY, '{not json');
  assert.equal(load(ls).paper, 'a4q');
  const s = migrate({ paper: 'nope', printer: 'nope', labels: 'x', process: { edge: 100 } });
  assert.equal(s.paper, 'a4q');
  assert.equal(s.printer, 'rearTop');
  assert.deepEqual(s.labels, []);
  assert.equal(s.process.edge, 100);
  assert.equal(s.process.bw, 170);
});

test('a full browser storage is reported, not thrown', () => {
  assert.equal(save({}, { setItem() { throw new Error('QuotaExceededError'); } }), false);
});

test('settings export and import leave labels alone', () => {
  const s = migrate({ paper: 'a6', labels: [{ id: 'a', name: 'a', src: PNG, w: 1, h: 1 }] });
  const text = exportSettings(s);
  assert.ok(!text.includes('labels'));
  const back = importSettings(migrate({ labels: [{ id: 'b', name: 'b', src: PNG, w: 1, h: 1 }] }), text);
  assert.equal(back.paper, 'a6');
  assert.equal(back.labels[0].id, 'b');
  assert.throws(() => importSettings(s, 'nope'));
});

test('labels that are not app-made PNG images are dropped', () => {
  const ok = { id: 'a', name: 'a', src: PNG, w: 1, h: 1 };
  const s = migrate({
    labels: [
      ok,
      { ...ok, src: 'x" onerror="alert(1)' },
      { ...ok, src: 'data:image/svg+xml;base64,PHN2Zz4=' },
      { ...ok, src: PNG + '"' },
      { ...ok, name: 5 },
      { ...ok, file: {} },
      null,
    ],
    hist: [{ name: 'a', date: '2026-01-01', paper: 'a4q' }, { name: {} }, null],
  });
  assert.deepEqual(s.labels, [ok]);
  assert.equal(s.hist.length, 1);
});

test('wipe forgets everything', () => {
  const m = new Map([[KEY, '{}']]);
  wipe({ removeItem: (k) => m.delete(k) });
  assert.equal(m.size, 0);
});
