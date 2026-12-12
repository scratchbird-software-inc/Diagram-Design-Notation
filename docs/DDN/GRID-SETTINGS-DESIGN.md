# Grid settings: a design for review

**Status: design, with the owner's decisions of 2026-12-11 recorded (section 9). Nothing is built yet.** It answers the owner's direction of 2026-12-11 (a grid is sized and styled by settings, not by a fixed minimum;
grids inside gantt charts must be possible) and the gantt chart the owner supplied as the target. The owner has decided: **one shared grid** for panels and canvases, tables, matrices and the
label columns of timelines; **settings as a `grid` block** in the view's options, with per-column and per-cell overrides; **merge and un-merge as declared spans**; the first slice **includes the gantt grid**; this design
comes first, then the build as a reviewed change (codex registration, conformance cases, tests, as for `bands` and the matrices).

## 1. The target: what the gantt chart needs

The picture has, from left to right and top to bottom:

| what is seen | what it needs | exists today? |
| --- | --- | --- |
| a **header row** on a grey background, `RELEASE` and `Progress` in small, bold, dark text | header font, size, weight, colour, background, height | no (tables have a header; panels and timelines have none) |
| a **left grid of two columns**: the task, and its progress | columns with their own width, alignment and kind | no (the timeline has a label column only) |
| rows that are **groups** (bold, with a `▾` marker, e.g. `Analytics dashboard`) and **tasks** (indented under their group) | a hierarchy: parent, indent, marker, bold for a group | no |
| a **progress ring and a percentage** (`60%`, `100%`, `0%`) in a cell | a cell kind `progress_ring` | no |
| a **time header**: one cell for each week (`Sep 7`, `Sep 14`, …) on grey, with a vertical line at each | a time scale with a tidy unit (week), a label format, header styling | no (ticks are equal parts of the time) |
| **bars** with rounded ends, **coloured by group** (green, teal, lavender), with a **darker part for the progress** | bar height, radius, colour by group, progress fill | no (square bars, one palette colour for each row) |
| a thin **summary bar** over each group, from its first start to its last end, with a diamond at the end | summary rows computed from children | no |
| **arrows** from the end of a task down to the start of the next, as an elbow | elbow dependency routing | partly (`M x,y h8 V y2 H x2`; runs back through bars when the next starts earlier) |
| a **blue vertical line** for today | `today` marker | no |
| row **lines**, fixed row height (about 31) | row height setting, the rows of grid and chart the same height | partly (42 minimum) |

The speech balloon (the assistant) is not part of the chart and is not specified.

## 2. One grid, four users

A **grid** is rows and columns of cells with a header, sizes, text, alignment and formatting. It is one shared description, used by:

- **panels and canvases**: the cells are the panels (they keep their frames, headings and items; the grid gives the sizes of the columns and rows);
- **tables** (`table.records@1`; the body of a card keeps its own `table.*` settings, which the new names include);
- **matrices**: the heading column, the heading row and the cells;
- **timelines and gantt charts**: the columns to the left of the time axis; the rows of the grid and of the chart are the **same rows**.

Each user keeps its own content (what a cell shows); the grid says **how big it is and how it looks**.

## 3. The settings

They are in `projection.options.grid`. A setting not given takes the default of the profile (section 6). Lengths are logical pixels; a colour is `#rgb`, `#rrggbb` or `rgb(r,g,b)`.

### 3.1 The whole grid

