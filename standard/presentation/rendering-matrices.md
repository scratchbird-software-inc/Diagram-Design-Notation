# Rendering: matrices (RACI, CRUD, relationships, heatmap, strategy and story maps)

**Status: matrix chapter of the rendering specification, written for the owner's review.** It is generated from, and checked against,
the reference code (`drawMatrix` and `drawMatrixLegend` in `data-surfaces.ts`, `matrixEncoding` in `data-encoding.ts`) and the
conformance cases whose names begin `matrix-`. It applies to the eight profiles `matrix.raci@1`, `matrix.crud@1`,
`matrix.relations@1`, `matrix.heatmap@1`, `matrix.bcg@1`, `matrix.ansoff@1`, `matrix.tows@1` and `matrix.storymap@1`. They differ only
in how a cell is read and in what is written around the grid; **one function draws all eight**.

## 1. What a matrix shows

A matrix is a grid of **rows** (elements, in the order declared) by **columns** (elements, in the order declared). A cell is filled
from the **relations** that join its row to its column. Nothing is computed from position and nothing is invented: a cell without a
relation is empty (`—`), and for a heatmap it is `— no record`, never zero.

The view's options (`projection.options`) are:

| option | meaning |
| --- | --- |
| `rows`, `columns` | the ordered references to the row elements and the column elements |
| `relation` | the **role** of the relations that fill the cells (`analysis.assignment`, `analysis.access`, `assoc`, …); required |
| `value` | where a relation's value is read, as a dotted path in its record; default `value` (RACI and CRUD read `metadata.x_assignment.code`) |
| `duplicates` | what a cell does with several relations (section 5); default `error`, but `join` for the strategy matrices and the story map |
| `encoding` | the colour encoding of a heatmap (section 6) |
| `width`, `height` | minimum size of the surface |

**Reading the relations.** A relation belongs to the matrix when its role is `relation`. Its **first endpoint** is the row and its
**second endpoint** the column; a relation whose first endpoint is not a row or whose second is not a column is ignored. It is **reported** (a warning
`DDN-MATRIX-RELATION`, on the relation: `Relation <title> is ignored: its first endpoint must be a row and its second a column.`) when at
least one of its endpoints is a row or a column of the matrix (a relation written column-first, or joining two rows, or a row and something outside);
a relation none of whose endpoints is in the matrix belongs to something else and is silently left out. Several relations may fall in one cell.

**The value of a relation** is read from its record merged with its `metadata.x_record` (so `value` can be at the top of the record
or in `x_record`), by the path of `value`. A cell shows, in this order of preference: the story (section 8), the assignment code
(RACI, CRUD), the value as text (numbers and booleans as `String`, objects as JSON), or, when the relation has no value at all, its
**title** (the title of the relation, or its identifier).

## 2. Checks, size and layout

**Checks, in this order.** Each failure replaces the matrix by its message, as text at (40, 82) of the surface (`matrix-no-relation`,
`matrix-columns-many`, `matrix-raci-join`, `matrix-bcg-three`, `matrix-heatmap-two`, `matrix-heatmap-mode`):

1. a reference that does not resolve, or no row, or no column: `Matrix requires ordered, resolved row and column references.`;
2. more than 40 columns, or more than 5,000 cells: `Matrix exceeds 40 columns or 5,000 cells.`;
3. a row or column repeated: `Matrix axes cannot repeat references.`;
4. no `relation`: `Choose the matrix relation role.`;
5. RACI or CRUD with `duplicates` other than `error`: `Responsibility and CRUD cells cannot merge duplicate assignments.`;
6. a strategy matrix (BCG, Ansoff, TOWS) that does not have exactly two rows and two columns: `Strategy matrices require exactly two rows and two columns.`;
7. a heatmap in which a cell has two relations: `Encoded heatmap cells require exactly one contribution.`, or whose `encoding` is not valid (section 6).

**The grid.** A matrix is a grid of `rows + 1` rows and `columns + 1` columns: row 0 holds the **heading cell** and the **column headings**, column 0 the **row headings**, the rest the **cells**. **It is sized by the settings of `projection.options.grid`**
(`rendering-grid.md`, sections 1 to 3, 5 and 11), not by fixed minimums (owner, 2026-12-11): a column is as wide as the text of its cells, its heading and its row headings, written on one line, plus the padding, **at least 80** (a matrix cell is not narrower) and at most 320, and the text
wraps at the maximum; a row is as tall as its lines. With `s = font_size / 16` (every length is multiplied by `s`) these are the defaults of a matrix:

