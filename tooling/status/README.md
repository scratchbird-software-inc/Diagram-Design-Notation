# The SBN status register

The plan for the three releases (1.0.0, 1.1.0, 1.2.0) and for patches, and the gates each release must pass. The public page `status/index.html` on the website is written from these files. **Everything in this folder is published with the repository**, so nothing private may be written here.

| File | What it holds |
|---|---|
| `settings.json` | The releases, the states, the sizes (weights) and the rules |
| `gates.json` | Release gates: a named check, when it first applies, how it is run, whether it blocks, whether the owner has accepted it |
| `plan/*.json` | The planned work, one file per area, one record per item |
| `check.mjs` | Checks the register against the code and adds it up (`node tooling/status/check.mjs --summary`); it runs as part of `check` |

## Rules

* An item counts in a percentage only when **the owner has accepted it**. Suggestions are marked `"accepted": false` and listed apart.
* An item is **Working** only when its code does the job and a linked test that ran and passed proves it. It then needs `evidence` (a file, a piece of its text, and a hash of the code read) and `tests` (`path::name`).
* When the code an item's evidence points at changes, the check fails until a person reads it again and records the new hash. The register can go stale; it cannot silently lie.
* Automation may lower a state. Raising one is a recorded review.
* A skipped or missing test is not a pass.
* Gates add up: a release must pass its own gates and those of every earlier release. The owner declares a release done; no report does.
* Terms that may not appear in a public record are kept in a file **outside** the repository; point `SBN_HELD_BACK_FILE` at it (one regular expression per line).

## Releases

Versions are `primary.release.patch`. The first patch of 1.0.0 is `1.0.1` (a leading zero would not be a valid npm version).
