import { PAPERS, PRINTERS, DEFAULT_PROCESS, paperOf, printerOf } from './profiles.js';
import { plan, printed, isRisky, nextPaperState, placeLabel, normUsed, slotPlace, grid } from './layout.js';
import { buildPdf } from './output.js';
import { readPdf, readImg, isPdf, rotate, cleanName } from './process.js';
import * as store from './storage.js';
import * as folder from './folder.js';
import { LANGS, pickLang } from './i18n/index.js';

// Refuse to run inside another site's frame (clickjacking).
if (window.top !== window.self) {
  document.documentElement.textContent = '';
  throw new Error('Label Desk does not run inside a frame');
}

let S = store.load();
let T = LANGS[pickLang(S.lang)];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (v, of) => +((v / of) * 100).toFixed(4) + '%';
const today = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const paper = () => paperOf(S.paper);
const printer = () => printerOf(S.printer);
const currentPlan = () => plan({ labels: S.labels, paper: paper(), printer: printer(), used: S.used, allowRisky: S.risky });

function msg(text, err, id = 'msg') {
  const m = $(id);
  m.textContent = text || '';
  m.className = 'msg' + (err ? ' err' : '');
}
function save() {
  if (!store.save(S)) msg(T.saveFailed, true);
}

// ---------- static text ----------
function applyLang() {
  const code = pickLang(S.lang);
  T = LANGS[code];
  document.documentElement.lang = code;
  document.title = T.title;
  document.querySelectorAll('[data-t]').forEach((el) => {
    const v = T[el.dataset.t];
    if (typeof v === 'string') el.textContent = v;
  });
  $('lang').textContent = T.switchLang;
  $('lang').setAttribute('aria-label', T.switchLangLabel);
  $('paper').innerHTML = Object.keys(PAPERS).map((k) => `<option value="${k}">${esc(T.papers[k])}</option>`).join('');
  $('printer').innerHTML = Object.keys(PRINTERS).map((k) => `<option value="${k}">${esc(T.printers[k])}</option>`).join('');
  render();
  folderUi();
}

// ---------- adding labels ----------
async function addFiles(files, names = []) {
  let added = 0;
  const bad = [];
  const big = [];
  for (const [k, f] of files.entries()) {
    const file = names[k] || (await folder.match(f));
    msg(T.reading(f.name));
    try {
      const parts = isPdf(f) ? await readPdf(f, S.process) : await readImg(f, S.process);
      parts.forEach((p, i) => {
        S.labels.push({ id: newId(), name: cleanName(f.name, T.fileLabel) + (parts.length > 1 ? ` (${i + 1})` : ''), file: file || null, ...p });
        added++;
      });
      if (!parts.length) bad.push(f.name);
    } catch (e) {
      console.error(e);
      (e && e.message === 'too-big' ? big : bad).push(f.name);
    }
  }
  save();
  render();
  const fail = bad.length || big.length;
  msg([added ? T.added(added) : '', bad.length ? T.unreadable(bad.join(', ')) : '', big.length ? T.tooBig(big.join(', ')) : ''].filter(Boolean).join(' '), fail && !added);
}

// ---------- drawing ----------
function placeWords(q, turn) {
  const p = slotPlace(q, paper(), turn);
  return T.placeJoin(p.v && T.place[p.v], p.h && T.place[p.h]);
}

