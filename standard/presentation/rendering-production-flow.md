# Rendering: production and fulfilment flow

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`productionFlow` in `production-flow.ts`, with the steps, the counts and the checks in `profiles/src/production.ts`) and the conformance cases whose names
begin `production-`. It applies to the profile `production.flow@1`, whose rules are in `standard/codex/PRODUCTION-FLOW-RULES.md`. A production flow shows **a plan as ordered steps**, the **constraints** the author wrote
for each step, the **work records** attached to the steps as cards with a status, the **observed handoffs** between steps with their counts, and a **table** of the work records by status for each step with the work in progress.
The picture records what was written and counts it: it **schedules nothing, sequences nothing, optimises nothing and controls no machine**. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `production.flow@1` (it has no options of its own):

- An element with the role `container` is a **step**; its title is its name and the optional `x_production.note` is listed in the notes (section 8). Steps are taken **in the order written** and stand left to right in that order. A step with no title and no name, and a step whose title is the same as an earlier one ignoring capital letters and extra white space, are **not read**; they are written under the picture (section 8), with their note and the title and note of every element they hold.
- An element with the role `object` that the step lists as a member (the first step that lists it holds it) and whose `x_production.kind` is `constraint` is a **constraint**: `x_production.type` (one of `capacity`, `material`, `time`, `other`, written exactly so) and its title, the text. An optional `x_production.note` is listed in the notes.
- An element with the role `object` held by a step with `x_production.kind` `work` is a **work record**: its title is the **item**, `x_production.id` the id, `x_production.quantity` a number, `x_production.status` one of `planned`, `in-progress`, `blocked`, `done` (lower case, written exactly so) and `x_production.as_of` a date written `YYYY-MM-DD`. An optional `x_production.note`.
  Work records are taken in the order written. **Every work record of a step that is read is drawn as a card**, whatever is wrong with it.
  The record is **counted** (section 3) when its status is one of the four words and no earlier work record has the same id (compared ignoring capital letters). A record that is not counted is listed under the picture.
  A **quantity** is read when it is digits with an optional decimal part; a **date** is read when it is written `YYYY-MM-DD` and is a day of the calendar (the 29th of February is read only in a leap year). What is not read is drawn as written, with ` (not read)` after it.
- An element with the role `object` that no step lists and whose `x_production.kind` is `handoff` is a **handoff**: `x_production.from` and `x_production.to` (the titles of two different steps that are read, matched ignoring capital letters and extra white space) and `x_production.count` (digits only: a whole number, not negative). An optional `x_production.note`.
  A handoff whose `from` or `to` is missing or is not a step that is read, whose two ends are the same step, whose count is missing or not read, or that repeats the ordered pair of an earlier handoff, is **not drawn** and is written under the picture. Handoffs are taken in the order written.
- A constraint or a work record that no step lists, a handoff held by a step, an object inside an object, a step inside a step (it is read as a step of its own, after the outer one), an object with another kind and an object with no kind are **not read**; they are written under the picture (section 8).
- An element with the role `note` is a **note of the drawing** (section 9).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The counts

For each step, from the work records that are **counted**:

| Value | Is |
|---|---|
| the count of a status | the number of counted records of the step with that word, for `planned`, `in-progress`, `blocked`, `done` |
| Total | the sum of the four counts |
| WIP (work in progress) | the count of `in-progress` plus the count of `blocked` |
| Handed in | the sum of the counts of the drawn handoffs whose `to` is the step |
| Handed out | the sum of the counts of the drawn handoffs whose `from` is the step |

The **last row** (All steps) is the sum of each of these over the steps, except that its two handoff cells are both the sum of the counts of every handoff drawn. Counts are whole numbers written in digits. Nothing is compared, scheduled or judged: the picture does not check that what goes out is what comes in.
**The caption** is `s steps, w work records, h handoffs` (`1 step`, `1 work record`, `1 handoff`): s the steps that are read, w the cards drawn (counted or not), h the handoffs drawn.
A **quantity** is written rounded to two decimals, a half rounded up (`floor(x x 100 + 0.5 + 0.000000001) / 100`), without trailing zeros: `40`, `12.5`, `1234567.89`.
The **caption**, the **table** and the **work in progress line** are the only derived texts. The arithmetic is done with ordinary double-precision numbers; only the written values are specified, so two programs agree on them.

