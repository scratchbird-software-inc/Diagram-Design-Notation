# Rendering: SCOR supply-chain map

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`scorMap` in `scor-map.ts`, with the categories, the counts and the checks in `profiles/src/scor.ts`) and the conformance cases whose names
begin `scor-`. It applies to the profile `scor.map@1`, whose rules are in `standard/codex/SCOR-MAP-RULES.md`. A SCOR map shows **the high-level SCOR DS shape only**: seven fixed process
**categories** in a fixed arrangement, the **sub-processes** the author wrote in each (name, owner, a link text) and the **measures** the author wrote in each (name, value, unit, optional target).
The picture records what was written. It **compares nothing and judges nothing**, it bundles **no SCOR practice, metric, formula or benchmark** and it implies **no SCOR certification**; the seven category names are the only fixed words.
Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `scor.map@1` (there is no view option):

- An element with the role `container` is a **category** when its `x_scor.category` is one of `orchestrate`, `plan`, `order`, `source`, `transform`, `fulfill`, `return` (capital letters and extra white space do not matter) and its `x_scor.kind` is `category` or not written.
  Its title, when written, is drawn under the fixed label (section 4) unless it is the label again ignoring capital letters; an optional `x_scor.note` is listed in the notes (section 9).
  A category with no category word, with a word that is not one of the seven, with a `kind` other than `category`, or written a second time (the first written is read) is **left out with all it holds** and written under the picture (section 9).
- An element with the role `object` that a category lists (the first category that lists it holds it) and whose `x_scor.kind` is `process` or is not written is a **sub-process**: its title is its name, `x_scor.owner` and `x_scor.link` (both optional text) are its owner and its link text, and `x_scor.note` is listed in the notes.
  A sub-process with no name is not read and is written under the picture.
- An element with the role `object` that a category lists and whose `x_scor.kind` is `measure` is a **measure**: its title is its name, `x_scor.value` and the optional `x_scor.target` are numbers (an optional minus, digits and an optional decimal part), `x_scor.unit` is optional text and `x_scor.note` is listed in the notes. A measure with no name is not read and is written under the picture.
  A value that is missing, and a value or a target that is not a number, do not remove the measure: its row says so (section 6).
- A `value`, `unit` or `target` on a sub-process, and an `owner` or `link` on a measure, are not drawn in their place and are written under the picture. An object with another kind, an object listed by no category, a category listed by a category and an object listed by an object are not read and are written under the picture.
- An element with the role `note` is a **note of the drawing** (section 10).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text and numbers

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.
**A number** (a value or a target) is written rounded to two decimals, a half rounded up (`floor(x x 100 + 0.5 + 0.000000001) / 100`), without trailing zeros: `98.456` is `98.46`, `12.5` is `12.5`, `7.0` is `7`. The unit, when written, follows after one space (`12 days`, `93.46 %`) in the value and in the target. The arithmetic is done with ordinary double-precision numbers; only the written numbers are specified, so two programs agree on them.

## 3. The counts and the chips

**The counts**: for each category the number of sub-processes and the number of measures read in it, written `p sub-processes, m measures` (`1 sub-process`, `1 measure`); `not written` for a category that is not written.
**The caption** is `c categories used, s sub-processes, m measures` (`1 category used`, `1 sub-process`, `1 measure`): a category is **used** when it holds at least one sub-process or measure that is read; s and m count what is read, over all categories. Nothing else is derived: no value is compared with a target, no difference or percent is computed.
**A chip** is one sub-process. Its lines are the name (12, semi-bold), then `Owner: ` and the owner when written (11), then `Link: ` and the link text when written (11).
**One width for every chip**: `chipW = max(140, 12 + max(widest(name, 12), widest(owner line, 11), widest(link line, 11)))` over every chip of the map (the lines include their `Owner: ` and `Link: ` words). A chip's lines are wrapped at `chipW - 12`. A chip is `max(32, 12 + 15 x (lines of the name) + 14 x (lines of the owner and of the link))` high. The text stands 6 from the left; the first baseline is `6 + 12` from the top and the next lines follow 15 apart (11-size lines 14 apart, the first one `6 + 15 x (name lines) + 11` from the top).
Fill `#c8e0f2` under a light theme and `#0a243c` under a dark one, outline `#cbd5e1` (1 wide), radius 6.

## 4. The seven boxes

