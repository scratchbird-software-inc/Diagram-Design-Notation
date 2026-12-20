# Rendering: check sheets

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`checkSheet` in `graph-profiles.ts`, with the columns, the sums, the tally strokes and the checks in `profiles/src/check.ts`) and the conformance cases whose names
begin `check-` (cases 1180 to 1200). It applies to the profile `check.sheet@1`, whose rules are in `standard/codex/CHECK-RULES.md`. A check sheet is a table of
**categories** (rows) against **columns** (for example days, shifts, machines or time stamps) with the **tally** of the observations written in each cell, the total of each row and
column, a grand total and a caption. With no counts written it is a blank template. It records what was written: it is not a spreadsheet (no formulas, no cell references), it never sorts,
it computes no percentage or average and it never says that an observer or a measurement was reliable. Every size is a fixed number or the label estimate of `rendering-labels.md`,
section 2. **Every authored text is drawn**: a row, a column and the header band grow to hold their text and never hide any.

## 1. The input

In a view of `check.sheet@1`:

- The view options `sheet`, `period` and `check_columns` (text, trimmed). The first two are drawn **as written**; `check_columns` is split into column labels (section 3) and never read as dates or numbers.
- An element with the role `object` is a **category** (a row). Its title is trimmed. It may set `x_check.kind` (`category`; a missing kind is accepted), `x_check.group`, `x_check.note` and `x_check.counts` (text, trimmed). The rows are taken in the order written.
- An element with the role `note` is a **note of the drawing** (section 8). There are no relations and no containers.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32`,
which is more than the margin of 20 the view keeps, so the view never has to move it (open point 2). The primitives are not moved. A view with no element draws nothing, not even the caption (open point 3).

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
is one empty line, which draws nothing. `widest(text, s)` is the estimate of the widest word.

## 3. The columns, the counts and the sums

- **The columns.** When `check_columns` is written it is split at the commas; each part is trimmed and the empty parts are dropped. A label that repeats an earlier one (ignoring capitals, the spaces at the ends and runs of spaces) makes no column of its own; it is **repeated** and is drawn under the table (section 8). When it is not written (or has no label), the columns are the labels found in the `counts` of the rows, in order of first appearance, the first spelling of each (the same comparison).
- **The counts.** The `counts` text of a row is split at the commas. In each part (trimmed) the **label** is what stands before the **last colon** (trimmed) and the **number** what stands after it (trimmed). The number must be written as an optional sign, digits with an optional decimal point and an optional exponent, and its value must be a whole number from 0 to 9007199254740991. A part that is not of that form (no colon, no label, a number that is fractional, negative or too large) is **not read**.
- The label is matched to a column ignoring capitals, the spaces at the ends and runs of spaces. A part whose label matches no column (possible only when `check_columns` is written) is **off the sheet**. Parts not read and parts off the sheet are left out of every sum and drawn as written under the table (section 8).
- The **cell** of a row for a column is the plain sum of the numbers of its parts for that column, or **nothing** when the row has no part for it. A column written twice in one row is therefore added.
- The **total of a row** is the plain sum of its cells, or nothing when it has no cell. The **total of a column** is the plain sum of its cells in all rows, or nothing when none has a cell. The **grand total** is the plain sum of all the row totals, or nothing when none exists. A number is drawn as the digits of the whole number, with no separator. A total that is nothing is drawn as nothing; a total that is 0 (counts that were all written as 0) is drawn as `0`.

## 4. The widths

A word is never split, so a width is made large enough for the widest word it must hold (an estimate rounded up to a whole number). Let **content(n)** be the width of what a cell holds: nothing (0) for no count or 0; for n from 1 to 20,
`3 + tally width(n) + 6 + ceil(estimate(digits of n, 11))` (section 7); for n above 20, `ceil(estimate(digits of n, 13))`.

- **The category column** `C`: 160, or the largest of: the estimate of `Category` (size 11) plus 12; the widest word of each category title (size 13) plus 12; the widest word of each note (size 11) plus 12.
- **The group column** `G`: 0 when no row has a group text. Otherwise 96, or the largest of: the estimate of `Group` (size 11) plus 12; the widest word of each group text (size 13) plus 12.
- **A label column**: 56, or the largest of: the widest word of its label (size 11) plus 12; content(cell) plus 12 for each row; the estimate of its total (size 13), rounded up, plus 12.
- **The Total column** `T`: 56, or the largest of: the estimate of `Total` (size 11) plus 12; the estimate of each row total and of the grand total (size 13), each rounded up, plus 12.
- **The table** is `G + C` plus the label columns plus `T` wide, at `x = 32`.

## 5. The header band

The band is a rounded rectangle at `(32, 64)`, as wide as the table but not less than **360**, corner radius 8, 1.5 wide, fill `#eff6ff`, outline `#1d4ed8`. It is drawn when the sheet or the period is written, and holds:

