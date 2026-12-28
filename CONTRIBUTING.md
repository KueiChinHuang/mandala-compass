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

## Pull requests

- One pull request has one purpose, and a title written like a commit message.
- Merge with **Squash and merge**, which turns it into a single commit on `main`. If it holds several commits that are each clean on their own, use **Rebase and merge** to keep them.
- Don't use "Create a merge commit". `main` stays one straight line that reads from top to bottom.
- Small, tested changes can also go straight to `main` as one commit.
- Commits already on `main` are never rewritten.

## Before a change goes to `main`

1. Run the tests: `npm test`. The [README](README.md) explains how to set them up.
2. If people would notice the change, add a line in plain words to [CHANGELOG.md](CHANGELOG.md), in the same commit.

Any change to `src/` or `site/` on `main` goes live by itself.

## New versions

When a few changes add up, "Not released yet" in the changelog becomes a new version, with a release on GitHub. The number follows [Semantic Versioning](https://semver.org): 1.0.1 for a `fix`, 1.1.0 for a `feat`, and 2.0.0 if something people rely on stops working, such as opening an older saved page. Mark that kind of commit with `!`, as in `feat!:`.