## 4. The columns

The steps stand left to right, the first at `x = 32`; the column of step i is at `x = 32 + i x (colW + gap)`. The row of columns starts at `yS = 108 + laneH` (section 5).

- **The text of a card** has five parts: the **id** (12, bold; `no id` when it is not written), the **item** (12; `no item`), `Quantity ` and the quantity (11; `Quantity not written`), the **status** (11: the word, or the word written followed by ` (not read)`, or `status not written`) and the **date** (11: `as of ` and the date, followed by ` (not read)` when it is not read, or `no date`). Each part is wrapped at `textW = cardW - 18` and a card is `12 + 15 x (lines of the id and the item) + 4 + 14 x (lines of the other three)` high.
  The **text of a constraint** is the type word, then `: `, then the text (`capacity: Two saws, 40 frames a day`); with no type it is the text alone, with no text the type alone, with neither `no type and no text`. It is wrapped at `innerW = colW - 36`, size 11.
- **One width for every column**: `colW = max(190, need)`, `need` being, over every step, `24 + widest(title, 13)`; for every constraint `36 + widest(its text, 11)`; and for every card `42 + max(widest of its id, its item, its quantity part, its status part and its date part)` (12 for the id and the item, 11 for the rest). So no word is ever split. `cardW = colW - 24`.
- **The header** is `hh = max(40, 12 + 17 x (the most lines of a step title wrapped at colW - 24, size 13))` high, the same for every step. The column is a rounded box (radius 8, outline `#94a3b8`, 1.5 wide, fill `#f8fafc`) from `yS` to `yS + colH`; the header is a rounded box (same outline, fill `#e2e8f0`) from `yS` to `yS + hh`, with the title (13, bold) at `x + 12`, first baseline `yS + 6 + 13`, 17 between lines.
- **The constraint box** of a step that has constraints is a rounded box (radius 4, outline `#cbd5e1`, 1 wide, fill `#ffffff`) at `x + 12`, `y = yS + hh + 8`, `colW - 24` wide and `12 + 14 x (all the lines of its constraints) + 2 x (the number of constraints - 1)` high; the text (11) at `x + 18`, the first baseline `6 + 11` below the top of the box, 14 between lines and 2 more between one constraint and the next. `band` is the height of the highest constraint box of the plan (0 when no step has a constraint).
- **The cards** of a step stand one under the other from `yCards = yS + hh + 8 + (band + 8 when band is not 0)`, 8 apart, each at `x + 12`, `cardW` wide. A card is a rounded box (radius 4, outline 1.5 wide) with a **stripe**, a rectangle 6 wide from 1 below its top to 1 above its bottom at its left edge, in the outline colour. The text is at `x + 24`: the first baseline `6 + 12` below the top of the card, 15 between lines of the id and the item, then a gap of 4, then the first baseline of the small lines `11` below, 14 between lines.
  **Colours of the status** (fill, outline and stripe): `planned` `#e2e8f0`, `#94a3b8`; `in-progress` `#dbeafe`, `#3b82f6`; `blocked` `#fee2e2`, `#dc2626`; `done` `#dcfce7`, `#16a34a`. A card whose status is not read has the fill `#ffffff`, the outline and stripe `#94a3b8` and a dashed outline (`4 3`). The status is **always also written as text**, so no meaning rests on a colour. **Under a theme marked dark** the theme repairs white, the two palest greys and the ink; the fills no theme repairs take their deep form: `planned` `#16233a`, `in-progress` `#1e3a5f`, `blocked` `#5b1f1f`, `done` `#1a3d2b` (outlines and stripes unchanged), the header and every heavy cell of the table `#16233a` instead of `#e2e8f0`, and the arrows and their heads `#93a8c1` instead of `#64748b`.
