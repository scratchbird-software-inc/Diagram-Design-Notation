# Rendering: the grid (sizes, text, header, alignment, formatting)

**Status: slice 1 of the grid settings (`docs/DDN/GRID-SETTINGS-DESIGN.md`), written for the owner's review.** It is generated from, and checked against, the reference code (`readGrid`, `trackWidths`, `alignedLine` and `ellipsize` in `grid-layout.ts`, and `drawPanels` in `data-surfaces.ts`) and the
conformance cases whose names begin `grid-`. In this slice the grid is **the grid of panels and canvases** (`panels.basic`, `composed`, `journey`, `canvas.*`; the pyramid and the Venn diagram have their own layouts and ignore it). The same settings will be taken up by tables, matrices and the
label columns of timelines in the slices that follow. What a panel is, and the other rules of panels, are in `rendering-panels.md`.

**The sizes of a grid come from its settings, not from a fixed minimum** (owner, 2026-12-11): from the size of the text, up to a maximum width, wrapping or not. The numbers named *default* below are **provisional** (a minimum column of 48, a maximum of 320, a padding of 18 and a gap of 22 for panels): they are the
owner's to confirm or change in review.

## 1. The settings

They are in `projection.options.grid` (an object), beside `columns` (the number of grid columns), `width`, `height` and `panels`. **Lengths are written at the base font size of 16 and are multiplied by `style.font_size / 16`.** A setting that is not given takes its default.

| setting | values | default | meaning |
| --- | --- | --- | --- |
| `width` | a number, `fill`, `auto` | `auto` | the grid is that wide; `fill`: as wide as the width available (the option `width`, else the content area: 896); `auto`: the sum of its columns |
| `max_width` | a number | none | the grid is never wider |
| `column_width` | a **size** (section 2) | `{mode: auto, min: 48, max: 320}` | the size of every column |
| `row_height` | a **size** | `{mode: auto, min: 0}` | the size of every row |
| `wrap` | true, false | true | text wraps inside its cell (section 4) |
| `overflow` | `ellipsis`, `clip` | `ellipsis` | with `wrap` false: a line that does not fit ends with `…`, or is left to the clip of the panel |
| `max_lines` | a whole number from 1 | none | a cell shows at most so many lines, the last ending with `…` |
| `padding` | a number | 18 | between a panel's edge and its text |
| `gap` | a number, or `{x, y}` | 22 | between the panels, across and down |
| `font` | `{size, weight, color, family}` | size 12, the view's colour | the text of the items (their titles are 2 larger, weight 600) |
| `align`, `valign` | section 7 | `left`, `top` | where the items stand in a panel |
| `borders` | `{color, width}` | `#94a3b8`, 1 | the outline of a panel |
| `stripes` | `{even, odd}` | none | the background of the panels of the even and the odd rows (the first row is **odd**) |
| `header` | `{font, background, height, align, valign, border}` | font size 14 weight 700, the view's colour; no background; height auto; `left`, `top`; border `#cbd5e1` 1.5 | the heading of a panel (section 6) |
| `columns` | a list of `{index, width, min_width, max_width, wrap, align, valign, background}` | none | settings of one column (from 0) |
| `rows` | a list of `{index, height, background}` | none | settings of one row |
| `cells` | a list of `{id, align, valign, background, color}` | none | settings of one panel, by its id |

`borders.style` and `dash`, `header.wrap`, a `padding` in two parts and the merging of cells are **not in this slice**: a panel already spans columns and rows (`rendering-panels.md`, section 2), and the other tables and grids take their merges and the rest in the next slices.

The option **`width`** is no longer a minimum for the columns: it is the width **available** to `fill` (section 3) and the least width of the surface. The option **`height`** is, as before, the least total height, shared by the rows that are not fixed.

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
width of `header.border`.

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
a `cells[]` entry without an `id`, or repeated, or that names no panel of the grid (`A grid cell names a panel that is not in the grid.`). The verifier reports the same, as `DDN-GRID-SIZE`, `DDN-GRID-COLUMN`, `DDN-GRID-ROW` and `DDN-GRID-CELL`; the schema refuses the wrong types and colours at the opening.

## 10. Worked examples

They come from the conformance cases `grid-*`, tested by `rendering-grid.test.mjs`, which writes the algorithm out again from this chapter and the measured widths of `standard/conformance/widths.json`. The content area is (32, 58), 896 wide; the two-column grid is that of `panels-basic` (Goals, Risks, Plan across both).

1. **Fixed** (`grid-fixed`, `column_width: 200`): the columns are 200 and 200, Plan spans `200 + 22 + 200 = 422`; Goals needs `44 + 20 + (20 + 3 × 18 + 25) + (20 + 18 + 25) = 226` (its first text wraps in three lines to 164): the row is 226 and Risks, 226 too, are at x = 254.
2. **Fill** (`grid-fill`, `width: fill`, the columns `fill` of weight 2 and 1): `874 = 896 − 22` is shared 582.667 and 291.333; Risks starts at 636.667.
3. **Shrink** (`grid-shrink`, `width: 500`): the natural widths are above the width, so both columns give up their surplus in proportion down to 500 in all.
4. **A maximum** (`grid-max`, `max: 150`): a column never exceeds 150 unless a word is wider; the text wraps into more lines and the rows grow.
5. **No wrapping** (`grid-no-wrap`, `wrap: false`, columns of 170): a line wider than 134 (= 170 − 36) ends with `…`: `By the end of the qua…`.
6. **A styled header** (`grid-header`, size 18, weight 400, white on `#1e3a8a`, height 40, centred, middle): a rectangle (x, y, width, 40) under the heading, the heading centred at `x + width / 2` with its baseline at `58 + (40 − 24) / 2 + 18 = 84`, the rule at y = 98 in the header's border colour 3 wide.
7. **Alignment** (`grid-align`, rows of 200): Goals centred and in the middle, Risks right and at the bottom, Plan justified; the title of Goals is centred at `32 + 160 = 192`, that of Risks ends at `374 + 320 − 18 = 676`.
8. **Stripes** (`grid-stripes`): the first, third rows `#f8fafc`; the second `#e2e8f0`.

## Decisions and open points for the owner's review

1. **The defaults are provisional**: a column of at least 48 and at most 320, padding 18 and gap 22 for panels, a header of size 14 weight 700 over a rule, an item text of size 12. They replace the fixed minimums of the first version of this chapter (230 per column, 160 per row, 437 for two columns); **the pictures of all panels and canvases changed** (a ten-column canvas is about 870 wide and no longer 2,498).
2. **A row has no minimum any more** (`min: 0`): an empty canvas block is as high as its header and 20 (64). Set `row_height` (for example `{mode: auto, min: 120}`) to give a canvas room to write in; or should canvases default to a minimum?
3. **Borders have no style or dash, and the padding is one number** in this slice.
4. **`fill` has no maximum** unless one is given; an `auto` column has 320.
5. **A fixed column narrower than its widest word keeps its width**; the word is not broken and runs past the panel (and is cut by the clip of the frame). Intended?
6. **The width of a text is measured at the weight it is drawn in** (700 for a heading, 600 for a title), unlike the other chapters, so a bold heading no longer overflows its auto column.
7. **Justified text** draws each word as its own text run; a viewer that selects text will select words, not lines.
