# Rendering: emissions inventory

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`emissionsInventory` in `presentation/src/emissions-inventory.ts`, with the arithmetic, the tables, the lists and the checks in `profiles/src/emissions.ts`) and the conformance cases whose names
begin `emissions-`. It applies to the profile `emissions.inventory@1`, whose rules are in `standard/codex/EMISSIONS-INVENTORY-RULES.md`. An emissions inventory shows **the boundary** the author wrote, **a table of the activities**
with the multiplication across each row, **the totals** per scope and overall, **a table of the factors** with their sources, and **lists** of how the numbers were computed, what could not be computed and what was not counted.
The picture records **the author's arithmetic**, and says so: it supplies no factor, converts no unit, and reports, certifies, compares and judges nothing. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a text that has no place in a table is written in a list under them.

## 1. The input

In a view of `emissions.inventory@1` the options are `organisation` and `approach` (text, drawn as written), `period_start` and `period_end` (dates written year-month-day). A **factor** is an `object` of kind `factor` with a `value` (kg CO2e for one unit), `per`
(that unit), `source` and `year`; an **activity** is an `object` of kind `activity` with a `scope` (1, 2 or 3), an `amount`, a `unit` and `evidence`; an activity uses a factor through an `assoc` of kind `uses` from the activity to the factor. At most **40 activities**
and **20 factors** are counted, in the order written. Elements with the role `note` stand to the right (section 8). Titles, units and kinds are compared ignoring capital letters and extra spaces. An element with no kind, or a kind that is neither `activity` nor `factor`, is not counted.

## 2. Counting text and arithmetic

**Counting text** is the label estimate: each character counts 1 if it is outside the Latin range (code above U+024F), 0.9 for `M W @ # %`, 0.4 for `i l . , ' : ;` and a space, and 0.65 for any other; the width of a text is the sum times the font size, plus 8.
**To wrap** a text at a limit, take its words (split at spaces) and put each on the current line unless the line, with a space and the word, would be wider than the limit; a word wider than the limit stands alone and is never split.

**A number** is read only when it is digits with an optional decimal point (no sign, no exponent, no comma, no thousands mark), written either as a number or as a text: an **amount** has at most 12 digits before the point and 3 after it, a **factor value** at most 6 before and 6 after.
All arithmetic is **exact**, on whole numbers: the amount is a whole number of thousandths, the factor value a whole number of millionths, their product a whole number of **billionths of a kilogram** CO2e. It is written in full with no trailing zeros (`8868.8`, `0.092`, `0` for zero).
**Tonnes** are the kilograms divided by 1000 and **rounded half away from zero to three decimals**: with k the kilograms in billionths, the thousandths of a tonne are `floor((k + 500000000) / 1000000000)`; they are always written with three decimals (`8.869`, `0.000`).
**A total adds the unrounded kilograms** of its activities and rounds **once**: the kilograms of the total are written in full, the tonnes are rounded from the sum, never summed from rounded tonnes.
**An activity is computed** when it uses a factor, its amount and the factor value are read, and its unit equals the unit (`per`) of its factor (compared ignoring capital letters and extra spaces; nothing is converted); otherwise its two result cells say `not computed`, and it is not in the sums.
Texts of the cells: a missing value is `not written`; a value that is not read is `not read: ` and the text as written; a missing amount unit is `(no unit written)`; the factor cell is `F1: 0.184 kg CO2e per kWh` (the number of the factor, its value written back, `kg CO2e per`, its `per`), or `no factor`.

**Worked numbers** (case `emissions-worked`). Natural gas 0.184 kg CO2e per kWh and Diesel 2.68 per litre. Oven gas 48200 kWh: 48200 x 0.184 = 8868.8 kg, 8.8688 t, drawn **8.869**. Delivery van 3150.5 litre: 3150.5 x 2.68 = 8443.34 kg, 8.44334 t, drawn **8.443**. Pilot light 0.5 kWh: 0.5 x 0.184 = 0.092 kg, 0.000092 t, drawn **0.000**.
Scope 1: 8868.8 + 8443.34 + 0.092 = **17312.232 kg**, 17.312232 t, drawn **17.312**. In case `emissions-rounding` two activities of 0.4 kg are 0.000 t each, and their total of 0.8 kg is **0.001 t**: the total is not the sum of the drawn tonnes.

## 3. The caption and the boundary

**The caption** stands at `x = 32`, `y = 64`: a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6, 1 wide), 28 high and `whole(caption, 13) + 16` wide, the text at `x + 8`, baseline `y + 19`, size 13, weight 600. It reads `n activities, m factors` (`1 activity`, `1 factor`).
Every block from here on stands after a gap of 16 under the one before it. **A heading** is a text of size 15, bold, at `x = 32`, baseline 15 below the top of its item (19 high, `whole(text, 15)` wide); the block it names starts 21 under the top of the heading.
**The boundary** has the heading `Boundary` and then one panel: a rounded rectangle (fill `#ffffff`, outline `#cbd5e1`, radius 4, 1 wide) 640 wide. In it three lines, each wrapped at 640 - 24 = 616 (size 12, 15 per line), each starting 12 from the left, the first baseline 6 + 12 below the top and 15 between lines:
`Organisation: ` and the organisation, `Period: ` and the two dates joined by ` to `, `Approach: ` and the approach. A missing value is `not written`; a date that is not a real date is `not read: ` and the text; a date is a real date when it is year-month-day with a month of 1 to 12 and a day that exists in that month (leap years counted).
The panel is `12 + 15 x (lines)` high. **Under the panel**, 4 below it, the words `Documentation of the author's arithmetic.` (size 11, opacity .85, baseline 11 below the top of a 14 high item, 640 wide).

