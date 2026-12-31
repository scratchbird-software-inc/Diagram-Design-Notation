# Rendering: stakeholder map

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`stakeholderMap` in `presentation/src/stakeholder-map.ts`, with the values, the places, the tables, the lists and the checks in `profiles/src/stakeholder.ts`) and the conformance cases whose names
begin `stakeholder-`. It applies to the profile `stakeholder.map@1`, whose rules are in `standard/codex/STAKEHOLDER-MAP-RULES.md`. A stakeholder map shows **a grid** of two dimensions the view names with each stakeholder
at the place of **two numbers the author wrote**, **the relationships** between the stakeholders on a second panel, **tables** of the values and of the relationships, and the **concerns** and notes the author wrote.
The picture records what was written: the numbers are **the author's assessment, not a measurement**, and the picture says so. It infers no attitude, names no quadrant, scores nothing and recommends nothing. Every size is a fixed
number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place on the grid or in a table is written in a list under them.

## 1. The input

In a view of `stakeholder.map@1` the options are `x_axis` and `y_axis` (text: the names of the horizontal and the vertical dimension, as written; the defaults are `interest` and `influence`) and `scale_min` and `scale_max` (whole numbers, an optional minus sign and at most 4 digits;
the defaults are 1 and 5). **One scale serves both dimensions.** A scale is used only when `scale_min` is less than `scale_max` and they are at most 10 apart; in every other case (a text that is not a whole number, the wrong order, more than 10 steps) **the scale 1 to 5 is used**, and the values are checked against it. When only one of the two is written the other is its default.

- An element with the role `object` whose `x_stakeholder.kind` is `stakeholder` or is not written is a **stakeholder**; the stakeholders are numbered 1, 2, 3 in the order written. Its title is the name (no title: drawn `Stakeholder k`, k its number). Its parts, all optional: `role` and `concerns` (text), `x` and `y` (the two values), `note` (text). An object with another kind is **not counted** and is written under the lists (section 7).
- A connect with the relation role `assoc` whose `x_stakeholder.kind` is `relation` or not written, with **both ends two different counted stakeholders**, is a **relationship**, numbered R1, R2 in the order written. Its parts: `type` (text), `direction` (`directed` or `undirected`, compared ignoring capital letters and extra spaces; `directed` runs from the first end to the second; anything else, or nothing, is undirected) and `note`. A relationship of another kind, with an end that is not a counted stakeholder, or with both ends the same stakeholder, is not counted and is written under the lists.
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (**left**) and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The values and the places

**A value is read as whole hundredths**: an optional minus sign, at most 6 digits before the point and at most 2 after it (a number, or a text such as `2.5`); `2.5` is 250, `3.50` is 350, `-3` is -300. Anything else (a letter, a comma, 3 decimals, an exponent, more than 6 digits) is **not read**. A value is written back without trailing zeros (`350` is `3.5`, `400` is `4`). A value that is read is **inside the scale** when it is from `scale_min x 100` to `scale_max x 100`.
**A stakeholder is placed** when both its values are read and inside the scale. The cells of the table of stakeholders (section 6) say `not written`, `not read: text` (as written) or `7 (outside the scale)` for a value that is not placed; the stakeholder has **no disc on the grid** but is in the tables and on the circle.
**The plot** is a square 320 wide with **16 left free** at every edge: with `span = scale_max - scale_min`, a value v (in hundredths) is at `px + 16 + (v - min x 100) x 288 / (span x 100)` across and `py + 320 - 16 - (v - min x 100) x 288 / (span x 100)` up, where (px, py) is the top left of the plot, each rounded to two decimals. A tick t is at the same place for the whole value t. **Stakeholders with the same two values share one place**: the discs stand side by side, **26 apart**, centred on the place, in the order written (the k-th of g is moved `(k - (g - 1) / 2) x 26` across).
**The links of a stakeholder** is the number of relationships that have it as an end. **p** is the number of stakeholders, **r** the number of relationships. **The caption** is `p stakeholders, r relationships` (`1 stakeholder`, `1 relationship`).

**Worked numbers** (case `stakeholder-worked`). The scale is 1 to 5, one step is 288 / 4 = **72**. Council has interest 5 and influence 4, Residents 4 and 2, Developer 3 and 5. With `px = 88` and `py = 153` Council is centred at `x = 88 + 16 + 4 x 72 = 392` and `y = 153 + 304 - 3 x 72 = 241`, Residents at (**320**, **385**) and Developer at (**248**, **169**). The links are Council 3, Residents 1, Developer 2; the caption is `3 stakeholders, 3 relationships`. In case `stakeholder-same-place` three stakeholders at (3, 3) stand at `x = 88 + 16 + 2 x 72 = 248` and 26 either side: 222, 248 and 274 (the middle one at 248).

