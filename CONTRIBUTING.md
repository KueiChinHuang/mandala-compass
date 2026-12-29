# Working on Mandala Compass

Thank you for caring for this small project. These few habits keep its history easy to read, for people and for tools.

## Commits

**One commit does one thing.** It can be understood, and undone, on its own. The tests pass after each one. If a change fits two of the types below, make it two commits.

Messages follow [Conventional Commits](https://www.conventionalcommits.org):

```
type: what this commit does

What was wrong or missing, and why this is better.
Leave this part out when the first line says it all.
```

| Type | For |
| --- | --- |
| `feat` | something new that people can see or do |
| `fix` | something that didn't work as it should |
| `docs` | the README, this guide or the changelog |
| `test` | tests only |
| `refactor` | the same behaviour, with clearer code |
| `ci` | testing and publishing on GitHub |
| `chore` | other upkeep, such as updating a library |

Write the first line as an instruction ("add", not "added"), in lower case, with no full stop. Aim for about 50 characters, and stay under 72. Name what changed, so it makes sense without opening the code.

Some examples from this app:

```
feat: name downloads after the sheet's title, date and time
fix: keep the title readable in a drawing (SVG)
test: let the file name test run against the live page
```

Not `update files`, `fixes`, or `feat: new names, clearer hints and README`.

## Web best practices

Before you change how the page is built, looks or behaves, check [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance). It is a set of short guides to building for today's browsers, looked after by the teams behind Chrome, Edge, Firefox and MDN. These folders fit this app best:

| Guides | For |
| --- | --- |
| [accessibility](https://github.com/GoogleChrome/modern-web-guidance/tree/main/skills/modern-web-guidance/guides/accessibility) | keyboards, screen readers and larger text |
| [html](https://github.com/GoogleChrome/modern-web-guidance/tree/main/skills/modern-web-guidance/guides/html) | web components and clear HTML |
| [ui-behaviors](https://github.com/GoogleChrome/modern-web-guidance/tree/main/skills/modern-web-guidance/guides/ui-behaviors) | drag and drop, menus and movement |
| [visual-design](https://github.com/GoogleChrome/modern-web-guidance/tree/main/skills/modern-web-guidance/guides/visual-design) | type, colour and dark mode |

It is something to read, not something the app installs. Where a guide and this project differ, the project's own rules win:

- Nothing people write is stored or sent anywhere. It leaves the page only in a file they download.
- The page loads only its own files, from its own address.
- The page gets no new dependencies. Tools for building and testing are fine.

## Pull requests

- Every change gets its own pull request, however small, so anyone can look back at it.
- One pull request has one purpose, and a title written like a commit message.
- Merge with **Squash and merge**, which turns it into a single commit on `main`. If it holds several commits that are each clean on their own, use **Rebase and merge** to keep them.
- Don't use "Create a merge commit". `main` stays one straight line that reads from top to bottom.
- Commits already on `main` are never rewritten.

## Before a change goes to `main`

1. Run the tests: `npm test`. The [README](README.md) explains how to set them up.
2. If people would notice the change, add a line in plain words to [CHANGELOG.md](CHANGELOG.md), in the same commit.

Any change to `src/` or `site/` on `main` goes live by itself.

## New versions

When a few changes add up, "Not released yet" in the changelog becomes a new version, with a release on GitHub. The number follows [Semantic Versioning](https://semver.org): 1.0.1 for a `fix`, 1.1.0 for a `feat`, and 2.0.0 if something people rely on stops working, such as opening an older saved page. Mark that kind of commit with `!`, as in `feat!:`.