## 4. The tables

Three tables follow, each with a heading and then a header row and its rows, each row **one item as wide as the table**. A table with no row is not drawn (the table of the activities is not drawn when there is no activity; the table of the factors when there is no factor; **the totals table always has rows**).
**Column widths.** For a column with the header h and the cells c: `width = max(64, 12 + max(widest word of h at 11, widest word of each c at 12), min(240, 12 + max(whole(h, 11), whole(each c, 12))))`. A cell is wrapped at `width - 12`; a long word widens its column beyond 240.
**The header row** is `max(24, 12 + 14 x (the most lines of a header))` high; each header cell is a rounded rectangle (fill `#f1f5f9`, outline `#cbd5e1`, radius 4) with its text bold at size 11, 6 from the left, the first baseline 6 + 11 below the top and 14 per line.
**A row** is `max(28, 12 + 15 x (the most lines of a cell))` high; each cell is a rounded rectangle (fill `#ffffff`, outline `#cbd5e1`, radius 4) with its text at size 12, 6 from the left, the first baseline 6 + 12 below the top and 15 per line. **The last row of the totals table** (Total) has the fill `#f1f5f9` and its text bold.

| Table | Columns | A row |
|---|---|---|
| Activities | `No.`, `Activity`, `Scope`, `Amount`, `x Factor`, `= kg CO2e`, `= t CO2e`, `Evidence` | `A1`; the title (`Activity 2` when it has none); the scope, `not written` or `not read: 4`; the amount written back and a space and the unit; the factor cell; the kilograms; the tonnes; the evidence |
| Totals | `Scope`, `Activities`, `Computed`, `kg CO2e`, `t CO2e` | `Scope 1`, `Scope 2`, `Scope 3`, then `No valid scope` **only when an activity with a missing or wrong scope was computed**, then `Total`; the number of activities in it, how many were computed, the sum in kilograms, the tonnes rounded once |
| Factors | `No.`, `Factor`, `Value (kg CO2e)`, `per`, `Source`, `Year`, `Used by` | `F1`; the title (`Factor 2` when it has none); the value written back; the unit; the source; the year; the number of activities that use it. A missing unit or source is `not written` |

## 5. The lists

Under the tables each of these lists that has a line is drawn after a gap of 16: the heading (15 bold) and then one line for each entry, wrapped at `wide - 24` at size 11 (14 per line, 2 between entries), 12 from the left. `wide = max(the widest table, whole(caption, 13) + 16, 640, 360)`.
A list is one item as wide as `wide`, `15 + 6 + (sum over the entries of 14 x lines + 2)` high.

| Heading | Entries, in the order written |
|---|---|
| How it is computed | always the three sentences: `Each value is the amount times the factor value, in kg CO2e (kilograms of carbon dioxide equivalent).` `Tonnes (t CO2e) are kg CO2e divided by 1000, rounded half away from zero to three decimals.` `A total adds the unrounded kg CO2e of its activities and rounds once. Nothing is converted between units.` |
| Not computed | for each activity that was not computed, in the order written: `A2 Staff commuting: no factor`; `A1 Shop: the unit MWh differs from the factor's kWh, no conversion`; `A3 Name: the amount is not read`; `A3 Name: the factor value is not read` |
| Not counted | what is written but not counted: `Name: no kind written, not counted`; `Name, kind asset: not an activity or a factor, not counted`; `Name, factor: more than 20 factors, not counted`; `Name, activity: more than 40 activities, not counted`; `Link of kind causes: not a use link, not counted`; `Use link not counted: it does not run from an activity to a factor`; `A to F2: the activity already uses F1, not counted` (with the titles) |

**Everything the author wrote is drawn**: the boundary in the panel, each activity and factor in its table, a link in the factor cell, and what is not counted in the last list. A use link is not drawn as a line.

## 6. Colours

Fills and outlines are the ones named above; no colour carries a meaning (nothing is red or green, no total is highlighted by colour). **Under a theme marked dark** the fills `#ffffff`, `#f1f5f9` and `#f8fafc` are the surface colours of the theme and the text takes the ink of the theme.

## 7. Limits

More than 40 activities or 20 factors is an error (`SBN-EMISSIONS-LIMIT`): the first 40 and 20 are drawn and counted, the others are written under `Not counted` and are in no number. A use link that ends at an element that is not counted (the 41st activity, say) is written there too, as a use link that does not run from an activity to a factor. At most 12 + 3 digits in an amount and 6 + 6 in a factor value make every product a whole number of at most 27 digits.

## 8. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 9. The worked example

Case `emissions-worked` (caption `3 activities, 2 factors`, 196 wide). **The boundary**: the heading at `y = 108`, the panel at `y = 129` (640 by 57, three lines), the words at `y = 190`. **The activities**: the heading at `y = 220`, the header row at 241 (26 high), the rows at 267 (42 high: the evidence of the first activity wraps to two lines), 309 and 337 (28 high). The columns are 64, 105, 64, 102, 198, 79, 72 and 240 wide, the table 924.
**The totals**: the heading at `y = 381`, the header row at 402, the rows at 428, 456, 484 and 512 (28 high), the table 386 wide. **The factors**: the heading at `y = 556`, the header row at 577, the rows at 603 and 631, the table 665 wide. **The list** `How it is computed` at `y = 675`, 924 wide and 69 high. No other list is drawn.
The test `project/tests/sbn/verification/rendering-emissions.test.mjs` recomputes these numbers from the cases, with a model written from this chapter, and finds every item in the committed scenes.