## 4. The caption and the grid

**The caption** stands at `x = 32`, `y = 64`: a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6, 1 wide), 28 high and `whole(caption, 13) + 16` wide, the text at 13 semi-bold, 8 from the left, baseline 19 down. The panels start at `ay = 64 + 28 + 16 = 108`.
**The heading** of the grid is `y_axis by x_axis` (15 bold, baseline `ay + 15`, an item 19 high). Under it, from `ay + 25`, a block of small text (size 11, wrapped at 376, 14 to a line, baseline `11` below the top of its line, an item 376 wide): `y_axis: min at the bottom, max at the top`. **The plot** starts 6 below that block: `py = ay + 25 + height + 6`, `px = 32 + 56 = 88`.
**The plot item** is 400 wide and `8 + 320 + 20 = 348` high, starting at `x = 32`, `y = py - 8`. It draws the square (fill `#ffffff`, outline `#94a3b8`, 1 wide); a pale line (`#cbd5e1`, 1) across and up at every tick; two dashed lines (`6 4`, colour `#64748b`, 1) at the middle of the plot, `px + 160` and `py + 160`; the tick labels (size 11) - first the horizontal ones, centred at the tick with the baseline `py + 320 + 14`, then the vertical ones, right aligned at `px - 6` with the baseline 4 below the tick; and **the four corner labels** (size 11, 75% opacity, wrapped at 148): `low X, high Y` at the top left, `high X, high Y` at the top right, `low X, low Y` at the bottom left, `high X, low Y` at the bottom right (X and Y the names as drawn). A top label starts at the baseline `py + 14`, a bottom label's last line has the baseline `py + 320 - 6`; left labels start 6 from the left edge, right labels end 6 from the right edge. **The corner labels are words only: no quadrant is named, counted or judged.**
**A disc** is a circle 22 across (fill `#dbeafe`, outline `#3b82f6`, 1.5 wide) with its number centred (11 bold, baseline 4 below the centre); under a theme marked dark the fill is `#1e3a5f`. Each placed stakeholder is one item, the discs in the order written.
Under the plot, from `py + 320 + 22`, the block `x_axis: min at the left, max at the right`, then 4 below it the block `Author's assessment; not a measurement.` (size 11, 85% opacity), both 376 wide. The left panel ends at the end of this block.

## 5. The relationships

**The right panel** starts at `bx = 32 + 400 + 32 = 464`. Its heading `Relationships` is 15 bold (baseline `ay + 15`, 19 high); it is drawn when there is at least one stakeholder. With n stakeholders the circle has the radius `R = max(110, 10 x n)` and its centre is `(bx + 11 + R, ay + 25 + 11 + R)`. The k-th stakeholder (k from 0, **all stakeholders, placed or not**) is a disc at the angle `-90 degrees + 360 degrees x k / n` (the first at the top, the others clockwise), each coordinate rounded to two decimals. The panel is `2R + 22` wide and `25 + 22 + 2R` high.
**A line** joins the two discs of a relationship. Let lo and hi be the lower and the higher number of its two ends, A and B their centres, u the unit vector from A to B and `nrm = (-u.y, u.x)`. The relationships of one pair (lo, hi) are taken in the order written; **the first three are drawn**, a later one is in the table and not drawn (warning `SBN-STAKEHOLDER-LIMIT`). The j-th (from 0) of m lines is shifted by `o = (j - (m - 1) / 2) x 8` along `nrm`, and runs from `A + nrm x o + u x t` to `B + nrm x o - u x t` with `t = sqrt(121 - o x o)` (so it ends at the edge of each disc); colour `#64748b` (`#93a8c1` under a dark theme), 1.5 wide. **A directed relationship** has a filled arrowhead (same colour) at the end of its second stakeholder: the tip is that end of the line, the base 10 back along the line, 4 each side.
**A badge** `R k` is a rounded rectangle 30 by 16 (fill `#ffffff`, outline `#cbd5e1`, radius 4) with the text centred (11 bold, baseline 4 below the centre), centred at the middle of the line moved `(j - (m - 1) / 2) x 34` along u. A line is one item: the bounds of the line grown by 5 on every side joined with the badge; its text is the badge. The discs are drawn after the lines.

## 6. The tables

The tables start after the taller panel, `y = ay + max(height of the left panel, height of the right panel)`, each after a gap of **16** from the end of the one above. A table is: a **heading** (15 bold, baseline 15 below its top, an item 19 high); the header row starts 21 below the top of the heading.

