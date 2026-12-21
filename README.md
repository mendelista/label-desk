# Label Desk

**Print shipping labels on a normal printer without wasting paper.**

Marketplaces and carriers hand you shipping labels sized for 10 × 15 cm (4 × 6 in) thermal printers. Printing one on a whole A4 sheet wastes the sheet; shrinking it by hand takes time. Label Desk crops the label, sharpens the barcode, and places it on a quarter of an A4 sticker sheet (or an A6 piece), remembering which parts of the sheet you have already cut off.

**[Open Label Desk](https://mendelista.github.io/label-desk/)** · [Türkçe](README.tr.md)

![Label Desk with three labels on a partly used A4 sheet](docs/screenshot.png)

## Features

- **Drop in PDFs or images.** Every page of a multi-page PDF becomes its own label.
- **Automatic crop and sharpen.** Finds the label on the page, trims the white space, and turns it black and white so barcodes stay crisp.
- **Several paper layouts:** A4 quarters, A4 halves, A6, US Letter quarters, 4 × 6 in.
- **Paper tracking.** Tap the parts of the sheet already cut off; the next labels go to the parts that are left, and the app tells you how to load the cut sheet.
- **Printer profiles.** Some printers jam on a sheet whose leading edge is cut. The default profile fills the bottom half first and skips risky parts; you can switch to a front tray profile or turn the rule off.
- **Exact PDF output.** Sizes are in millimetres; print at 100 % and the label comes out at the size you see.
- **Private by design.** Everything runs in your browser. Labels are never uploaded, there is no server, no account and no analytics.
- **Works offline** and can be installed as an app (PWA).
- **Read from a folder** (Chrome and Edge on desktop): pick your Downloads folder once, then add new label PDFs with one click, and optionally delete them after printing.
- English and Turkish.

## How to use

1. Add labels: drop PDFs or images, or choose them.
2. Put them in order with ↑ ↓, turn one with ↻ if needed.
3. Pick the paper. On a partly used sheet, tap the parts already cut off.
4. Download the PDF and print it with **scale 100 % / Actual size** and **"Fit to page" off**.
5. Press **Printed, clear the list**. The sheet state is updated for next time.

## Tested with

Labels from Amazon and Hepsiburada (Turkey). Labels from other marketplaces and carriers should work as long as the PDF contains the label as an image or vector drawing. If one does not, please [open an issue](../../issues/new/choose) (blank out any personal data first).

## Run it locally

No build step and no dependencies. Serve the folder with any static web server:

```sh
python3 -m http.server 8080
# then open http://localhost:8080
```

Opening `index.html` straight from disk will not work, because browsers block ES modules and web workers on `file://`.

Run the tests (Node 20 or newer):

```sh
npm test
```

## How it works

| File | What it does |
| --- | --- |
| `src/process.js` | Renders each PDF page with pdf.js, finds the label's border, crops and thresholds it to a PNG |
| `src/layout.js` | Placement rules: fill order, risky parts, sheet state after printing (pure functions, tested) |
| `src/profiles.js` | Paper and printer profiles. Add a new paper size or printer here |
| `src/output.js` | Builds the PDF with jsPDF from the same plan the preview shows |
| `src/folder.js` | Optional folder access (File System Access API) |
| `src/storage.js` | Saves the list and settings in `localStorage` |
| `src/i18n/` | English and Turkish text |

Third-party code lives in `vendor/` (pdf.js, jsPDF, Oswald and Inter fonts) so the app needs no CDN. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Known limits

- Anything dark on the page besides the label (a logo, a note) is kept inside the crop, so the label gets smaller. Raise the border threshold in Settings or crop the PDF first.
- Black-and-white conversion drops light grey areas. Turn it off in Settings for coloured labels.
- Labels are stored in the browser, so each browser and device has its own list.

## Contributing

Bug reports, new paper sizes, printer profiles and translations are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Amazon, Hepsiburada and other names are trademarks of their owners; this project is not affiliated with them.
