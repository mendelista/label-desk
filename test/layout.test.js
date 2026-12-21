import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAPERS, PRINTERS } from '../src/profiles.js';
import { fillOrder, isRisky, plan, printed, nextPaperState, placeLabel, cutLines, slotPlace } from '../src/layout.js';

const A4 = PAPERS.a4q, A6 = PAPERS.a6, HALF = PAPERS.a4h;
const REAR = PRINTERS.rearTop, FRONT = PRINTERS.frontTray, NONE = PRINTERS.noRule;
const L = (n) => Array.from({ length: n }, (_, i) => ({ id: 'l' + i, w: 1200, h: 1800 }));
const F = [false, false, false, false];
const slotsOf = (sh) => Object.keys(sh.slots).map(Number);

test('A4 quarters fill bottom left, bottom right, top left, top right', () => {
  assert.deepEqual(fillOrder(A4, REAR), [2, 3, 0, 1]);
  assert.deepEqual(fillOrder(A4, { ...REAR, feedEdge: 'bottom' }), [0, 1, 2, 3]);
  assert.deepEqual(fillOrder(HALF, REAR), [1, 0]);
});

test('risky rule of the rear tray profile', () => {
  // a cut top quarter makes every free quarter risky
  for (const q of [1, 2, 3]) assert.equal(isRisky(q, [true, false, false, false], A4, REAR), true);
  for (const q of [0, 2, 3]) assert.equal(isRisky(q, [false, true, false, false], A4, REAR), true);
  // a cut bottom quarter makes the other bottom quarter risky, not the top ones
  assert.equal(isRisky(3, [false, false, true, false], A4, REAR), true);
  assert.equal(isRisky(2, [false, false, false, true], A4, REAR), true);
  assert.equal(isRisky(0, [false, false, true, false], A4, REAR), false);
  assert.equal(isRisky(1, [false, false, false, true], A4, REAR), false);
  // nothing cut, nothing risky
  for (const q of [0, 1, 2, 3]) assert.equal(isRisky(q, F, A4, REAR), false);
});

test('other risk rules', () => {
  assert.equal(isRisky(3, [false, false, true, false], A4, FRONT), false);
  assert.equal(isRisky(3, [true, false, false, false], A4, FRONT), true);
  assert.equal(isRisky(3, [true, false, true, false], A4, NONE), false);
});

test('empty list still shows the sheet in the printer', () => {
  const P = plan({ labels: [], paper: A4, printer: REAR, used: F });
  assert.equal(P.length, 1);
  assert.equal(P[0].first, true);
  assert.equal(printed(P).length, 0);
});

test('1 to 9 labels on full sheets', () => {
  for (let n = 1; n <= 9; n++) {
    const P = plan({ labels: L(n), paper: A4, printer: REAR, used: F });
    assert.equal(P.length, Math.ceil(n / 4), `sheets for ${n}`);
    assert.equal(P.reduce((a, s) => a + slotsOf(s).length, 0), n);
    assert.deepEqual(slotsOf(P[0]).sort(), [2, 3, 0, 1].slice(0, Math.min(n, 4)).sort());
  }
});

test('labels keep their order across sheets', () => {
  const labels = L(6);
  const P = plan({ labels, paper: A4, printer: REAR, used: F });
  const seq = P.flatMap((s) => fillOrder(A4, REAR).filter((q) => s.slots[q]).map((q) => s.slots[q].id));
  assert.deepEqual(seq, labels.map((l) => l.id));
});

test('bottom left cut: next label goes top left, bottom right is skipped', () => {
  const P = plan({ labels: L(1), paper: A4, printer: REAR, used: [false, false, true, false] });
  assert.deepEqual(slotsOf(P[0]), [0]);
  const P2 = plan({ labels: L(3), paper: A4, printer: REAR, used: [false, false, true, false] });
  assert.deepEqual(slotsOf(P2[0]).sort(), [0, 1]);
  assert.deepEqual(slotsOf(P2[1]), [2]);
  assert.equal(P2[1].first, false);
});

