# SBN viewer, designer and verifier

The SBN viewer, visual designer and verifier are a pre-release reference implementation. They show the
notation working and are not the only way to use it. They are free, open-source software
for general public use under the
[GNU General Public License version 2 or later](LICENSE) (`GPL-2.0-or-later`).
The SBN notation (everything in `standard/`) and the how-to-build and how-to-use documentation, including this README and the package READMEs, are under the PostgreSQL License (`PostgreSQL`).
SBN is sponsored by [ScratchBird Software Inc.](https://scratchbird.ca). The viewer,
visual designer and verifier run without a Weaver account or subscription.
[Weaver](https://scratchbird.ca/weaver) is the separate commercial platform.
See [notices and sponsorship](NOTICE.md).

This is the new `sbnd_v1.00` implementation: a standalone viewer, a visual designer that extends that viewer, and a shared headless verifier. It uses the [adopted dialect and property codex](../../docs/SBN/README.md). It contains no code or grammar from the incompatible proof of concept.

The complete edition implements every adopted bounded profile, with method-specific palettes, relation rules, defaults, projections and editing controls. The [coverage index](../../docs/SBN/PROFILE-COVERAGE.md) links every contract and its tests. The native edition retains the four-profile capability set (`sbn@1`, `mindmap.basic@1`, `concept.map@1`, `table.records@1`). Missing or deliberately uninstalled packs still produce explicit unsupported/partial results.

## Run locally

From the repository root, after the pinned toolchain bootstrap (full notes: [BUILDING.md](../../docs/SBN/BUILDING.md)):

```sh
bash tooling/run.sh build:sbn
```

Open these files directly in a browser; no web server is needed:

- `.work/builds/sbn-distribution/complete/sbn-viewer.html`
- `.work/builds/sbn-distribution/complete/sbn-visual-designer.html`
- `.work/builds/sbn-distribution/complete/sbn-verifier.html`

The four-profile artifacts remain one directory above `complete/`. Each edition has its own manifest and size report.

The `modular/` directory contains `viewer.html`, `designer.html` and `verifier.html` with shared chunks and automatic diagram-family loading. It also works directly from disk. The website uses this modular delivery and provides an offline ZIP. See [modular architecture, loading and embedding](../../docs/SBN/MODULAR-DISTRIBUTION.md), including API entries that do not mount the application shell. The native and complete single-file editions remain available.

The shells include examples and a local file picker for SBN, included files, stylesheets and image assets. They do not fetch missing files or send data to a service. The viewer source pane is read-only. The designer provides method/profile selection, filtered palettes, eligible-item reuse, connection editing, schema-driven profile/projection controls, typed datasets, workarea settings, draft/column editing, lifecycle actions, undo/redo and source downloads. Saving returns artifacts; it does not claim successful browser persistence.

Choose **File → New diagram…** in the designer to clear the source, workarea, supplied files/assets and undo history, then pick a diagram method/type and name. **Create diagram** starts a fresh editable view; cancelling leaves an empty document. Download work you want to keep before starting over. Native offers its four profiles; complete and modular editions offer all of them, with modular families loaded on demand.

The interface is English plus <!--count:languages-->16<!--/count--> translations. Translations are optional packs in `assets/languages/`, loaded only when chosen, and every one is a machine draft that no person has reviewed yet (made again on 2027-01-01).

The designer starts without an assumed diagram type. Choose **Choose diagram type…**, select a method preview, then a diagram-type preview, and name the view. Use **All diagram methods** to go back, or search the type previews within a method. Creating it applies that profile’s inherited defaults and opens its matching element palette; charts and tables offer their data and projection controls. **File → Open a sample…** offers small starters and the website gallery. Source diagnostics appear below the editor. The source text is live both ways: valid text applies to the diagram after a short pause (Ctrl+Enter applies at once), invalid text shows its diagnostics and leaves the diagram unchanged, and diagram edits rewrite the text. **Copy source** copies it. Ctrl+S downloads the current source, including unapplied text. Edits and supplied local assets are also kept in browser storage when available; the next visit offers Restore or Discard. New, sample loading and file drops confirm before replacing unsaved work. Download copies you want to retain outside browser storage.

**Expand view** fills the viewing area with that view; **Shrink to workarea** restores the surrounding surface. Zoomed-out workareas display view cards. Wheel zoom, touch pinch/pan and keyboard shortcuts are available from **File → Keyboard shortcuts**.

Start with:

```sbn
erd Sales
    Customer
    Order
    connect Customer to Order
```

Double-click an element to rename it inline. **Add element** opens the docked palette; drag a type onto the view, select a type and click on the canvas, or double-click a tile to place it at the visible centre. A new element stays where placed until its first connection, then joins the diagram’s automatic layout. Moving it before that first connection retains this temporary placement. Moving an already connected element fixes its position until **Reflow** releases it. **Properties** opens the inspector. **More → Draft text** opens free-form text; **Columns** explicitly converts it to rows while retaining the draft. **Details shown** selects visible fields. Name-only entities are valid conceptual entities without SQL types or invented facts.

**Reflow** (also **WorkArea → Reflow view**) releases fixed element positions and custom route waypoints in the active diagram, then recalculates its layout from its type and relationships. It preserves other views, element sizes and appearance, and supports Undo/Redo.

The small status dot is amber for **Draft**, blue for **In progress**, purple for **In review**, and green for **Accepted**. Hover over or keyboard-focus the dot for an explanation. Select the element and use **More → Status** to change its design status.

Select an item or view and choose **Paper & attachments** to configure paper,
sticky notes, pads, four shadow shapes, pins, clips and tape. Colour pickers and
text values control paper, shadow and attachment colours independently; editing
supports inheritance, explicit occurrence/shared-definition scope and undo/redo.
The [paper comparison page](../../website/features/paper.html) includes
editable examples and the short `paper note` / `shadow centre` notation.

**Appearance & presets** adds compact background, font and preset editors.
Use paper/linen/grid/dot textures, local fonts, and portable user/company packs.
The tools have independent Light/Dark/Warm interface themes and shared colour
pickers. The [appearance guide](../../docs/SBN/APPEARANCE.md) explains scope,
inheritance, local persistence and host integration. Keep optional `sbn-fonts.js`
beside the downloaded viewer/designer HTML to use the bundled font families
offline; system defaults remain unchanged when the pack is omitted.

*Superseded 2026-12-04 (owner decision):* the tools no longer offer an interface theme choice, UI colours, pop-out windows, command search or What's new. A host page may still choose the tools' look with the `theme` URL parameter.

## Embed the modules

The short route is the guide [Put a diagram on your page](../../website/guide/embed.html) and the runnable [examples/embed](../../examples/embed/README.md). The converter is a single file for Node 18 or newer and reads <!--count:formats.read:word-->eleven<!--/count--> formats (Mermaid, DOT, PlantUML, Structurizr, BPMN, GraphML, draw.io, IDS 1.0, event logs as CSV and XES, and BCF issue packages; the last <!--count:formats.write:word-->four<!--/count--> also write out). What follows is the detail.

The build also produces `sbn-viewer.js`, `sbn-visual-designer.js`, `sbn-verifier.js` and their shared `modules/` tree. Keep that directory structure. ESM loading follows the host's ordinary policy; the HTML files provide direct-from-disk use.

```js
import { createRuntime, createCompleteRuntimeOptions, createViewer }
    from './complete/sbn-viewer.js';

const runtime = createRuntime(createCompleteRuntimeOptions());
const viewer = createViewer(document.querySelector('#diagram'), { runtime });
await viewer.open({
    entry: 'main.sbnd',
    files: [{
        id: 'main.sbnd', text: 'erd Sales\n    Customer\n',
        revision: '1', encoding: 'utf-8', writable: true,
    }],
});

viewer.destroy();
runtime.destroy(); // The host owns a supplied runtime.
```

`createDesigner(viewer, { authority })` requires an authority provider. `model.edit`, `lifecycle.review`, `lifecycle.accept` and `lifecycle.reopen` are separate grants. Prepared edits check authority, revisions and installed rules again before commit. Dynamic data enters `runtime.ingest()` with a matching base revision and identified provider; it is not a viewer participation action.

To check SBN text in one call, every edition's `SBN` global (and the `api:*` modules) has `verifyText` and `createSourceSet`:

```js
const report = await SBN.verifyText('erd Sales\n    Customer\n');
report.outcome; // 'valid', 'invalid', …
report.diagnostics; // each with code, message and, when a name is misspelt, suggestions

// Several files: the entry is the first SBN file that is not an SBNA or SBNN companion.
await SBN.verifyText({ 'main.sbnd': mainText, 'notes.sbnn': notesText });
const sources = SBN.createSourceSet(text); // { entry: 'main.sbnd', files: [...] } for viewer.open(sources)
```

`verifyText` checks the whole workarea at review level for design purposes unless `{ scope, level, purpose }` say otherwise, with the edition's profile packs unless `{ verifier }` supplies one.

`sbn-verifier.js` exports `createVerifier`, `createCompletePack` and `createCompleteRuntimeOptions`. `analyzeProfile(snapshot.normalized, viewRef, optionalDecisionInputs)` returns read-only bounded decision, flat-state trace or CPM results. These results are also available through the viewer inspector. `createCompletePresentationPack()` exposes the portable measurement/projection ABI; see [representation details](../../docs/SBN/IMPLEMENTATION-DECISIONS.md). Core model, language and rule modules need neither DOM nor Node APIs. Worker adapters are separate execution subpaths; hosts explicitly supply a worker factory and fallback. HTML editions use a lazy local Blob worker and the same computation handlers for fallback.

## Source and tests

| Packages | Responsibility |
| --- | --- |
| `types` | Exact adopted core, scene and browser ABI declarations |
| `model`, `language` | Qualified identities, parser, typed records, templates and source patches |
| `profiles`, `defaults` | Complete compiled codex, profile rules and file > CSS > standard resolution |
| `execution` | Fingerprints, budgets, cancellation and worker/local execution |
| `runtime` | Immutable revisions, providers, commands, lifecycle protection and history |
| `presentation`, `viewer` | All <!--count:profiles-->249<!--/count--> profile scenes, tables, safe Markdown, navigation, inspection and capture |
| `designer` | Editing controls using the shared viewer and command service |
| `verifier`, `standalone` | Staged verification and offline application shells |

Maintained tests live in `project/tests/sbn`. The commands to run them are in [BUILDING.md](../../docs/SBN/BUILDING.md).

Generated output, dependencies, browser profiles and reports stay under `.work`. No Weaver package enters the standalone build. Package `private` flags prevent accidental package-registry publication from this checkout; they do not restrict the GPL licence of these tools.

See [implementation status and qualification limits](../../docs/SBN/IMPLEMENTATION.md). The bounded contracts do not imply full UML/BPMN/SysML execution or external certification. Browser/OS, accessibility and performance release qualification remain separately tracked.
