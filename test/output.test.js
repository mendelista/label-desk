import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAPERS, PRINTERS } from '../src/profiles.js';
import { plan } from '../src/layout.js';
import { pages, buildPdf } from '../src/output.js';

const L = (n) => Array.from({ length: n }, (_, i) => ({ id: 'l' + i, src: 'data:image/png;base64,x', w: 1200, h: 1800 }));

class FakePdf {
  constructor(o) { this.calls = [['new', o.format]]; }
  addPage(f) { this.calls.push(['page', f]); }
  addImage(src, t, x, y, w, h) { this.calls.push(['img', x, y, w, h]); }
  setDrawColor() {} setLineWidth() {} setLineDashPattern() {}
  line(...a) { this.calls.push(['line', ...a]); }
}

test('every printed page fits inside the paper', () => {
  for (const paper of Object.values(PAPERS)) {
    const P = plan({ labels: L(7), paper, printer: PRINTERS.rearTop, used: [] });
    for (const pg of pages(P, paper)) {
      assert.equal(pg.w, paper.w);
      assert.equal(pg.h, paper.h);
      for (const im of pg.images) {
        assert.ok(im.x >= 0 && im.y >= 0, paper.id);
        assert.ok(im.x + im.w <= paper.w + 1e-9 && im.y + im.h <= paper.h + 1e-9, paper.id);
      }
    }
  }
});

test('PDF has one page per printed sheet, in the right format', () => {
  const P = plan({ labels: L(5), paper: PAPERS.a4q, printer: PRINTERS.rearTop, used: [] });
  const doc = buildPdf(P, PAPERS.a4q, FakePdf);
  assert.equal(doc.calls.filter((c) => c[0] === 'new' || c[0] === 'page').length, 2);
  assert.equal(doc.calls[0][1], 'a4');
  assert.equal(doc.calls.filter((c) => c[0] === 'img').length, 5);
  const a6 = buildPdf(plan({ labels: L(2), paper: PAPERS.a6, printer: PRINTERS.rearTop, used: [] }), PAPERS.a6, FakePdf);
  assert.deepEqual(a6.calls[0], ['new', [105, 148]]);
});

test('no labels, no PDF', () => {
  assert.equal(buildPdf(plan({ labels: [], paper: PAPERS.a4q, printer: PRINTERS.rearTop, used: [] }), PAPERS.a4q, FakePdf), null);
});