- **The height of the columns** is the same for every step: `colH = (yCards - yS) + (the height of the longest stack of cards, cards plus 8 between them) + 12`.

## 5. The handoffs

A handoff between **neighbours going right** (to = from + 1) is a **straight arrow in the gap**. Every other handoff (backward, or skipping a step) is a **bracket over the steps**.
**The gap** is `gap = max(72, whole(each straight handoff's count, 12) + 16)`, the same between every two columns.
**A straight arrow** runs at `y = yS + hh / 2` from the right edge of the column of `from` to the left edge of the column of `to`, a line 1.5 wide in `#64748b` that stops 10 short of the tip, and a filled head (10 long, 8 wide). Its **count label** is a rounded box (radius 4, outline `#cbd5e1`, fill `#ffffff`) `whole(count, 12)` wide and 18 high, centred on the middle of the arrow with its centre 14 above the line, with the count (12 bold, centred, baseline 4 below the centre of the box).
**The brackets** are numbered k = 0, 1, … in order of their **span** (the number of steps from `from` to `to`, whichever way), the shortest first, equal spans in the order written. With L brackets, `laneH = 22 x L + 8` (0 when L is 0) and the lane of bracket k is the line `ly = yS - 19 - 22 x k`; the picture is moved down by `laneH`. Bracket k starts at the top of the header of `from` at `sx = centre of that column + 10 x (k - (L - 1) / 2)`, goes up to `ly`, across to `ex = centre of the column of to + the same offset`, and down to 10 above the top of the header of `to`, where a head points down (a path 1.5 wide in `#64748b`, `M sx,yS V ly H ex V yS-10`). Its count label is as above, centred at `((sx + ex) / 2, ly)`.
Handoffs are drawn after the columns. A bracket may cross another bracket; nothing is routed around anything.

## 6. The table

It stands at `x = 32`, `yT = yS + colH + 24`. The heading `Work records by status` (13 bold, baseline 13 below `yT`, rounded to the line: the box is 15 high) is followed, 6 below it, by the table.

- **The columns** are `Step` and then `planned`, `in-progress`, `blocked`, `done`, `Total`, `WIP`, `Handed in`, `Handed out`. **The name column** is `nameW = max(120, 12 + max(widest(each row name, 12), widest('Step', 11)))`. **One width for every number column**: `nw = max(56, 12 + max(widest(each heading, 11), whole(each number, 12)))`. `tw = nameW + 8 x nw`.
- **The heading row** is `hT = max(24, 12 + 14 x (the most lines of a heading wrapped at nw - 12, size 11))` high; each heading is centred (11 bold, baselines `6 + 11` and 14 apart); the cell `Step` is at 6 from the left. Cells have the fill `#f1f5f9`, the outline `#cbd5e1`, radius 4, 1 wide.
- **A row** is `max(28, 12 + 15 x (lines of the step title wrapped at nameW - 12, size 12))` high, one for each step read and then the row `All steps`. The name (12, semi-bold, 6 from the left, baseline `6 + 12`, 15 between lines) and each number (12, centred, baseline `height / 2 + 4`; `Total` and `WIP` bold). The cells of the last row are bold with the fill `#e2e8f0`, the outline `#94a3b8` and 1.5 wide; all others `#ffffff` and `#cbd5e1`.
- Under the last row, 8 below, the **work in progress line**: `Work in progress: n (a in-progress + b blocked)` (12 bold, baseline 12 below its top), wrapped at `max(tw, 360) - 12`.

## 7. The items

The caption, each column (with its header and its constraint box), each card, each handoff (arrow or bracket, with its label), the heading of the table, the heading row, each row of the table and the work in progress line are separate items, in this order (the caption; the columns; the cards; the handoffs; the table), so a program can find each by its bounds.

## 8. The notes and what is not drawn

- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold, then one line, wrapped at `wide - 24`, size 11, for each, 2 between lines), in this order: the note of each step, `step: note`, in order; then, step by step in order, for each constraint or work record that has a note, in the order written in the step, `step, constraint text: note` or `step, id: note` (`step, constraint: note` when the constraint has no text; the item when the record has no id); then for each handoff with a note `Handoff from to: note`.
- **Not drawn** (a list in the same form, the heading `Not drawn`): the lines the rules name, in the order they are found: an element with no kind or another kind, an element held by the wrong parent, a step left out, a record that is not counted and why (`Not counted (status not read: shipped): W-1`, `Not counted (status not written): W-4`, `Not counted (same id as an earlier record): W-1`), a handoff left out (`Handoff left out: Cutting to Shipping (count 5)`, with its note after a colon when it has one; for a step left out, `Step left out (same title as another): Cutting`, its note after a colon, and one line `In the step left out: item` for each element it held, with its note).
  `wide = max(rowW, tw, whole(caption, 13) + 16, 360)` with `rowW = (steps) x colW + (steps - 1) x gap`.

## 9. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 10. The worked example

Case `production-worked`: three steps, Cutting (records A1, A2 done, A3 in-progress), Assembly (B1 in-progress, B2 and B3 blocked, B4 planned) and Packing (C1 and C2 planned), nine work records, and three handoffs: Cutting to Assembly 30, Assembly to Packing 12 and Packing to Cutting 3 (backward). The caption is `3 steps, 9 work records, 3 handoffs` (`whole(caption, 13) + 16 = 294` wide).
**The counts** (section 3): Cutting 0 planned, 1 in-progress, 0 blocked, 2 done, total 3, WIP 1 + 0 = **1**; Assembly 1, 1, 2, 0, total 4, WIP 1 + 2 = **3**; Packing 2, 0, 0, 0, total 2, WIP **0**. All steps: planned 0 + 1 + 2 = 3, in-progress 1 + 1 + 0 = 2, blocked 0 + 2 + 0 = 2, done 2 + 0 + 0 = 2, total **9**, WIP 2 + 2 = **4**. Handed in: Cutting 3 (from Packing), Assembly 30, Packing 12; handed out: Cutting 30, Assembly 12, Packing 3; the last row reads 45 and 45.
**The sizes**: no constraint, so `band = 0`; the widest word needs `24 + widest('Assembly', 13)` and the cards `42 + 84 = 126` (the widest word of a card is the status `in-progress`, 84 at size 11; `2026-03-04` is 80), under the minimum, so `colW = 190` and `cardW = 166`. The two straight arrows have counts of two digits, `whole('30', 12) + 16 = 40`, so `gap = 72`. One bracket (Packing to Cutting, span 2), so `laneH = 22 + 8 = 30` and `yS = 108 + 30 = 138`. The titles are one line, so `hh = 40`; every card has its id, its item, `Quantity n`, the status and the date on one line each, `12 + 15 x 2 + 4 + 14 x 3 = 88` high; the stacks are `3 x 88 + 16 = 280`, `4 x 88 + 24 = 376` and `2 x 88 + 8 = 184`; `yCards = 138 + 40 + 8 = 186` and `colH = 48 + 376 + 12 = 436`.
**The handoffs**: the columns are at `x = 32`, `294` and `556`. Cutting to Assembly runs at `y = 138 + 20 = 158` from `x = 222` to `x = 294`, its label centred at `x = 258`, count baseline `158 - 14 + 4 = 148`. The bracket Packing to Cutting has `k = 0`, `L = 1`, offset 0, `ly = 138 - 19 = 119`, `sx = 556 + 95 = 651`, `ex = 32 + 95 = 127`: the path `M651,138V119H127V128`, its label centred at `(389, 119)`.
**The table**: `yT = 138 + 436 + 24 = 598`; `nameW = 120`; the widest heading word `in-progress` (11) is `84`, so `nw = 12 + 84 = 96` and `tw = 120 + 8 x 96 = 888`; `hT = 12 + 14 = 26`; the first row starts at `598 + 15 + 6 + 26 = 645`, each row is 28 high (645, 673, 701, 729) and the table ends at 757; the work in progress line `Work in progress: 4 (2 in-progress + 2 blocked)` has its baseline at `757 + 8 + 12 = 777`.
The test `project/tests/ddn/verification/rendering-production.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