| setting | values | meaning |
| --- | --- | --- |
| `width` | a number, `auto`, `fill` | `n`: that wide; `auto`: the sum of the columns; `fill`: the width available (the view's content area, or the `width` option) |
| `max_width` | a number | the grid is never wider |
| `column_width` | a **size** (section 3.3) | default for every column |
| `row_height` | a **size** | default for every row |
| `wrap` | `true`, `false` | text wraps inside its cell (at spaces and after a slash, never inside a word); default `true` |
| `overflow` | `ellipsis`, `clip` | when it does not wrap and does not fit: end with `…`, or cut |
| `max_lines` | a whole number | at most so many lines in a cell (the last ends with `…`) |
| `padding` | a number, or `{x, y}` | between a cell's edge and its text (default 8 and 4) |
| `gap` | a number, or `{x, y}` | between the cells (panels: between the panels) |
| `borders` | `{style, color, width, dash}` | `style` is `all`, `horizontal`, `vertical`, `outer` or `none` |
| `font` | `{family, size, weight, style, color}` | the text of the cells (default: the view's) |

### 3.2 The header

`grid.header`: `visible`, `font` (`family`, `size`, `weight`, `style`, `color`), `background`, `height` (a size), `align`, `valign`, `border` (`{color, width}`), `wrap`. Every column may have its own `header` with the same fields.

### 3.3 A size

A **size** says how a length is found. It is a number (fixed), a word, or an object:

| form | meaning |
| --- | --- |
| `120` or `{mode: fixed, value: 120}` | 120 |
| `auto` or `{mode: auto, min, max}` | **the content**: for a column, the widest text of its cells and its header (written on one line) plus the padding; for a row, the most lines times the line height plus the padding. Then **at least `min`, at most `max`**. |
| `fill` or `{mode: fill, weight, min}` | a share of what is left: after the fixed and the `auto` sizes are taken, the rest is shared by `weight` (default 1), each at least `min` and at least its **need** (the longest word of its cells plus the padding) |

### 3.4 Columns

`grid.columns` is a list; each entry names its column by `field` (the record field: timelines and tables), or by `index` (from 0: panels and matrices), and may set:

`title` (the header text, default the field), `width` (a size), `min_width`, `max_width`, `wrap`, `max_lines`, `align` (horizontal), `valign` (vertical), `font`, `color`, `background`, `visible`, `order`, `kind` (what the cell shows,
section 3.7), `format` (how a value is written: `text`, `number`, `percent`, `date`, with `decimals`, `pattern`), `header` (section 3.2).

### 3.5 Rows, stripes, cells

- `grid.stripes`: `{even: <colour>, odd: <colour>}`: the background of the **even** and of the **odd** body rows (the first body row is odd). A header, a column or a row setting wins over a stripe.
- `grid.rows`: a list of `{index or id, height, background, font, color, align, valign, bold}`: overrides for one row.
- `grid.cells`: a list of `{row, column, rowspan, colspan, align, valign, background, color, font, kind, text}`: overrides for one cell, **and the merges** (3.6).

**Alignment** is `left`, `center`, `right` or `justify` across, and `top`, `middle` or `bottom` down. `justify` stretches the spaces of every line but the last so that the line fills the cell; a cell with no space in it is left. The two-letter
codes of the tables (`lt`, `cm`, `rb`) are read as before. **Precedence**, highest first: the cell, the row, the column, the header or the stripe, the grid, the profile.

### 3.6 Merging and un-merging

A cell is **merged** by declaring its span: `{row, column, colspan, rowspan}` in `grid.cells` (for panels, the spans of the panel as today). The merged cell is one cell of the size of the cells it covers; **its text and style are those of the top left cell**; the others are not drawn.
Two merges that share a cell are an error. **Un-merging** is removing the span (the designer's *Merge cells* and *Unmerge cells* commands add and remove the entry). The height a merged cell needs is shared equally by the rows it covers.

### 3.7 What a cell shows (`kind`)

`text` (the default), `number`, `percent`, `date`, `progress_ring` (a ring of radius 8, stroke 2, the share filled, then the percentage), `progress_bar`, `badge` (text in a rounded box), `icon` (the glyph of a role icon), `hierarchy`
(the first column of a tree: indent, marker and text, section 4).

## 4. Hierarchy (for the gantt)

`grid.hierarchy`: `{parent, indent, marker, summary, collapsed}`:

- `parent` is the field that names the **parent record** (a reference); a record with no parent is at level 0;
- `indent` is the width of one level (default 16); `marker` is `triangle` (`▾` open, `▸` collapsed) or `none`;
- `summary: true` makes a record that has children a **group**: bold text, and in a timeline a **summary bar** from the earliest start to the latest end of its descendants, with the progress of the group as the mean of theirs weighted by length;
- `collapsed` lists the groups whose children are hidden.

## 5. The gantt chart (a new profile `timeline.gantt@1`)

`timeline.basic@1` stays as it is, except that its label column becomes a grid like every other (section 6). The **new profile `timeline.gantt@1`** has the settings of the timeline (`rendering-timelines.md`) and these, with defaults that give the picture of section 1 (a grid with a header, a weekly scale, rounded bars):

| setting | meaning |
| --- | --- |
| `grid` | the columns to the left of the axis (section 3), the rows being the rows of the chart |
| `scale` | `{unit: day|week|month|quarter, start_on: monday|sunday, label, header}`: ticks on **whole units** (every Monday) instead of equal parts; `label` is a pattern (`MMM d`); `header` styles the band of labels (background, font, height) |
| `today` | a date, or `true` for the date of the file: a vertical line (colour, width) |
| `progress` | the field with the share done (0 to 100): the **progress fill** of a bar and the value of a `progress_ring` cell |
| `bar` | `{height, radius, color: field, progress: darker|lighter|none}`: the shape of the bars; **colour by group** when `color` names the parent |
| `dependencies` | `{style: elbow|straight}`: the elbow of the picture, routed around the bars when the next starts before the previous ends |
| `row_height` | one height for the grid and for the chart |

## 6. The defaults: auto sizing everywhere

**The owner has decided that `auto` is the default size** (question 2): the fixed minimums of today (230 per panel column, 130 to 160 per matrix cell, 62 per matrix row, 180 to 300 for the timeline label column, 42 per timeline row, 160 per panel row) are **no longer the rule**. A grid is as big as its content, from the size of its text up to a maximum width, wrapping if `wrap` is on.
So the pictures of panels, canvases, matrices and timelines **change**, and the conformance cases and the gallery are regenerated in the slice that builds each (each such PR lists what moved).

The grid-wide defaults proposed here (the chapter of slice 1 fixes them after review):

| setting | default |
| --- | --- |
| `column_width` | `{mode: auto, min: 48, max: 320}` |
| `row_height` | `{mode: auto, min: 0}`: as tall as the wrapped lines and the padding |
| `wrap` | `true` |
| `padding` | `{x: 8, y: 4}` (panels keep their frame padding of 18 and gap of 22 as the profile's defaults) |
| `header` | visible when the grid has columns with titles; bold, the view's font size, background `#f5f7fb` (the colour of the matrix heading) |
| `stripes` | none |

A panel grid's column is as wide as its **widest cell** (the longest line of any heading or item, written on one line, plus the padding), at least `min` and at most `max`; a longer text **wraps** at `max`. A canvas (ten columns of two-column blocks) is therefore as wide as its text and no longer 2,498. A matrix's cells are as wide
as their text (so a 2-column matrix of short codes is narrow). The label column of a timeline is as wide as its longest label, up to `max`.

The card's table (`table.*`, percentages, `min_chars`, `max_chars`) is **unchanged** (question 1).

## 7. The same, as a source

A gantt in the file would read:

```
view "release" as "timeline.gantt@1"
    with
        projection
            options
                records ...
                today "2026-10-05"
                scale
                    unit "week"
                    start_on "monday"
                    label "MMM d"
                bar
                    height 20
                    radius 4
                    progress "darker"
                grid
                    row_height 31
                    header
                        background "#f3f4f6"
                        font
                            size 11
                            weight 600
                    columns
                        item
                            field "label"
                            title "RELEASE"
                            width "auto"
                            kind "hierarchy"
                        item
                            field "progress"
                            title "Progress"
                            width 90
                            kind "progress_ring"
                    hierarchy
                        parent "group"
                        summary true
```

## 8. Building it: slices, each a reviewed change

1. **Grid core**: the `grid` options registered in the codex (schema, property codex, profile contracts, the properties list), the sizing algorithm and the alignment, specified in a chapter `rendering-grid.md` and built for **panels and canvases** with the legacy defaults of section 6; conformance cases, a test that recomputes the sizes independently, the verifier's rules.
2. **Tables and matrices** adopt it; header and stripes; merging.
3. **Timelines**: the label column as a grid, hierarchy, progress, summary bars, per-group colours, row heights shared.
4. **The scale, today and the dependency elbow**: tidy ticks, the header band, the today line, routing.
5. **Designer commands** (merge, unmerge, column width, alignment) and gallery examples (a gantt like the target).

Each slice ends in a pull request with the validation as before; the codex registration follows the route of `bands` (schema, property codex, profile contracts, the properties list, the generator).

## 9. Decisions of the owner (2026-12-11)

1. **Names**: `table.*` stays for the body of a card; `grid` is used everywhere else.
2. **Defaults**: `auto` sizing is the default for panels, canvases, matrices and timelines (section 6); their pictures change.
3. **Hierarchy** comes from a `parent` field in the record.
4. **Progress** is a field in the record; a group's progress is the mean of its children's, weighted by their length.
5. **Colour by group**: both the parent (the picture) and any field are supported.
6. **A new profile `timeline.gantt@1`** with a grid, a weekly scale and rounded bars as its defaults; `timeline.basic@1` is left as it is.
7. **Justified text** as described: the spaces of every line but the last are stretched.
8. **Collapsing**: both. The file declares the initial state (`collapsed`) and the viewer lets the reader toggle.
