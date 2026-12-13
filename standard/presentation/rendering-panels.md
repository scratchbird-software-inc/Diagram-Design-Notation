# Rendering: panels and canvases (`panels.*`, `canvas.*`)

**Status: panel chapter of the rendering specification, written for the owner's review.** It is generated from, and checked against, the reference
code (`drawPanels`, `drawPyramid` and `drawVenn` in `data-surfaces.ts`, with the child-view adapter of `project-core.ts`) and the conformance cases whose names
begin `panels-`, `canvas-`, `pyramid-`, `venn-` and `journey-`. It applies to the **eleven profiles** `panels.basic@1`, `panels.composed@1`, `panels.journey@1`, `panels.pyramid@1`, `panels.venn@1`, `canvas.bmc@1`, `canvas.lean@1`, `canvas.pest@1`,
`canvas.pestle@1`, `canvas.empathy@1` and `canvas.scorecard@1`. They share one function for the **grid of panels** (sections 2 to 4, 7 and 8); the pyramid (section 5) and the Venn diagram (section 6) have their own layouts. The wrapping of text is that of
`rendering-tables.md` and `rendering-labels.md`; the frame of the view and the allocated area are those of `rendering-chart-common.md`, section 1; the colours are the chart palette (`rendering-chart-common.md`, section 5).

## 1. What a panel is, and the settings

A **panel** is a box with a heading and, below it, the **items** it holds. A view lists its panels in `projection.options`:

| setting | meaning | default |
| --- | --- | --- |
| `panels` | the list of **inclusions**: `{target, kind, title, condition, layout}` (below) | the template of a canvas; nothing for the others |
| `columns` | the number of grid columns, a whole number 1 to 12 | the template's (section 4), else 1 |
| `grid` | the sizes, text, header, alignment and colours of the grid: **`rendering-grid.md`** | its defaults |
| `width`, `height` | `width`: the width **available** to `fill` columns and the least width of the surface; `height`: the least height of the grid, shared by the rows that are not fixed | none |