function sheetHtml(sh, k, P) {
  const pa = paper();
  const pr = printer();
  const g = grid(pa);
  const single = pa.slots.length === 1;
  let cap;
  if (single) cap = Object.keys(sh.slots).length ? T.piece(k + 1) : T.pieceEmpty;
  else if (sh.first) cap = normUsed(S.used, pa).some(Boolean) ? T.sheetInPrinter : T.sheet1;
  else cap = T.newSheet;
  if (sh.first && S.labels.length && !Object.keys(sh.slots).length && P.length > 1) cap += ' ' + T.noRoom;

  const slots = pa.slots
    .map((s, q) => {
      const l = sh.slots[q];
      const cut = sh.base[q];
      const risk = !l && !cut && !S.risky && isRisky(q, sh.base, pa, pr);
      const cls = ['q', cut ? 'cut' : risk ? 'risk' : '', g[q].col < g[q].cols - 1 ? 'edge-r' : '', g[q].row < g[q].rows - 1 ? 'edge-b' : ''].join(' ');
      const style = `left:${pct(s.x, pa.w)};top:${pct(s.y, pa.h)};width:${pct(s.w, pa.w)};height:${pct(s.h, pa.h)}`;
      let inner;
      if (l) {
        const r = placeLabel(l, q, pa);
        inner = `<img alt="${esc(l.name)}" src="${esc(l.src)}" style="left:${pct(r.x - s.x, s.w)};top:${pct(r.y - s.y, s.h)};width:${pct(r.w, s.w)};height:${pct(r.h, s.h)}">`;
      } else inner = cut ? T.cut : risk ? T.risky : single ? T.addLabel : T.free;
      if (sh.first) {
        const what = l ? esc(l.name) : inner;
        return `<button type="button" class="${cls}" style="${style}" data-q="${q}" aria-label="${esc(T.slotAria(placeWords(q, 0), what))}">${inner}</button>`;
      }
      return `<div class="${cls}" style="${style}">${inner}</div>`;
    })
    .join('');
  return `<div class="sheetbox${single ? ' single' : ''}"><div class="cap">${esc(cap)}</div><div class="sheet" style="aspect-ratio:${pa.w}/${pa.h}">${slots}</div></div>`;
}

function render() {
  const pa = paper();
  $('paper').value = pa.id;
  $('printer').value = printer().id;
  $('printer').closest('.field').hidden = !pa.track;
  $('risk').checked = S.risky;
  $('riskrow').hidden = !pa.track;
  $('fresh').hidden = !pa.track;
  $('empty').hidden = !!S.labels.length;

  $('list').innerHTML = S.labels
    .map(
      (l, k) => `<li><img alt="" src="${esc(l.src)}"><div><div class="nm">${esc(l.name)}</div><div class="sm">${esc(T.queuePos(k + 1))}${l.file ? ' · ' + esc(T.fromFolder) : ''}</div></div><div class="ic">` +
        `<button type="button" data-up="${k}" aria-label="${esc(T.up)}" ${k ? '' : 'disabled'}>↑</button>` +
        `<button type="button" data-dn="${k}" aria-label="${esc(T.down)}" ${k < S.labels.length - 1 ? '' : 'disabled'}>↓</button>` +
        `<button type="button" data-rot="${k}" aria-label="${esc(T.rotate)}">↻</button>` +
        `<button type="button" data-rm="${k}" aria-label="${esc(T.remove)}">×</button></div></li>`,
    )
    .join('');

  $('hist').innerHTML = S.hist.length
    ? S.hist.slice(0, 30).map((h) => `<li>${esc(h.name)} · ${esc(h.date)} · ${esc(T.paperSize[h.paper] || h.paper)}</li>`).join('')
    : `<li>${esc(T.none)}</li>`;

  const P = currentPlan();
  const shown = pa.track ? P : P.length ? P : [];
  $('sheets').innerHTML = shown.map((sh, k) => sheetHtml(sh, k, P)).join('');
  $('legend').textContent = pa.track ? T.legendTrack : T.legendSingle(pa.w, pa.h);
  $('how').innerHTML = howText(P);

  const has = !!S.labels.length;
  $('dl').disabled = !has;
  $('done').disabled = !has;
  $('done').textContent = S.deleteAfter && S.labels.some((l) => l.file) && folder.supported() ? T.doneDelete : T.done;
}

function howText(P) {
  if (!S.labels.length) return `<p class="msg">${esc(T.howEmpty)}</p>`;
  const pa = paper();
  const pr = printer();
  const L = T.load[pr.load] || T.load.generic;
  const steps = [];
  if (!pa.track) {
    steps.push(L.single);
    if (P.length > 1) steps.push(T.piecesTotal(P.length));
  } else {
    const sh = P[0];
    const cuts = pa.slots.map((_, q) => q).filter((q) => sh.base[q]);
    if (!Object.keys(sh.slots).length) steps.push(`<span class="warn">${esc(T.noRoomStep)}</span>`);
    else if (cuts.length) steps.push(L.cut(cuts.map((q) => esc(placeWords(q, pr.trayTurn))).join(T.joinAnd)));
    else steps.push(L.full);
    const used = printed(P);
    if (used.length > 1) steps.push(T.pagesTotal(used.length));
    if (S.risky && cuts.length) steps.push(`<span class="warn">${esc(T.riskyWarn)}</span>`);
  }
  steps.push(T.printStep(T.paperSize[pa.id]));
  steps.push(pa.track ? T.afterStepTrack : T.afterStep);
  return `<h3>${esc(T.how)}</h3><ol>${steps.map((s) => `<li>${s}</li>`).join('')}</ol>`;
}

