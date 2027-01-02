# The SBN status register

The plan for the three releases (1.0.0, 1.1.0, 1.2.0) and for patches, and the gates each release must pass. The public report `status/` on the website (a summary, the release gates, a page for each area, the issues, the translations and how to read it) and the five figures on the home page are written from these files by `tooling/website/status_page.py`. **Everything in this folder is published with the repository**, so nothing private may be written here.

| File | What it holds |
|---|---|
| `settings.json` | The releases, the states, the sizes (weights) and the rules |
| `gates.json` | Release gates: a named check, when it first applies, how it is run, whether it blocks, whether the owner has accepted it |
| `plan/*.json` | The work, planned and finished, one file per area, one record per item |
| `issues.json` | Known defects, limits, gaps and requests, open and closed |
| `results.json` | What the last full run of the suites found. Written by the report; never edited |
| `groups.json` | The gallery groups: the ones that exist, in gallery order, and the ones still planned |
| `gallery.mjs` | Writes the groups, and the group of each diagram type, into the gallery catalogue (`node tooling/status/gallery.mjs`); the website build runs it |
| `profiles.mjs` | Writes `plan/profiles.json`, one item for each diagram type in the schema (`node tooling/status/profiles.mjs`) |
| `report.mjs` | Makes the report before a push (`bash tooling/run.sh status:report`) |
| `reporter.mjs`, `collect.mjs` | Record every test of a run, and refuse a run that did not finish |
| `counts.mjs` | The counts the documents state, each from the list that owns it (`--write` fills them in, `--check` refuses an old or a hand-typed one) |
| `figures.mjs` | Everything the page counts, in one place (`node tooling/status/figures.mjs`) |
| `check.mjs` | Checks the register against the code and adds it up (`node tooling/status/check.mjs --summary`); it runs as part of `check` |

## Before a push

Run `bash tooling/run.sh status:report`. It checks, builds the website, runs the three suites side by side against that build, builds again to prove that the website is reproducible, records the results and writes the page. Commit `website/` and `tooling/status/results.json` with the change. CI refuses a change whose recorded results were made from other sources or hold a failure.

## Five measures

| Measure | What counts |
|---|---|
| Specification coverage | A rule file or document in the repository defines the requirement |
| Implementation coverage | The whole function exists (`built.state` is `yes`, with the basis for saying so) |
| Automated test coverage | It is implemented, and every test file linked to it passed in a run recorded for these sources |
| Acceptance coverage | The owner reviewed it and accepted it: the state is Working. This is the rule the report began with, unchanged, and nothing automatic raises it |
| Release readiness | Mandatory gates with a recorded pass. No result is not a pass |

## What belongs to an item

`covers` lists the files of an item: its rules, code, tests and pages. The check fails when a rule file, package, test, document or page belongs to no item, so nothing that exists can be missing from the report. A test that names a diagram type belongs to that type.

An issue is written in `issues.json` with the items it affects, and stays there after it is closed. Failing tests and translations that are new, older than the English or no longer used are found by the report itself.

## Rules

* An item counts in a percentage only when **the owner has accepted it**. Suggestions are marked `"accepted": false` and listed apart.
* An item is **Working** only when its code does the job and a linked test that ran and passed proves it. It then needs `judged` (the owner, and the day), `evidence` (a file, a piece of its text, and a hash of the code read) and `tests` (`path::name`).
* When the code an item's evidence points at changes, the check fails until a person reads it again and records the new hash. The register can go stale; it cannot silently lie.
* Automation may lower a state. Raising one is a recorded review.
* A skipped or missing test is not a pass.
* Gates add up: a release must pass its own gates and those of every earlier release. The owner declares a release done; no report does.
* Terms that may not appear in a public record are kept in a file **outside** the repository; point `SBN_HELD_BACK_FILE` at it (one regular expression per line).

## The gallery follows the register

* To move a diagram type to another group, change its `group` in `plan/profiles.json`, then run `gallery.mjs`. Do not edit the groups in the gallery catalogue.
* A new diagram type has no group until somebody writes one. The check fails until then.
* The gallery shows only diagram types that are implemented, and only groups that have at least one. Planned types and planned groups appear on the status page and nowhere else (owner, 2027-01-01).

## Releases

Versions are `primary.release.patch`. The first patch of 1.0.0 is `1.0.1` (a leading zero would not be a valid npm version).