**An inclusion.** `target` is a reference to the element that **is** the panel (or, with `kind` `view`, to another view); `kind` is `text` or `view`; `title` is the heading (default: the target's title); `condition` is a true or false (false: the panel is left out);
`layout` is a `{row, column, rowspan, colspan}` that overrides the target's own. The **target element** carries the panel's data in its `metadata.x_record`: `id` (the panel's name, default the element's name, else its id), `row`, `column`, `rowspan`, `colspan` and `items`, a list of references to
the elements that are the panel's **items**. An item has a title (its title) and, optionally, a text (`content.text`). A panel with no place given goes to `row = ⌊index / columns⌋`, `column = index mod columns` (`index` counting **every** inclusion of the list, also one that is left out, `panels-condition`) with spans of 1; a panel that the template names takes the template's place first (section 4).

**Checks, in this order.** Each is an error; **any** error means that the grid is not drawn and the view shows the first message (as in the other chapters, one text at (40, 82)), except where it says otherwise:

1. `columns` not a whole number from 1 to 12: `Panels require 1..12 grid columns.`;
2. a target that does not resolve: `Panel target does not resolve.`; an item reference that does not resolve: `Panel content reference does not resolve.` (the file is refused at the opening: guards);
3. a panel of `kind` `view` that also has items: `A composed panel contains item references or a child view, never both.`;
4. more than 80 panels, or one whose row, column or spans are not whole numbers, or with `row < 0` or `row > 100`, `column < 0`, a span below 1, `row + rowspan > 101` or `column + colspan > columns`: `Panel bounds or spans are outside the declared grid.` (`panels-outside`; this one stops at once);
5. two panels sharing a grid cell: `Panel grid cells overlap.` (`panels-overlap`);
6. a canvas that lacks one of its template's panels: `Required canvas panels are missing.` (`canvas-missing`);
7. then the checks of the profile (sections 5 to 8).

## 2. The grid

**The sizes of a grid come from its settings** (`rendering-grid.md`), not from a fixed minimum (owner, 2026-12-11): a column is as wide as the text of its panels (their headings and items written on one line), at least 48 and at most 320, and the text wraps at that width; a row is as tall as its panels need. With `s = font_size / 16`
`(x₀, y₀)` is (32, 58), the gap between the panels 22 s and the padding inside a panel 18 s (both settings). The widths of the columns are found by `rendering-grid.md`, section 3; the rows are as in section 5 of that chapter, taking the panels **in order of rising `rowspan`**.

- a **heading** wraps to the panel's width less `2 × padding`, size 14, weight 700, and is `lines × 20 + 24` high (the **header**);
- an **item** has its title wrapped (size 14, weight 600) and its text wrapped (size 12) to the same width; with a text it is `titleLines × 20 + textLines × 18 + 25` high, without one `titleLines × 20 + 25` (an empty text counts as none);
- a panel *needs* `header + 20 s + the heights of its items`; **the rows start at 0**, so an empty panel is 64 high (open point 3), except in a **canvas**, whose rows are at least **120** high unless `row_height` says otherwise (rendering-grid.md, open point 2);
- the **surface** is the width of the grid by `Σ rows + gap × (rows − 1) + 24 s`, and the frame of the view takes it plus the usual margins.

**A panel's item** (named after its title, `panels-basic`) is placed at `x = x₀ + (the columns before it and their gaps)`, `y = y₀ + Σ(the rows above) + row × gap`, with the size of the grid, and draws in this order:

1. the **frame**: a rectangle filled `#ffffff` (or the colour of `stripes`, a row, a column or a cell: `rendering-grid.md`, section 8), outlined `#94a3b8` 1 wide;
2. the **header band** when `grid.header.background` is set, and the **heading** (size 14, weight 700 unless the grid says otherwise) at `(x + padding, y + 28)`, line height 20;
3. the **header rule** `M x,y + header h width`, `#cbd5e1` 1.5 wide.

The item has the panel's element as target and contributor and a **clip** of the frame grown by 1 on every side. (A paper style of the view, `style.paper`, would add shadow or paper to the frame; with the default `plain` paper nothing is added and this chapter does not specify the others.)

Below the header, the panel's **items** follow, each one item of the scene, in order, with `y` starting at `y_panel + header + 26 s`: the item is the rectangle `(x + padding, y − 16 s, width − 2 × padding, h − 12 s)` (no fill, no outline: an invisible box), its title at `(x + padding, y)` size 14 weight 600 line height 20,
then its text at `y + titleLines × 20`, size 12, line height 18 (left aligned unless the grid says otherwise); its name is `title: text` (without the colon when it has no text); then `y` grows by `h`. The target of the item is the item's element (`panels-basic`).

## 3. Long text and tall panels

The rule is that **nothing is clipped or cut** (unless the grid asks for it: `wrap`, `overflow`, `max_lines`): a longer heading or text wraps (at spaces and after a slash, never inside a word) and makes the row taller (`panels-long`), a longer list of items makes the row taller, a `rowspan` shares the extra height between its rows (`panels-rowspan`).

## 4. Canvases

A **canvas** is a grid whose panels are named by its template. With **no `panels`**, the view draws the template's panels, each with its title and **no items** (`canvas-bmc`, … `canvas-scorecard`); with `panels`, each panel the template names (matched by the `id` of the panel, else the element's name, else its id) takes the place of the template unless
the inclusion or the element gives another, and the **ids of the template must all be present** (section 1, item 6). Other panels may be added. The templates (`id`, default title, row, column, colspan, rowspan), with the number of columns:

