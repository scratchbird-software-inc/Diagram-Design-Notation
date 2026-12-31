# Rendering: cohort retention matrix

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`cohortRetention` in `graph-profiles.ts`, with the cells, the totals and the checks in `profiles/src/cohort.ts`) and the conformance cases whose names
begin `cohort-` (cases 1857 to 1883). It applies to the profile `cohort.retention@1`, whose rules are in `standard/codex/COHORT-RULES.md`. A cohort retention matrix shows, for each **cohort**
(a group that started together), how many members it had at the start (its **size**) and how many were still counted in each later **period** (the **count**), as a count and a percent in a shaded cell.
The picture records what was written and works out **only percentages**: it never forecasts, never judges a figure good or bad and defines no retention method.
Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the table is written under it.

## 1. The input

In a view of `cohort.retention@1`:

- The view options `period_label` (text, trimmed; when empty or not written, `Period`) and `period_unit` (text, trimmed, optional).
- An element with the role `container` is a **cohort**; its title is the label, `x_cohort.size` its size and the optional `x_cohort.note` is listed in the notes (section 8). Cohorts are taken in the order written. A cohort with a kind other than `cohort` is still a cohort; its kind is drawn as `Kind not read: kind` under its label.
- An element with the role `object` is a **period** when its `x_cohort.kind` is `period` or is not written. It belongs to the first cohort that lists it as a member. It has `x_cohort.period` and `x_cohort.count` (whole numbers, 0 or more) and an optional `x_cohort.note`.
  An object with another kind, an object that no cohort lists, and an object listed by an object are **not counted**; they are written under the table (section 8).
- An element with the role `note` is a **note of the drawing** (section 9).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text.

## 3. The cells, the percents and the totals

- **A cell** is a period of a cohort that has a whole `period` (0 or more) and a whole `count` (0 or more). When a cohort writes the same period number twice, **the first one is the cell** and the later one is written under the table.
  A period with a `period` or `count` that is missing, is not a whole number or is negative is not a cell; it is written under the table.
- **The percent of a cell** is `count / size` rounded to the nearest whole percent, a half rounded up, by whole-number arithmetic: `percent = floor((200 x count + size) / (2 x size))`. A size of 0 gives no percent (`n/a`);
  a cohort whose size is missing or not a whole number also has no percent. A count above the size gives a percent above 100, drawn as it is. The text of a cell is `count (percent%)`, for example `130 (108%)` or `5 (n/a)`.
- **The columns** are every whole number from the smallest to the largest period number of any cell of any cohort. A period number between them that no cohort wrote is still a column. With no cell there is no column.
- **A cell that was not written is blank, never zero.**
- **The row all cohorts**, for each column: `count` is the sum of the counts and `size` the sum of the sizes **over only the cohorts that have a cell in that column and a valid size**; its percent is `count / size` rounded as above (`n/a` when `size` is 0).
- **The caption** is `c cohorts, p periods` (`1 cohort`, `1 period`), c being the number of cohorts and p the number of columns.

**Worked numbers** (case `cohort-uneven`): three cohorts, Alpha of 100 members with counts 100, 60, 40 in periods 0, 1, 2; Beta of 50 with 50 and 30 in periods 0 and 1; Gamma of 200 with 200 in period 0.
The cells are 100 (100%), 60 (60%), 40 (40%); 50 (100%), 30 (60%); 200 (100%). The row all cohorts: period 0 has all three cohorts, (100 + 50 + 200) / (100 + 50 + 200) = 350 of 350 = **100%**;
period 1 has Alpha and Beta, (60 + 30) / (100 + 50) = 90 of 150 = **60%**; period 2 has Alpha only, 40 of 100 = **40%** (Gamma and Beta are not in the sum, because they have no period 2). The caption is `3 cohorts, 3 periods`.
Rounding (case `cohort-rounding`): 1 of 8 is 12.5 and is drawn 13%; 1 of 3 is 33%; 2 of 3 is 67%.

## 4. The sizes

- `nameW = max(120, 12 + max(widest('All cohorts', 13), widest('weighted, cohorts with this period only', 11), widest('Cohort', 11), widest(each label, 13), widest(each Kind-not-read line, 11)))`.
- The size text of a cohort is `n = size`; with a size that is not a whole number, `n = ` and the text as written; with no size, `size not written`. `sizeW = max(72, 12 + max(widest('Size', 11), widest(each size text, 11)))`.
- `colW = max(76, 12 + max(whole(each cell text, 12), whole(each text of the row all cohorts, 12), whole(each period number, 12)))`: **one width for every period column**. The row all cohorts has two texts in a cell: `count (percent%)` and `of size`.
- `tableW = nameW + sizeW + colW x (number of columns)`. The cell of column k starts at `x = 32 + nameW + sizeW + k x colW`.

## 5. The caption and the heading

