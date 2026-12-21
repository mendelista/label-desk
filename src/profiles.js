// Paper and printer profiles. All sizes are in millimetres.
//
// A paper profile describes the sheet and the slots a label can go into.
//   slots: rectangles {x, y, w, h} on the sheet
//   pad:   blank margin kept inside every slot
//   track: remember which slots were cut off the sheet in the printer
//   cutLines: draw dashed cutting guides between filled slots
//
// A printer profile describes how the printer pulls the sheet in.
//   feedEdge: which edge of the printed page enters the printer first ('top' | 'bottom')
//   riskRule: which free slots are risky on a partly cut sheet
//     'none'           every free slot can be used
//     'feedEdge'       if a slot on the feed edge is cut, the whole sheet is risky
//     'feedEdgeAndRow' as above, and a free slot sharing a row with a cut slot is risky too
//   trayTurn: how the sheet looks in the tray compared with the page (0 or 180 degrees)
//   load:     key of the loading instructions in the i18n files

const quarters = (w, h) => [
  { x: 0, y: 0, w: w / 2, h: h / 2 },
  { x: w / 2, y: 0, w: w / 2, h: h / 2 },
  { x: 0, y: h / 2, w: w / 2, h: h / 2 },
  { x: w / 2, y: h / 2, w: w / 2, h: h / 2 },
];

export const PAPERS = {
  a4q: { id: 'a4q', tag: 'A4', w: 210, h: 297, slots: quarters(210, 297), pad: 5, track: true, cutLines: true, pdfFormat: 'a4' },
  a4h: {
    id: 'a4h', tag: 'A4-half', w: 210, h: 297, pad: 5, track: true, cutLines: true, pdfFormat: 'a4',
    slots: [{ x: 0, y: 0, w: 210, h: 148.5 }, { x: 0, y: 148.5, w: 210, h: 148.5 }],
  },
  a6: { id: 'a6', tag: 'A6', w: 105, h: 148, slots: [{ x: 0, y: 0, w: 105, h: 148 }], pad: 4, track: false, cutLines: false },
  letterq: { id: 'letterq', tag: 'Letter', w: 215.9, h: 279.4, slots: quarters(215.9, 279.4), pad: 5, track: true, cutLines: true, pdfFormat: 'letter' },
  in4x6: { id: 'in4x6', tag: '4x6in', w: 101.6, h: 152.4, slots: [{ x: 0, y: 0, w: 101.6, h: 152.4 }], pad: 2, track: false, cutLines: false },
};

export const PRINTERS = {
  rearTop: { id: 'rearTop', feedEdge: 'top', riskRule: 'feedEdgeAndRow', trayTurn: 180, load: 'rearTop' },
  frontTray: { id: 'frontTray', feedEdge: 'top', riskRule: 'feedEdge', trayTurn: 0, load: 'generic' },
  noRule: { id: 'noRule', feedEdge: 'top', riskRule: 'none', trayTurn: 0, load: 'generic' },
};

export const DEFAULT_PAPER = 'a4q';
export const DEFAULT_PRINTER = 'rearTop';

export const DEFAULT_PROCESS = {
  edge: 160, // pixels darker than this mark the label's border
  bw: 170, // pixels at or above this become white, below it black
  mono: true, // turn the label black and white
};

export const paperOf = (id) => PAPERS[id] || PAPERS[DEFAULT_PAPER];
export const printerOf = (id) => PRINTERS[id] || PRINTERS[DEFAULT_PRINTER];
