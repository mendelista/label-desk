// Offline support. The app shell is cached on install; everything else under this
// site (PDF fonts, cmaps, wasm) is cached the first time it is used.
// The Pages workflow replaces VERSION with the commit id on every deploy, so returning
// visitors always get the new files. The value here is only used when running locally.
const VERSION = 'label-desk-v0.1.0';
const SHELL = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'src/app.js',
  'src/layout.js',
  'src/output.js',
  'src/process.js',
  'src/profiles.js',
  'src/storage.js',
  'src/folder.js',
  'src/i18n/index.js',
  'src/i18n/en.js',
  'src/i18n/tr.js',
  'vendor/fonts/fonts.css',
  'vendor/pdfjs/pdf.min.mjs',
  'vendor/pdfjs/pdf.worker.min.mjs',
  'vendor/jspdf/jspdf.umd.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
