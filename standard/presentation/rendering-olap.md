# Rendering: OLAP cube and measure model

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`olapCube` in `graph-profiles.ts`, with the member trees, the cells and the checks in `profiles/src/olap.ts`) and the conformance cases whose names
begin `olap-` (cases 1920 to 1971). It applies to the profile `olap.cube@1`, whose rules are in `standard/codex/OLAP-RULES.md`. An OLAP cube shows a small, fully authored cube: its **dimensions** with their **member
hierarchies**, its **measures**, and a **pivot** drawn from the **facts** the author wrote at coordinates, with subtotals. The picture records what was written and **rolls up only what is safe to roll up**: it is not a query engine,
it never runs MDX or DAX and it never infers a measure. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `olap.cube@1`:

- The view options `rows` and `columns` (text: the title of a dimension each), `measures` (text: a comma-separated list of measure titles), `slice` (text: `Dimension=Member, Dimension=Member`) and `show_totals` (`true` or `false`; `true` when not written). Texts are trimmed; an empty part of a list is ignored.
  **Names are matched ignoring capital letters and extra white space.** A name cannot contain a comma or an equals sign.
- An element with the role `container` is a **dimension**; its title is its name and the optional `x_olap.note` is listed in the notes (section 7). Dimensions are taken in the order written. A dimension with no title, and a dimension whose title is the same as an earlier one ignoring capital letters, are **not read** (they are written under the picture).
- An element with the role `object` that the dimension lists as a member (the first dimension that lists it holds it) and whose `x_olap.kind` is `member` or is not written is a **member**: its title is its name, `x_olap.parent` (optional) the title of another member of the **same** dimension, and `x_olap.note` is listed in the notes.
  The members of a dimension are taken in the order written. **The hierarchy**: a member with no parent, or with a parent that is not read, is a **top member**; every other member stands under its parent. A parent that is not a member of the dimension is not read and is written under the picture; the member is a top member.
  A parent cycle (a member that is its own ancestor) is cut: **every member on a cycle is a top member**, and a member under a cycle member stays under it. A member with no title and a member whose title is the same as an earlier member of the same dimension ignoring capital letters are not read.
  **The tree order**: the top members in the order written, and under each member its children in the order written, each followed by its own children (depth first). The **depth** of a top member is 0 and of its children 1, and so on. A member is a **leaf** when no member has it as a parent.
- An element with the role `object` that no dimension lists and whose `x_olap.kind` is `measure` is a **measure**: its title is its name, `x_olap.aggregation` is one of `sum`, `count`, `min`, `max`, `none` (written exactly so), `x_olap.unit` (optional text) and `x_olap.note`.
  A measure with no title, a measure with the same title as an earlier one ignoring capital letters, and a measure with an aggregation that is missing or not one of the five words are **not drawn in the pivot**; the last kind stays in the structure panel with `aggregation not read` and is written under the picture.
- An element with the role `object` that no dimension lists and whose `x_olap.kind` is `fact` is a **fact**: `x_olap.at` (`Dimension=Member, Dimension=Member`) and `x_olap.values` (`Measure=number, Measure=number`), an optional title (its label; without a title it is `Fact k`, k counting the facts from 1 in the order written) and `x_olap.note`.
  A fact with an error (an `at` or `values` that does not read, an unknown dimension, member or measure, a name twice, a value that is not a number, or the same coordinates and measure as an earlier fact) is **left out** and written under the picture (section 7).
  A fact that does not name every dimension that is in the rows, the columns or the slice is also left out of the pivot and written.
- An object that is inside an object, a dimension inside a dimension, a fact or a measure inside a dimension, a member outside every dimension and an object with another kind are **not read**; they are written under the picture (section 7).
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The cells

**One rule makes every cell.** The cell for a row entry, a column entry and a measure is the **aggregation**, by the word of the measure, of the values of that measure written by the facts that **match**. A fact matches when

- its member in the **rows dimension** is the row member or **one of its descendants** (for the total row: any member),
- its member in the **columns dimension** is the column member or one of its descendants (for the total column: any member),
- its member in each **slice dimension** is the slice member or one of its descendants.

A dimension that is in the rows, the columns and the slice by none is not constrained: its facts all match (it is **summed over**). A fact that names a member that has children counts in that member and its ancestors and in none of its children.
A fact that does not write a value for the measure is not in the set of values of that measure.

| Word | The text of a cell |
|---|---|
| `sum` | the sum of the values |
| `count` | the number of values |
| `min`, `max` | the smallest, the largest value |
| `none` | the value, when exactly one value matches; `n/a` when two or more match. **Nothing is added, counted or compared**, in a leaf, a subtotal or a total alike |