| profile | columns | panels |
| --- | --- | --- |
| `canvas.bmc@1` | 10 | `kp` Key partners (0, 0, 2, 2); `ka` Key activities (0, 2, 2, 1); `kr` Key resources (1, 2, 2, 1); `vp` Value proposition (0, 4, 2, 2); `cr` Customer relationships (0, 6, 2, 1); `ch` Channels (1, 6, 2, 1); `cs` Customer segments (0, 8, 2, 2); `cost` Cost structure (2, 0, 5, 1); `rev` Revenue streams (2, 5, 5, 1) |
| `canvas.lean@1` | 10 | `problem` Problem (0, 0, 2, 2); `solution` Solution (0, 2, 2, 1); `keymetrics` Key metrics (1, 2, 2, 1); `uvp` Unique value proposition (0, 4, 2, 2); `unfair` Unfair advantage (0, 6, 2, 1); `channels` Channels (1, 6, 2, 1); `segments` Customer segments (0, 8, 2, 2); `cost` Cost structure (2, 0, 5, 1); `revenue` Revenue streams (2, 5, 5, 1) |
| `canvas.pest@1` | 4 | `political`, `economic`, `social`, `technological`, in one row, **their titles being their ids** (`political`, …) |
| `canvas.pestle@1` | 3 | the same four and `legal`, `environmental`, in two rows of three |
| `canvas.porter5@1` | 3 | `entrants` New entrants (0, 1, 1, 1); `supplier` Supplier power (1, 0, 1, 1); `rivalry` Competitive rivalry (1, 1, 1, 1); `buyer` Buyer power (1, 2, 1, 1); `substitutes` Substitutes (2, 1, 1, 1) |
| `canvas.empathy@1` | 3 | `says` Says (0, 0, 1, 1); `thinks` Thinks (0, 2, 1, 1); `persona` Persona (0, 1, 1, 2); `does` Does (1, 0, 1, 1); `feels` Feels (1, 2, 1, 1) |
| `canvas.scorecard@1` | 1 | `financial`, `customer`, `internal`, `learning`, one under another, titles being their ids |

The tuple is (row, column, colspan, rowspan). A canvas is drawn exactly like the grid of section 2: a column is as wide as the text of its panels, so with no content the ten-column canvases are about 870 wide, and an empty block is 64 high (`canvas-bmc`, `canvas-pest`). Give `grid.row_height` a minimum to give the blocks room to write in.

## 5. The pyramid (`panels.pyramid@1`)

The panels, sorted by row, must be **three to five bands in one column**, band *i* in row *i* (otherwise `Pyramid requires three to five contiguous one-column bands.`: `pyramid-two`, `pyramid-gap`). Let `n` be the number of bands, `width = max(W, 560 s)`, `cx = x₀ + width / 2`, `noteWidth = 240 s`, `gap = 10 s`.

- the notes of a band (its items, `title: text`) wrap to `noteWidth` at size 11; `bandHeight = max(150 s, (the most lines of any band × 17 + 48) s)` (the lines of **all** the notes of a band together);
- band *i* (from 0) is a trapezoid, with `topWidth = width × (i + 1) / (n + 1)` and `bottomWidth = width × (i + 2) / (n + 1)`, at `y = y₀ + i × (bandHeight + gap)`: the closed path `(cx − top/2, y) (cx + top/2, y) (cx + bottom/2, y + bandHeight) (cx − bottom/2, y + bandHeight)`, stroked and filled in colour `i mod 7` of the palette, **fill opacity 0.18**, 1.6 wide;
  its heading wraps to `(topWidth + bottomWidth) / 2 − 32 s`, size 14, weight 700, centred at `cx`, the first baseline at `y + bandHeight / 2 − (lines − 1) × 10 s + 5 s`, line height 20; the item has the bounds `(cx − bottom/2, y, bottom, bandHeight)`;
- the **notes** stand to the right of the band at `x = cx + bottomWidth / 2 + 18 s`, the first at `y + 26 s`; each is an item of its own with its text in size 11, line height 17, the bounds `(x, y − 12 s, noteWidth, lines × 17 s)`, and the next at `+ lines × 17 s + 8 s`.

The surface is `(width + noteWidth + 36 s)` wide and `n × (bandHeight + gap) + 24 s` high (the notes of the lowest band lie beyond the width: `pyramid-three`).

