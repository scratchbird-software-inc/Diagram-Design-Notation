# Design criteria

These are the rules the project holds itself to, each with the reason and the file that states or enforces it. They are written for people who build on SBN or change it. Where a rule is not yet fully met, the text says so.

## 1. The file format comes first

SBN is a file format. A tool is one way to use it.

- **Why:** other programs must be able to read and write SBN without our code. The tools in `project/sbn` are a pre-release reference implementation, not the only way.
- **Where:** `standard/` holds the format. The tools' own README says they "are not the only way to use it" ([project/sbn/README.md](../../project/sbn/README.md)). When another product needs something the format cannot hold, the format is extended; the format is not reshaped around one product ([AGENTS.md](../../AGENTS.md)).

## 2. The same text draws the same picture everywhere

With the default settings and the accepted fonts, an SBN file draws the same on every device and in every implementation.

- **Why:** a diagram that changes shape between programs cannot be shared.
- **Where:** the rendering rules are the chapters in `standard/presentation/` (start with `rendering-foundations.md`) and `standard/layout/`. The conformance set in `standard/conformance/` lets a program check itself: it holds <!--count:cases-->2895<!--/count--> cases, each an SBN file in `sbn/` and the scene the reference code draws in `scenes/`, plus `widths.json`, which lists every text width the cases use (<!--count:widths-->55,541<!--/count--> entries), so a different font engine cannot change a layout. How to use the set is in `standard/conformance/README.md`; the generated files are checked by `node tooling/website/build-conformance.mjs --check`, which is part of the test suite.
- **Not final:** the set is marked a first cut, written for the owner's review, and its "Not covered yet" list is out of date (it carries an annotation saying so).
- **Rule for change:** the reference viewer's drawn result is the approved behaviour until the owner says otherwise, and the standard is then brought up to date with it ([AGENTS.md](../../AGENTS.md)). A change to behaviour updates the standard in the same change.

## 3. Short files, extensive defaults, progressive authoring

A file holds only what is shown and what differs from the defaults. A new diagram can start with a name and grow.

- **Why:** a person who is not technical should be able to describe a useful diagram in a few lines, and an unfinished diagram should still be valid.
- **Where:** `standard/language/02-readable-authoring.md` (the requirement), `standard/language/01-default-profiles.md` (the defaults; a subtype selects a complete, versioned default contract), `standard/codex/default-resolution.json`. Precedence is file settings, then CSS, then the standard defaults ([AGENTS.md](../../AGENTS.md)). Name-only entities are valid and no type or fact is invented for them ([project/sbn/README.md](../../project/sbn/README.md)).

## 4. Plain text that edits cleanly

An SBN file is text that a person can read and a tool can edit without disturbing the rest.

- **Why:** files are kept in version control and changed by people and tools together.
- **Where:** the designer's edits are targeted source patches. They keep comments, quote choices, omitted values, the byte-order mark and newline style ([standard/utilities/01-architecture.md](../../standard/utilities/01-architecture.md), [IMPLEMENTATION.md](IMPLEMENTATION.md)). The grammar is `standard/language/10-grammar.ebnf`. An SBN file records the information as it stood when it was written or last changed ([AGENTS.md](../../AGENTS.md)).

## 5. Checking has levels

Checking a diagram is staged, so an unfinished diagram is not called wrong.

- **Why:** draft and checked content live in the same file. Missing facts stay missing; the verifier does not fill them in.
- **Where:** `standard/utilities/04-verifier.md` lists six stages: decode, structural, method/profile, semantic, complete review and publication. A request names a scope, a purpose and a check level. `standard/language/08-status-and-acceptance.md` covers lifecycle status. The verifier never changes source, repairs values or runs the actions a diagram describes.

## 6. Browser-only, no server, works from files

The tools run in a browser. They have no server code.

- **Why:** anyone can use or embed them with nothing to host and no account to make. Costs stay at a minimum.
- **Where:** `standard/utilities/05-packaging.md` (self-contained HTML opens from disk with no server or network), [MODULAR-DISTRIBUTION.md](MODULAR-DISTRIBUTION.md) (no server, CDN, import map or network font service), [AGENTS.md](../../AGENTS.md) (no server, host-side, collaboration, account or deployment code in this repository). The website is static and is published free on GitHub Pages ([.github/workflows/pages.yml](../../.github/workflows/pages.yml)).

## 7. The tools make no network requests

