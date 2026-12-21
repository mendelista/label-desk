# Third-party notices

Label Desk ships these libraries and fonts in `vendor/` so it works without a CDN and offline.

| Component | Version | License | Files | Source |
| --- | --- | --- | --- | --- |
| pdf.js (pdfjs-dist) | 6.5.438 | Apache License 2.0 | `vendor/pdfjs/` (license: `vendor/pdfjs/LICENSE`, wasm decoders: `vendor/pdfjs/wasm/LICENSE_*`) | https://github.com/mozilla/pdf.js |
| jsPDF | 4.2.1 | MIT | `vendor/jspdf/` (license: `vendor/jspdf/LICENSE`) | https://github.com/parallax/jsPDF |
| Oswald | Fontsource 5.3.1 | SIL Open Font License 1.1 | `vendor/fonts/oswald-*` (license: `vendor/fonts/OFL-Oswald.txt`) | https://github.com/googlefonts/OswaldFont |
| Inter | Fontsource 5.3.2 | SIL Open Font License 1.1 | `vendor/fonts/inter-*` (license: `vendor/fonts/OFL-Inter.txt`) | https://github.com/rsms/inter |

To update a library, download the new package from npm (`npm pack pdfjs-dist` or `npm pack jspdf`), copy the same files over, update this table and the cache version in `sw.js`.
