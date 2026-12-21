// Reading labels: render each PDF page or image, crop away the blank margin,
// and sharpen it to black and white. Everything runs in the browser.

import { DEFAULT_PROCESS } from './profiles.js';

const PDFJS = new URL('../vendor/pdfjs/', import.meta.url).href;
let pdfjsLib = null;

async function pdfjs() {
  if (!pdfjsLib) {
    pdfjsLib = await import('../vendor/pdfjs/pdf.min.mjs');
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  }
  return pdfjsLib;
}

// Limits against huge or hostile files that would freeze the tab.
export const MAX_PAGES = 50;
export const MAX_PIXELS = 50e6;
const tooBig = () => new Error('too-big');

const luma = (d, i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;

/**
 * Find the label's border (the box around every pixel darker than opts.edge),
 * crop to it with a small margin, and optionally turn it black and white.
 * Returns {src, w, h} or null for a blank page.
 */
export function trim(cv, opts = {}) {
  const o = { ...DEFAULT_PROCESS, ...opts };
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const { width: W, height: H } = cv;
  const d = ctx.getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (d[i + 3] > 40 && luma(d, i) < o.edge) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  const p = Math.round(Math.max(W, H) * 0.004);
  x0 = Math.max(0, x0 - p);
  y0 = Math.max(0, y0 - p);
  x1 = Math.min(W - 1, x1 + p);
  y1 = Math.min(H - 1, y1 + p);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const img = ctx.getImageData(x0, y0, w, h);
  const a = img.data;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] < 40) {
      a[i] = a[i + 1] = a[i + 2] = 255;
    } else if (o.mono) {
      a[i] = a[i + 1] = a[i + 2] = luma(a, i) >= o.bw ? 255 : 0;
    }
    a[i + 3] = 255;
  }
  out.getContext('2d').putImageData(img, 0, 0);
  return { src: out.toDataURL('image/png'), w, h };
}

function whiteCanvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#fff';
  c.fillRect(0, 0, w, h);
  return cv;
}

/** Every page of a PDF becomes one label. */
export async function readPdf(file, opts) {
  const lib = await pdfjs();
  const task = lib.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    enableScripting: false,
    cMapUrl: PDFJS + 'cmaps/',
    cMapPacked: true,
    standardFontDataUrl: PDFJS + 'standard_fonts/',
    wasmUrl: PDFJS + 'wasm/',
    iccUrl: PDFJS + 'iccs/',
  });
  const pdf = await task.promise;
  const res = [];
  try {
    if (pdf.numPages > MAX_PAGES) throw tooBig();
    for (let n = 1; n <= pdf.numPages; n++) {
      const pg = await pdf.getPage(n);
      const scale = Math.min(4.2, 3600 / pg.getViewport({ scale: 1 }).height);
      const vp = pg.getViewport({ scale });
      if (vp.width * vp.height > MAX_PIXELS) throw tooBig();
      const cv = whiteCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
      await pg.render({ canvas: cv, viewport: vp, background: '#ffffff' }).promise;
      const t = trim(cv, opts);
      if (t) res.push(t);
      pg.cleanup();
    }
  } finally {
    task.destroy();
  }
  return res;
}

/** An image file becomes one label. */
export function readImg(file, opts) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      if (im.naturalWidth * im.naturalHeight > MAX_PIXELS) {
        URL.revokeObjectURL(u);
        return no(tooBig());
      }
      const cv = whiteCanvas(im.naturalWidth, im.naturalHeight);
      cv.getContext('2d').drawImage(im, 0, 0);
      URL.revokeObjectURL(u);
      const t = trim(cv, opts);
      t ? ok([t]) : no(new Error('blank'));
    };
    im.onerror = () => {
      URL.revokeObjectURL(u);
      no(new Error('unreadable'));
    };
    im.src = u;
  });
}

export const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

/** Turn a label 90° clockwise. Returns {src, w, h}. */
export function rotate(label) {
  return new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = im.naturalHeight;
      cv.height = im.naturalWidth;
      const c = cv.getContext('2d');
      c.translate(cv.width, 0);
      c.rotate(Math.PI / 2);
      c.drawImage(im, 0, 0);
      ok({ src: cv.toDataURL('image/png'), w: cv.width, h: cv.height });
    };
    im.onerror = () => no(new Error('unreadable'));
    im.src = label.src;
  });
}

/** A readable name from a file name: no extension, no leading hash, no underscores. */
export const cleanName = (n, fallback = 'Label') =>
  n.replace(/\.[^.]+$/, '').replace(/^[0-9a-f]{8}-/i, '').replace(/[_-]+/g, ' ').trim() || fallback;