## 6. The Venn diagram (`panels.venn@1`)

**Two or three** panels (the sets), else `Venn requires two or three set panels.` (`venn-one`). `width = max(640 s, W)`, `height = max(440 s, height or 600 s)`, `radius = 0.3 × min(width, height)`, `cx = x₀ + width / 2`, `cy = y₀ + height / 2 + 10 s`, `d = 0.6 × radius`.

- the **circles** have the centres `(cx − radius/2, cy)` and `(cx + radius/2, cy)` for two sets, `(cx − 0.866 d, cy − d/2)`, `(cx + 0.866 d, cy − d/2)` and `(cx, cy + d)` for three; each is the circle of radius `radius`, filled with colour `i` of the palette at **opacity 0.16**, outlined in the same colour 1.8 wide, with the set's heading beyond it,
  at the centre moved away from `(cx, cy)` by `radius + 18 s` (and 4 s lower), size 14, weight 600, aligned `middle` when the circle's centre is at `cx`, `end` when it is left of it and `start` when it is right of it;
- the **members** are the items of all the sets (an item in two sets is **one** element referenced by both). Each member's `metadata.x_sets` lists the ids of the sets it is in. An id that is not a set is `Venn member declares an unknown set.` (`venn-unknown`; the member is not counted and the
  diagram is still drawn), and a list that is not exactly the sets that hold the member is `Venn membership does not match declared panel appearances.`;
- each **region** (a number `mask` from 1: bit *i* is set *i*) shows **how many** members it has, as its own item, named `Declared membership <mask>: <count>`, at the position (for two sets) 1 at `(cx − 0.9 radius, cy)`, 2 at `(cx + 0.9 radius, cy)`, 3 at `(cx, cy)`; (for three) 1 `(cx − 0.9 radius, cy − 0.45 radius)`, 2 `(cx + 0.9 radius, cy − 0.45 radius)`, 3 `(cx, cy − 0.65 radius)`,
  4 `(cx, cy + 1.1 radius)`, 5 `(cx − 0.5 radius, cy + 0.45 radius)`, 6 `(cx + 0.5 radius, cy + 0.45 radius)`, 7 `(cx, cy + 0.05 radius)`; the number is written size 14, weight 700, centred, 4 s below the position; the item is 20 by 20 around it and its description says `Schematic areas do not encode cardinality.`; an empty region shows 0 and belongs to the view.

The members' names are not drawn, only the counts. The surface is `width` by `height`.

## 7. The journey map (`panels.journey@1`)

A grid in which the panel ids are `phase-<slug>`, `actions-<slug>`, `touchpoints-<slug>`, `opportunities-<slug>` for each phase (rows 0 to 3, one column for each phase) and one panel `emotions` (row 4, all the columns). It is drawn as the grid of section 2, except that the emotions panel **does not list its items** and needs `header + 220 s` of height.
Then, if there are fewer than 2 or more than 8 phases (panels whose id starts `phase-`), or no `emotions` panel: `Journey requires 2..8 phases and an emotions panel.` Else the **emotion curve** is added, for the emotions panel with the frame `b`:

- `top = b.y + header + 34 s`, `bottom = b.y + b.height − 30 s`; the value `v` (1 to 5) is at `bottom − (v − 1) / 4 × (bottom − top)`;
- for `v = 1 … 5` a grid line `M b.x + 34 s,y H b.x + b.width − 18 s` (`#dbe3ed`) and the number at `(b.x + 20 s, y + 4 s)`, size 11, centred;
- each phase (in order of column) has **exactly one** item of the emotions panel with `metadata.x_record.phase` equal to its slug, and its `value` is a finite number from 1 to 5, else `Journey emotions require one supplied 1..5 value for each phase.` (the rest is drawn and no curve is);
- the point of a phase is at the middle of its phase panel and the height of its value: a circle of radius 5 s in the first colour, the value written above it (`y − 12 s`, size 12, weight 700, centred); the **curve** is one path through the points in order, colour 0, 2.5 wide, drawn **first**;
- all of it is one item, named `Declared journey emotions`, with the emotions frame as bounds, the emotions panel's element as target and the items as contributors (`journey-basic`, `journey-bad`).

