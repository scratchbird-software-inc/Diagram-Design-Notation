# Rendering: scenario calculations

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`scenarioCalcView` in `graph-profiles.ts`, with the values, the points and the checks in `profiles/src/scenario-calc.ts` and the expression language in `profiles/src/expression.ts`) and the conformance cases whose names
begin `scenario-calc-`. It applies to the profile `scenario.calc@1`, whose rules are in `standard/codex/SCENARIO-CALC-RULES.md`. A scenario calculation shows a small, fully authored calculation: its **inputs**, its **calculations**,
its **named scenarios** (each sets some inputs to other numbers), its **parameter sweeps** and the values that **another tool gave** (observed values). The picture computes **only with the built-in expression language**, draws
**the values it used**, never trusts an observed value and never feeds one back, and judges nothing. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `scenario.calc@1` there is no view option. What is read is, in the order the elements are written:

- An element with the role `object` that **no scenario holds** and whose `x_scenario.kind` is `input` is an **input**: `name` (letters, digits and underscores, not starting with a digit; matched exactly, capital letters counting), `value` (a number: an optional minus, digits with an optional decimal part and an optional exponent; **never an expression**), optional `unit`, optional `note` and an optional title, which is its **label**. An input with an invalid name, with a name already used, with no value or with a value that is not a number is **left out** and written under the picture (section 7); a name that was claimed but has no value is remembered, so that what reads it has no value and says no more.
- An element with the role `object` that no scenario holds and whose `x_scenario.kind` is `calc` is a **calculation**: `name` (the same rule; inputs and calculations share their names, the inputs first), `formula` (the expression), optional `unit`, `note` and label. A calculation with an invalid or repeated name is left out. One whose formula is missing, does not read, reads a name that is not defined, or is part of a cycle **stays in the picture** with the cell `n/a` in every column.
- An element with the role `container` is a **scenario**: its title is its name (a scenario with no title is left out with what it holds), the optional `x_scenario.note` is listed in the notes. Scenarios are taken in the order written and are drawn **after the base column**; two with the same title (ignoring capital letters) are both drawn.
- An element with the role `object` that a scenario holds (the first scenario that lists it holds it) and whose kind is `override` sets one input in that scenario: `input` (the name of an input) and `value` (a number); a second override of the same input in the same scenario, an override of something that is not an input, one with no value or a value that is not a number is left out. Its optional `note` is listed.
- An element with the role `object` whose kind is `observed` is an **observed value**: `calc` (the name of a calculation), `value` (a number, **drawn as written**), `tool` (the name of the tool that gave it, text, drawn) and an optional `note`. Held by a scenario, it belongs to that scenario's column; held by none, to the **base** column. One observed value for a calculation in a column is read; a second is left out.
- An element with the role `object` that no scenario holds and whose kind is `sweep` is a **sweep** (section 6).
- An input, a calculation or a sweep inside a scenario, an override outside every scenario, an object with no kind or another kind and a value that is wrong in the ways above are **not read**; they are written under the picture. A scenario inside a scenario is drawn as a scenario of its own; an object inside an object is read as if it stood outside; both are errors.
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word, rounded up; `whole(text, s)` is the estimate of the whole text, rounded up. Line heights are 17 for size 13, 15 for size 12 and 14 for size 11; the first baseline of a line is its top plus its size.

## 3. The values

The numbers come from `SCENARIO-CALC-RULES.md` and are only restated here.

