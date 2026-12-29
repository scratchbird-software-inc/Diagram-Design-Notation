# Rendering: the grid (sizes, text, header, alignment, formatting)

**Status: slices 1, 2, 3a, 3b, 4 and 5 of the grid settings (`docs/DDN/GRID-SETTINGS-DESIGN.md`), written for the owner's review.** It is generated from, and checked against, the reference code (`readGrid`, `trackWidths`, `alignedLine` and `ellipsize` in `grid-layout.ts`, and `drawPanels` in `data-surfaces.ts`) and the
conformance cases whose names begin `grid-`. The grid is the grid of **panels and canvases** (`panels.basic`, `composed`, `journey`, `canvas.*`; the pyramid and the Venn diagram have their own layouts and ignore it), of the **record table** (`table.records@1`) and of the **matrices** (`matrix.*`) and of the **label column of timelines** (`timeline.basic@1`, section 13). What a panel is, and the other rules of panels, are in `rendering-panels.md`.

**The sizes of a grid come from its settings, not from a fixed minimum** (owner, 2026-12-11): from the size of the text, up to a maximum width, wrapping or not. The numbers named *default* below are **provisional** (a minimum column of 48, a maximum of 320, a padding of 18 and a gap of 22 for panels): they are the
owner's to confirm or change in review.

## 1. The settings

They are in `projection.options.grid` (an object), beside `columns` (the number of grid columns), `width`, `height` and `panels`. **Lengths are written at the base font size of 16 and are multiplied by `style.font_size / 16`.** A setting that is not given takes its default.

