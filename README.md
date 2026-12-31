# Mandala Compass

*One small step at a time*

A gentle sheet to fill in, for a life, a year or a single project. Put a word or an idea in the middle, name the areas around it, and leave room for small steps in each one. Empty spaces are welcome.

**Open it here: https://kueichinhuang.github.io/mandala-compass/**

## What you can do

- Write in the sheet, and move areas and small titles around.
- Choose colours and lettering that feel like you.
- Use it in English or [Traditional Chinese](https://kueichinhuang.github.io/mandala-compass/?lang=zh-Hant), and switch without losing a word.
- Download it as a PDF, an image, a drawing or plain text, or as a PDF with extra room for your pen.
- Save your page as a JSON file, and open it again whenever you'd like to come back.

## Your words stay with you

Nothing you write is stored or sent anywhere. There are no accounts, cookies or tracking. Your words stay in the open page and clear when you close it, so download a JSON file if you want to continue later.

## Run it on your own computer

With [Node.js](https://nodejs.org) installed:

```
npm install
npm start
```

Then open http://localhost:8123/. This builds the page into `dist/` first: plain files that work on any website. While you change the scripts, keep `npm run build -- --watch` running in a second window, and reload the page to see each change.

## Run the tests

The tests open the page in Chromium and use it like a person would. Some of them read the PDFs with [Poppler](https://poppler.freedesktop.org)'s command line tools, so install those first (`brew install poppler` on a Mac, `sudo apt install poppler-utils` on Ubuntu).

```
npm install
npx playwright install chromium
npm test
```

To run only some of them, add their names: `npm test -- full pen`. The main steps can also run in Firefox and in WebKit, the engine in Safari: `npx playwright install firefox webkit`, then `npm test -- firefox webkit`.

`npm run draft` makes a copy of the page in `draft/`, to try on a Claude page before a change goes live. The only code that is there for Claude is `tools/claude-downloads.ts`.

## What is where

- `src/`: the scripts, in TypeScript. The words of each language are in `words/`, colours in `themes.ts` and lettering in `letterings.ts`. Each part of the page, such as the chart or the Download menu, is a web component in `src/parts/`.
- `site/`: everything else on the page: its English words, styles, fonts, libraries, and the example and short film in each language.
- `tests/`: the tests.
- `tools/`: how the page is built, and how the font files and icons were made.
- `docs/`: tutorials that explain the code. [Reading the Python font tools](docs/python-font-tools.md) and [From a push to the live page: GitHub Actions](docs/github-actions.md) both start from zero.
- [CHANGELOG.md](CHANGELOG.md): what's new, in plain words.
- [CONTRIBUTING.md](CONTRIBUTING.md): how commits, pull requests and versions work here, and where to look up web best practices.

Each pull request runs the tests by itself. Every change to `src/` or `site/` on the `main` branch is published to the page above.

## Licence

© 2026 Doris Huang. Free to use and share under the [MIT licence](LICENSE). The fonts and libraries made by others keep their own licences, which are listed in [site/LICENSE.txt](site/LICENSE.txt).