- **A column** is the base (the inputs as written) or one scenario (the inputs it sets replaced by its overrides). In a column every calculation is computed in an order in which each comes after what it reads. A value that cannot be found (division by zero, the logarithm of a number that is not positive, the square root of a negative number, a result that is not finite, a read of a calculation that was not computed, a cycle, a name with no value) is **not computed**: its cell reads `n/a`.
- **A computed value is drawn with six significant digits**, trailing zeros dropped, a plain minus sign, written plainly from 0.000001 up to (not including) 1e15 and as `1e-7` or `1e+15` outside (never `-0`): 1 / 3 is `0.333333`, 1234567 is `1234570`, 0.0000012345678 is `0.00000123457`. An input, an override and an observed value are drawn **as written**.
- **The difference** of an observed value is `observed value - computed value as drawn` (the computed value rounded to six digits), written with the same six-digit rule and an explicit plus sign when it is positive: `+5.5`, `-0.003333`, `0`; `n/a` when the calculation was not computed.
- **A sweep** takes the base values of the other inputs. By `step` s it has `floor((to - from) / s + 0.000000001) + 1` points, point k being `from + k x s`; by `points` p it has p points, point k being `from + k x (to - from) / (p - 1)`, the last exactly `to`. At most 200 points; more is an error and the sweep is not drawn. Each point is drawn with the six-digit rule.
- **The caption** reads `i inputs, c calculations, s scenarios` (`1 input`, `1 calculation`, `1 scenario`): i the inputs read, c the calculations read, s the scenarios read; the base column is not a scenario.

**Worked numbers** (case `scenario-calc-worked`; inputs `price` 20 USD, `units` 100, `discount` 0.1, `cost` 12 USD; calculations `revenue = price * units * (1 - discount)`, `spend = cost * units`, `profit = revenue - spend`, `margin = profit / revenue`; scenarios `Bigger discount` (`discount` 0.2) and `Lower cost` (`cost` 10)):

| | Base | Bigger discount | Lower cost |
|---|---|---|---|
| revenue | 20 x 100 x 0.9 = 1800 | 20 x 100 x 0.8 = 1600 | 1800 |
| spend | 12 x 100 = 1200 | 1200 | 10 x 100 = 1000 |
| profit | 1800 - 1200 = 600 | 1600 - 1200 = 400 | 1800 - 1000 = 800 |
| margin | 600 / 1800 = 0.333333 | 400 / 1600 = 0.25 | 800 / 1800 = 0.444444 |

Observed values (tool `Spreadsheet`): base margin 0.33, difference 0.33 - 0.333333 = `-0.003333`; Bigger discount profit 400, difference `0`; Lower cost revenue 1805.5, difference 1805.5 - 1800 = `+5.5`. The sweep of `discount` from 0.1 to 0.3 in steps of 0.1 has `floor(0.2 / 0.1 + 0.000000001) + 1 = 3` points; `0.1 + 2 x 0.1` is 0.30000000000000004 and is drawn `0.3`; revenue at that point, 20 x 100 x (1 - 0.30000000000000004), is 1399.9999999999998 and is drawn `1400`; the margin at the three points is 0.333333, 0.25 and 200 / 1400 = `0.142857`.

## 4. The tables

Both the inputs table and the results table, and every sweep table, are built by one rule from a list of cells, each a list of lines (a text, a size and whether it is bold).

- **The width of a column** is `max(64, 12 + max(over every line of the column, heading included, of max(widest(line), min(whole(line), 248))))`: a line is as wide as it is, up to 248, and never narrower than its widest word. `width` of the table is the sum of the columns. The table starts at `x = 32`.
- **The height of a row** is `max(28, 12 + the lines of the tallest cell, each line wrapped at the column width - 12 and counted at its line height)`. Rows follow without a gap, the heading row first.
- **The lines of a cell** start 6 below the top of the row; the first column is written 6 from its left edge; **every other column is centred** (the text anchored in the middle of the cell). In a sweep table the first column is centred too.
- **The style**: a cell is a rounded box (radius 4, outline `#cbd5e1`, 1 wide). The heading row has the fill `#f1f5f9`; the first column of the inputs table and of the results table `#f8fafc`; a plain cell `#ffffff`; **a value set by a scenario** has the fill `#e2e8f0` under a light theme and `#16233a` under a dark one, and its text is bold, so that shading is never the only carrier (the text colour of every cell follows the contrast rule against its fill). Texts are `#1e293b`; a bold text is weight 700.
- **Each row is one item** (as wide as the table), the heading row `scenario-inputs-head`, `scenario-results-head` or `scenario-sweep-n-head` and then `...-row-k`, so a program can find each by its bounds.