- the sheet, when written: wrapped at size 16 with the limit `band width - 24`, line `j` at `(44, 64 + 8 + 16 + 20 x j)`, weight 700;
- `Period: ` and the period, when written: wrapped at size 13 with the same limit, line `j` at `(44, p + 13 + 17 x j)` where `p = 64 + 8 + 20 x (lines of the sheet) + 4` when a sheet is written and `p = 64 + 8` when not.

Its height is `8 + 20 x (lines of the sheet) + 4 (only when both are written) + 17 x (lines of the period) + 8`. The table starts 16 below the band (`y_t = 64 + height + 16`); with no band it starts at `y_t = 64`.

## 6. The table

All cells are rounded rectangles of corner radius 4, 1 wide, outline `#cbd5e1`; the cells are **stacked with no gap**.

- **The header row** is `h = max(30, 12 + 14 x the most lines of a label)` high, at `y_t`, where each label is wrapped at size 11 with the limit `column width - 12`. Its cells (fill `#f1f5f9`), left to right: `Group` (only when `G > 0`; the word at `(38, y_t + 6 + 11)`, size 11, weight 700), `Category` (the word at `(32 + G + 6, y_t + 6 + 11)`, same style), a cell for each label (the lines centred at `x + width / 2`, line `j` at `y_t + 6 + 11 + 14 x j`, size 11, weight 700), and `Total` (centred in its column, same style).
- **A row** is `max(32, 12 + 17 x (lines of the title) + 14 x (lines of the note))` high, the title wrapped at size 13 and the note at size 11, both with the limit `C - 12`. The category cell (fill `#ffffff`) holds the title lines at `(32 + G + 6, y + 6 + 13 + 17 x j)` and the note lines (opacity 0.75) at `(32 + G + 6, y + 6 + 17 x (title lines) + 11 + 14 x j)`. Each label cell is white and holds the tally of section 7 (or nothing). The Total cell (fill `#f1f5f9`) holds the row total centred at `x + width / 2`, baseline `y + height / 2 + 13 / 3`, size 13, weight 700, or nothing.
- **The group cells.** Only when `G > 0`. Consecutive rows whose group texts are the same (ignoring capitals, the spaces at the ends and runs of spaces; an empty text is also a group text) form a **run**. A run is one cell `G` wide at `x = 32` and as high as its rows together, fill `#f1f5f9` (white when the group text is empty). The group text is wrapped at size 13 with the limit `G - 12`, line `j` at `(38, y_run + 6 + 13 + 17 x j)`, weight 600. When a text with `n` lines needs more than the rows give (`12 + 17 x n` is more than their heights added), the **last row of the run** is made higher by the difference, before the rows are stacked.
- **The Total row** is **32** high, right after the last row (or the header row). Its first cell (fill `#f1f5f9`) is `G + C` wide and holds the word `Total` at `(38, y + 16 + 13 / 3)`, size 13, weight 600; then a cell for each label (fill `#f1f5f9`) with the total of the column centred (size 13, weight 700), and the Total cell with the grand total (same style). A total that is nothing leaves its cell empty.

**The drawing order** (the order of the scene items after the frame) is the band, the header row, the rows, the group cells, the Total row, the lines under the table, the caption, then the notes.

## 7. Tally marks

A cell with a whole number `n` from 1 to 20 holds a tally and its digits. Let `g = floor(n / 5)` be the number of full groups and `r = n mod 5` the number of single strokes. A stroke is a straight line 1.5 wide in `#1e293b` (under a dark theme the theme's ink, which the dark-surface rule then turns into the theme's line colour, so the tally stays visible on the dark cells); the strokes of one cell are
one path of `M x1,y1 L x2,y2` pieces in this order. The tally has the height 16 and starts at `x0 = cell x + (cell width - content(n)) / 2 + 3` (the 3 is room for the first diagonal), `y0 = row y + (row height - 16) / 2`.

