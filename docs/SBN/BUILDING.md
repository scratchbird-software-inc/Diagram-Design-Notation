# Building and testing SBN

You do not need any of this to use SBN. The tools are browser files that run from disk. This page is for people who change the project. Every command below is run from the repository root.

Checked on 2026-12-25 against `tooling/bootstrap`, `tooling/workspace/run.mjs` and `.github/workflows/*.yml`. The long builds were not run for this page.

## What you need

- Linux x64. The bootstrap refuses any other platform, because its Node archive is pinned for Linux x64 only.
- Python 3 (the website, AI reference and wiki generators are Python).
- `tar` (the bootstrap unpacks its pinned archives with it).
- Any Node to start the bootstrap. The build itself then runs on the pinned **Node 24.22.1**, which the bootstrap installs. `tooling/workspace/run.mjs` stops if the version differs. `package.json` also names 24.22.1.
- Network access for the first bootstrap only. The archives are checked against pinned hashes. After that, `node tooling/bootstrap/bootstrap.mjs --offline` works from the cache.

The bootstrap installs these under `.work/tools/toolchain`: Node 24.22.1, TypeScript 5.9.3, pnpm 10.34.7 and npm 12.2.1. It then installs the production optimisers from `tooling/optimizer`: esbuild 0.28.2 and Terser 5.51.2. Browser tests use Playwright 1.64.1 and Chromium from `tooling/browser`.

## First set-up

```sh
node tooling/bootstrap/bootstrap.mjs      # pinned toolchain
node tooling/browser/bootstrap.mjs        # pinned Playwright and Chromium, only for browser and website work
```

## Targets

`bash tooling/run.sh <target>` runs `node tooling/workspace/run.mjs <target>`. The same targets exist as npm scripts in `package.json`. With no target, `check` runs.

| Target (npm script) | What it does | Output |
| --- | --- | --- |
| `check` (`check`), also `test:contracts` | Checks that the tool API declarations match `standard/utilities/contracts` (`project/sbn/tooling/sync-contracts.mjs --check`) and that the counts in the documents match the lists they come from (`node tooling/status/counts.mjs --check`; `--write` corrects them), then type-checks every package and checks the dependency boundary. The profile generator's `--check` also runs, so profile data that has drifted from the codex fails here | none |
| `typecheck` | The type check alone | none |
| `build:open` | Compiles the packages to JavaScript | `.work/builds/sbn` |
| `build:sbn` (`build`) | Compiles, then builds the distribution: single-file viewer, designer and verifier in two editions (native with <!--count:profiles.native-->4<!--/count--> profiles, and `complete/` with all <!--count:profiles-->249<!--/count-->), the modular tree, font, language and converter packs, and manifests with size reports. Fails on a size regression | `.work/builds/sbn-distribution` |
| `test:sbn` (`test`), also `test:unit` | Compiles, then runs the unit and integration suites in `project/tests/sbn` | test output |
| `test:sbn:browser` (`test:browser`) | Builds the distribution, then runs the real-browser suites in Chromium | test output |
| `build:sbn:website` (`build:website`) | Builds the distribution, then regenerates the whole website: symbols, home diagnostic, AI reference and recipes, content pages, offline sources, runtime, and every gallery view | `website/`, reports in `.work/reports/sbn-website` |
| `status:report` (`status:report`) | The report made before a push: checks, builds, runs every suite side by side, builds again, records the results and writes the status page ([tooling/status](../../tooling/status/README.md)) | `website/status/`, the figures on `website/index.html`, `tooling/status/results.json` |
| `test:sbn:website` (`test:website`) | Runs the website suites: offline tools, local assets, links, converted examples and expected results | test output |

Three settings say how much of the computer a command may use; none of them changes its output: `SBN_TEST_CONCURRENCY` (test files at the same time), `SBN_GALLERY_PAGES` (browser pages that draw the gallery) and `SBN_PARTS` (parts of the conformance and role icon checks).

Two other scripts are not `run.sh` targets. `python3 tooling/wiki/build-wiki.py` (npm `build:wiki`) writes the wiki to `.work/builds/wiki`, or to `--out`. Deploy that to the separate GitHub wiki repository by hand. `node tooling/website/build-conformance.mjs` writes the conformance set; see below.

