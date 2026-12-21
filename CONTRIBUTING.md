# Contributing to Label Desk

Thanks for helping! Türkçe yazabilirsin; issues and pull requests in Turkish or English are both fine.

## Ways to help

- **Report a label that does not come out right.** Say which marketplace or carrier it came from and attach the PDF **only after blanking out names, addresses, phone numbers and tracking codes**. Never post a real label with someone's personal data.
- **Add a paper size or printer profile** in `src/profiles.js`, with names in every file in `src/i18n/`.
- **Add a language:** copy `src/i18n/en.js`, translate it, and register it in `src/i18n/index.js`. The tests check that every language has the same keys.

## Development

```sh
python3 -m http.server 8080   # open http://localhost:8080
npm test                      # Node 20+, no install needed
```

There is no build step: the files in the repository are exactly what is served.

- Keep placement logic in `src/layout.js` pure (no DOM) and add a test for any rule you change.
- All visible text goes through `src/i18n/`.
- If you add or remove a file the app loads, update the list in `sw.js`. The Pages workflow gives the cache a new name on every deploy.
- Sample labels in `examples/` are made up; regenerate them with `scripts/make-examples.mjs`.

## Pull requests

Keep each pull request to one change, describe how you tested it (browser, printer, paper), and make sure `npm test` passes.

By contributing you agree that your contribution is licensed under the MIT License, and to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