- **A full group** `i` (from 0) has its origin at `o = x0 + 30 x i`: four vertical strokes from `(o + 6 x j, y0)` to `(o + 6 x j, y0 + 16)` for `j` = 0 to 3, then the **fifth stroke**, a diagonal from `(o - 3, y0 + 13)` to `(o + 21, y0 + 3)`, which crosses the four.
- **Single strokes**: for `j` = 0 to `r - 1`, a vertical stroke from `(x0 + 30 x g + 6 x j, y0)` to the same x at `y0 + 16`.
- **The width of the tally**, from `x0` to its right end: `30 x g + 6 x (r - 1)` when `r > 0`, and `30 x (g - 1) + 21` when `r = 0`.
- **The digits** of `n` are written at `(x0 + tally width + 6, row y + row height / 2 + 11 / 3)`, size 11, left-aligned.

A number **above 20** is the digits alone, centred at `(cell x + cell width / 2, row y + row height / 2 + 13 / 3)`, size 13. **Zero and no count** draw nothing in the cell: there is no dash, so a template cell stays blank.

| n | groups of four crossed by a fifth | single strokes | tally width | content(n) |
|---|---|---|---|---|
| 1 | 0 | 1 | 0 | 25 |
| 2 | 0 | 2 | 6 | 31 |
| 3 | 0 | 3 | 12 | 37 |
| 4 | 0 | 4 | 18 | 43 |
| 5 | 1 | 0 | 21 | 46 |
| 6 | 1 | 1 | 30 | 55 |
| 7 | 1 | 2 | 36 | 61 |
| 8 | 1 | 3 | 42 | 67 |
| 9 | 1 | 4 | 48 | 73 |
| 10 | 2 | 0 | 51 | 83 |
| 11 | 2 | 1 | 60 | 92 |
| 12 | 2 | 2 | 66 | 98 |
| 13 | 2 | 3 | 72 | 104 |
| 14 | 2 | 4 | 78 | 110 |
| 15 | 3 | 0 | 81 | 113 |
| 16 | 3 | 1 | 90 | 122 |
| 17 | 3 | 2 | 96 | 128 |
| 18 | 3 | 3 | 102 | 134 |
| 19 | 3 | 4 | 108 | 140 |
| 20 | 4 | 0 | 111 | 143 |

## 8. Under the table, the caption and the notes

- **Lines under the table.** First, when `check_columns` repeats a label, the text `Column written twice, drawn once: ` and the repeated labels as written, joined with `; `. Then, for each row, in order: when it has parts not read, the text `Not read, ` and the title (or `-`), a colon, a space and the parts joined with `; `; then, when it has parts off the sheet, `Not on the sheet, ` and the title (or `-`), a colon, a space and the parts exactly as written (trimmed) joined with `; `. Each text is wrapped at size 11 with the limit `table width`. The lines are at `(32, y_b + 8 + 11 + 14 x j)` (opacity 0.8), where `y_b` is the bottom of the Total row, and their item is `table width` wide and `14 x lines` high at `y_b + 8`. Nothing is drawn when there are no such parts. The bottom of the picture is `y_b` or, with lines, `y_b + 8 + 14 x lines`.
- **The caption** is a rounded rectangle (radius 6, 1 wide, fill `#f8fafc`, outline `#94a3b8`) at `(32, bottom + 24)`, `estimate(text, 13) + 16` wide and 28 high, with the text at `(40, bottom + 24 + 19)`, size 13, weight 600: `c categories, k columns, n observations` where `c` is the number of rows, `k` the number of columns and `n` the grand total (0 when it is nothing); `1 category`, `1 column` and `1 observation` for one.
- **Notes** stand to the right at `x = 32 + (the larger of the band width and the table width) + 24`, from `y = 64` down, 220 wide, each as high as its own height (80 when it has none) and 20 apart. A note's own drawing is moved with it (text, rectangles and ellipses).

## 9. Worked examples, recomputed by a test