| setting | default |
| --- | --- |
| `padding` | 12 across and 12 down |
| `line_height` | 1.4 × the font size (cells); `size + 6` (headings) |
| font of the cells | size 17 (RACI, CRUD, the strategy matrices, the story map) or 13 (the relationship matrix and the heatmap), weight 600 |
| `header` | font size 13, weight 600, background `#f5f7fb`, left, top |
| `row_header` | font size 13, weight 600, left, middle; its background is the stripe of its row |
| `stripes` | odd rows `#ffffff`, even rows `#f5f7fb` (the first row is odd) |
| cells | centred, in the middle |
| `borders` | `#cbd5e1`, 1 wide |

The **heading cell** shows the heading of the profile in size 11 (two less than the header), weight 600: `ACTIVITY / RESPONSIBILITY` (RACI), `PROCESS / DATA ACCESS` (CRUD), `RELATIONSHIP MATRIX`, `DECLARED CELL ENCODING` (heatmap), `GROWTH / SHARE MATRIX` (BCG),
`PRODUCT / MARKET MATRIX` (Ansoff), `TOWS STRATEGY MATRIX`, `RELEASE / BACKBONE STORY MAP`. The text of a cell is placed in its box by its alignment: the first baseline of a line is `top + (box height − lines × line height) / 2 + line height / 2 + 0.35 × size` for `middle`
(the other alignments are in `rendering-grid.md`, section 7). `grid.header.visible: false` leaves out the heading cell and the column headings. The option `width` is, as for the panels, only the width available to `fill` and the least width of the surface.

The surface is `grid width × (the rows + the caption)`, the grid starting at the top left of the content area `(x, y)` = (32, 58).

**What is drawn**, in this order (each is one item, with an outline `grid.borders`, `#cbd5e1` 1 wide, on every box):

1. the **heading cell**, filled with `header.background` (`#f5f7fb`);
2. the **column headings**, in order, each a box of its column and of the header row, filled likewise, the title in the header's font; the item is the column's element;
3. for each row in order: its **heading** (a box of column 0 and the row, filled with its row's stripe unless `row_header.background`, a row or a cell says otherwise; the item is the row's element), then its **cells** from left to right;
4. the **scale** of a heatmap (section 6), `18` below the grid, as wide as the cells;
5. the **caption** (the interpretation) at the bottom: the box `grid width × (lines × 16 + 24)`, the text in size 11 at `x + 12`, the first baseline 20 below its top, line height 16, wrapped to `grid width − 24`.