- **The columns**: the cell texts are in size 12 and the header texts in size 11 (bold). A column is `max(64, 12 + max(widest of its texts), min(240, 12 + max(whole of its texts)))` wide: as wide as its widest text up to 240, never narrower than its widest word, never narrower than 64. The table is as wide as its columns together. Cells are wrapped at the column width minus 12.
- **The header row** is `max(24, 12 + 14 x (most lines in a header cell))` high. A header cell is a rounded rectangle (fill `#f1f5f9`, outline `#cbd5e1`, radius 4, 1 wide); its lines (11 bold) start 6 from the left, the first baseline `6 + 11` below the top of the row, 14 between lines.
- **A row** is `max(28, 12 + 15 x (most lines in a cell))` high; rows follow without a gap. A cell is a rounded rectangle (fill `#ffffff`, outline `#cbd5e1`, radius 4, 1 wide); its lines (12) start 6 from the left, the first baseline `6 + 12` below the top of the row, 15 between lines. The text is left aligned.
- **Stakeholders**: columns `No.`, `Stakeholder`, `Role`, the name of the horizontal dimension, the name of the vertical dimension, `Links`; one row for each stakeholder in the order written (the role cell is empty when no role is written).
- **Relationships**, drawn when there is a relationship: columns `No.`, `From`, `To`, `Type`, `Direction`; one row for each relationship in the order written: `R1`; the first end as its number, a space and its title; the second end the same; the type (`not written` when absent); `directed, from to` or `undirected`.

## 7. The lists

After the tables, each of these lists that has a line is drawn after a gap of 16: the heading (15 bold) and then one line for each entry, wrapped at `wide - 24` at size 11 (14 per line, 2 between entries), 12 from the left. `wide = max(the width of the panels, the widest table, whole(caption, 13) + 16, 360)`, the panels being `400` wide when there is no stakeholder and `400 + 32 + 2R + 22` otherwise. A list is one item as wide as `wide`, `15 + 6 + (sum over the entries of 14 x lines + 2)` high.

| Heading | Entries, in the order written |
|---|---|
| Concerns | `k. name: concerns` for each stakeholder that has a concerns text |
| Notes | `k. name: note` for each stakeholder with a note, then `R k: note` for each relationship with a note |
| Not drawn | what is written but not counted: `name, kind group: not a stakeholder, not counted`; `Relationship of kind link, type knows: not a relationship, not counted`; `Relationship not drawn, an end is not a stakeholder, type reads`; `Relationship not drawn, both ends are Alpha, type ...`, each with its note when it has one |

**Everything the author wrote is drawn** on the grid, in a table or in these lists; a value that is not read or not inside the scale is drawn as written in the table.

## 8. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 9. Colours

Fills and outlines are the ones named above. **Under a theme marked dark** the fills `#ffffff`, `#f1f5f9` and `#f8fafc` are the surface colours of the theme and the text takes the ink of the theme; the disc fill and the line colour have a deep form (`#1e3a5f`, `#93a8c1`) so that they stay readable (4.5 to 1 or more).

## 10. The worked example

Case `stakeholder-worked` (caption `3 stakeholders, 3 relationships`, 260 wide).
**The grid**: the heading `influence by interest` is at `y = 108`; the block under it is at `y = 133` (14 high, one line `influence: 1 at the bottom, 5 at the top`); the plot item is at `y = 145`, so `py = 153` and `px = 88`. The discs 1, 2, 3 are centred at (392, 241), (320, 385) and (248, 169), their items at (381, 230), (309, 374) and (237, 158), each 22 by 22. The block `interest: 1 at the left, 5 at the right` is at `y = 495` and the words `Author's assessment; not a measurement.` at `y = 513` (14 high); the left panel ends at `y = 527`.
**The circle**: `R = 110`, the centre (585, 254); the discs are at (585, 144), (680.26, 309) and (489.74, 309) (angles -90, 30 and 150 degrees), their items at (574, 133), (669.26, 298) and (478.74, 298). Council and Developer are joined by **two** lines (R1 and R2, `m = 2`), shifted `-4` and `+4`; Residents and Council by one.
**The tables**: Stakeholders at `y = 543` (the left panel ends at 527 and the right at 108 + 25 + 22 + 220 = 375, so 527 + 16), the header row at 564 (26 high) and the rows at 590, 618 and 646 (28 high); the table is 544 wide. Relationships at `y = 690`, the header row at 711 and the rows at 737, 765 and 793; the table is 497 wide. Concerns at `y = 837`.
The test `project/tests/sbn/verification/rendering-stakeholder.test.mjs` recomputes these numbers from the cases, with a model written from this chapter, and finds every item in the committed scenes.