A box has the fixed label (13, bold, baseline 12 + 13 = 25 from the top, 12 from the left), under it the title (12, wrapped at the inner width, 15 per line) when there is one, and under that the counts (11, wrapped at the inner width, 14 per line, drawn at 80 percent). The inner width is the box width minus 24.
`headerH = 12 + 17 + 15 x (title lines) + 14 x (count lines)`. The chips start `8` under the header; the baseline of the first title line is `y + 12 + 17 + 12 = y + 41`, and of the first count line `y + 12 + 17 + 15 x (title lines) + 11`.
**A box is as high as** `headerH + 8 + (the heights of the rows of chips) + 8 x (rows - 1) + 12`, or `headerH + 12` with no chip. A written category is a rounded box (radius 6) with the fill `#f1f5f9` and the outline `#94a3b8` (1.5 wide); a category that is not written has the fill `#ffffff` and the outline `#cbd5e1` (1 wide).
**In a block of the chain** (Order, Source, Transform, Fulfill) the chips stand one under the other, `blockW = chipW + 24` wide, 12 from the left. **In a band** (Orchestrate, Plan, Return) the box is `chainW` wide and the chips stand in rows of `per = max(1, floor((chainW - 24 + 8) / (chipW + 8)))`, 8 apart, each 12 from the left plus `(chipW + 8)` for every chip before it in the row; a row of chips is as high as its highest chip, rows are 8 apart, and the chips of a row are aligned at the top.

## 5. The arrangement

`chainW = 4 x blockW + 3 x 36`. From the top: the caption (a rounded box, fill `#f8fafc`, outline `#94a3b8`, radius 6, at `x = 32`, `y = 64`, 28 high and `whole(caption, 13) + 16` wide, the text at 13 bold, 8 from the left, baseline 19 down); then **16** below it **Orchestrate** at `y = 108`; **16** below it **Plan**; **16** below it the chain, the four blocks Order, Source, Transform and Fulfill from left to right at `x = 32 + i x (blockW + 36)`, all **as high as the highest of the four**; **32** below the chain **Return**. All the bands start at `x = 32`.
**The arrows** (slate `#475569`, a light grey `#cbd5e1` under a dark theme, 1.5 wide): three arrows between the blocks of the chain, each at the middle of the height of the chain, from 6 to the right of a block to 6 to the left of the next (a line to 10 before the end, then a filled triangle 10 long and 10 wide); and one arrow **under the chain**, 16 below it, running **back** from 6 inside the right end of the chain to 6 inside the left end, its head pointing left. The three are items `scor-arrow-0` to `scor-arrow-2`, the last `scor-arrow-return`.

## 6. The measures table

Drawn when at least one measure is read, 16 under Return. A heading `Measures` (15, bold) and the sentence `Value and target are written side by side as the author wrote them. Nothing is compared.` (11, 80 percent, wrapped at `wide0 - 24`, `wide0 = max(chainW, whole(caption, 13) + 16, 360)`); it is `15 + 6 + 14 x lines` high. The heading row starts 6 under it.
**Four columns**: Category (the fixed label), Measure (its name), Value, Target; each `max(96, 12 + max(widest(heading, 11), widest(each cell, 12)))` wide, side by side from `x = 32`. The heading row is 28 high, each cell a rounded box (radius 4, fill `#f1f5f9`, outline `#cbd5e1`) with the heading at 11 bold, 6 from the left, baseline 18 down.
**A row for each measure**, in the order of the categories (Orchestrate first) and then the order written, rows with no gap. A row is `max(28, 12 + 15 x (the most lines of a cell, each wrapped at its column width - 12))` high; its cells have the fill `#ffffff` and the outline `#cbd5e1`; the text is at 12 (the name semi-bold), 6 from the left, the first baseline `6 + 12` down, 15 between lines.
The **value cell** reads the number and the unit (`12 days`), or `no value written` when the value is missing, or `not read: ` and the text as written when it is not a number. The **target cell** reads the same, or nothing when no target is written.

## 7. The items

The caption, then the boxes of Orchestrate, Plan, Order, Source, Transform and Fulfill (items `scor-orchestrate`, `scor-plan`, `scor-order`, `scor-source`, `scor-transform`, `scor-fulfill`; each holds its box and its header lines), the three arrows, the arrow back, the box of Return (`scor-return`), the heading of the measures, the heading row and each row of the table (one item, as wide as the table), the notes and what is not drawn are separate items in this order; **the chips come last**, so that they stand over their boxes.

## 8. The worked example

