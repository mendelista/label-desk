// Placement rules. Pure functions: no DOM, no storage, so they can be tested in Node.
//
// "used" is an array with one boolean per slot of the paper: true means that part
// of the sheet in the printer has already been cut off.

const uniq = (a) => [...new Set(a)].sort((x, y) => x - y);

/** Row and column of every slot, counted from the top left. */
export function grid(paper) {
  const ys = uniq(paper.slots.map((s) => s.y));
  const xs = uniq(paper.slots.map((s) => s.x));
  return paper.slots.map((s) => ({ row: ys.indexOf(s.y), col: xs.indexOf(s.x), rows: ys.length, cols: xs.length }));
}

/** Index of the row that enters the printer first. */
export function feedRow(paper, printer) {
  const g = grid(paper);
  return printer.feedEdge === 'bottom' ? g[0].rows - 1 : 0;
}

/** Slots in fill order: the row farthest from the feed edge first, left to right. */
export function fillOrder(paper, printer) {
  const g = grid(paper);
  const fr = feedRow(paper, printer);
  return paper.slots
    .map((_, i) => i)
    .sort((a, b) => Math.abs(g[b].row - fr) - Math.abs(g[a].row - fr) || g[a].col - g[b].col);
}

/** Is free slot q risky to print on, given the cut slots in "used"? */
export function isRisky(q, used, paper, printer) {
  if (printer.riskRule === 'none') return false;
  const g = grid(paper);
  const fr = feedRow(paper, printer);
  if (used.some((u, i) => u && g[i].row === fr)) return true;
  if (printer.riskRule === 'feedEdgeAndRow' && used.some((u, i) => u && i !== q && g[i].row === g[q].row)) return true;
  return false;
}

export const blank = (paper) => paper.slots.map(() => false);

export function normUsed(used, paper) {
  const n = paper.slots.length;
  return Array.from({ length: n }, (_, i) => !!(Array.isArray(used) && used[i]));
}

/**
 * Place labels on sheets.
 * Returns [{ base, slots: {slotIndex: label}, first }]. "first" is the sheet already
 * in the printer (only for papers that track cut slots); later sheets are new and whole.
 * With no labels there is still one sheet, so the preview has something to show.
 */
export function plan({ labels, paper, printer, used, allowRisky = false }) {
  const order = fillOrder(paper, printer);
  const sheets = [];
  let base = paper.track ? normUsed(used, paper) : blank(paper);
  let first = paper.track;
  let i = 0;
  for (;;) {
    const free = order.filter((q) => !base[q] && (allowRisky || !isRisky(q, base, paper, printer)));
    const sh = { base, slots: {}, first };
    for (const q of free) {
      if (i >= labels.length) break;
      sh.slots[q] = labels[i++];
    }
    sheets.push(sh);
    if (i >= labels.length) break;
    if (!free.length && !first) break; // a whole sheet with no room: should never happen
    base = blank(paper);
    first = false;
  }
  return sheets;
}

/** Sheets that actually get printed. */
export const printed = (sheets) => sheets.filter((s) => Object.keys(s.slots).length);

/** State of the sheet left in the printer after printing. A full sheet starts over. */
export function nextPaperState(sheets, paper) {
  if (!paper.track) return blank(paper);
  const last = printed(sheets).pop();
  if (!last) return normUsed(sheets[0] && sheets[0].base, paper);
  const u = last.base.slice();
  for (const q of Object.keys(last.slots)) u[+q] = true;
  return u.every(Boolean) ? blank(paper) : u;
}

/** Where a label of w × h pixels goes inside slot q, in mm. Keeps the aspect ratio, centred. */
export function placeLabel(label, q, paper) {
  const s = paper.slots[q];
  const bw = s.w - 2 * paper.pad;
  const bh = s.h - 2 * paper.pad;
  const k = Math.min(bw / label.w, bh / label.h);
  const w = label.w * k;
  const h = label.h * k;
  return { x: s.x + (s.w - w) / 2, y: s.y + (s.h - h) / 2, w, h };
}

/** Dashed cutting guides around filled slots, only on edges inside the sheet. */
export function cutLines(sheet, paper) {
  if (!paper.cutLines) return [];
  const out = [];
  const seen = new Set();
  const eps = 0.01;
  const add = (x1, y1, x2, y2) => {
    const k = [x1, y1, x2, y2].map((v) => v.toFixed(2)).join(',');
    if (!seen.has(k)) {
      seen.add(k);
      out.push({ x1, y1, x2, y2 });
    }
  };
  for (const qs of Object.keys(sheet.slots)) {
    const s = paper.slots[+qs];
    if (s.x > eps) add(s.x, s.y, s.x, s.y + s.h);
    if (s.x + s.w < paper.w - eps) add(s.x + s.w, s.y, s.x + s.w, s.y + s.h);
    if (s.y > eps) add(s.x, s.y, s.x + s.w, s.y);
    if (s.y + s.h < paper.h - eps) add(s.x, s.y + s.h, s.x + s.w, s.y + s.h);
  }
  return out;
}

/**
 * Position of a slot in words: {v: 'top'|'middle'|'bottom'|null, h: 'left'|'right'|null}.
 * With turn = 180 it is where the slot appears in the tray, seen by the user.
 */
export function slotPlace(q, paper, turn = 0) {
  const g = grid(paper)[q];
  let row = g.row;
  let col = g.col;
  if (turn === 180) {
    row = g.rows - 1 - row;
    col = g.cols - 1 - col;
  }
  const v = g.rows < 2 ? null : row === 0 ? 'top' : row === g.rows - 1 ? 'bottom' : 'middle';
  const h = g.cols < 2 ? null : col === 0 ? 'left' : col === g.cols - 1 ? 'right' : 'middle';
  return { v, h };
}
