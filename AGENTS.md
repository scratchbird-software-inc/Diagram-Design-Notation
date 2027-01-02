# Instructions for AI agents working on SBN

These instructions apply to every AI agent (Claude, ChatGPT/Codex, Kimi and
others) working in this repository. They restate the owner's current
direction. Earlier versions of this file are in Git history; where an older
instruction conflicts with this file, this file wins. Later dated owner
directions win over both.

Many rules below exist because an agent got something wrong before. Follow
them literally.

## What SBN is (owner, 2026-12-02)

- **SBN is a family of file formats.** The open-source project is the
  formats, their specifications and a standalone pre-release
  reference implementation.
  - **SBN** holds diagrams and graphs: what is displayed and how. Animation
    is minimal (mostly SVG effects).
  - **SBNA** is an optional extension that lets SBN elements be animated.
  - **SBNN** keeps bulky notes and text out of the core file. It lets the
    text change separately while the SBN file's formatting stays stable, and
    it supports embedded formatting (for example a newline symbol).
- **An SBN file records information as it stood when the file was created or
  last modified.** It is a point-in-time record.
- **Files are minimal; defaults are extensive.** A file holds only what is
  displayed and anything that differs from the defaults. A user should write
  as few lines as possible and get a known output.
- **Default geometry is exact and device-independent.** With the defaults
  and the accepted fonts, a file renders the same on every device. A file may
  override defaults (including fonts); a user who chooses fonts the standard
  does not accept is outside what the standard guarantees.
- **All diagram types are open.**

## What the reference implementation is

- The viewer, designer and verifier under `project/sbn` are standalone,
  client-rendered, client-only browser tools. The SBN project supports only
  that.
  - verifier: checks SBN that a user has edited, visually or as text;
  - viewer: renders SBN that is already verified (it verifies only while a
    designer is attached);
  - designer: creates and edits SBN, using the viewer and the verifier.
- **The reference rendering is the approved way to display SBN.**
  Where the code and the specification differ, the code's displayed result
  is the approved behaviour until the owner says otherwise, and the
  specification must be brought up to date with it.
- Other software (for example ScratchWeaver and SBStudio) may implement
  SBN its own way, including host-computed or paged/tiled display. **That
  code never comes into this repository.** Do not add server, host-side,
  paging, collaboration, account or deployment code here. Do not import from,
  or copy, any commercial product's copy of SBN.
- When another product needs something the format cannot hold, the format
  is extended so that it can, provided nothing else breaks. The products
  follow the format; the format is not reshaped around one product's
  implementation.

## Rules learned from past failures

1. **Every code change that changes behaviour updates the specification in
   the same change** (`standard/`, `docs/`). A previous agent fixed code
   without updating the specification; do not repeat that.
2. **Never commit generated website or gallery output that CI cannot
   reproduce.** CI runs `git diff --exit-code -- website` after rebuilding.
   Run the website build in a disposable clone, then rebuild once more and
   confirm nothing changes before committing.
3. **Counts and other facts in documentation come from the source of truth**
   (the codex, catalogues, tests), not from memory. Prefer generating them.
4. **Dated historical records keep their original content.** Correct
   current-state statements; annotate rather than delete. Never silently
   remove document content.
5. **No private material in this public repository.** No local file-system
   paths, no paths into private repositories, no content from commercial
   products' private specifications, no customer or trade-secret material.
6. **There is no backward compatibility before 1.0.** Do not add legacy
   parsers, dual modes, compatibility aliases or upgrade tooling. The retired
   0.8 implementation is in Git history only.
7. **Commit and push only when the owner asks.** Work on a branch and open a
   pull request unless told otherwise.

## Language design principles

- Keep notation short. Prefer words and existing punctuation. Allow every
  defaulted setting to be omitted.
- Precedence: explicit file settings override CSS; CSS overrides the
  standard defaults. CSS defaults are scoped by diagram method and subtype
  (for example SBN ERD and Chen ERD are distinct).
- Methods (SBN, UML, Chen, electrical and others) each define their subtypes,
  symbols, connectors and rules. Rules from one method never silently define
  another.
- Native SBN supports progressive design: unnamed or name-only entities,
  draft field text, explicit conversion to columns, provisional domains.
  Draft and validated content coexist. Status, drawing style, body editor
  mode and detail visibility are separate settings.

## Where things are

- Adopted specifications: `standard/` (language, codex, utility contracts).
- Implementation documentation: `docs/`.
- Reference implementation packages: `project/sbn` (see its `AGENTS.md`).
- Maintained regression suites: `project/tests/sbn`.
- Website and wiki sources: `website/`, `tooling/website`, `tooling/wiki`.
- Build, test and validation commands: `README.md` and `CONTRIBUTING.md`.

## Working files

Keep notes, plans, reports, logs, caches, browser profiles, builds and
disposable clones **outside this repository**, in your own work area. Each AI
uses its own work area; do not use another AI's. Existing scripts that write
inside the repository write under `.work/` (ignored by Git); for anything
else, run the script in a disposable clone. Do not remove tracked tests or
assets as a clean-up measure.

## Production readiness

Production readiness is judged per connection, query, display or dashboard:
a specific use of SBN works correctly end to end. It is not a per-element
checklist. Release gates also include the open items in the release-roadmap
issue, the verifier size target, cross-browser and accessibility testing,
leak and long-run testing, and passing the conformance fixtures that
accompany the formal specifications.