| setting | values | default | meaning |
| --- | --- | --- | --- |
| `width` | a number, `fill`, `auto` | `auto` | the grid is that wide; `fill`: as wide as the width available (the option `width`, else the content area: 896); `auto`: the sum of its columns |
| `max_width` | a number | none | the grid is never wider |
| `column_width` | a **size** (section 2) | `{mode: auto, min: 48, max: 320}`; **80** as the minimum in a matrix (section 11), **120** for the label column of a timeline or gantt chart (section 13) | the size of every column |
| `row_height` | a **size** | `{mode: auto, min: 0}`; **min 120** in a canvas (`canvas.*`), 40 in a timeline, 32 in a gantt chart | the size of every row |
| `wrap` | true, false | true | text wraps inside its cell (section 4) |
| `overflow` | `ellipsis`, `clip` | `ellipsis` | with `wrap` false: a line that does not fit ends with `…`, or is left to the clip of the panel |
| `max_lines` | a whole number from 1 | none | a cell shows at most so many lines, the last ending with `…` |
| `padding` | a number, `{x, y}`, or `{top, right, bottom, left}` (any of the five keys together) | panels 18; tables `{8, 4}`; matrices `{12, 12}` | between a cell's edge and its text: **a number is all four sides; `x` is left and right, `y` is top and bottom; a side not given takes `x` or `y`, then the default** |
| `line_height` | a number from 1 to 5 | tables 1.3, matrices 1.4 | the height of a line of a table or matrix cell, as a multiple of its font size (a panel's lines are fixed: section 4) |
| `gap` | a number, or `{x, y}` | 22 | between the panels, across and down |
| `font` | `{size, weight, color, family}` | size 12, the view's colour | the text of the items (their titles are 2 larger, weight 600) |
| `align`, `valign` | section 7 | `left`, `top` | where the items stand in a panel |
| `borders` | `{color, width, style, dash}` | `#94a3b8`, 1, `solid` | the outline of a panel or a cell, and the rules between the rows of a timeline; `style` is `solid`, `dashed`, `dotted` or `none`; `dash` is `[drawn, left]` |
| `stripes` | `{even, odd}` | none | the background of the panels of the even and the odd rows (the first row is **odd**) |
| `header` | `{font, background, height, align, valign, border, visible}` | font size 14 weight 700, the view's colour; no background; height auto; `left`, `top`; border `#cbd5e1` 1.5 | the heading of a panel (section 6) |
| `row_header` | `{font, background, align, valign, border, width}` | matrices: size 13 weight 600, left, middle | the heading column of a matrix |
| `columns` | a list of `{index or field, title, width, min_width, max_width, wrap, align, valign, background}` | none | settings of one column: `index` from 0 (panels, matrices: the columns of the matrix, not its heading column), or `field` (a table's column id); `title` replaces the heading of a table or matrix column |
| `rows` | a list of `{index, height, background}` | none | settings of one row |
| `cells` | a list of `{id, align, valign, background, color}` for panels; `{row, column, rowspan, colspan, align, valign, background, color}` for tables and matrices | none | settings of one panel by its id, or of one body cell by its place (row and column from 0, the header row not counted); `rowspan` and `colspan` **merge** (section 12) |

`header.wrap` is **not yet in the grid**; a panel already spans columns and rows (`rendering-panels.md`, section 2), and tables and matrices merge cells (section 12).

The option **`width`** is no longer a minimum for the columns: it is the width **available** to `fill` (section 3) and the least width of the surface. The option **`height`** is, as before, the least total height, shared by the rows that are not fixed.

**Border style and dash** (owner, 2026-12-13). `borders` and `header.border` (and `row_header.border`) take `style` and `dash` beside `color` and `width`:

- `style` is `solid` (the default: no dash, so every earlier picture is unchanged), `dashed`, `dotted` or `none`; any other word is refused at the opening by the schema;
- the dash of `dashed` is **6 drawn and 3 left**, that of `dotted` **1 drawn and 3 left**, each multiplied by `s`; the stroke carries `stroke-dasharray` with these two numbers, written `6 3` (a viewer that does not draw dashes draws a solid line);
- `dash: [drawn, left]` replaces the dash of the style with two lengths from 0 whose sum is above 0 (written at the base size, multiplied by `s`); with the style `none` the dash is not used; two numbers that are not both from 0, or whose sum is 0, are an error (`A grid border dash must be two numbers from 0, the length drawn and the length left.`);
- `none` draws **no outline** (the frame, the cell rectangles and the heading cells keep their fill, with the stroke `none`) and **no rule** (the rule under a panel heading and the rows lines of a timeline are left out; this changes the primitives of the item, not its bounds);
- the outline of a cell, the rule under a heading and the lines between the rows of a timeline or a gantt chart all take the style and dash of their own `borders` or `border`.

**Padding on each side.** A padding of `{top, right, bottom, left}` gives the four sides their own value; the width a cell offers its text is the width of the cell less `left` and `right`, the text of the first line starts at `left` from the left edge of the cell (centred and right-aligned text use the same width), and the height a cell needs is `top + the lines + bottom`, a bottom-aligned text ending `bottom` above the edge and a top-aligned text starting `top` below it. In a panel `left` and `right` are those of the heading and of the items, `top` is the space between the header rule and the content of a panel that holds a child grid, and `top` and `bottom` count in the height of that child. A side given beside `x` or `y` wins over it for its side only; a value below 0 or that is not a number is an error (`A grid padding must be a number from 0.`).

## 2. A size

A size says how a length is found. It is written as a number (fixed), `auto`, `fill`, or an object `{mode, value, min, max, weight}` (every field optional):

| mode | meaning |
| --- | --- |
| `fixed` | exactly `value` (a number alone is `fixed`) |
| `auto` | the content: for a column the widest line of its cells **written on one line**, plus the padding on both sides; for a row what its cells need. Then **at least `min`, at most `max`** |
| `fill` | a share of what is left (section 3); `weight` (default 1) is its share; there is no maximum unless one is given |

Errors, each replacing the grid by its message (`rendering-chart-common.md`, section 1, as for the other checks of a panel view): a number that is not above 0 (`A grid size must be a positive number, auto, fill or an object.`); a `fixed` size without a positive value (`A fixed grid size needs a positive value.`);
a minimum above the maximum (`A grid size has its minimum above its maximum.`). (The file is refused at the opening when a value has the wrong type or a colour is not `#rgb`, `#rrggbb`, `#rrggbbaa` or `transparent`.)

## 3. The width of the columns

A panel has two needs, both **including the padding on each side** and measured at the weight it is drawn in (the heading at the header's weight, an item's title at 600, its text at 400): its **natural** width, the widest of its lines written on one line, and its **word** width, the widest word of its lines
(words end at white space and after a slash; a panel of a child view needs the child's width as both). With `wrap` false the word width is the natural width.

For a column of `colspan` 1, in order of the columns:

1. `fixed`: the width is the `value`;
2. `auto` (and `fill` when there is no width to fill): the **floor** is `max(min, the widest word)`; the width is `max(floor, min(natural, max))`. **No word is ever broken**, so a column is at least as wide as its widest word even beyond `max`.

Then the panels that span several columns, **in order of rising span**: let `missing` be `min(natural, the widths the columns can reach) − (the columns and the gaps between them)`; it is shared **equally** among the spanned columns that are not fixed and can still grow (up to their maximum); then, if the **word** need is still not met,
the rest is added equally to the non-fixed columns beyond their maximum.

Then **the width of the grid** is decided (`target` is the number of `width`, or the available width for `fill`, and `max_width` caps it):

- `fill` columns, when there is a `target`, **share what the other columns leave**, by weight: `rest = min(target, max_width) − the gaps − the other columns`; the share of a column is `rest × weight / Σ weights`; a column whose share would be below its floor takes its floor, one whose share would be above its maximum takes its maximum, and the rest is shared again among the others (`grid-fill`: weights 2 and 1 of 874 are 582.667 and 291.333);
- when the grid is wider than `min(target, max_width)`, the columns that are not fixed **shrink** in proportion to what they have above their floors, never below them (`grid-shrink`, `grid-max-width`); if the floors are wider, the grid is.

The grid is `Σ columns + gap × (columns − 1)` wide; a column starts at the sum of the columns before it and their gaps.

## 4. Text

Text wraps to the width of its panel less the padding on both sides, **plus 0.001**: a line fits when it is no wider than that, because the widths are measured to three decimals and the width of a cell is a sum of such widths, so a line that fits exactly must not be broken by rounding (`rendering-tables.md`, section 4: at spaces and after a slash, never inside a word; a word wider than the line stays whole on a line of its own). With **`wrap` false** every paragraph is one line, and a line wider than the cell ends with `…` (or, with `overflow` `clip`, is kept whole and is cut by the clip of the panel).
With **`max_lines`**, lines beyond it are dropped and the last kept line ends with `…` (`grid-no-wrap`, `grid-clip`, `grid-max-lines`). The line height is `1.5 × size` for the text of an item, `size + 6` for a title and for the heading.

## 5. The height of the rows

A row is `fixed` (its `value`, whatever it holds) or `auto`. An auto row starts at its `min` and is made taller, taking the panels **in order of rising `rowspan`** as in `rendering-panels.md`, section 2: a panel needs `header + 20 + the heights of its items` (the rows of a child view and of the emotions of a journey keep their rules); the **missing** height, if the rows it covers and the gaps
are less, is shared equally among the rows it covers that are not fixed. Then an auto row is cut to its `max`. Then the option `height`, if it is more than the whole, is shared equally by the rows that are not fixed. An item is `titleLines × (size + 6) + textLines × 1.5 × size + 25` high (without text, no text lines); the header is `lines × (size + 6) + 24` or its own height.
(`grid-rows-fixed`, `grid-rows-limits`.)

## 6. The header, the fonts, the colours

A panel, in order: its **frame** (a rectangle filled with the colour of section 8, outlined `borders.color` and `borders.width`), then, when `header.background` is set, a **rectangle over the header** (`x, y, width, header`) of that colour (no outline), the **heading** and the **header rule** `M x,y + header h width` in the colour and
width of `header.border`, drawn with the `style` and `dash` of `header.border` and **not drawn at all** when its style is `none`. A panel whose `borders.style` is `none` has its frame with stroke `none`.

The heading is wrapped like any text (with the header's weight), its lines aligned by `header.align` (as in section 7) in the width less the padding. Its first baseline is at `y + top + size`, where `top` is **14** for `header.valign` `top` (the header being as high as its lines and 24), `(header − block) / 2` for `middle` and `header − block − 10` for `bottom` (`block` the lines' height),
and the next lines `size + 6` below. A header that is **fixed** in height keeps it; an auto header is `max(min, lines × (size + 6) + 24)` (`grid-header`).

The text of an item is drawn in `font.color` (or `cells[].color` for a panel), its title at weight 600 and 2 larger than `font.size`.

## 7. Alignment

`align` is `left`, `center`, `right` or `justify`; `valign` is `top`, `middle` or `bottom`.

- across: a line starts at the left edge (anchor `start`), is centred on the middle of the panel less the padding (anchor `middle`) or ends at its right edge (anchor `end`);
- **justified**: the words of a line, **except the last line of a paragraph**, are drawn one by one (each its own text run, anchor `start`) from the left edge, the spaces between them stretched equally so that the line fills the width; a space is never narrower than a space of the font; a line of one word, or one that does not fit, stays left (`grid-align`: the cell of `plan`);
- down: the items stand as a block in the part of the panel below the header. The block is the heights of its items less 12; with `free = max(0, the body − 20 − the block)`, the block is moved down by `0` (`top`), `free / 2` (`middle`) or `free` (`bottom`); the first baseline of `top` is at `y + header + 26`.

## 8. Overrides, in order

The background of a panel is the first that is given of: its `cells[]` entry, the `rows[]` entry of its first row, the `columns[]` entry of its first column, the `stripes` colour of its first row (the first row of the grid is odd), else white `#ffffff`. Its alignment is its cell's, else its first column's, else the grid's;
the colour of its text is its cell's, else `font.color`. A column's `width`, `min_width` and `max_width` replace the grid's `column_width`; a row's `height` replaces `row_height`. (`grid-overrides`, `grid-align-columns`, `grid-stripes`.)

## 9. What is checked

The drawing refuses (a message replacing the grid): the errors of section 2; a `columns[]` entry whose `index` is missing, repeated or not below the number of grid columns (`A grid column needs a distinct index from 0.`, `A grid column index is beyond the last column.`); a `rows[]` entry with a repeated or missing `index`;
a `cells[]` entry without an `id`, or repeated, or that names no panel of the grid (`A grid cell names a panel that is not in the grid.`). The verifier reports the same, as `DDN-GRID-SIZE`, `DDN-GRID-COLUMN`, `DDN-GRID-ROW`, `DDN-GRID-CELL` and `DDN-GRID-MERGE`; the schema refuses the wrong types and colours at the opening. For a **table** the verifier reads the columns and the rows of the data, so it also finds a `field` that is not a column and a merge or a cell beyond the rows; it counts the rows before `filter` is applied.
A panel grid refuses a `field` and a cell named by a place (`The columns of a panel grid are named by their index.`, `A grid cell of a panel grid names its panel by its id.`); a matrix refuses a `field` (`The columns of a matrix are named by their index.`).

## 10. Record tables (`table.records@1`)

A record table is a grid of the columns of its data and one row for each record, drawn as **one item** (the whole table) with a rectangle and the text lines of every cell, then the caption `Source-bound table · no expression or decision-rule execution is implied.`. It is sized by the grid like the others
(the font size of the view is the size of the text; `s = size / 16`): **auto columns, 48 to 320, wrapping**; the header row is the first row.

- the **old column settings** are read as grid settings, so existing tables keep their meaning: a column's `percentage` is the **weight of a `fill` column** and makes the table as wide as the width available (the option `width`, else 896); `min_chars` is a minimum of `0`-width × `min_chars` + the padding;
  `max_chars` a maximum of the same; `max_lines` (default 6, or `table.max_lines`) the most lines of a cell; `alignment` the alignment of the column (`l`, `c`, `r`, then `t`, `m`, `b`), which `grid.align` or a column's `align` replaces; `table.header` false removes the header row, like `grid.header.visible`;
- the **padding** is `{8, 4}` and the line height `1.3 × size`; the outline is `#cbd5e1` 0.6 wide; the header cells are weight 600 on `#eef2f6`; the body rows are striped `#ffffff` (the first), `#f5f7fb` (the second), …;
- a cell is a rectangle of its column and row (or of the cells it covers), its text left at `x + 8` (or aligned as set), the first baseline `top + (offset) + size` where `offset` is the padding down for `top`, `(height − lines × line height) / 2` for `middle`, and `height − lines × line height − padding` for `bottom`; a header cell is drawn in the header's font and alignment;
- `grid.columns` names a column by its `field` (the id of the column) or its `index`; `title` replaces its heading. A field that is not a column of the table, an index beyond the columns, a cell beyond the rows, a merge beyond or overlapping, are errors that replace the table by their message (the verifier finds them too, section 9).
(`gridtable-basic`, `-header`, `-stripes`, `-wrap`, `-widths`, `-align`, `-merge`, `-columns`, `-no-header`, `-overrides`.)

**The card's table keeps its own rules** (`table.*`, `rendering-tables.md`): a table in the body of an element is not a view and has no `grid`.

## 11. Matrices (`matrix.*`)

A matrix is the grid of `rendering-matrices.md`: row 0 the heading cell and the column headings, column 0 the row headings, the cells after them. `grid.columns[].index` counts the **matrix columns** (0 is the first column after the heading column); `grid.rows[].index` and the places of `grid.cells` count the **matrix rows** (0 is the first row
after the header); `row_header` has the width, font and colours of the heading column; `header` those of the heading cell and the column headings (the heading cell's text is two sizes smaller). The defaults, the drawing order and the items are in `rendering-matrices.md`, section 2.
Automatic columns of a matrix (the heading column, the columns and the cells) are **at least 80** wide, not 48 (owner, 2026-12-12). The caption below the matrix is as wide as the longer of the matrix and its text up to 320 (plus 24), so a narrow matrix does not have a tall caption. The row and column headings, the heading cell and the cells are all measured and drawn at their weight. (`matrix-grid-header`, `-stripes`, `-widths`, `-align`, `-no-header`, `-merge`, `-overrides`.)

## 12. Merged cells

A cell of a table or a matrix is **merged** by giving a `cells` entry `rowspan` and `colspan` (from 1) at its place: the **top left** cell, at `row` and `column`, becomes one cell as wide and as tall as the cells it covers and the gaps between them (none, for tables and matrices), with **its text and its style**; the covered cells are not drawn and their texts
are lost (in a matrix the relations of the covered cells are still **contributors** of the merged item). The widths and heights it needs are shared as for a panel across several columns and rows (sections 3 and 5). **Un-merging** is removing the entry. A merge that goes beyond the table, or that overlaps another merge, is an error (`A merged cell goes beyond the grid.`,
`Merged cells overlap.`); so is a cell outside the grid (`A grid cell is outside the grid.`) or named twice (`A grid cell needs a distinct id.`). Merging does not apply to the header row, nor to a panel grid, whose panels declare their own spans.

## 13. The label column of a timeline (`timeline.basic@1`)

The labels of a timeline are a grid of **one column** (index 0) and one row for each record, drawn beside the bars (`rendering-timelines.md`, section 5). It is sized like the others, with these defaults: **auto width, 120 to 320 (the minimum is 120 when `column_width` is not set; before 2026-12-12 it was 48); padding `{12, 9}`; line height `1.5 × 12 = 18`; rows at least 40 high** (the bar and its padding: the chart is the
"other column" of every row, so the rows of the grid and of the chart are the same rows); left, middle; no header; no stripes; the row line `#e2e8f0`. What can be set, and how it is drawn:

- `columns[0]`: `width` (fixed, auto, with `min_width`, `max_width`), `wrap`, `align`, `valign`, `background` and `title` (the heading, section 6); a column with another `index`, or any `field`, is an error (`A grid column index is beyond the last column.`, `The columns of a timeline are named by their index.`);
- `rows[i]`: `height` (fixed or auto) and `background` (the whole row); `row_height` for every row; `stripes` (`odd` for the first, third, … row, `even` for the others: the whole row); `font`, `align`, `valign`, `padding`, `line_height`, `borders` (the colour and width of the row line);
- `cells`: only by place, `{row, column: 0, align, valign, background, color}` (the label cell); a row beyond the rows is an error (`A grid cell is outside the grid.`), and **a span above 1 is an error** (`The rows of a timeline cannot be merged.`): a row of the chart is one record;
- `header`: `visible: true` draws a header over the label column in the band of the axis (`rendering-timelines.md`, section 5); it is **not drawn by default**.
(`timeline-grid-wrap`, `-stripes`, `-header`, `-widths`, `-max`, `-align`, `-overrides`, `-error-merge`, `-error-column`, `-error-field`, `-error-cell`.) The label's weight is part of the measure: `grid.font.weight` widens the column as it widens the text.
More columns, kinds and a hierarchy belong to `timeline.gantt@1` (section 14); `timeline.basic@1` keeps the settings it has.

## 14. The gantt chart (`timeline.gantt@1`)

The gantt chart is a timeline (`rendering-timelines.md`: the records, the dates, the axis, the calendars, the dependencies) whose label grid has **several columns** and a **tree**. `timeline.basic@1` is unchanged except for section 13. The chart's settings, besides those of the timeline:

| setting | meaning | default |
| --- | --- | --- |
| `progress` | the key of the field holding the share done, 0 to 100 | `progress` |
| `bar` | `{height, radius, color, progress}`: bar height, corner radius, the colour rule (`parent` or the key of a field) and the progress fill (`darker`, `lighter`, `none`) | 18, 4, `parent`, `darker` |
| `grid.hierarchy` | `{parent, indent, marker, summary, collapsed}`: `parent` is the key of the field naming the parent record; `indent` the width of a level (16); `marker` `triangle` (the default) or `none`; `summary` (true) makes a record with children a group; `collapsed` lists the groups shown closed (by record id) | none: no tree |
| `grid.columns` | **in the order written**: `{field, kind, title, width, min_width, max_width, wrap, align, valign, background}`; `index` only addresses a column in `rows`/`cells` | one column: the label (`labelKey`) |
| `scale` | `week` or `auto` (14.6) | `week` |
| `week_start` | the day a week starts on: `monday` … `sunday` (14.6) | `monday` |
| `language` | the language of the month names: `en`, `cs`, `de`, `es`, `fr`, `hi`, `id`, `it`, `ja`, `ko`, `pa`, `pl`, `pt-BR`, `ru`, `sv`, `zh-Hans`, `zh-Hant` (14.6) | `en` |
| `today` | the date marked by a line, written in the file (14.7) | none |
| `critical_path` | `true` outlines the critical path in red (14.11) | `false` |
| `window` | the key of the field that makes a record a window: shaded bands behind the rows it names (14.12) | none |
| column `kind` | `text` (the field as text), `hierarchy` (the label with its indent, marker and bold groups; the first column when a hierarchy is set), `progress_ring` (a ring and the percentage), `percent` (the percentage, aligned right) | `text` |

**Defaults of the gantt chart** (a changed default of section 13): the **header is visible** (`header.visible: false` leaves it out) and fills the band of the axis; padding `{12, 6}`; rows at least **32** high. A header title widens its column (an auto column is at least as wide as its title written on one line in the header font). The first column's `hierarchy` kind is implied when `grid.hierarchy` is set.

**14.1 The tree.** A record's parent is the record whose **element id or `id` field** equals the value of its `parent` field (a record without the field, or with an empty one, is at level 0). A value that names no record, or the record itself, is the error
`A timeline parent is not one of the records.`; parents that lead back to themselves are `Timeline parents form a cycle.` (both replace the chart; the verifier reports `DDN-TIMELINE-PARENT` and `DDN-TIMELINE-CYCLE`). The **rows are in tree order**: a record, then its children, each in the order of the records (after `filter` and `order`), then the next record at its level
(`order` therefore orders siblings, and the plan "not sorted by date" of `rendering-timelines.md` section 2 holds within a level). A record with children is a **group**; its dates are **those of its descendants** (the earliest start, the latest end, by the axis coordinate): the dates written on a group are not read, so the axis is the span of the leaves.

**14.2 Progress.** A leaf's share is its `progress` field clamped to 0 to 100 (missing or not a number: 0; the verifier warns `DDN-TIMELINE-PROGRESS`, the drawing clamps). A group's share is the mean of the shares of **all the leaves under it, weighted by their length** on the axis (the elapsed time, or the working days of the business calendar); a leaf of no length weighs nothing, and if
every leaf is of no length the mean is plain. `gantt-weighted`: 1 day at 100 and 24 days at 0 give 4 %.

**14.3 Bars.** With `s = font_size / 16` and the bar `b` of the row, centred in it (`y = top + (height − h) / 2`):
- a **task** is a rounded rectangle `(x, y, max(4, width), h)` with `rx = ry = radius`, `h = bar.height` (18); a milestone (no length) is the diamond of `rendering-timelines.md` section 3, as high as the bar;
- the **progress fill** (`darker`, the default): the bar is the group's colour **mixed 55 % towards white**, and over it a rectangle of the colour itself as wide as `share × width` (at least `min(width, 2 × radius)` when the share is above 0), the same corners; `lighter` draws the bar in the colour and the fill mixed 50 % towards white; `none` draws the bar alone;
- a **group** is a **summary bar**: a flat rectangle 10 high, corners 2, from its first start to its last end, filled in the same way, and a **diamond** at its end of half-width 5 and 2 more above and below than the bar (`M x,y−2 L x+5,y+5 L x,y+12 L x−5,y+5 Z` for a bar at y);
- the **colour** of a row is the palette colour (`rendering-chart-common.md`, section 5) of its **group**: the top record of its branch, the colours given in the order the groups are met; with `bar.color` naming a field, one colour for each value of the field, in the order met.

**14.4 The columns.** Each row has one cell for each column: `hierarchy` and `text` show the field (the label for the first column), `progress_ring` and `percent` the percentage of its share, rounded. Their need adds to the text: a `hierarchy` cell `level × indent + 14` (the marker slot, with `marker: triangle`), a `progress_ring` cell 22 (the ring). A group's text is bold (600) in a `hierarchy` cell.
- **marker**: a filled triangle `#64748b` at `x = column left + padding + level × indent`, vertically centred: **open** `M x−1,y−3 L x+7,y−3 L x+3,y+4 Z`, **closed** (a group of `collapsed`) `M x,y−4 L x+6,y L x,y+4 Z`;
- **ring**: centre `(column left + padding + 8, the middle of the row)`, radius 8, a track circle `#e5e7eb` 2 wide, then the share over it in the row's colour, 2 wide, from the top, clockwise: `M cx,cy−8 A 8,8 0 (1 if the share is above 50) ,1 cx+8 sin a, cy−8 cos a` with `a = share × 2π / 100`, or the whole circle for 99.5 % or more; the percentage follows 22 from the padding; `percent` aligns right.
- **collapsed**: the records under a collapsed group are not drawn; the axis still covers them. A dependency to or from one of them joins the **summary bar of the nearest group above it that is shown**; a dependency to a group joins its summary bar.

**14.5 Where it belongs.** A column `kind` and a `hierarchy` are **only** for `timeline.gantt@1`: any other grid refuses them (`A column kind and a hierarchy belong to timeline.gantt@1.`, verifier `DDN-GRID-COLUMN`); `progress` and `bar` are options of the gantt profile only. The gantt chart's columns may be named by `field` (it is the only timeline that does).
The verifier's grid rules (section 9) apply with the columns as written, and add `DDN-GRID-HIERARCHY` (no `parent`). The scale, the line of today and the elbow routes follow (14.6 to 14.8).
(`gantt-release`, `-default`, `-tree`, `-marker-none`, `-collapsed`, `-bar`, `-bar-none`, `-colour-field`, `-weighted`, `-milestone`, `-header-off`, `-dependency`, `-error-parent`, `-error-cycle`, `timeline-grid-error-kind`, `-hierarchy`; `gantt-scale-auto`, `-weeks-year`, `-weeks-short`, `-weeks-business`, `-today`, `-today-timestamp`, `-today-outside`, `-elbows`, `-error-today`; example `149-gantt-picture`.)

**14.6 The weekly scale.** The gantt chart has `scale`: `week` (the default) or `auto` (the ticks of `rendering-timelines.md`, section 4). The axis itself is **not** changed: it still runs from the earliest start to the latest end, and only its header and its lines differ. With `week`:
- the **marks** are the first days of a week strictly inside the axis (the weekday of the calendar date in the chart's zone; `week_start` names the first day, `monday` by default); on the business calendar a mark is placed by the calendar's own position, and one that falls on the position of the one before it is skipped. **Fewer than two marks inside the axis: the chart uses `auto`** (and its 36-high header);
- with `n` the least whole number such that `n × spacing ≥ 40 s`, `spacing` being the width of seven days, **every n-th mark** (the first, then each n-th after it) is marked: a line from 26 above the axis to the foot of the rows, in the light grey of the grid lines, and the **day of the month** with two digits (`05`, `12`) at `x + 3 s`, baseline 10 s above the axis, 10 high, left-aligned (the day marks are numbers, in no language);
- the **band of months** above: from the left edge of the axis, and from each first of a month inside it, a segment up to the next such point (or the right edge); a segment's name is the month's label in the `language` (below; `Mon YYYY` with the English name by default) in 10 high, weight 600, at `x + 3 s`, baseline 34 s above the axis, **only when the segment is at least as wide as the name plus 6 s**; a short vertical line, 26 s high, in the grid grey where a month begins (not at the left edge);
- the header is **52 s** high instead of 36 s (as for the fiscal calendar); the columns' header cells and the axis take it, and the rows start 16 s lower.
The fiscal calendar's suffix is not added to week marks. `scale` is an option of the gantt profile only; `timeline.basic@1` keeps its automatic ticks (the verifier refuses the option there).

The month labels by `language` are a table of the standard (the system's locale is never read), in the order January to December: `en` Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec; `cs` led úno bře dub kvě čvn čvc srp zář říj lis pro; `de` Jan Feb Mär Apr Mai Jun Jul Aug Sep Okt Nov Dez; `es` ene feb mar abr may jun jul ago sep oct nov dic; `fr` janv. févr. mars avr. mai juin juil. août sept. oct. nov. déc.; `hi` जन॰ फ़र॰ मार्च अप्रैल मई जून जुल॰ अग॰ सित॰ अक्टू॰ नव॰ दिस॰; `id` Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des; `it` gen feb mar apr mag giu lug ago set ott nov dic; `pa` ਜਨ ਫ਼ਰ ਮਾਰਚ ਅਪ੍ਰੈ ਮਈ ਜੂਨ ਜੁਲਾ ਅਗ ਸਤੰ ਅਕਤੂ ਨਵੰ ਦਸੰ; `pl` sty lut mar kwi maj cze lip sie wrz paź lis gru; `pt-BR` jan. fev. mar. abr. mai. jun. jul. ago. set. out. nov. dez.; `ru` янв. февр. март апр. май июнь июль авг. сент. окт. нояб. дек.; `sv` jan feb mar apr maj jun jul aug sep okt nov dec. The label is the name, a space and the four-digit year; for `ja`, `zh-Hans` and `zh-Hant` it is `YYYY年M月` and for `ko` `YYYY년 M월` (M without a leading zero). An unknown language is `en`. These names are drafts by the maintainers, not reviewed by native speakers.

**14.7 Today.** `today` is a date or a zoned timestamp **written in the file**, parsed like a start (a date is midnight at the start of the day in the chart's zone). The drawing never reads a clock, so a file always draws the same picture; a viewer that wants a live "now" sets the option itself. A day **inside** the axis (the first and last included) is drawn as a vertical line 1.5 s wide in `#2563eb` from the axis to the foot of the rows, over the bars, and a small filled marker on the axis `M x−4 s,axis h 8 s l −4 s,6 s Z` (a downward triangle); outside the axis, or with no `today`, nothing is drawn and nothing is reported. A value that is not a date or a timestamp is reported (`The today date must be an ISO date or a zoned timestamp.`, verifier `DDN-TIMELINE-TODAY`) and the line is left out; the rest of the chart is drawn.

**14.8 Elbow dependencies.** In a gantt chart a dependency runs from the right end of the source bar `(x, y)` (`y` the middle of the bar) to the left end of the target `(x₂, y₂)`, with `g = 8 s`, as three horizontal and two vertical strokes at most:
- **forward** when `x₂ ≥ x + g + 6 s` (room for the arrow head): `M x,y H x+g V y₂ H x₂`;
- **backward** otherwise: along a **lane inside the source's row**, on the side the target is on: halfway between the bottom of the source bar and the bottom of its row when `y₂ ≥ y`, halfway between the top of the row and the top of the bar when the target is above (so the route never runs over the grey row lines): `M x,y H x+g V lane H x₂−g V y₂ H x₂`;
- the arrow head is the filled triangle of `rendering-timelines.md` section 8 at `(x₂, y₂)`, and the link's box is that of its path. A dependency whose end is a group or a hidden task joins the group's summary bar as before (14.4).
`timeline.basic@1` keeps its single route (`M x,y h8 V y₂ H x₂`).

**14.9 The designer's grid panel.** The visual designer edits the `grid` settings of a view through a panel (palette button **Grid settings…**, context command **Grid**) that loads on demand and writes `projection.options` through the same command as the generic Projection form, so the DDN text area stays the source of truth and the change is undoable. It offers the header (visible, background, font size and colour, alignment), the rows and text (stripes, alignment, wrap, font size), the columns, and, for record tables and matrices, **merge and un-merge** by the row and column of the top left cell and the number of rows and columns to cover.
- A **gantt** chart's columns are an ordered list, each with a `field` (a new column is given `column<n>` to be renamed), a `kind`, a title, a width (auto, fill, a number; an object already written is kept as it is) and the cell settings; they can be moved left and right. Any other grid addresses a column by its `index` (from 0), and the panel shows no reordering.
- A merge the panel makes is the entry of section 12 at the top left cell (the entry's own settings stay); it refuses a rectangle that overlaps a merge already written, a single cell and numbers that are not whole. It does not know the size of the table: a merge beyond it is written and the verifier reports `DDN-GRID-MERGE`. Un-merging a place that a merge covers removes `rowspan` and `colspan`, and the entry if nothing else is in it.
- A **gantt** chart's panel also has **Groups** (a button that writes the groups opened and closed in the viewer this session into `grid.hierarchy.collapsed`, as 14.10 computes them, and then forgets the session), **Today** (a date, with a button that fills in the date of the day on which it is pressed; the one place a clock is read, and what it writes is a date in the file) and the **language** of the month names.
- Not in the panel: per-cell settings other than merges, row overrides, row headers, the sizes of the grid and of the rows; they remain in the generic form and the text. Clicking cells on the drawing, dragging column edges and the viewer's collapse toggle (14.10, now built) for groups are not part of it (the collapse toggle is slice 6).

**14.10 Opening and closing groups in a viewer.** A viewer lets a person open or close a group without changing the file. The collapsed set of 14.4 is then the groups the file declares in `collapsed`, plus the groups the person closed, minus the groups the person opened (a group in both lists is open: the later choice wins). The state belongs to the viewer and to one view; it is not written to the file, the DDN text is not touched, and it is dropped when a document is opened again.
- **What is drawn.** Nothing changes in 14.4 to 14.8: hidden rows, summary bars and the redirected dependencies follow from the collapsed set, so a chart with a group closed in a viewer is drawn exactly as a file that declares the group collapsed. The conformance scenes are the drawing of the file's own set.
- **The control.** A group row whose first column is a `hierarchy` column with `marker: triangle` offers a control over the triangle: the box `(x − 4 s, row top, 16 s, row height)` where `x` is the left of the triangle. The scene names it as a hit target of the row (`…:toggle:open:<group>` or `…:toggle:closed:<group>`, the group's id escaped as a URI component). A task row, a chart with `marker: none` and a chart without a tree offer none.
- **Keeping it.** The designer's grid panel (14.9) can write the session's choices into `collapsed` and then forgets them. A **capture or export** shows the file's own view (the groups the file declares) unless it asks for the preview, which shows the viewer's.
- **A viewer** draws the control as a button that says whether the group is open (`aria-expanded`), names it ("Collapse <title>" or "Expand <title>"), takes the click, and Enter or Space when focused, and redraws. At a scale where views are drawn as cards no control is drawn.

**14.11 The critical path** (option `critical_path: true`, owner request through ScratchRobin, 2026-12-28). It only **shows**: nothing is levelled, moved or suggested, and a file without the option is drawn as before. It uses the dates written in the file and the `dependencies` of the chart, each a finish-to-start link from the first record to the second.
- **The tasks.** Groups take no part; a dependency that ends on a group, or on a record that is not drawn as a row, is left out. A task with no dependency is never critical.
- **The calculation.** With `position` the place on the axis of section 14.6 (so on the business calendar a working day is a unit and a weekend takes none): the **length** of a task is `position(end) − position(start)`; the **end of the plan** `E` is the greatest `position(end)` of the tasks; the **latest finish** of a task is the least of `latestFinish(next) − length(next)` over its successors, or `E` when it has none. A task is **critical** when `latestFinish − position(end) ≤ 0.000000001`, so a task that ends early, or has a gap before its successor, is not, and a successor that starts before its predecessor ends (a negative gap) is critical too. A link is critical when both of its ends are and the successor starts exactly where the predecessor ends.
- **What is drawn.** A critical task has an outline 2 wide, `#dc2626`, on its bar (a milestone: on its diamond); a critical link is drawn in `#dc2626` 2 wide with a head of the same colour. The caption gains the sentence `Red outlines mark the critical path.` Dependencies that form a cycle are the error `Timeline dependencies form a cycle.` (only when the option is on).
- **Cases.** `gantt-critical`, `-critical-off`, `-critical-business`, `-error-critical-cycle`.

**14.12 Windows** (option `window: <field>`, owner request through ScratchRobin, 2026-12-28). A **window** is a period that touches several rows (a freeze, an outage, a holiday week) and is shown behind their bars. A record is a window when its field `<field>` holds a **list**; the list names the rows it applies to, each by **record id** or by **label**.
- **Not a row.** A window has no row, no bar and no part in a group; it is not counted in the progress of anything. Its dates still widen the axis. A chart made only of windows is the error `A timeline has only windows and no row.`
- **What is drawn.** For each row it names, a rectangle `#fef3c7` from `position(start)` to `position(end)` of the window (at least `2 s` wide) over the full height of the row, drawn **after** the stripes of the row and **before** the lines, the labels and the bars, so the bars stay on top. A row that two windows name has both bands. The caption gains `Shaded bands are windows: <the labels, with ", ">.`
- **Errors.** A name that is the id or label of no row: `A window names a row that does not exist: <name>.` Without the option the record is an ordinary row.
- **Cases.** `gantt-window`, `-window-off`, `-error-window-row`.

**14.13 A margin at each end of the axis** (ScratchRobin, 2026-12-28: a diamond on the first or last day was cut in half by the edge of the plot). In a **gantt** chart the axis keeps `8 s` clear at each end: with `left` and `width` the plot area of 14.6 (from the end of the label columns, the width of the bands), the date at `position` is drawn at `x = left + 8 s + position / span × (width − 16 s)`, in the bars, the milestones, the marks of the weeks, the ticks, the line of today, the bands of windows and the dependencies that follow the bars. The rule lines, the stripes of the rows and the line of the axis still run over the whole `width`; the first and the last tick are therefore `8 s` inside it. `8 s` is more than the half-width of a milestone (7 s) and of the diamond of a summary bar (5 s). `timeline.basic@1` is unchanged (edge to edge). **Every picture of a gantt chart changed by this**: all the x of its bars, marks and ticks moved by at most `8 s`. Case: `gantt-edge-milestones`.

**14.14 A group with no dates** (ScratchRobin, 2026-12-29: the verifier asked for dates on a lane although this chapter says a group's own dates are not read). A record that another record names as its parent (with `hierarchy.summary` not `false`) is a **group**, and it may be written **with neither `start` nor `end`**: it takes the first start and the last end of its leaves, as in 14.1. A group that does give dates is still valid; they are not read. A group that gives only one of the two is checked as any record is (a start with no end is a milestone, which a group's leaves replace); a **task** with no start is still the error `DDN-TIMELINE-DATE`. In the drawing an undated group is no different from a dated one. Cases: `gantt-undated-group`, `-undated-nested`, `-error-undated-task`.

**14.15 The legend of the colours** (ScratchRobin, 2026-12-29). When the colour of the bars is a field (`bar.color` is a field key, not `parent`), a legend is drawn under the caption: for each value the bars take, **in the order the values first appear in the rows that are drawn**, a square of `10 s` with corners `2 s` in the colour of the value, `6 s` of space, the value in 11 text; a value missing from a row is `(no value)`. Entries are placed left to right, each `10 s + 6 s + text + 16 s` wide; one that would pass the right edge of the chart starts the next line (`18 s` high); the legend adds `lines × 18 s + 8 s` to the height of the drawing. With `bar.color` at `parent` (the default) no legend is drawn: the group names do the work. Cases: `gantt-legend`, `-legend-wrap`.

## 15. Worked examples

They come from the conformance cases `grid-*`, tested by `rendering-grid.test.mjs`, which writes the algorithm out again from this chapter and the measured widths of `standard/conformance/widths.json`. The content area is (32, 58), 896 wide; the two-column grid is that of `panels-basic` (Goals, Risks, Plan across both).

1. **Fixed** (`grid-fixed`, `column_width: 200`): the columns are 200 and 200, Plan spans `200 + 22 + 200 = 422`; Goals needs `44 + 20 + (20 + 3 × 18 + 25) + (20 + 18 + 25) = 226` (its first text wraps in three lines to 164): the row is 226 and Risks, 226 too, are at x = 254.
2. **Fill** (`grid-fill`, `width: fill`, the columns `fill` of weight 2 and 1): `874 = 896 − 22` is shared 582.667 and 291.333; Risks starts at 636.667.
3. **Shrink** (`grid-shrink`, `width: 500`): the natural widths are above the width, so both columns give up their surplus in proportion down to 500 in all.
4. **A maximum** (`grid-max`, `max: 150`): a column never exceeds 150 unless a word is wider; the text wraps into more lines and the rows grow.
5. **No wrapping** (`grid-no-wrap`, `wrap: false`, columns of 170): a line wider than 134 (= 170 − 36) ends with `…`: `By the end of the qua…`.
6. **A styled header** (`grid-header`, size 18, weight 400, white on `#1e3a8a`, height 40, centred, middle): a rectangle (x, y, width, 40) under the heading, the heading centred at `x + width / 2` with its baseline at `58 + (40 − 24) / 2 + 18 = 84`, the rule at y = 98 in the header's border colour 3 wide.
7. **Alignment** (`grid-align`, rows of 200): Goals centred and in the middle, Risks right and at the bottom, Plan justified; the title of Goals is centred at `32 + 160 = 192`, that of Risks ends at `374 + 320 − 18 = 676`.
8. **Stripes** (`grid-stripes`): the first, third rows `#f8fafc`; the second `#e2e8f0`.
9. **A record table** (`gridtable-basic`; Id, Name, Note, four rows): columns of 48 (the minimum, for the short Id), 75.051 and 190.306 (their text and 16), the header row `1 × 20.8 + 8 = 28.8` high and each row the same, the table 313.357 wide; the first cell is the rectangle (32, 58, 48, 28.8) on `#eef2f6` with `Id` at (40, 78) in bold.
10. **Merging** (`gridtable-merge`, `cells: [{row: 0, column: 1, colspan: 2}, {row: 2, column: 0, rowspan: 2}]`): `Ada` takes the rectangle of the Name and Note columns, and `Wrote the first program` (the cell it covers) is not drawn; `3` stands across its row and the row of `4`, which is gone.
11. **A matrix** (`matrix-raci`): see `rendering-matrices.md`, section 9, example 1; `matrix-grid-merge` merges the two cells of the first row into one of the width of both.
12. **A gantt chart** (`gantt-release`; 8 records, 2 groups): the columns are 202.277 and 77.805 wide (the widest label `Review with the pilot team` with 74 of indent and padding, the header `Progress`; the ring column 22 + `100%` + 24), so the axis starts at 312.082 and is 599.918 wide; the rows are 32 high from 94; `Analytics dashboard` is a summary bar
   (312.082, 105, 468.686, 10) with its progress `46 %` (`(4 × 100 + 15 × 60 + 9 × 0) / 28`) over it and a diamond at 780.768; `Build the charts` is the rounded bar (368.324, 165, 281.212, 18) with a fill of 168.727 (60 %), its ring centred at (254.277, 174); `Billing export` and its tasks are in the second colour.
13. **A border style** (`grid-border-dashed`; `borders: {style: dashed, color: #1e3a8a, width: 2}`, `header.border: {style: dotted, …}`): the frame of a panel is the rectangle (32, 58, 320, 208) stroked `#1e3a8a`, 2 wide, with `stroke-dasharray` `6 3`, its heading rule `M32,102h320` with `1 3`; `grid-border-none` has the stroke `none` and no rule, and the text stays at x = 50; `grid-border-dash` (`dash: [2, 6]`) writes `2 6`; `grid-error-dash` (`dash: [0, 0]`) shows the message of section 9 alone.
14. **Padding on each side** (`grid-padding-sides`, `{left: 30, right: 6, top: 4, bottom: 20}`): the heading and the items of the first panel start at x = 62 = 32 + 30 and are 284 wide = 320 − 30 − 6; `matrix-grid-padding-sides` and `timeline-grid-padding-sides` start the text of every cell 24 from its left edge.

## Decisions and open points for the owner's review

1. **The defaults are provisional**: a column of at least 48 and at most 320, padding 18 and gap 22 for panels, a header of size 14 weight 700 over a rule, an item text of size 12. They replace the fixed minimums of the first version of this chapter (230 per column, 160 per row, 437 for two columns); **the pictures of all panels and canvases changed** (a ten-column canvas is about 870 wide and no longer 2,498). **Decided (owner, 2026-12-12): keep.**
2. **A row has no minimum any more** (`min: 0`): an empty canvas block is as high as its header and 20 (64). Set `row_height` (for example `{mode: auto, min: 120}`) to give a canvas room to write in; or should canvases default to a minimum? **Decided (owner, 2026-12-12): canvases get a default row minimum of 120 (other grids keep none).**
3. **Borders have no style or dash, and the padding is one number** in this slice. **Decided (owner, 2026-12-12): left as it is; borders without a style or dash and a single padding number stay a gap, listed as future work.** **Taken up (owner, 2026-12-13): done in section 1 — `borders` and `header.border` take `style` and `dash`, `padding` takes `top`, `right`, `bottom`, `left` (examples 13 and 14).**
4. **`fill` has no maximum** unless one is given; an `auto` column has 320. **Decided (owner, 2026-12-12): keep.**
5. **A fixed column narrower than its widest word keeps its width**; the word is not broken and runs past the panel (and is cut by the clip of the frame). Intended? **Decided (owner, 2026-12-12): keep; a verifier warning for a word wider than a fixed column is not done.**
6. **The width of a text is measured at the weight it is drawn in** (700 for a heading, 600 for a title), unlike the other chapters, so a bold heading no longer overflows its auto column. **Decided (owner, 2026-12-12): keep.**
7. **Justified text** draws each word as its own text run; a viewer that selects text will select words, not lines. **Decided (owner, 2026-12-12): keep.**
8. **Record tables now use auto sizing too** (slice 2): a table is as wide as its text unless a column has a `percentage` (then it fills the width) or `grid.width` says so; before, it always filled the width. The old column settings keep their meaning (section 10). Keep, or should a table fill the width unless told otherwise? **Decided (owner, 2026-12-12): keep: a table is as wide as its text unless `percentage` or `grid.width` says so.**
9. **Matrix cells are small** (a RACI matrix of short codes is 386 wide): the columns have no larger minimum than 48. Give matrix cells a larger minimum (for example 80)? **Decided (owner, 2026-12-12): matrix cells are at least 80 wide (section 11).**
10. **The caption of a matrix wraps to the width of the matrix**, so a narrow matrix has a tall caption (`matrix-raci`: two lines). Let the caption be as wide as the longest of the matrix and its text up to 320? **Decided (owner, 2026-12-12): the caption is as wide as the longer of the matrix and its text up to 320 (section 11).**
11. **A table's text is measured and drawn at weight 400, its header at 600** (the first slice measured at the right weight in panels; the matrix and table now do too, which also resolves open point 11 of `rendering-matrices.md`). **Decided (owner, 2026-12-12): keep.**
12. **Merging applies to the body only** (not the header row); a merged cell keeps the text of its top left cell and loses the others'. Should the texts of the covered cells be joined instead? **Decided (owner, 2026-12-12): keep: the top left text is kept and the others are dropped.**
13. **The label column of `timeline.basic@1` is a grid with auto sizing**: 48 to 320 wide (was 180 to 300), rows 40 high (was 42), text 12 from the left (was 3). Every timeline picture changed. Keep these, or a larger minimum for the label column? **Decided (owner, 2026-12-12): the label column of a timeline or gantt chart is at least 120 wide (section 13).**
14. **The gantt chart's group takes the dates of its leaves**, and the dates written on a group are not read. Alternatively a group could keep its own dates when it has them. Keep? **Decided (owner, 2026-12-12): keep: a group takes the dates of its leaves.**
15. **A group's progress is weighted by the length of its leaves**; a field named `progress` is read by default. Keep that name, or require it to be declared? **Decided (owner, 2026-12-12): keep the default name `progress`.**
16. **A hidden task's dependency ends on the summary bar of its group** (two links to the same bar look alike). Draw them as one? **Decided (owner, 2026-12-12): keep: the links stay separate.**
17. **The gantt defaults** (bar 18, radius 4, rows 32, padding 12 by 6, summary bar 10 with a diamond, mixes of 55 % and 50 %) are chosen to look like the picture; no value was specified by the owner. **Decided (owner, 2026-12-12): keep the defaults as they are.**
18. **The first day of the week is the option `week_start`** (Monday by default, per the owner, 2026-12-12). The axis is not widened to whole weeks. Snap it to week boundaries? **Decided (owner, 2026-12-12): keep: the axis is not widened to whole weeks.**
19. **Week marks are two-digit days and months are English `Mon YYYY`** (no locale). Should the band name come from the file's language? **Decided (owner, 2026-12-12): month names follow the option `language` (a table in 14.6; default English).**
20. **`today` is declared, not read from a clock**; the viewer may set it live. Keep, or should the designer offer a "today" toggle that writes the date? **Decided (owner, 2026-12-12): the designer's grid panel has a button that writes the date of the day (14.9).**
21. **Elbow routes run along the row boundary** when they go backward, over the grey row lines. Draw them in a lane inside the row instead? **Decided (owner, 2026-12-12): drawn in a lane inside the row (14.8).**
22. **The grid panel is a form, not clicks on the drawing** (owner, 2026-12-12: "Grid panel"); per-cell settings other than merges and drawing-side selection are left for later. Is the form enough, or should cells be selectable on the drawing? **Decided (owner, 2026-12-12): keep the form; selecting cells on the drawing is not done.**
23. **The state of a toggled group** (14.10) is lost when the document is opened again and is not saved in the file. Should a viewer keep it across reloads (browser storage), should the designer offer "make this the file's setting", and should capture or export show the toggled view or the file's own? **Decided (owner, 2026-12-12): the session state is not kept across reloads; the grid panel can write it into the file (14.9, 14.10); a capture or export shows the file's own view.**
24. **The critical path and windows are options that are off by default** (ScratchRobin's planning findings, 2026-12-28, items 2.4 and 2.3): the path counts the dates written, finish-to-start only, with no lags, no resource limits and no calendars of its own beyond the chart's. A window names rows by id or label, not by lane. Is a list of names enough, or should a window also be able to cover every row of a group? **Open: owner decision.**
25. **The margin of 8 s at the ends of a gantt axis** (14.13) is a fixed value, not an option, and a bar that runs to the very first or last day starts or ends 8 s inside the plot. Keep fixed, or make it a setting (`axis_margin`)? **Open: owner decision.**
26. **A group may be undated** (14.14) and **a legend names the field colours** (14.15): both asked for by ScratchRobin and built as written there. The legend names the value as written, in English only for `(no value)`; should the legend be switchable (`legend: false`)? **Open: owner decision.**