The runner sets the language of test and render browsers to English. If you run a browser test directly with `node --test`, set `LANG=en_US.UTF-8 LANGUAGE=en_US` yourself.

## Where outputs go

Everything generated goes under `.work`, which Git ignores. The scripts refuse to write elsewhere, and `.work` may not be a symbolic link. The exception is the website build, which rewrites the tracked files in `website/`. Browser tests use `.work/tmp`; for a deeply nested checkout, set `SBN_TEMP_ROOT` to a short path you own first, because Chromium has path-length limits for its sockets.

## The website build takes a long time

`build:sbn:website` renders every gallery view in a browser. Expect a long run, and do not run it for a small change. Run it in a disposable clone, then run it a second time and check that nothing changes. Do not edit files under `website/` by hand. Edit their sources (`tooling/website/build-content.py`, `tooling/website/content/`) and rebuild.

## The disposable-clone rule

Build and test in a clone you can throw away, not in the checkout you edit. Scripts write under `.work`, but the website build also rewrites tracked files, and browser runs leave profiles and caches. Keep notes and reports outside the repository. [AGENTS.md](../../AGENTS.md) states the rule for AI agents.

## What CI checks

`.github/workflows/ci.yml` ("SBN qualification") runs on every push and pull request to `main`, on Node 24.22.1, in this order:

1. `node tooling/bootstrap/bootstrap.mjs`
2. `bash tooling/run.sh check`
3. `bash tooling/run.sh test:sbn`
4. Chromium bootstrap and its system dependencies
5. `bash tooling/run.sh build:sbn:website`
6. `bash tooling/run.sh test:sbn:browser`
7. `bash tooling/run.sh test:sbn:website`
8. `python3 tooling/wiki/build-wiki.py`
9. `git diff --exit-code -- website`: the committed site must equal what the build makes. If it does not, the run fails.

A second job runs the built converter on Node 18 and Node 20. `.github/workflows/pages.yml` publishes `website/` to GitHub Pages only after that workflow succeeds on `main` and the commit is still the head of `main`. `.github/workflows/publish.yml` is started by hand and uploads the distribution as a build artifact for seven days; it publishes nothing to a package registry.

## Size ceilings

The startup size of each tool is limited, and the build fails when a limit is passed.

- Single-file (native edition) ceilings: `standard/utilities/contracts/budgets.json`, `gzip_bytes` and `raw_html_bytes`. The values the build enforces are in the list in `tooling/workspace/sbn-distribution.mjs`. The `changes` list in `budgets.json` records each raise with its date and reason.
- Modular build ceilings (bootstrap and startup, raw and gzip): the `limits` object in `tooling/workspace/sbn-modular.mjs`.

Ceilings change only by an owner decision. Record the date and reason in `budgets.json`. Prefer loading a part on demand to raising a ceiling.

## Conformance scenes

The files in `standard/conformance` are generated from `tooling/website/conformance-cases.mjs`. Do not edit them by hand.

```sh
.work/tools/toolchain/node/bin/node tooling/website/build-conformance.mjs            # write
.work/tools/toolchain/node/bin/node tooling/website/build-conformance.mjs --check    # fail if out of date (also in the tests)
.work/tools/toolchain/node/bin/node tooling/website/build-conformance.mjs --measure  # measure text widths again (needs the browser tooling), then write
```

## The wiki

`python3 tooling/wiki/build-wiki.py` builds it from the current website pages and validates it. Run it after the website build.

## The converter command line

`sbn-convert.mjs` is built by `build:sbn` (and copied to `website/download` by the website build). CI keeps the built file from `.work/builds/sbn-distribution/sbn-convert.mjs` and runs it on Node 18 and Node 20. Its exit codes are 0 converted, 1 nothing converted, 2 wrong use and 3 a file could not be read or written. `--help` lists the options.

## Interface languages

Language files live in `project/sbn/assets/languages/`. [CONTRIBUTING.md](../../CONTRIBUTING.md) explains how to regenerate the English source and check a translation.

## Not run for this page

`build:sbn`, `build:sbn:website`, `test:sbn`, the browser and website tests, the wiki build and the conformance commands. Only `bash tooling/run.sh check` and the example in the README were run.
