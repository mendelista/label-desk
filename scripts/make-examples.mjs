// Makes the sample label PDFs in examples/. Every name, address and code in them is made up.
// Run: npm i --no-save jspdf && node scripts/make-examples.mjs
import { jsPDF } from 'jspdf';
import { writeFileSync, mkdirSync } from 'node:fs';

const out = new URL('../examples/', import.meta.url);
mkdirSync(out, { recursive: true });

// A fake 100 × 150 mm label drawn at (ox, oy).
function label(doc, ox, oy, n) {
  doc.setDrawColor(0);
  doc.setLineWidth(0.6);
  doc.rect(ox + 2, oy + 2, 96, 146);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('SAMPLE LABEL', ox + 8, oy + 16);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(['FROM: Example Shop', '1 Sample Street, Example City'], ox + 8, oy + 26);
  doc.line(ox + 2, oy + 36, ox + 98, oy + 36);
  doc.setFontSize(14);
  doc.text(['TO: Jane Example', '42 Placeholder Road', 'Testville 00000'], ox + 8, oy + 46);
  doc.line(ox + 2, oy + 70, ox + 98, oy + 70);
  // barcode-like bars from a fixed pattern
  let x = ox + 10;
  for (let i = 0; x < ox + 90; i++) {
    const w = [0.4, 0.8, 1.2, 0.6][(i * 7 + n) % 4];
    if (i % 2 === 0) doc.rect(x, oy + 78, w, 34, 'F');
    x += w + 0.5;
  }
  doc.setFontSize(12);
  doc.text(`EXAMPLE-000${n}-NOT-A-REAL-PARCEL`, ox + 50, oy + 120, { align: 'center' });
  doc.setFontSize(9);
  doc.text('This label is made up and for testing only.', ox + 50, oy + 140, { align: 'center' });
}

// 1. A thermal-size label filling its own 4×6 in page (several pages)
let doc = new jsPDF({ unit: 'mm', format: [101.6, 152.4] });
for (let n = 1; n <= 3; n++) {
  if (n > 1) doc.addPage([101.6, 152.4], 'p');
  label(doc, 0.8, 1.2, n);
}
writeFileSync(new URL('sample-4x6-three-labels.pdf', out), Buffer.from(doc.output('arraybuffer')));

// 2. A label in the corner of an A4 page with lots of white space (the case cropping solves)
doc = new jsPDF({ unit: 'mm', format: 'a4' });
label(doc, 10, 10, 4);
writeFileSync(new URL('sample-a4-page-with-label.pdf', out), Buffer.from(doc.output('arraybuffer')));
console.log('examples written');