**A cell** is a box of its column and row (or, **merged**, of the columns and rows it covers: `rendering-grid.md`, section 12) filled with the colour of its row (the stripe, a cell, row or column setting, or for a heatmap the colour of its value, section 6),
with its text aligned in it (centred by default), weight 600, in the dark text colour (`#243449` in the code; the scene shows the view's text colour, `#1f2933`). Its **item** has the **first relation** as its target
(the row's element when the cell is empty), the references of the row, the column and every relation in the cells it covers as its
contributors, and the accessible description `Row-to-column assignment; a missing cell is not zero or an implied relation.`; its
name is `row title / column title: text`.

**A failing cell is outlined.** A cell for which an error is reported (a duplicate, a code that is not allowed, a sum that cannot be made, a
story that is not a task or is used twice, a heatmap value outside its domain, labels or boundaries) has one more primitive, drawn **last** in its item: a
rectangle inset by 1 on every side (`x + 1, y + 1, width − 2, height − 2`), no fill, stroke `#dc2626`, 2 wide. The text is the one of the cell as written (or
`—` for a sum that cannot be made). A warning (a RACI row with two `A`, a relation that is ignored) outlines nothing.

## 3. RACI

The relation role is `analysis.assignment` and the value of a cell is its code, from `metadata.x_assignment.code`: **R**
responsible, **A** accountable, **C** consulted, **I** informed. A cell holds one relation (`duplicates` must be `error`, the default).

- A code that is not one of `R`, `A`, `C`, `I` is an **error** (`RACI assignment must be R, A, C or I.`): the matrix is still drawn, with the code
  as written (`matrix-raci-bad`: `X`).
- A row must have **exactly one `A` and at least one `R`**; otherwise a **warning** (`DDN-RACI-COMPLETE`, `RACI row <title> needs exactly one A and at least one R.`) is
  reported for that row and the matrix is drawn as it is (`matrix-raci-two-a`, `matrix-raci-no-r`).
- Two relations in a cell are an error (`Duplicate matrix assignments are not permitted.`, `DDN-MATRIX-DUPLICATE`, on the second relation) and the cell shows both, `A / R` (`matrix-raci-duplicate`).

The caption is `R responsible · A accountable · C consulted · I informed. One A and at least one R per row.`

## 4. CRUD

The relation role is `analysis.access`; the code is a word of the letters **C, R, U, D**, each at most once, in any order (`CU`, `RUD`). A code
with another letter, or a repeated letter, is an error (`CRUD assignment contains invalid or repeated letters.`) and is shown as written
(`matrix-crud-bad`, `matrix-crud-repeat`). Duplicates are as in RACI. The caption is `C create · R read · U update · D delete. Cells are shared relationship records.`

## 5. Relationship matrix, and duplicates

The relation role is any role (`assoc`, …), and the cell shows the value of its relation (section 1), in size 13; the caption is
`Cells derive from declared relationships; an empty cell is not an invented relation.` The option `duplicates` says what a cell does
with several relations:

| `duplicates` | the cell shows |
| --- | --- |
| `error` (default) | all of them, joined, and an **error** is reported (`Duplicate matrix assignments are not permitted.`) |
| `join` | the texts joined by ` / ` (`2 / 5`) |
| `first` | the first |
| `last` | the last |
| `sum` | the sum of the values, which must be finite numbers (`Summed matrix cells require finite numbers without string coercion.` otherwise the cell shows a dash `—` and is outlined: a sum is never made from some of the values) |

(`matrix-relations-join`, `-first`, `-last`, `-sum`, `-sum-text`, `-error`.) The order of the relations in a cell is the order of the
records.

## 6. Heatmap

`matrix.heatmap@1` colours each cell by the value of its relation and draws a **scale** below the grid. Each cell must have exactly one
relation. The cell text is the value (size 13). An empty cell is `— no record` on its row colour. The caption is `Colours encode declared values; a missing cell is no record, not zero.`

The `encoding` is `{mode, scale, colors, domain, labels, boundaries, range}`:

- **`mode`** is `numeric` (the default), `categorical` or `threshold`; another mode is an error that replaces the matrix
  (`Heatmap mode must be numeric, categorical or threshold.`, `matrix-heatmap-mode`).
- **The ramp.** `colors` is a list of colours (`#rgb` or `#rrggbb`) of at least two; if it has fewer, the ramp of `scale` is used: `blue` (the
  default) `#E5F0FB → #225784`, `diverging` `#2166ac → #f7f7f7 → #b2182b`, and `linear`, which is the same as `blue`. A ramp of `k` steps at
  the fraction `t` (limited to 0..1) is at the position `p = t × (k − 1)`; with `i = min(k − 2, ⌊p⌋)` and `r = p − i`, each channel
  is `round(a × (1 − r) + b × r)` between the steps `i` and `i + 1`, written `rgb(r,g,b)`. Every entry of `colors` must be `#rgb` or `#rrggbb`; anything else (`red`, `rgb(…)`, a non-text value) is an error that replaces the matrix (`Heatmap colors must be #rgb or #rrggbb.`, `matrix-heatmap-named`), because two programs would not mix named colours alike.)
- **numeric.** `domain` is `{min, max}` (finite, `min < max`; otherwise `Heatmap numeric domain must be finite and increasing.`); without it the domain is from
  `min(0, the lowest value)` to `max(1, the highest value)`. A value gives `t = (value − min) / (max − min)` (0.5 when `min = max`). A value that is not a finite number is an error
  (`Numeric and threshold heatmap cells require finite values.`), and with a declared `domain`, a value outside it is an error
  (`Heatmap value is outside the declared domain.`): in both cases the matrix is drawn and **that cell keeps its row colour**.
- **categorical.** `labels` is a list of 1 to 12 different strings, booleans or numbers (default: the different values in order of
  appearance); otherwise `Categorical heatmaps require 1..12 distinct finite scalar labels.`. The cell of label `j` of `n` takes
  `colors[j mod length]` if `colors` is given, else the ramp at `t = j / (n − 1)` (0.5 when `n = 1`). A value outside the labels is an error
  (`Heatmap value is outside the declared labels.`), and the cell keeps its row colour.
- **threshold.** With `boundaries` (2 to 13 strictly increasing numbers) the bands are `[b₀, b₁)`, `[b₁, b₂)`, …, the last **including** its upper edge; band `j` takes `colors[j]`
  or the ramp at `t = j / (bands − 1)` (0.5 for one band); a value outside the boundaries is an error
  (`Heatmap value is outside the declared boundaries.`). Without `boundaries` there are **three bands** from `range` `{min, max}`
  (default: the domain): below `min`, from `min` up to `max`, and `max` and above, taking `colors[j]` or the ramp at `t = j / 2`. The text of a
  cell is `label · value` when `labels` has a string for its band (`low · 1`).

**Text on the cells.** The text of a heatmap cell is **white** (`#ffffff`) when `0.299 R + 0.587 G + 0.114 B < 145` for the colour of its cell
(an `rgb(…)` or `#rrggbb` colour), and dark (`#243449`) otherwise. A colour of another form is dark. (A separate rule from the chart heatmap of
`rendering-chart-dense.md`, which switches at the middle of its ramp.)

**The scale** is one item named `Heatmap scale` at `(x + rowWidth, top + 18)` below the last row, `n × cellWidth` wide, followed by the caption 30 lower than its bottom.

- *numeric*: **64 swatches** side by side over a width `w = min(width − 12, 360)`, each `w / 64 + 0.1` wide and 12 high, no outline, swatch `i` coloured as the value
  `min + (max − min) × i / 63`; **five ticks** at `tx = x + w × i / 4` (`i = 0..4`): a path `M tx,y+12 v5` (`#64748b`, 1.5 wide) and the value
  `min + (max − min) × i / 4` written with five significant digits, size 11, at `y + 31`, aligned `start` for the first, `end` for the last and `middle` for the
  others. The height is 44.
- *categorical* and *threshold*: one entry for each label or band, **left to right and wrapping to a new line when the next does not fit**; an entry is a 12 × 12
  square (no outline) in its colour and its text at `+18`, baseline `+11`, size 11, an entry being `measure(text, 11) + 30` wide. The texts are the
  labels; for threshold with `boundaries` and `labels`: `label [low, high)` (the last `high]`); with `boundaries` only: `low–high` (the last `low–high inclusive`); with
  a `range`: `Below min`, `min–max`, `max and above`. The height is at least 44.

## 7. Strategy matrices: BCG, Ansoff, TOWS

Three profiles of **two rows by two columns** and nothing computed: the cells hold the notes the author declared.

| profile | rows | columns | caption |
| --- | --- | --- | --- |
| `matrix.bcg@1` | market growth, high / low | relative share, high / low | `Rows: market growth (high/low) · Columns: relative share (high/low) · Cells are declared items, not computed positions.` |
| `matrix.ansoff@1` | markets, existing / new | products, existing / new | `Rows: markets · Columns: products (existing/new) · Cells are declared strategy items.` |
| `matrix.tows@1` | internal, strength / weakness | external, opportunity / threat | `Rows: internal strengths/weaknesses · Columns: external opportunities/threats · Cells are declared strategy notes.` |

`duplicates` is `join` by default: the notes of a cell are joined by ` / ` (`matrix-tows`: `Use brand / Expand`). Any other shape is the error of section 2, item 6
(`matrix-bcg-three`).

## 8. Story map

`matrix.storymap@1`: the rows are the **releases**, top to bottom in the order the author gave them (the first ships first) and the
columns the **backbone activities** in order. A cell has relations whose record holds `metadata.x_story.task`, a reference to an element of
role `analysis.task`; the cell shows the **title of the story**, several joined by ` / ` (`duplicates` is `join` by default). A reference that does not
resolve, or an element of another role, is an error (`Story cells must reference an analysis.task.`) and contributes nothing (`—`,
`matrix-storymap-note`). A story in more than one cell (or twice) is an error too (`A story appears in more than one cell or release.`), but both
cells show it (`matrix-storymap-twice`). The caption is `Rows are releases (top ships first) · columns are backbone activities · cells are declared analysis.task stories.`

## 9. Worked examples

All come from the conformance cases named, tested by `rendering-matrices.test.mjs`. The content area is (32, 58), 896 wide.

1. **A RACI matrix** (`matrix-raci`; three activities, three roles): the heading column is as wide as its widest text, `ACTIVITY / RESPONSIBILITY` at size 11 (175.886 with the padding), the three columns as wide as `Ada`, `Grace` and `Edsger` in bold 13 plus 24 (48.836, 61.504, 68.104), each raised to the minimum of 80; the header row is `1 × 19 + 24 = 43` high, each of the rows `1 × 23.8 + 24 = 47.8`; the cell `A` of Draft the plan × Ada is the box (207.886, 101, 80, 47.8) with its text centred at x = 247.886 and baseline
   `101 + (47.8 − 23.8) / 2 + 11.9 + 17 × 0.35 = 130.85`; the empty cell of Publish × Grace shows `—` and its item is the row's; the caption wraps to the 415.886 of the matrix less 24 in two lines (the caption is as wide as the longer of the matrix and its text up to 320, plus 24), at y = 244.4, 56 high. `matrix-raci` is recomputed by the test from the measured widths.
2. **Duplicates** (`matrix-relations-join`, `-first`, `-last`, `-sum`, `-error`; values 2 and 5 in one cell): `2 / 5`, `2`, `5`, `7`, and `2 / 5` with an error.
3. **A long title** (`matrix-relations-long`): the row title is wider than the maximum, so the heading column is 320 wide (the text of the title is not wrapped there only when it fits) and the column title wraps in several lines, the header row being as tall as they need.
4. **A width** (`matrix-relations-width`, `width` 1200): the cells keep the width of their text; the frame of the view is 1200 wide at least.
5. **A heatmap** (`matrix-heatmap`; 1, 4 and 9 in three cells): the domain is [0, 9], so the cells have `t = 1/9, 4/9, 1` and the colours `rgb(207,223,238)`, `rgb(142,172,198)`, `rgb(34,87,132)`; the last, darker than 145, has white text;
   the fourth cell is `— no record`. The scale is 18 below the last row, as wide as the cells (`w = min(that width − 12, 360)`, its swatches `w / 64 + 0.1` wide, its ticks at `w × i / 4`); the caption is 56 below the scale's y (the scale is 44 high and the caption 30 below its bottom).
6. **Other scales**: with a domain of 0..20 (`matrix-heatmap-domain`) the value 9 is `t = 0.45`; the diverging scale (`matrix-heatmap-diverging`) gives `rgb(33,102,172)` for −5, `rgb(247,247,247)` for 0 and `rgb(178,24,43)` for 5; `colors` `#fef3c7`, `#b45309` (`matrix-heatmap-colors`) gives `rgb(246,225,178)` for 1.
7. **Categories and thresholds** (`matrix-heatmap-categorical`, labels low, mid, high): `t = 0, ½, 1`; (`matrix-heatmap-threshold`, range 3..8): the values 1, 4, 9 are in the bands low, mid and high at `t = 0, ½, 1`, and the scale reads `Below 3`, `3–8`, `8 and above`; with `boundaries` 0, 2, 5, 9 (`matrix-heatmap-boundaries`) it reads `a [0, 2)`, `b [2, 5)`, `c [5, 9]`.
8. **Strategy and story maps** (`matrix-bcg`, `-ansoff`, `-tows`, `matrix-storymap`): the headings and captions of sections 7 and 8; `Sign up / Log in` are two stories of one cell, and `Use brand / Expand` of TOWS is two notes (wrapped after the slash in a cell 160 wide).
9. **Errors** (`matrix-raci-join`, `matrix-bcg-three`, `matrix-heatmap-two`, `matrix-heatmap-mode`, `matrix-no-relation`, `matrix-columns-many`): each message is alone on the surface at (40, 82).

## 10. What the verifier checks, and where each app shows it

The verifier (the profile rules of `projection-rules.ts`, which the verifier utility and the designer run) and the drawing read a matrix **the same way**: the value of a
relation is read from its record merged with its `metadata.x_record` (RACI and CRUD read `metadata.x_assignment.code`), and the default of `duplicates` is `join` for the
strategy matrices and the story map, `error` for the others. They report these matrix problems:

| code | severity | what is wrong | the drawing |
| --- | --- | --- | --- |
| `DDN-MATRIX-DUPLICATE` | error | two relations in one cell when `duplicates` is `error` (the default), or at all for RACI, CRUD and the heatmap | the cell is outlined |
| `DDN-MATRIX-DUPLICATES` | error | RACI or CRUD with `duplicates` other than `error` (an unknown mode is refused already when the file is opened) | the message replaces the matrix |
| `DDN-MATRIX-SUM` | error | `duplicates` `sum` over a value that is not a finite number | the cell shows `—` and is outlined |
| `DDN-MATRIX-COLORS` | error | a heatmap colour that is not `#rgb` or `#rrggbb` | the message replaces the matrix |
| `DDN-MATRIX-RELATION` | warning | a relation of the role with one end in the matrix and not placed as row then column (section 1) | listed; nothing is outlined |
| `DDN-RACI-CODE`, `DDN-CRUD-CODE` | error | a code that is not allowed (section 3, 4) | the cell is outlined |
| `DDN-MATRIX-VALUE`, `-CATEGORIES`, `-THRESHOLD`, `-DOMAIN`, `-SCALE`, `-ENCODING` | error | the heatmap values and encoding of section 6 | the cell is outlined, or the message replaces the matrix |
| `DDN-STRATEGY-CATEGORY`, `DDN-STRATEGY-AXES` | error | the levels and the number of rows and columns of a strategy matrix | none: the matrix is drawn in the order given |
| `DDN-STORYMAP-TASK`, `DDN-STORYMAP-DUPLICATE` | error | a story that is not a selected `analysis.task`, or is in two cells | the cell is outlined |
| `DDN-RACI-ACCOUNTABILITY` (verifier, at the review level) and `DDN-RACI-COMPLETE` (drawing) | error / warning | a row without exactly one `A` and at least one `R` | listed; nothing is outlined |

**Where it appears.** The **verifier** utility lists every row of the table with its code, severity and message. The **designer** shows the same problems under its source,
does not apply to the drawing a source that has a verifier error, and applies one that has only warnings. The **viewer** does not verify: it draws what it is given, outlines each
failing cell in red and says in its status line what is wrong (`Relation <title> is ignored: …`, `Summed matrix cells require finite numbers without string coercion.`). The
test `matrix-diagnostics.test.mjs` runs the verifier and the drawing on the same source for every row of the table, and `matrix-diagnostics.browser.mjs` checks the three utilities.

**Examples that use the rules** (website gallery, `examples/basics`): `129-matrix-merged-readings` (`duplicates` `sum`: readings added in a cell), `130-matrix-risk-heatmap`
(threshold bands with declared `#rrggbb` colours and labels) and `131-matrix-latest-reading` (`duplicates` `last`). Each verifies without a problem and draws cells 160 wide.

## Decisions of the owner (2026-12-11) on the open points of the first version

All eleven recommendations were accepted.

1. **A failing cell is marked** by the red outline of section 2: the matrix is still drawn, and the error is visible on the picture.
2. **A sum that cannot be made shows a dash** `—` (and the cell is outlined), not `0`.
3. **A row with two `A`, or with no `R`, stays a warning**, as the code says.
4. **A relation that is ignored is reported** (warning `DDN-MATRIX-RELATION`) when one of its endpoints is in the matrix (section 1). *Narrowed on purpose:* a relation of
   the same role none of whose endpoints is in the matrix is left out silently, so a model with many unrelated relations of that role does not fill the report with warnings.
5. **`scale: linear` stays** as an alias of `blue`.
6. **A ramp colour that is not `#rgb` or `#rrggbb` is an error** (section 6), and replaces the matrix.
7. **The two rules for text on a coloured cell are to be unified on luminance**, but not in this change: it alters the drawing of the chart heatmap and its conformance cases, so it
   is for its own reviewed change. Until then both rules stand as described.
8. **The empty cell is still the row's item.**
9. **A cell was at most 160 wide**; the **grid** (slice 2) replaced that: cells are as wide as their text, 48 to 320 (section 2, and `rendering-grid.md`); **since then (owner, 2026-12-12) at least 80**, and the caption is as wide as the longer of the matrix and its text.
10. **The levels of the strategy matrices** (high/low, existing/new, strength/weakness, opportunity/threat) **are already checked, by the profile rules rather than by the drawing**:
    a row or column whose `metadata.x_category` has another axis or a level outside the four, or two rows (or two columns) with the same level, is an error
    (`DDN-STRATEGY-CATEGORY`), and more than two rows or two columns is `DDN-STRATEGY-AXES`. (The first version of this chapter said they were not checked: that was true of the drawing only.)
    The drawing does not repeat the check; it draws the matrix in the order of `rows` and `columns`.
11. **The row title measured regular and drawn at weight 600** is to be fixed together with the table header, in a later change that measures both at 600. Until then the heading column can be a little narrow for a long bold title. **Resolved by the grid (slice 2): every text is measured at the weight it is drawn in.**

12. **Decided (2026-12-11): the matrix is sized by the grid settings** (header, row header, stripes, widths, alignment, merged cells), with auto sizing as the default; the pictures of every matrix changed.