**A cell with no matching value is blank** (no text is drawn); a subtotal or a total over only blanks is blank; a zero that was written is drawn `0`. A number is written rounded to two decimals, a half rounded up (`floor(x x 100 + 0.5 + 0.000000001) / 100`), without trailing zeros: `150`, `23.33`, `-5`.
The arithmetic is done with ordinary double-precision numbers; only the written values are specified, so two programs agree on them.
**The entries**: the rows are the members of the rows dimension in tree order, then, unless `show_totals` is `false`, the **Total** row; the columns likewise. A member that has children is a **subtotal**.
**The measures shown** are those named by `measures` (in that order, a name listed twice or not a measure not counted) or, when `measures` is not written, every measure with a readable aggregation in the order written.
**The pivot is drawn** only when the rows and the columns name two different dimensions that are read and at least one measure is shown; otherwise a line says so and the structure panel is all that is drawn.
**The caption** is `d dimensions, m measures, f facts` (`1 dimension`, `1 measure`, `1 fact`): d the number of dimensions that are read, m the number of measures that are read (even those not drawn in the pivot) and f the number of fact elements written.

**Worked numbers** (case `olap-worked`; rows `Region` with Europe over France and Germany and then Canada, columns `Year`, Product summed over; Revenue is `sum`, Orders `count`, Margin `none`). Six facts, written as Revenue, Orders, Margin:
France 2025 Laptop 100, 1, 20; France 2025 Phone 50, 1, 30; France 2026 Laptop 120, 1, 25; Germany 2025 Laptop 80, 1, 22; Germany 2026 Phone 60, 1, 28; Canada 2025 Laptop 40, 1, 18.
**France, 2025** matches the first two facts: Revenue 100 + 50 = **150**, Orders (two values) **2**, Margin (two values, `none`) **n/a**. **France, 2026** matches one fact: **120**, **1**, **25**. **Germany, 2025**: 80, 1, 22. **Europe, 2025** matches France and Germany (their descendants): 100 + 50 + 80 = **230**, **3**, **n/a**; **Europe, 2026**: 120 + 60 = **180**, 2, n/a.
**Canada, 2026** matches no fact: **blank** (not 0), and Canada's Total cell, which matches the one fact, reads **40**, 1, 18. The **Total** row for 2025 is 230 + 40 = **270**, 4, n/a; for 2026 **180**, 2, n/a; the Total cell of the Total row **450**, **6**, n/a (the Europe row stands for 410, 5 and Canada for 40, 1).
Further numbers (case `olap-aggregations`): France in 2025 has three facts of 4, 9 and 6: `sum` 19, `count` 3, `min` 4, `max` 9, `none` n/a; in 2026 one fact of 7: 7, 1, 7, 7, 7. Case `olap-fact-nonleaf`: a fact of 40 written at Europe in 2025 beside France 100 and Germany 30 gives Europe **170** (100 + 30 + 40) while France stays 100 and Germany 30.


## 4. The structure panel

It stands at `x = 32`, `y = 64 + 28 + 16 = 108` and is drawn when at least one dimension or measure is read. It is **one block of lines**, each wrapped at `panelW - 12 - indent`:

- for each dimension in order, its title (13 bold) and under it one line for each member in tree order (12), indented `12 x (depth + 1) - 4`; a gap of 8 stands before each dimension after the first;
- then, if a measure is read, the heading `Measures` (13 bold, a gap of 8 before it when a dimension stands above) and for each measure its name with the unit in brackets (`Revenue (USD)`, 12 bold, indented 8) and under it its aggregation word (11, indented 8), or `aggregation not read`.

Line heights are 17 for size 13, 15 for size 12 and 14 for size 11; the first baseline of a line is its top plus its size. `panelW = max(140, 12 + max(indent + widest(each text, its size)))`. The block is a rounded box (fill `#f1f5f9`, outline `#cbd5e1`, radius 4) `6` above the first line and `6` below the last.
**The caption** stands on top, as in `rendering-attribution.md` section 5: a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6) at `x = 32`, `y = 64`, 28 high and `whole(caption, 13) + 16` wide, the text at 13 bold, 8 from the left, baseline 19 down.

## 5. The sizes of the pivot

The pivot starts at `px = 32 + panelW + 24` (`32` when there is no panel) and at `y = 108`.

- **The slice line** is the text `Slice: ` and the readable parts as `Dimension = Member`, separated by `, ` (`Slice: none` when there is none); when a dimension is summed over it continues `. Not in the rows, the columns or the slice, so all members count: ` and the titles separated by `, `. It is wrapped at `max(gridW, 360) - 12` at size 12, 15 per line; it is `15 x lines + 6` high and a gap of `4` follows.
- **The row header column**: `rowW = max(120, 12 + max(12 x depth + widest(each row name, 13), widest('Rows', 11)))`.
- **One width for every measure cell**: `cw = max(64, 12 + max(whole(each cell text, 12), widest(each measure heading, 11)), ceil((12 + 12 x depth + widest(each column name, 12)) / m))`, m being the number of measures shown, over every cell text, measure heading and column entry. A column entry spans `span = cw x m`.
  `gridW = rowW + span x (number of columns)`.