All come from the conformance cases `check-*`, tested by `rendering-check-sheet.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **The full sheet** (`check-full`): two groups, five columns, six rows. The contents: Mon needs content(20) = `3 + 111 + 6 + 23 = 143`, so the Mon column is `143 + 12 = 155`; Tue holds a 7 (`3 + 36 + 6 + 16 = 61`), so `73`; Wed holds a 5 (`46`), so `58`; Thu holds a 15 (`3 + 81 + 6 + 23 = 113`), so `125`; Fri holds a 12 (`3 + 66 + 6 + 23 = 98`), so `110`. The group column is `96` (`Machine` is `ceil(67.15) = 68` at size 13, plus 12 = 80, less than 96), the category column `160`, the Total column `56` (`109` is `ceil(33.35) = 34` at size 13, plus 12 = 46, less than 56). The table is `96 + 160 + 155 + 73 + 58 + 125 + 110 + 56 = 833` wide, and so is the band. The band holds one line of the sheet and one of the period: `8 + 20 + 4 + 17 + 8 = 57`, so `y_t = 64 + 57 + 16 = 137`. The header row is 30 high (`Mon`, `Tue` ... are one line). The rows are `32, 57, 32, 32, 32, 57` high (`Film ran out` has a note that wraps to two lines at size 11, `12 + 17 + 28 = 57`; `Something else` has the same note shape, `Write what happened / on the back`): at `y = 167, 199, 256, 288, 320, 352`; the Total row is at `409`. The first group cell (`Machine`, three rows) is `(32, 167, 96, 121)`, the second (`People`, two rows) `(32, 288, 96, 64)` and the third (no group text, one row) `(32, 352, 96, 57)`. The sums: the totals of the rows are `28, 43, 4, 18, 16` and nothing for `Something else`; the column totals `23, 14, 27, 22, 23`; the grand total `109`; the caption `6 categories, 5 columns, 109 observations`, in a box `(32, 465, 337.95, 28)` (`bottom = 409 + 32 = 441`, `441 + 24 = 465`). The first cell of the first row, `Label jam` at Mon with the count 1: the tally width is 0, content `25`, `x0 = 288 + (155 - 25) / 2 + 3 = 356`, `y0 = 167 + (32 - 16) / 2 = 175`, one stroke `M356,175 L356,191`, the digit `1` at `(362, 167 + 16 + 11 / 3)`.
2. **Every tally from 1 to 20** (`check-tallies`): the table of section 7 is drawn in four rows of five cells; the widest cell, 20 (four groups, `x0 = start + 3`, strokes at 0, 6, 12, 18 then 30 ..., last diagonal ending at `x0 + 111`), makes its column `155` wide.
3. **A blank template** (`check-blank`): no count is written, so every cell and every total is empty, the Total row is its word only, and the caption says `0 observations`.
4. **Columns from the counts** (`check-inferred`): with no `check_columns`, the columns are `Mon`, `Tue`, `Wed` (the first spellings, in order of first appearance); ` MON : 1 ` is the column `Mon`.
5. **Counts that do not fit** (`check-off-sheet`, `check-not-parsed`, `check-fraction`): they are left out of every sum and drawn under the table, as in section 8.
6. **Repeats** (`check-duplicate-category`, `check-duplicate-column`, `check-duplicate-in-row`, `check-unknown-kind`): all drawn; a column written twice in `check_columns` is drawn once and its repeated label is written under the table; a column written twice in one row is added (here 1 + 2 = 3).
7. **No category and no column** (`check-empty`, `check-no-columns`): the band, the header row and the Total row are drawn with the caption `0 categories, 5 columns, 0 observations`; with no label the table has only the category and Total columns.
8. **Zero and big numbers** (`check-zero`, `check-over-20`): a zero is an empty cell but a row whose counts are all 0 shows the total `0`; 21, 100 and 12345 are the digits alone, and their column is as wide as the digits need.
9. **Groups** (`check-groups`): `Machine` and `machine` next to each other are one run; the same group written again later is a new cell; rows with no group have a white empty group cell (one cell for the two consecutive rows).
10. **Long text, a long word, many columns** (`check-long-text`, `check-long-word`, `check-many-columns`): the band, the rows, the group cells and the header row grow by the rules above; a word wider than the space makes its column wider; fourteen columns make the table wide. The night theme (`check-dark`) draws the same scene.

## Open points for the owner

1. **Words in other languages.** The words drawn inside the picture (`Period:`, `Group`, `Category`, `Total`, `Not read`, `Not on the sheet`, `-` and the words of the caption) are fixed English words in the drawing. A reader's language is not yet applied to them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier types).
2. **The picture is moved right when something lies left of the margin.** The picture starts at `x = 32`, so nothing is moved, but the rule for the amount belongs to the view and is not written here.
3. **A view with no element draws nothing.** A sheet with no element at all (not even a note) has nothing to draw.
4. **A very wide table.** Many columns, or a count of 20 in a column, make the table wide; it never wraps to a second row of columns.
5. **A note** keeps the drawing the view gives it, moved to its place; the generic placement of a note in other types is not changed here.
6. **Not in this version:** formulas or cell references, fractions or measurements instead of counts, automatic sorting, Pareto ordering, per-observation timestamps stored separately, validation of observers.