## 8. Composed panels (`panels.composed@1`)

A panel with `kind` `view` shows **another view** of the same file, projected and placed inside it. Only this profile may do so, the child must not be a `panels.composed@1` view and not the view itself (`Only one child-view level is permitted in composed panels.`), and the host must be able to project it
(`Child-view projection adapter is unavailable.`). The child is first projected at its **natural size** (in a box of `1050 s` by `650 s`); the panel's column is then at least wide enough to hold it (`unit = max(unit, (width + 2 × padding − gap × (colspan − 1)) / colspan)`, which widens **every** column) and the row at least `header + height + 2 × padding` high.
The child is placed at `x = x_panel + padding + max(0, (panel width − 2 × padding − natural width) / 2)` (centred), `y = y_panel + header + padding`; its items **keep their own primitives** and are moved by the **transform** `translate(dx, dy)` (and their bounds and clips are moved), each with the clip of the child's box
cut by the panel frame. The child's own **frame item** (its title bar and footer, layer `views`) is drawn too (`panels-composed`: the chart's `Orders` title appears twice, in the panel's heading and in the chart's frame).

## 9. What the verifier checks

The verifier (the `panels` rules of `projection-rules.ts`) reports, for the grid: `DDN-PANELS-LIMIT` (more than 12 columns or 80 panels), `DDN-PANEL-TARGET`, `DDN-PANEL-ID` (an id used twice), `DDN-PANEL-BOUNDS`, `DDN-PANEL-OVERLAP`, `DDN-PANEL-CONTENT` (a view with items), `DDN-PANEL-RECURSION` and `DDN-PANEL-DEPTH` (a child view that is the view or has a child),
and `DDN-PANEL-ITEM`; for the profiles `DDN-PYRAMID-BANDS`, `DDN-VENN-SETS`, `DDN-VENN-MEMBERSHIP` and `DDN-JOURNEY-PHASES`, `-LAYOUT` and `-EMOTION`; and, **at the review level**, `DDN-CANVAS-PANELS` (a missing block of the template) and the *incomplete* outcome for a panel view with no panel, a pyramid with fewer than three bands, a Venn with fewer than two sets and a journey without
its phases and panels. So **at the semantic level** a canvas that lacks a block, or a pyramid of two bands, verifies and is refused only by the drawing (`canvas-missing`, `pyramid-two`).

**Examples in the gallery** (`examples/basics`): `140-panels-notes` (a grid with a panel across two rows and one across two columns), `141-panels-composed-chart` (a panel that holds a chart), `142-canvas-pest-notes` (a PEST canvas with notes) and `143-venn-three-sets` (three sets with their overlaps). `panel-diagnostics.test.mjs` runs the verifier and the drawing on the same source and `panel-diagnostics.browser.mjs` checks the three utilities.

## 10. Worked examples

All come from the conformance cases named, tested by `rendering-panels.test.mjs` (and `rendering-grid.test.mjs` for the sizes). The content area is (32, 58), 896 wide.

1. **A grid** (`panels-basic`; two columns, Goals (0, 0), Risks (0, 1), Plan across both columns of row 1): the text of Goals is wider than the maximum, so its column is 320 and its first text wraps to `By the end of the quarter, with the two pilot` / `customers.`; Risks is as wide as its text, 225.311; row 0 needs
   `44 + 20 + (20 + 2 × 18 + 25) + (20 + 18 + 25) = 208`: the frames are (32, 58, 320, 208), (374, 58, 225.311, 208) and (32, 288, 567.311, 172) (Plan spans `320 + 22 + 225.311`). The first item of Goals is the box (50, 112, 284, 81), `Ship the beta` at (50, 128) and the text at (50, 148) and (50, 166); the heading `Goals` is at (50, 86) and its rule `M32,102 h320`.