The viewer, designer and verifier do not fetch missing files and do not send data to a service.

- **Why:** a diagram may be private.
- **Where:** [project/sbn/README.md](../../project/sbn/README.md) states it. The gallery render step rejects any network request ([website/README.md](../../website/README.md)); the browser suites under `project/tests/sbn/browser` and `project/tests/sbn/website` are the checks to read. Saving downloads a file; it does not claim that the browser kept it.

## 8. Readable by everyone

Diagrams and tools stay usable for people with low vision or colour-vision differences.

- **Why:** a diagram that cannot be read has failed.
- **Where:** `standard/presentation/vision-aids.md` (two high-contrast themes, contrast repair, an SVG title and summary), the dark-theme cases of the conformance set, and `standard/presentation/interface-languages.md` for the interface. Accessibility testing across browsers is still a release gate and is not finished ([AGENTS.md](../../AGENTS.md), [IMPLEMENTATION.md](IMPLEMENTATION.md)).

## 9. Small startup, loaded on demand

A tool should start with only what it needs. Diagram families, panels, fonts and languages load when used.

- **Why:** small files load fast and are easier to embed. A growing format must not make every page heavier.
- **Where:** the ceilings are in `standard/utilities/contracts/budgets.json` and the build code (see [BUILDING.md](BUILDING.md)). The <!--count:profiles.optional-->245<!--/count--> optional profiles are split into <!--count:packs-->19<!--/count--> packs that load on demand ([MODULAR-DISTRIBUTION.md](MODULAR-DISTRIBUTION.md)). Ceilings have been raised only by recorded owner decisions (the `changes` list in `budgets.json`), and loading a part later is preferred to raising a ceiling. The verifier size target is recorded as still open ([CONTRIBUTING.md](../../CONTRIBUTING.md)).

## 10. Languages are optional packs

The interface of the tools can be shown in <!--count:languages-->16<!--/count--> languages besides English.

- **Why:** a reader should not have to load languages they do not use, and a translation must not change what a diagram draws.
- **Where:** `standard/presentation/interface-languages.md` (what is and is not translated; the diagram's own text never is). The packs are in `project/sbn/assets/languages/` with `manifest.json`. They are loaded only when chosen and sit outside the size ceilings. Every translation is marked a draft until a person has reviewed it ([CONTRIBUTING.md](../../CONTRIBUTING.md)).

## 11. Documentation is separate from the packages

The standard and the guides are not part of the tool packages.

- **Why:** the notation and its documentation can be read, copied and used without the tools.
- **Where:** `standard/` and `docs/` sit apart from `project/sbn/packages`. The font and language packs are optional files beside the tools (`sbn-fonts.js`, `sbn-languages.js`). See the open question below about how far this goes.

## 12. Licences are split

The notation (`standard/`) and the how-to-build and how-to-use documentation are under the PostgreSQL License. The source code and everything else is GPL-2.0-or-later. [NOTICE.md](../../NOTICE.md) has the licence map.

- **Why:** anyone may implement the notation and reuse the how-to documentation under any terms. The tools stay free software.
- **Where:** `standard/LICENSE`, `docs/LICENSE`, `LICENSE`, [CONTRIBUTING.md](../../CONTRIBUTING.md) ("documentation under the PostgreSQL License, code under GPL-2.0-or-later"). Third-party fonts and icons keep their own licences ([NOTICE.md](../../NOTICE.md)).

## 13. Stability

The table of every part, its version and whether it can still change is in [the standard](../../standard/README.md#what-is-stable).

- **The notation:** `sbnd_v1.00` is the baseline. It replaced the 0.8 proof of concept, which is retired with no compatibility mode, and there is no backward compatibility before 1.0 ([AGENTS.md](../../AGENTS.md)).
- **The tools:** the package version is 0.0.0, and no package is released to a registry ([CONTRIBUTING.md](../../CONTRIBUTING.md)). The utility API is called 1.0 and its declarations are in `standard/utilities/contracts`; `node project/sbn/tooling/sync-contracts.mjs --check` fails when they drift. The architecture chapter calls the three public modules stable. Every name carries a stability word; see [API stability](MODULAR-DISTRIBUTION.md#api-stability).
- **Not final:** [IMPLEMENTATION.md](IMPLEMENTATION.md) says what remains open. Counts alone do not show conformance or readiness ([CONTRIBUTING.md](../../CONTRIBUTING.md)).
