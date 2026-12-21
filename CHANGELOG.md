# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Security
- Content Security Policy: only the app's own scripts, styles, fonts and workers can load.
- Stored labels are checked when loaded; anything that is not an app-made PNG is dropped, and image sources are escaped.
- The app refuses to run inside another site's frame.
- Limits for huge files: at most 50 PDF pages and 50 megapixels per page or image.
- "Delete after printing" only matches dropped PDF files with the folder.
- New "Delete all saved data" button in the settings.
- The service worker cache gets a new name on every deploy, so fixes reach returning visitors.
- GitHub Actions: no saved checkout credentials; Dependabot keeps the actions up to date.

## [0.1.0] - 2026-12-21

First public version, rebuilt from a personal single-file tool.

### Added
- Paper profiles: A4 quarters, A4 halves, A6, US Letter quarters, 4 × 6 in.
- Printer profiles with configurable fill order and "risky part" rules.
- Settings for border and black-and-white thresholds, with export and import.
- Turn a label 90°.
- English (default) and Turkish interface.
- Works offline and installs as an app (PWA); opens PDFs from the file manager when installed.
- Add labels from a chosen folder and optionally delete them after printing (Chrome and Edge).
- Tests for placement and output, run on every push.

### Changed
- pdf.js 6.5 and jsPDF 4.2 are bundled in the repository instead of loaded from a CDN; fonts are bundled too.
- PDF pages are read in a web worker, so large files no longer freeze the page.

### Removed
- Direct printing from the page. Printing the page through the browser added printer margins that pushed labels onto a second page; printing the downloaded PDF at 100 % is exact.