**The inputs table** has the heading cells `Input`, `Base` and the title of each scenario (12 bold). A row for each input: the first cell has the name, with the unit in brackets if there is one (`price (USD)`, 12 bold) and under it the label (11) if there is one; each other cell has the value that column uses (12; **bold and shaded when the scenario sets it**), as written. Under the table, when any scenario sets any input, one line (11, `opacity .8`): `A value in bold and shaded is set by the scenario; the others are the base values.`, 4 below the table.
**The results table** has the heading cells `Calculation`, `Base` and the scenario titles. A row for each calculation: the first cell has the name with its unit (12 bold), the label (11) if there is one and `= ` and the formula (11); each other cell has the computed value or `n/a` (12 bold) and, when an observed value belongs to that calculation and column, under it `observed V (tool)` (11) and `difference D` (11).

## 5. The blocks and their places

The caption is a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6) at `x = 32`, `y = 64`, 28 high and `whole(caption, 13) + 16` wide, the text at 13 semi-bold, 8 from the left, baseline 19 down (item `scenario-summary`). The blocks follow, each after a **gap of 16**:

1. When an input is read: the heading `Inputs` (15 bold, 21 high, item `scenario-inputs-heading`), the inputs table and the legend line.
2. When a calculation is read: the heading `Results` (15 bold, 21 high), the results table.
3. For each sweep read, in the order written: the sweep block (section 6).
4. The notes and the lists of what is not drawn (section 7).

The first block starts at `y = 92 + 16 = 108`.

## 6. A sweep

- **The heading** is the text `Label: input from F to T, step S (N points)` or `Label: input from F to T, N points` (12 bold), where Label is the title of the sweep (`Sweep k` for the k-th when it has none), F, T and S are written as authored and N is the number of points; it is wrapped at 640 and is `15 x lines + 6` high (item `scenario-sweep-n-heading`).
- **The table** has the heading cells `input` (with the unit of the input in brackets) and the name of every calculation read (with its unit); a row for each point: the value of the input and the value of each calculation with the six-digit rule, or `n/a` where it was not computed (all 12; the heading cells bold). A sweep of 200 points has 200 rows.
- **The plot** stands to the right of the table, 24 from it, at the top of the table, and is one item `scenario-sweep-n-plot`. It draws **one calculation**, the one named by `plot` (without one: the first calculation read whose formula reads). `ys` are the values that were computed at the points.
  - the y labels are the largest and the smallest of `ys` (11, right-aligned, 6 left of the axis; one label in the middle when they are equal; none when nothing was computed); the left margin is `ml = max(48, 12 + the widest label)`; the plot is `pw = ml + 248 + 16` wide;
  - the title (12 bold) is the plotted calculation with its unit, wrapped at `pw - 16` (`Nothing to plot` when there is none), the first baseline `6 + 12` below the top, 15 between lines; the top margin is `ht = 12 + 15 x lines`;
  - the drawing area starts at `ax = x + ml`, `ay = y + ht` and is 248 wide and 156 high; the axes are a path along its left and bottom edges (`#1e293b`, 1 wide);
  - the x labels are the first and the last value of the input (11, 14 below the area, the first left-aligned at `ax`, the last right-aligned at `ax + 248`); under them the name of the input with its unit (11, centred, wrapped at `pw - 12`, the first baseline 30 below the area, 14 between lines);
  - **the point of value v at the input value x** is at `X = ax + (x - first) / (last - first) x 248` and `Y = ay + 156 - (v - smallest) / (largest - smallest) x 156` (`ay + 78` when they are equal), written to two decimals;
  - **the line** is one path `#2563eb`, 1.5 wide, for each run of consecutive points that were computed (`M X,Y L X,Y ...`); **a point that was not computed ends the run: there is a gap and never a zero**;
  - **a dot** (5 wide, `#2563eb`) stands on each point when there are 40 points or fewer, and always on a point that stands alone;
  - when nothing was computed the area says `no value to plot` (11, centred).
  The plot is `ph = ht + 156 + 22 + 14 x lines of the input name` high.
