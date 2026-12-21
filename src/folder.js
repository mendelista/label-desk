// Optional: read label PDFs straight from a folder the user picks, and delete them
// after printing. Uses the File System Access API, which only Chromium browsers
// (Chrome, Edge, Opera, Brave) have on desktop. Elsewhere this feature is hidden.

const DB = 'labelDesk';
const STORE = 'handles';
const KEY = 'folder';

export const supported = () => typeof window !== 'undefined' && 'showDirectoryPicker' in window;

function db() {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}

async function idb(mode, fn) {
  const d = await db();
  return new Promise((ok, no) => {
    const tx = d.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => ok(req && req.result);
    tx.onerror = () => no(tx.error);
  });
}

let dir = null;

/** The folder picked earlier, if any (permission may still need a click). */
export async function saved() {
  if (dir) return dir;
  try {
    dir = (await idb('readonly', (s) => s.get(KEY))) || null;
  } catch (e) {
    dir = null;
  }
  return dir;
}

export async function choose() {
  dir = await window.showDirectoryPicker({ id: 'label-desk', mode: 'readwrite', startIn: 'downloads' });
  await idb('readwrite', (s) => s.put(dir, KEY));
  return dir;
}

/** 'granted' | 'prompt' | 'denied'. With ask = true the browser may show its permission prompt. */
export async function permission(ask = false) {
  const d = await saved();
  if (!d) return 'denied';
  const opts = { mode: 'readwrite' };
  let st = await d.queryPermission(opts);
  if (st !== 'granted' && ask) st = await d.requestPermission(opts);
  return st;
}

/** PDFs in the folder, newest first: [{name, size, modified}]. */
export async function listPdfs(limit = 40) {
  const d = await saved();
  const rows = [];
  for await (const [name, h] of d.entries()) {
    if (h.kind !== 'file' || !/\.pdf$/i.test(name)) continue;
    try {
      const f = await h.getFile();
      rows.push({ name, size: f.size, modified: f.lastModified });
    } catch (e) {
      /* skip files we cannot read */
    }
  }
  rows.sort((a, b) => b.modified - a.modified);
  return rows.slice(0, limit);
}

export async function readFile(name) {
  const d = await saved();
  return (await d.getFileHandle(name)).getFile();
}

/**
 * Is a dropped file the same as one in the folder (same name and size)?
 * Only checks when permission was already given, so it never pops up a prompt.
 */
export async function match(file) {
  try {
    if (!/\.pdf$/i.test(file.name) || !supported() || (await permission(false)) !== 'granted') return null;
    const f = await readFile(file.name);
    return f.size === file.size ? file.name : null;
  } catch (e) {
    return null;
  }
}

/** Delete files by name. Returns {gone, failed}. A file already gone is not a failure. */
export async function remove(names) {
  const d = await saved();
  let gone = 0, failed = 0;
  for (const n of names) {
    try {
      await d.removeEntry(n);
      gone++;
    } catch (e) {
      if (e && e.name === 'NotFoundError') continue;
      failed++;
    }
  }
  return { gone, failed };
}

/** Forget the saved folder (and with it the browser's permission for it). */
export async function forget() {
  dir = null;
  try {
    await idb('readwrite', (s) => s.delete(KEY));
  } catch (e) {
    /* nothing saved */
  }
}

export const folderName = () => (dir ? dir.name : '');