// ---------- download ----------
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

$('dl').onclick = () => {
  if (!window.jspdf) return msg(T.jspdfFailed, true, 'dlmsg');
  const doc = buildPdf(currentPlan(), paper(), window.jspdf.jsPDF);
  if (!doc) return;
  const name = `${T.pdfName}_${paper().tag}_${today()}.pdf`;
  download(doc.output('blob'), name);
  msg(T.downloaded(name), false, 'dlmsg');
};

// ---------- printed ----------
$('done').onclick = async () => {
  const P = currentPlan();
  const pa = paper();
  let tail = '';
  const files = [...new Set(S.labels.map((l) => l.file).filter(Boolean))];
  if (S.deleteAfter && files.length && folder.supported()) {
    if (window.confirm(T.confirmDelete(files.join('\n')))) {
      try {
        if ((await folder.permission(true)) === 'granted') {
          const r = await folder.remove(files);
          if (r.gone) tail += T.deleted(r.gone);
          if (r.failed) tail += T.notDeleted(r.failed);
        } else tail += ' ' + T.folderDenied;
      } catch (e) {
        tail += ' ' + T.folderError;
      }
    }
  }
  const d = today();
  S.labels.forEach((l) => S.hist.unshift({ name: l.name, date: d, paper: pa.id }));
  S.hist = S.hist.slice(0, store.HIST_MAX);
  if (pa.track) S.used = nextPaperState(P, pa);
  S.labels = [];
  save();
  render();
  folderUi();
  msg((pa.track ? T.clearedTrack : T.cleared) + tail, false, 'dlmsg');
};

$('fresh').onclick = () => {
  S.used = paper().slots.map(() => false);
  save();
  render();
};

// ---------- controls ----------
$('paper').onchange = (e) => {
  S.paper = e.target.value;
  S.used = paper().slots.map(() => false);
  save();
  render();
};
$('printer').onchange = (e) => {
  S.printer = e.target.value;
  save();
  render();
};
$('risk').onchange = (e) => {
  S.risky = e.target.checked;
  save();
  render();
};
$('lang').onclick = () => {
  S.lang = pickLang(S.lang) === 'tr' ? 'en' : 'tr';
  save();
  applyLang();
};
$('file').onchange = (e) => {
  addFiles([...e.target.files]);
  e.target.value = '';
};
const dr = $('drop');
['dragenter', 'dragover'].forEach((t) => dr.addEventListener(t, (e) => { e.preventDefault(); dr.classList.add('over'); }));
['dragleave', 'drop'].forEach((t) => dr.addEventListener(t, (e) => { e.preventDefault(); dr.classList.remove('over'); }));
dr.addEventListener('drop', (e) => addFiles([...e.dataTransfer.files]));

$('list').onclick = async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const L = S.labels;
  if (b.dataset.rm != null) L.splice(+b.dataset.rm, 1);
  else if (b.dataset.up != null) { const k = +b.dataset.up; [L[k - 1], L[k]] = [L[k], L[k - 1]]; }
  else if (b.dataset.dn != null) { const k = +b.dataset.dn; [L[k + 1], L[k]] = [L[k], L[k + 1]]; }
  else if (b.dataset.rot != null) { const k = +b.dataset.rot; Object.assign(L[k], await rotate(L[k])); }
  save();
  render();
};
$('sheets').onclick = (e) => {
  const b = e.target.closest('button[data-q]');
  if (!b) return;
  const q = +b.dataset.q;
  S.used = normUsed(S.used, paper());
  S.used[q] = !S.used[q];
  save();
  render();
};

