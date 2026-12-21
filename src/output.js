// Output: a PDF in exact millimetres. Printing goes through the PDF only: the browser's
// own print of an HTML page (window.print) adds printer margins and rounding, which
// pushed labels off the sheet and onto a second page. A PDF printed at 100% does not.

import { placeLabel, cutLines, printed } from './layout.js';

/** Everything that goes on each printed page, in mm.  */
export function pages(sheets, paper) {
  return printed(sheets).map((sh) => ({
    w: paper.w,
    h: paper.h,
    images: Object.entries(sh.slots).map(([q, l]) => ({ label: l, ...placeLabel(l, +q, paper) })),
    lines: cutLines(sh, paper),
  }));
}

/** Build the PDF with jsPDF. jsPDF is passed in so this file stays testable. */
export function buildPdf(sheets, paper, jsPDF) {
  const P = pages(sheets, paper);
  if (!P.length) return null;
  const format = paper.pdfFormat || [paper.w, paper.h];
  const doc = new jsPDF({ unit: 'mm', format, orientation: 'portrait', compress: true });
  P.forEach((pg, k) => {
    if (k) doc.addPage(format, 'portrait');
    for (const im of pg.images) doc.addImage(im.label.src, 'PNG', im.x, im.y, im.w, im.h, undefined, 'FAST');
    if (pg.lines.length) {
      doc.setDrawColor(175);
      doc.setLineWidth(0.15);
      doc.setLineDashPattern([2, 2], 0);
      for (const l of pg.lines) doc.line(l.x1, l.y1, l.x2, l.y2);
    }
  });
  return doc;
}