2. **A tall panel** (`panels-rowspan`): Tall spans rows 0 and 1; its need is more than the two rows of 64 and the gap, so the two rows grow equally; Top and Bottom are as wide as their text (85.18).
3. **No place given** (`panels-placed`): First, Second at row 0, Third at row 1. **A condition** (`panels-condition`): the second panel is left out, and the third **stays in its place** (row 1, column 0; the cell next to the first is empty).
4. **A canvas** (`canvas-bmc`): the key partners block is `124.134 × 150` at (32, 58) (two rows of 64 and a gap), the cost structure block `369.076 × 64` at (32, 230); `canvas-pest` has four blocks 76 to 129 wide titled `political`, `economic`, `social`, `technological`.
5. **A pyramid** (`pyramid-three`): `width = 896`, `cx = 480`; band 0 is the trapezoid `M368,58 L592,58 L704,208 L256,208 Z` (top 224, bottom 448, 150 high), band 1 `M256,218 L704,218 L816,368 L144,368 Z`, band 2 `M144,378 L816,378 L928,528 L32,528 Z`; the notes are at x = 722, 834 and 946, 240 wide.
6. **Venn** (`venn-two`, 896 by 600): `radius = 0.3 × 600 = 180`, `cx = 480`, `cy = 58 + 300 + 10 = 368`; the circles are centred at (390, 368) and (570, 368); the counts (1 Ada, 1 Grace in both, 1 Edsger) are written at (318, 372), (642, 372) and (480, 372), `0.9 × radius = 162` from the centre for the two single regions.
7. **A journey** (`journey-basic`): the emotions panel spans the three phase columns and is `header + 220 = 264` high; the curve joins the middle of the three phase panels at the heights of 4, 2 and 5 on the lines 1 to 5.
8. **A chart in a panel** (`panels-composed`): the chart's natural frame is 960 by 710, so the first column is `960 + 36 = 996` wide; the second panel is as wide as its own text; the child is moved by `translate(50, 120)`.

## Decisions and open points for the owner's review

1. **Decided (2026-12-11): a grid is sized by its settings** (`rendering-grid.md`); the fixed 230 per column, 160 per row and the equal columns of a composed panel are gone. The pictures of every panel, canvas, journey and composed panel changed.
2. **A panel left out by `condition` leaves a hole**, because the place of a panel without one counts every inclusion (`panels-condition`). Count only the panels that are kept?
3. **An empty canvas block is only 64 high and as wide as its title**, so the empty canvases are small; the rows have no minimum (`rendering-grid.md`, open point 2). Should the canvases default to a minimum row height?
4. **The title of a `pest`, `pestle` or `scorecard` panel is its id in lower case** (`political`, `technological`) when no panel is declared; the others have proper titles. Give them capitalised titles?
5. **A Venn diagram shows only counts**, not the names of the members. Name them (the diagram is called "declared membership")?
6. **An unknown set in a Venn diagram is reported but the diagram is drawn** (with the member left out), while other errors of the grid replace the whole view. Make them alike?
7. **In a composed panel the child's own frame** (its title bar and footer) is drawn inside the panel, so its title appears twice. Draw only the child's content?
8. **The emotions of a journey draw no note cards**, only the curve; the curve joins the points with straight lines. Intended; and should the value 3 (neutral) be marked?
9. **The journey needs `phase-`, `actions-`, … ids and the exact grid**; the verifier checks this, the drawing only looks for `phase-` and `emotions`. Intended?
10. **Paper styles** (`style.paper`: note, pad) and the decorations of a view apply to the panel frames (and are not in this chapter, nor in the conformance set). Specify them in the chapter on appearance?
11. **The conformance cases include one composed panel** (`panels-composed`); the other nesting rules (a child that is composed, or the view itself) are checked by the verifier only, because the drawing refuses them only when it can project the child.