- The block is as high as the taller of the table and the plot.

## 7. The notes and what is not drawn

- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold, then one line, wrapped at `wide - 24`, size 11, for each, 2 between lines), in this order: for each input in order `name: note`, then for each calculation, then for each scenario `title: note` followed by `title, input: note` for its overrides, then each observed value as `Base, observed calc: note` or `title, observed calc: note`, then each sweep `label: note`.
- **Not drawn** (the same form, the heading `Not drawn`): the lines of everything written but not read or not computed, in the order they are found: elements with no kind, a wrong kind, inputs, calculations, scenarios, overrides, observed values and sweeps that were left out and why, the calculations that could not be computed (`Base: ratio not computed (division by zero)`), and the points of a sweep that could not be computed (`Through zero: inv not computed at 1 of 5 points (first at x = 0: division by zero); the cell reads n/a`).
- `wide = max(whole(caption, 13) + 16, 360, the widest table, the widest sweep table + 24 + its plot, the widest sweep heading line)`.

## 8. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 9. The worked example

Case `scenario-calc-worked` (caption `4 inputs, 4 calculations, 2 scenarios`, 298 wide).
**The inputs table** starts at `y = 108 + 21 = 129`. Its columns are 100, 64, 128 and 95 wide (the first holds `price (USD)` and `discount`, the second `Base`, the third `Bigger discount`, the fourth `Lower cost`), `387` in all; the rows are 28 (heading), 41 (`price`: the name and the label `Selling price`), 28 (`units`), 41 (`discount`, label `Discount`) and 28 (`cost`), so the table ends at `y = 295`; `0.2` is bold and shaded in the third column of the `discount` row and `10` in the fourth column of the `cost` row; the legend line is at `y = 299` (baseline 310).
**The results table**: the heading `Results` at `y = 329`, the table at `y = 350`; the columns are 222, 205, 201 and 220 wide (`848` in all: the widest line of the first column is the formula of `revenue` wrapped at 210, and of the others the observed lines, `observed 1805.5 (Spreadsheet)` among them); the rows are 28 (heading), 55 (`revenue`: the name, then its formula `= price * units * (1 - discount)` on two lines), 41 (`spend`), 55 (`profit`: with the observed value of `Bigger discount`: the value, `observed 400 (Spreadsheet)` and `difference 0` are three lines) and 55 (`margin`: the base column has `observed 0.33 (Spreadsheet)` and `difference -0.003333`). The cell `revenue / Lower cost` reads `1800`, `observed 1805.5 (Spreadsheet)` and `difference +5.5`.
**The sweep**: the heading at `y = 600`, `Discount sweep: discount from 0.1 to 0.3, step 0.1 (3 points)`, one line, 21 high; the table at `y = 621`, columns 80, 119, 103, 108 and 80 wide (`490`), a heading row and three rows of 28; the plot at `x = 546` (`32 + 490 + 24`), `y = 621`, `339` wide (the y labels `0.333333` and `0.142857` are the widest: `ml = 12 + 63 = 75`) and `219` high (`ht = 27`, one title line `margin`, one line for the name `discount`); the line is `M621,648L745,716.25L869,804` (the points of 0.333333, 0.25 and 0.142857 at the inputs 0.1, 0.2 and 0.3) with a dot on each; the block ends at `y = 840`.
The test `project/tests/ddn/verification/rendering-scenario-calc.test.mjs` recomputes these numbers from the cases, with its own expression reader and its own six-digit writer, and finds them in the committed scenes.