Case `scor-worked` (caption `4 categories used, 4 sub-processes, 2 measures`): Plan holds Demand plan; Order holds Receive orders; Source holds Buy stocked items, Receive goods and the measure Supplier lead time; Fulfill holds the measure Delivered on the promised day (93.456 %, target 95 %). Orchestrate, Transform and Return are not written.
**The caption** `4 categories used, 4 sub-processes, 2 measures` is `whole(caption, 13) + 16 = 368 + 16 = 384` wide. **The counts**: Orchestrate, Transform and Return say `not written`; Plan `1 sub-process, 0 measures`; Order the same; Source `2 sub-processes, 1 measure`; Fulfill `0 sub-processes, 1 measure`.
**The chip width.** The widest word of any chip line is `wiki/source/stocked` (the link text of Buy stocked items, size 11): 19 characters, 2 of them `i` (0.4) and 17 others (0.65), so `(2 x 0.4 + 17 x 0.65) x 11 + 8 = 138.35`, which rounds up to 139. So `chipW = max(140, 12 + 139) = 151`, `blockW = 151 + 24 = 175` and `chainW = 4 x 175 + 3 x 36 = 808`; a band is 808 wide, its inner width 784.
**The chips.** Demand plan: one name line, `Owner: Ana Reyes` (one line) and `Link: wiki/plan/demand`, which does not fit in `151 - 12 = 139` and wraps after `Link:` to two lines: `12 + 15 + 14 x 3 = 69` high. Buy stocked items is the same, 69 high; Receive goods has a name and an owner line, `12 + 15 + 14 = 41` high; Receive orders is 69 high.
**The boxes.** Orchestrate: `headerH = 12 + 17 + 14 = 43` (the label and one count line), no chip, so `43 + 12 = 55` high, at `y = 108`. Plan: `headerH = 43`, one row of one chip: `43 + 8 + 69 + 12 = 132` high, at `y = 108 + 55 + 16 = 179`. The chain starts at `y = 179 + 132 + 16 = 327`. The count text of Source (`2 sub-processes, 1 measure`) does not fit the inner width `175 - 24 = 151` and wraps to two lines, so its `headerH = 12 + 17 + 28 = 57`; its chips stand one under the other: `57 + (8 + 69 + 8 + 41) + 12 = 195`. Order is `57 + 8 + 69 + 12 = 146` high and Transform and Fulfill are lower still, so **all four blocks are as high as the highest, 195**. The blocks stand at `x = 32`, `243`, `454` and `665` (`32 + i x 211`). Return stands at `y = 327 + 195 + 32 = 554`, 55 high, so the map ends at `y = 609`.
**The arrows.** The middle of the chain is `y = 327 + 195 / 2 = 424.5`. The first arrow runs from `x = 32 + 175 + 6 = 213` to `x = 243 - 6 = 237`, its item is 24 wide and 10 high at `y = 419.5`; the others at `x = 424` and `x = 635`. The arrow back runs at `y = 327 + 195 + 16 = 538`, from `x = 32 + 808 - 6 = 834` to `x = 38`, its item is 796 wide.
**One chip in place.** The chip of Demand plan is at `x = 32 + 12 = 44`, `y = 179 + 43 + 8 = 230`, 151 wide and 69 high; the name is at `x = 50`, baseline `230 + 6 + 12 = 248`; `Owner: Ana Reyes` has the baseline `230 + 6 + 15 + 11 = 262`; `Link:` 276 and `wiki/plan/demand` 290.
**The measures table.** The heading starts at `y = 609 + 16 = 625` and is `15 + 6 + 14 = 35` high (the sentence fits one line of the width 808 - 24); the heading row is at `y = 625 + 35 + 6 = 666`, 28 high. All four columns are the minimum 96 wide, so the table is 384 wide and its columns start at `x = 32`, `128`, `224` and `320`. The first row (Source) is at `y = 694`: the name `Supplier lead time` wraps at `96 - 12 = 84` into `Supplier` and `lead time`, so the row is `12 + 15 x 2 = 42` high; the text `Supplier` is at `x = 134`, baseline `694 + 6 + 12 = 712` and `lead time` at 727; the value `12 days` is at `x = 230` and the target `10 days` at `x = 326`, both at baseline 712. The second row (Fulfill) is at `y = 736`: the name wraps into four lines (`Delivered`, `on the`, `promised`, `day`), so it is `12 + 15 x 4 = 72` high; its value reads `93.46 %` (93.456 rounded) and its target `95 %`. The table ends at `y = 808`. Nothing says that 12 is more than 10 or that 93.46 is under 95.

## 9. The notes and what is not drawn

- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold, then one line, wrapped at `wide - 24`, size 11, for each, 2 between lines), in the order of the categories: for each written category its note (`Source: text`), then for each sub-process with a note `Source, Name: text`, then for each measure with a note `Source, Name: text`.
- **Not drawn** (a list in the same form, the heading `Not drawn`), in the order the lines are found: a category inside a category or an object inside an object (not read); an object listed by no category; a category left out with all it holds (`Category left out with all it holds: Title (the reason)`: no category written, category not read, `Source` already written above, kind written); a sub-process or a measure with no name; an object with a kind that is not read; and the fields written on the wrong kind of element (`Not read on a sub-process, so not drawn: value, unit (Name in Source)`).
  `wide = max(wide0, tableW)`. The lines of a list follow the table, 16 under it (or under Return when there is none).

## 10. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

The test `project/tests/sbn/verification/rendering-scor.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