test('allow risky uses the risky slots', () => {
  const P = plan({ labels: L(1), paper: A4, printer: REAR, used: [false, false, true, false], allowRisky: true });
  assert.deepEqual(slotsOf(P[0]), [3]);
});

test('no room on the sheet in the printer: labels move to a new sheet', () => {
  const P = plan({ labels: L(2), paper: A4, printer: REAR, used: [true, false, false, false] });
  assert.equal(slotsOf(P[0]).length, 0);
  assert.equal(P[0].first, true);
  assert.deepEqual(slotsOf(P[1]).sort(), [2, 3]);
  assert.equal(printed(P).length, 1);
});

test('A6: one label per piece, nothing tracked', () => {
  const P = plan({ labels: L(3), paper: A6, printer: REAR, used: [true, true, true, true] });
  assert.equal(P.length, 3);
  assert.ok(P.every((s) => !s.first && slotsOf(s).length === 1));
  assert.deepEqual(nextPaperState(P, A6), [false]);
});

test('paper state after printing', () => {
  let P = plan({ labels: L(1), paper: A4, printer: REAR, used: F });
  assert.deepEqual(nextPaperState(P, A4), [false, false, true, false]);
  P = plan({ labels: L(2), paper: A4, printer: REAR, used: F });
  assert.deepEqual(nextPaperState(P, A4), [false, false, true, true]);
  // a full sheet starts over
  P = plan({ labels: L(4), paper: A4, printer: REAR, used: F });
  assert.deepEqual(nextPaperState(P, A4), F);
  // overflow: the last printed sheet is the one left in the printer
  P = plan({ labels: L(5), paper: A4, printer: REAR, used: F });
  assert.deepEqual(nextPaperState(P, A4), [false, false, true, false]);
  // with the old sheet skipped, its cuts are forgotten
  P = plan({ labels: L(1), paper: A4, printer: REAR, used: [true, false, false, false] });
  assert.deepEqual(nextPaperState(P, A4), [false, false, true, false]);
});

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test('label size and position: A4 quarter and A6 match the original app', () => {
  // a 10×15 label (2:3) in a 95 × 138.5 mm box is height-limited
  const l = { w: 1200, h: 1800 };
  let r = placeLabel(l, 2, A4);
  near(r.h, 138.5);
  near(r.w, (138.5 * 2) / 3);
  near(r.x, (105 - r.w) / 2);
  near(r.y, 148.5 + (148.5 - 138.5) / 2);
  r = placeLabel(l, 0, A6);
  near(r.h, 140);
  near(r.x, (105 - r.w) / 2);
  // a wide label is width-limited
  r = placeLabel({ w: 2000, h: 1000 }, 3, A4);
  near(r.w, 95);
  near(r.x, 105 + 5);
});

test('cut lines only inside the sheet', () => {
  const P = plan({ labels: L(1), paper: A4, printer: REAR, used: F });
  const lines = cutLines(P[0], A4);
  assert.deepEqual(lines, [
    { x1: 105, y1: 148.5, x2: 105, y2: 297 },
    { x1: 0, y1: 148.5, x2: 105, y2: 148.5 },
  ]);
  assert.deepEqual(cutLines(plan({ labels: L(1), paper: A6, printer: REAR, used: [] })[0], A6), []);
});

test('slot names, and how they look in the tray turned 180°', () => {
  assert.deepEqual(slotPlace(2, A4), { v: 'bottom', h: 'left' });
  assert.deepEqual(slotPlace(2, A4, 180), { v: 'top', h: 'right' });
  assert.deepEqual(slotPlace(3, A4, 180), { v: 'top', h: 'left' });
  assert.deepEqual(slotPlace(0, A4, 180), { v: 'bottom', h: 'right' });
  assert.deepEqual(slotPlace(1, HALF), { v: 'bottom', h: null });
  assert.deepEqual(slotPlace(0, A6), { v: null, h: null });
});