// ---------- settings ----------
function settingsUi() {
  $('edge').value = S.process.edge;
  $('bw').value = S.process.bw;
  $('mono').checked = S.process.mono;
  $('delete-after').checked = S.deleteAfter;
}
const clamp = (v, d) => (Number.isFinite(v) && v >= 1 && v <= 254 ? Math.round(v) : d);
$('edge').onchange = (e) => { S.process.edge = clamp(+e.target.value, DEFAULT_PROCESS.edge); settingsUi(); save(); };
$('bw').onchange = (e) => { S.process.bw = clamp(+e.target.value, DEFAULT_PROCESS.bw); settingsUi(); save(); };
$('mono').onchange = (e) => { S.process.mono = e.target.checked; save(); };
$('delete-after').onchange = (e) => { S.deleteAfter = e.target.checked; save(); render(); };
$('export').onclick = () => download(new Blob([store.exportSettings(S)], { type: 'application/json' }), 'label-desk-settings.json');
$('import-file').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    S = store.importSettings(S, await f.text());
    save();
    settingsUi();
    applyLang();
    msg(T.importOk, false, 'setmsg');
  } catch (err) {
    msg(T.importBad, true, 'setmsg');
  }
};
$('reset').onclick = () => {
  const d = store.defaults();
  for (const k of store.SETTING_KEYS) S[k] = d[k];
  S.used = normUsed(S.used, paper());
  save();
  settingsUi();
  applyLang();
};

$('wipe').onclick = async () => {
  if (!window.confirm(T.confirmWipe)) return;
  store.wipe();
  await folder.forget();
  S = store.load();
  settingsUi();
  applyLang();
  $('folder-list').innerHTML = '';
  msg(T.wiped, false, 'setmsg');
};

// ---------- folder (Chrome / Edge only) ----------
let folderRows = [];
const fmtTime = (m) => {
  const d = new Date(m);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

async function folderUi() {
  if (!folder.supported()) return;
  $('folder').hidden = false;
  $('delete-box').hidden = false;
  const d = await folder.saved();
  $('folder-pick').textContent = d ? T.changeFolder : T.pickFolder;
  $('folder-add').hidden = !d;
  $('folder-hint').textContent = d ? T.folderName(d.name) : T.folderHint;
}

$('folder-pick').onclick = async () => {
  try {
    await folder.choose();
    await folderUi();
    showFolder();
  } catch (e) {
    if (e && e.name !== 'AbortError') msg(T.folderError, true);
  }
};

async function showFolder() {
  const box = $('folder-list');
  box.innerHTML = `<p class="msg">${esc(T.folderReading)}</p>`;
  try {
    if ((await folder.permission(true)) !== 'granted') {
      box.innerHTML = '';
      return msg(T.folderDenied, true);
    }
    const have = new Set(S.labels.map((l) => l.file).filter(Boolean));
    folderRows = (await folder.listPdfs()).filter((r) => !have.has(r.name));
    if (!folderRows.length) {
      box.innerHTML = `<p class="msg">${esc(T.folderNone)}</p>`;
      return;
    }
    const now = Date.now();
    box.innerHTML =
      '<ul class="pick">' +
      folderRows.map((r, i) => `<li><label><input type="checkbox" data-i="${i}" ${now - r.modified < 864e5 ? 'checked' : ''}><span>${esc(r.name)}</span><small>${fmtTime(r.modified)}</small></label></li>`).join('') +
      `</ul><div class="acts"><button class="btn main small" type="button" id="folder-ok">${esc(T.addPicked)}</button><button class="btn small" type="button" id="folder-close">${esc(T.close)}</button></div>`;
  } catch (e) {
    box.innerHTML = '';
    msg(T.folderError, true);
  }
}
$('folder-add').onclick = showFolder;

$('folder-list').onclick = async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const box = $('folder-list');
  if (b.id === 'folder-close') { box.innerHTML = ''; return; }
  if (b.id !== 'folder-ok') return;
  const pick = [...box.querySelectorAll('input:checked')].map((i) => folderRows[+i.dataset.i]);
  if (!pick.length) return msg(T.pickFirst);
  box.innerHTML = '';
  const files = [], names = [];
  for (const r of pick) {
    try {
      files.push(await folder.readFile(r.name));
      names.push(r.name);
    } catch (err) {
      msg(T.folderError, true);
    }
  }
  if (files.length) addFiles(files, names);
};

// ---------- start ----------
settingsUi();
applyLang();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
// Installed app: PDFs opened with Label Desk from the file manager.
if ('launchQueue' in window) {
  window.launchQueue.setConsumer(async (p) => {
    if (p.files && p.files.length) addFiles(await Promise.all(p.files.map((h) => h.getFile())));
  });
}