- The **caption** stands on top: a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6) at `x = 32`, `y = 64`, `28` high and `whole(caption, 13) + 16` wide, the text at 13 bold, 8 from the left, baseline 19 down. Everything else starts at `y = 64 + 28 + 16 = 108`.
- The **period heading** is `label` followed, when a unit is written, by a space and the unit in brackets: `Month (since sign-up)`. It is wrapped at `colW x (number of columns) - 12` at size 11; `head1 = max(24, 12 + 14 x lines)`.
- With columns the heading has two rows: the cells **Cohort** (width nameW) and **Size** (width sizeW) stand over both rows (height `head1 + 24`); the period heading is one cell over all the columns (height `head1`, the text centred); under it each period number is a cell
  `colW` wide and 24 high, centred. Without columns the heading is the two cells, `head1` high. The fill is `#f1f5f9`, the outline `#cbd5e1`, radius 4; the text is 11 bold, 6 from the left, baseline `6 + 11` below the top of the first line, 14 between lines.

## 6. The rows

A row is as high as the largest of `32`, `12 + 17 x (lines of the label at width nameW - 12, size 13)` plus `14 x` (lines of the Kind-not-read text), and `12 + 14 x (lines of the size text)`. Rows follow the heading with no gap, in the order written.
The label cell and the size cell have the fill `#f1f5f9`; the label is 13 bold, 6 from the left, baseline `6 + 13` below the top, 17 between lines; the Kind-not-read text 11 under it; the size text 11, baseline `6 + 11`.
A **blank cell** is a white rounded box (outline `#cbd5e1`). A **cell** is its own item: a rounded box of the row's height and `colW` wide with the **shade** of section 8, and its text centred at the middle of the cell, at size 12, baseline `height / 2 + 4` below the top.

## 7. The row all cohorts

It follows the last row. Its height is the larger of `46` and `12 + 17 x (lines of 'All cohorts' at nameW - 12) + 14 x (lines of 'weighted, cohorts with this period only' at nameW - 12)`. The label cell (fill `#f1f5f9`, as in the heading) holds `All cohorts` (13 bold) and, under it, `weighted, cohorts with this period only` (11).
Its size cell is blank. In each column the cell is shaded by the percent of the column and holds two centred texts: `count (percent%)` at size 12 with baseline `height / 2 - 2`, and under it `of size` at size 11 with baseline `height / 2 + 13`.

## 8. The shade, the legend, the notes and what is not drawn

- **The shade** of a cell is one ramp from 0 to 100 percent. `t = min(100, max(0, exact percent)) / 100`, the exact percent being `100 x count / size` (not the rounded one); each colour channel is `round(a + (b - a) x t)` and the colour is `#rrggbb`.
  Under a **light** theme `a = (200, 224, 242)` and `b = (102, 163, 210)`; under a theme marked dark `a = (10, 36, 60)` and `b = (42, 110, 163)`. A cell with no percent is white. The text of a cell takes the ink of the theme, as all text does, and the two ramps keep it at 4.5 to 1 or more against the cell
  (dark ink on the light ramp, the light ink of `dark`, `night` and `high-contrast-dark` on the dark ramp). **The colour is never the only carrier**: the count and the percent are always written. There is no threshold and no good or bad colour.
- **The legend** follows the last row after a gap of 16: the text `0%`, eleven boxes 22 wide and 16 high shaded at 0, 10, ... 100 percent, the text `100%`, and to the right the text *Shade: the count divided by the size of the cohort, from 0% to 100% (a figure above 100% is shaded as 100%).* wrapped to the width that is left.
- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold, then one line, wrapped at 11, for each): for each cohort in order, `label: note` when it has a note, then `label, period N: note` for each period note of the cohort in the order written (the word before N is the period label in lowercase).
- **Not drawn in the matrix** (a list in the same form): for each cohort `label: title, period P, count C (not read)` or `(written twice)`; then `Outside every cohort: ...` for each period no cohort lists; then `title (kind written: kind)` for each object of another kind.

## 9. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + width + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 10. The worked example

Case `cohort-uneven`, caption `3 cohorts, 3 periods`: `nameW = 120`, `sizeW = 72`, `colW = 98` (the widest cell text is `350 (100%)`, `estimate = (3 x 0.65 + 0.4 + 0.65 + 3 x 0.65 + 0.9 + 0.65) x 12 + 8 = 86`, plus 12), `tableW = 120 + 72 + 3 x 98 = 486`.
The heading is 50 high (`head1 = 26`), the rows are 32 high and stand at `y = 158`, 190 and 222; the row all cohorts stands at `y = 254` and is 85 high (`12 + 17 + 4 x 14`: `All cohorts` is one line and the words under it wrap to four lines at width 108). Alpha's period 1 cell is at `x = 32 + 120 + 72 + 98 = 322`, `y = 158`, 98 wide, 32 high, shaded
`round(200 + (102 - 200) x 0.6)`, `round(224 + (163 - 224) x 0.6)`, `round(242 + (210 - 242) x 0.6)` = (141, 187, 223) = `#8dbbdf`, with the text `60 (60%)` centred at `x = 371`, baseline `158 + 16 + 4 = 178`. The test `project/tests/sbn/verification/rendering-cohort.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
