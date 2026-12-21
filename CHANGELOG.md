# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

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