- **The heading rows**: the first is `h1 = max(28, 12 + 15 x (the most lines of a column name wrapped at span - 12 - 12 x depth, size 12))` high; the second `h2 = max(24, 12 + 14 x (the most lines of a measure heading wrapped at cw - 12, size 11))`. The corner cell (fill `#f1f5f9`) spans both rows and holds the text `Rows (rows) by Columns (columns)` with the two dimension titles (11 bold, 6 from the left, wrapped at `rowW - 12`).
  A column heading cell has the column name (12, semi-bold or bold for a subtotal or the total, 6 from the left plus `12 x depth`, baseline `6 + 12` and 15 between lines); under it, for each measure, a cell `cw` wide with the heading (`Name (unit)`, 11, centred, baseline `6 + 11`, 14 between lines).
- **A row** is `max(28, 12 + 17 x (lines of the row name wrapped at rowW - 12 - 12 x depth, size 13))` high; rows follow without a gap. The row header cell has the name (13, semi-bold, bold for a subtotal or the Total row, 6 from the left plus `12 x depth`, baseline `6 + 13`, 17 between lines). Each data cell is `cw` wide with the text centred (12, baseline `height / 2 + 4`), bold when its row or its column is a subtotal or a total.
- **The style**: a plain cell has the fill `#ffffff` and the outline `#cbd5e1` (1 wide); the cell of a subtotal or total row **or** column has the fill `#e2e8f0`, the outline `#94a3b8` and 1.5 wide; a cell in both a heavy row and a heavy column has the fill `#cbd5e1`. The heading cells of the measures keep `#f1f5f9`, a heavy column heading has `#e2e8f0`. All cells have radius 4. **Under a theme marked dark** the heavy fills are `#16233a` (one heavy direction) and `#0a1628` (both) instead, so the ink of the theme stays readable on them (4.5 to 1 or more); the plain cells and the heading cells keep the fills of the theme.

## 6. The rows are items

The caption, the structure panel, the slice line, the heading rows (one item) and every row of the pivot (one item, as wide as the grid) are separate items, in this order, so a program can find each by its bounds.

## 7. The notes and what is not drawn

- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold, then one line, wrapped at `wide - 24`, size 11, for each, 2 between lines), in this order: for each dimension in order `title: note` when it has a note, followed by `dimension, member: note` for each member note in tree order; `measure: note` for each measure note; and for each fact that has a title or a note, in the order written, `label: note` or just `label`.
- **Not drawn** (a list in the same form, the heading `Not drawn`): the lines the rules name, in the order they are found: an element that is inside a dimension but not read as a member, an element with a kind that is not read, a dimension or a member or a measure left out, a parent not read, a measure not drawn, a slice part not read, a name in `measures` not read, a fact left out and why (`Fact left out: label (why)`), and `No measure to show: the pivot is not drawn`.
  `wide = max(px - 32 + gridW, whole(caption, 13) + 16, 360)`.

## 8. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 9. The worked example

Case `olap-worked` (caption `3 dimensions, 3 measures, 6 facts`; no slice, so the line reads `Slice: none. Not in the rows, the columns or the slice, so all members count: Product`).
**The panel**: the lines are `Region`, `Europe` (indent 8), `France` and `Germany` (indent 20), `Canada` (8), `Year`, `2025`, `2026`, `Product`, `Laptop`, `Phone`, `Measures`, `Revenue (USD)`, `sum`, `Orders`, `count`, `Margin (%)`, `none`; the widest is `Revenue (USD)`
with its widest word `Revenue` (12 bold: `7 x 0.65 x 12 + 8 = 62.6`, 63 rounded up) plus the indent 8 and 12, which is under the minimum, so `panelW = 140`; the block is **311** high (from y = 108 to 419).
**The pivot**: `px = 32 + 140 + 24 = 196`. The row header column is `rowW = 120` (the widest row name, `Germany` indented 12, is far narrower). The widest cell text is under 40; the heading `Revenue (USD)` has the widest word `Revenue` (11: `7 x 0.65 x 11 + 8 = 58.05`, so 59), and `cw = 12 + 59 = 71`;
a column spans `71 x 3 = 213`, there are three columns (`2025`, `2026`, `Total`), so `gridW = 120 + 3 x 213 = 759`. The slice line wraps at `max(759, 360) - 12 = 747` to one line, so it is `15 + 6 = 21` high; the heading rows start at `y = 108 + 21 + 4 = 133`:
`h1 = 28` (a column name is one line) and `h2 = 12 + 14 x 2 = 40` (`Revenue (USD)` and `Margin (%)` are two lines). The rows start at `y = 133 + 28 + 40 = 201`, each `12 + 17 = 29` high: Europe at 201, France 230, Germany 259, Canada 288, Total 317, so the grid ends at 346.
The cell `France / 2025 / Revenue` is at `x = 196 + 120 = 316`, `y = 230`, 71 wide, with the text `150` centred at `x = 351.5`, baseline `230 + 29 / 2 + 4 = 248.5`; the Orders cell reads `2` and the Margin cell `n/a`. The cell `Canada / 2026` is drawn and its three texts are empty. The Europe row and the Total row, and the Total column, have the heavier fills.
The test `project/tests/ddn/verification/rendering-olap.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.

