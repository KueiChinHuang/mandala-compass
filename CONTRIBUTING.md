# Working on Mandala Compass

Thank you for caring for this small project. These few habits keep its history easy to read, for people and for tools.

## Commits

**One commit does one thing.** It can be understood, and undone, on its own. The tests pass after each one. If the message needs an "and", it may be two commits.

Messages follow [Conventional Commits](https://www.conventionalcommits.org):

```
type: what this commit does

Why it was needed, if the first line doesn't already say it.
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

Write the first line as an instruction ("add", not "added"), in lower case, in under 72 characters, with no full stop. Name what changed, so it makes sense without opening the code.

Some examples from this app:

```
feat: name downloads after the sheet's title, date and time
fix: keep the title readable in a drawing (SVG)
test: let the file name test run against the live page
```

Not `update files`, `fixes`, or `feat: new names, clearer hints and README`.

## Pull requests

- One pull request has one purpose. Its title is written like a commit message, because it becomes one.
- Merge with **Squash and merge**. The whole pull request becomes a single commit on `main`, with no extra "Merge" commits.
- Small, tested changes can also go straight to `main` as one commit.
- Commits already on `main` are never rewritten.

## Before a change goes to `main`

1. Run the tests: `npm test`. The [README](README.md) explains how to set them up.
2. If people would notice the change, add a line in plain words to [CHANGELOG.md](CHANGELOG.md), in the same commit.

Any change to `site/` on `main` goes live by itself.

## New versions

When a few changes add up, "Not released yet" in the changelog becomes a new version, with a release on GitHub. The number follows [Semantic Versioning](https://semver.org): 1.0.1 for fixes, 1.1.0 for something new, 2.0.0 for a very big change.
