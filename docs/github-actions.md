# From a push to the live page: GitHub Actions

When a change to Mandala Compass reaches the `main` branch, the [live page](https://kueichinhuang.github.io/mandala-compass/) updates by itself. This tutorial shows how, using the project's own files. You don't need to have used GitHub Actions before.

1. [The big picture](#1-the-big-picture)
2. [Six words](#2-six-words)
3. [The first version, line by line](#3-the-first-version-line-by-line)
4. [What Node adds](#4-what-node-adds)
5. [What each permission means](#5-what-each-permission-means)
6. [The tests on a pull request](#6-the-tests-on-a-pull-request)
7. [Finding out why a run failed](#7-finding-out-why-a-run-failed)
8. [Things to try](#8-things-to-try)
9. [Word list](#9-word-list)

## 1. The big picture

GitHub Actions is a helper that watches the repository. When something happens, it borrows a fresh computer, follows a list of steps, and throws the computer away.

The lists are ordinary text files in [`.github/workflows/`](../.github/workflows). This project has two:

| File | Starts when | What it does |
| --- | --- | --- |
| [`tests.yml`](../.github/workflows/tests.yml) | a pull request is opened or changed | checks that everything still works |
| [`pages.yml`](../.github/workflows/pages.yml) | a change to the page reaches `main` | builds the page and publishes it |

The Actions tab also shows runs from GitHub itself, such as Dependabot's. They have no file here.

So a change usually travels like this:

```
branch  →  pull request  →  tests.yml checks it  →  merge into main  →  pages.yml publishes it  →  live page
```

## 2. Six words

- A **workflow** is one of those files: a list of work, and when to do it.
- An **event** is what starts it, such as a push or a pull request.
- A **run** is one time that a workflow was carried out. Each has its own page with a full record.
- A **runner** is the borrowed computer. It starts with nothing from the project on it, every time.
- A **job** is a group of steps on one runner. Two jobs get two separate runners.
- A **step** is one thing to do. It is either a command, like one you would type in a terminal, or an **action**, which is a ready-made step that someone shares.

## 3. The first version, line by line

At first, the page was plain JavaScript and there was nothing to build. That made the [first `pages.yml`](https://github.com/KueiChinHuang/mandala-compass/blob/3820949a6471ceabe7eef2969c2c41b0fd0088bf/.github/workflows/pages.yml) short, so it's a good one to learn from.

The format is called YAML. It uses `name: value`, and an indent means "this belongs to the line above". A `-` begins an item in a list.

```yaml
name: Publish the page
```

The name you see in the Actions tab.

```yaml
on:
  push:
    branches: [main]
    paths: ['site/**', '.github/workflows/pages.yml']
  workflow_dispatch:
```

The events. This one starts on a push to `main`, but only if the push changed something in `site/` or this file itself. `**` means "anything in here, in any folder". That's why a change to the README doesn't publish the page again.

`workflow_dispatch` adds a **Run workflow** button on GitHub, to start it by hand.

```yaml
permissions:
  contents: read
  pages: write
  id-token: write
```

What the run may do. [Part 5](#5-what-each-permission-means) explains each line.

```yaml
concurrency:
  group: pages
```

Runs in the same group take turns, so two quick pushes can't publish over each other. If several are waiting, only the newest one stays in line.

```yaml
jobs:
  publish:
    runs-on: ubuntu-latest
```

There is one job, called `publish`. Its runner is a computer with a recent version of Ubuntu, a kind of Linux.

```yaml
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
```

This marks the job as one that publishes to a place called `github-pages`, and shows the page's address beside the run. `${{ }}` means "fill in a value here". This value comes from the step called `deploy`, below.

```yaml
    steps:
      - uses: actions/checkout@v7
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: site
      - id: deploy
        uses: actions/deploy-pages@v5
```

Four steps, each a ready-made action from GitHub:

1. **Get the files.** The runner is empty, so it first downloads the repository.
2. **Prepare Pages.** It checks that GitHub Pages is switched on for this repository.
3. **Pack `site/`.** It puts the folder in one package, called an *artifact*. `with` gives an action its settings.
4. **Publish.** It asks GitHub Pages to show that package.

Notice what is *not* here: nothing installs or runs Node. The files in `site/` were already what a browser needs.

### Why there are long numbers now

Today's file doesn't say `checkout@v7`. It says:

```yaml
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
```

`v7` is a label, and its owner can move it to different code. The long number names one exact copy that nobody can change. If someone ever broke into an action's repository, this project would still use the copy it knows. The comment after `#` is for people, so we can see which version it is.

Labels that never move would also never get improvements. So [`dependabot.yml`](../.github/dependabot.yml) asks GitHub's helper, Dependabot, to look for newer versions once a month and suggest them in a pull request.

## 4. What Node adds

The scripts are now written in TypeScript, in `src/`. Browsers can't run TypeScript, so it must become JavaScript first. That is the *build*:

```
src/*.ts  →  TypeScript turns them into JavaScript  ┐
                                                    ├→  dist/  →  live page
site/     →  copied as it is                        ┘
```

`dist/` isn't kept in Git, because it can always be made again. So the runner has to make it, and that takes Node. The job has two new steps for it:

```yaml
      - run: npm ci --ignore-scripts
      - run: npm run build
```

`run` means a command, instead of a ready-made action.

**Where does Node come from?** No step installs it. GitHub's Ubuntu runners come with Node and many other tools already on them. What `npm ci` installs is the project's *packages*, such as TypeScript. Many projects add an action called `setup-node` to choose an exact Node version. This one only needs a recent version, which [`package.json`](../package.json) names under `engines`, so it uses the one that is there.

**Why `npm ci`, not `npm install`?** `npm ci` installs exactly the versions written in `package-lock.json`, and stops if the two files disagree. Everyone gets the same result, on any computer. `ci` stands for *clean install*. The ending `--ignore-scripts` stops packages from running commands of their own while they are being installed.

**What does `npm run build` do?** It looks up `build` in `package.json`, and runs [`tools/build.ts`](../tools/build.ts). You can do the same on your own computer.

### Two jobs instead of one

The new file also splits the work:

```yaml
jobs:
  build:
    ...
  publish:
    needs: build
```

- `build` gets the files, builds the page and packs `dist/`.
- `publish` waits for it, because of `needs: build`, and then publishes the package.

The reason is safety. `build` runs code made by others, such as TypeScript, so it gets no permission to publish. `publish` may publish, but runs nothing from those packages. The two runners share only the finished package.

## 5. What each permission means

Every run gets a temporary key to the repository, called `GITHUB_TOKEN`. The `permissions` lines say what the key opens. When a file names any permission, all those it doesn't name are switched off.

| Line | In plain words | Who has it now |
| --- | --- | --- |
| `contents: read` | may read the files, but not change them | `build` and the tests |
| `pages: write` | may publish to GitHub Pages | `publish` |
| `id-token: write` | may prove to GitHub Pages which workflow is asking | `publish` |

The name `id-token: write` sounds bigger than it is. It doesn't let the run change anything in the repository. It lets the run ask GitHub for a kind of signed name badge, and Pages checks the badge before it publishes.

Permissions at the top of a file count for every job. A job with its own `permissions` uses only those. That is why `publish` can't even read the repository, and doesn't need to.

One more line belongs here:

```yaml
        with:
          persist-credentials: false
```

After getting the files, `checkout` would normally leave the key behind for later steps. This tells it not to.

## 6. The tests on a pull request

[`tests.yml`](../.github/workflows/tests.yml) uses the same words, so you can read most of it already. These parts are new:

```yaml
on:
  pull_request:
  workflow_dispatch:
```

It starts when a pull request is opened, and again after each push to it. It tests the change as if it were already merged into `main`.

```yaml
concurrency:
  group: tests-${{ github.ref }}
  cancel-in-progress: true
```

Each pull request has a group of its own. If you push again while its tests are running, the older run stops, because its answer no longer matters.

```yaml
    timeout-minutes: 20
```

If something hangs, the run ends after 20 minutes.

Then come the steps:

| Step | What it does |
| --- | --- |
| `npm ci --ignore-scripts` | installs the project's packages |
| `npm audit` | stops if one of them has a known security problem |
| `sudo apt-get ... poppler-utils` | installs the tools that read PDFs, from Ubuntu's own collection |
| `npx playwright install ...` | downloads the three browsers to test in |
| `npm test` | builds the page, checks the types and runs every test in Chromium |
| `node tests/run.ts firefox webkit` | repeats the main steps in Firefox and in WebKit, the engine in Safari |

How does GitHub know whether a step went well? Every command ends with a number that you normally don't see, its *exit code*. 0 means it went well, and anything else means it didn't. After a step fails, the ones below it are skipped and the run gets a red cross.

## 7. Finding out why a run failed

A red cross is information, not a verdict. The way to the answer is always the same:

1. Open the repository's [Actions tab](https://github.com/KueiChinHuang/mandala-compass/actions) and choose the run with the red cross. On a pull request, use the link beside the failed check.
2. Choose the job with the red cross.
3. Open the first step with a red cross. The steps after it were only skipped.
4. Look for lines that begin with `Error`, or for the first `FAIL`. Begin near the bottom of the step and read upwards.
5. Ask: **is it the code, or something around it**, such as a setting or a tool?

You need to be signed in to GitHub to read the full record of a run. GitHub deletes these records after some time, so the important lines are copied below.

### Example 1: a setting

This project's [very first publishing run](https://github.com/KueiChinHuang/mandala-compass/actions/runs/52391996162) failed. Its steps looked like this:

```
✓ Set up job
✓ Run actions/checkout@v7
✗ Run actions/configure-pages@v6
- Run actions/upload-pages-artifact@v5      (skipped)
- Run actions/deploy-pages@v5               (skipped)
```

Getting the files went well. Step 2, "prepare Pages", didn't. It said:

```
Error: Get Pages site failed. Please verify that the repository has Pages enabled
and configured to build using GitHub Actions [...] Error: Not Found
```

"Not Found" is the clue. The step asked GitHub for this repository's Pages site, and there wasn't one yet. The files were fine, and so was the workflow.

The fix was a setting: in the repository, **Settings → Pages → Build and deployment → Source: GitHub Actions**. The second run came before that change and failed in the same way. The third came after it, and the page was live.

### Example 2: a test

Later, a [run of the tests](https://github.com/KueiChinHuang/mandala-compass/actions/runs/52412622681) ended with only this:

```
Error: Process completed with exit code 1.
```

That says *that* a command failed, but not why. A few lines higher, the tests say more:

```
ok   full
ok   clear
FAIL pen
...
1 of 13 failed
```

So one test, `pen`, had a problem. It reads the words back out of the "Room for your pen" PDF and compares them with what was typed.

The PDF turned out to be fine. The runner had a newer version of the program that reads PDFs, and it can lose a letter while it works out the layout of a page. The fix was to read the words another way.

This happens now and then: a test passes on one computer and fails on another. The useful question is then "what is different there?"

### When to press Re-run

**Re-run jobs** repeats the same run with the same files. That helps if you changed a setting, or if a download failed by bad luck. If the code is the problem, it will fail again. Push a fix instead, and a new run starts by itself.

## 8. Things to try

**Read a run that went well.** In the [Actions tab](https://github.com/KueiChinHuang/mandala-compass/actions), open the newest green run of "Publish the page". Find the steps from this tutorial. Which one took the longest?

**Guess what starts.** Which workflows run in each case?

1. You open a pull request that changes `docs/`.
2. You push a change of the README to `main`.
3. You merge a pull request that changes `src/themes.ts`.

<details>
<summary>Answers</summary>

1. The tests. They run on every pull request, whatever it changes.
2. None. The README isn't in the `paths` of `pages.yml`, and the tests start on pull requests.
3. "Publish the page", because `src/**` is in its `paths`. The tests already ran while the pull request was open.

</details>

**Start the tests by hand.** In the Actions tab, choose **Tests** on the left, then **Run workflow**. This publishes nothing.

**Make a run fail on purpose.** This is safe, as long as you don't merge it.

1. On GitHub, open `src/settings.ts` and press the pencil.
2. Add this line at the end. It promises a number, but gives a text:

   ```ts
   export const PRACTICE: number = 'one';
   ```

3. Press **Commit changes**, choose **Create a new branch**, and open a pull request.
4. When the red cross appears, follow the steps in [part 7](#7-finding-out-why-a-run-failed). You're looking for this:

   ```
   error TS2322: Type 'string' is not assignable to type 'number'.
   ```

5. Close the pull request without merging it, and delete the branch.

## 9. Word list

| Word | Meaning |
| --- | --- |
| action | a ready-made step that someone shares |
| artifact | a package of files that a run keeps, or passes to another job |
| build | turning the source files into what a browser can use |
| CI | *continuous integration*: testing every change automatically |
| Dependabot | GitHub's helper that suggests newer versions |
| deploy | to publish; to put something where people can use it |
| event | what starts a workflow |
| exit code | the number a command ends with; 0 means it went well |
| job | a group of steps on one runner |
| permission | what a run is allowed to do |
| run | one time that a workflow was carried out |
| runner | the borrowed computer that does the work |
| step | one thing to do in a job |
| workflow | a file that says what to do, and when |
| YAML | the text format of workflow files |

To go further, see GitHub's own [introduction to Actions](https://docs.github.com/en/actions/get-started/understand-github-actions) and its [list of everything a workflow file can say](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
