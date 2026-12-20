# Rendering: spaghetti diagram

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`spagDiagram` in `graph-profiles.ts`, with the alternatives, the lengths and the checks in `profiles/src/spag.ts`) and the conformance cases whose names
begin `spag-` (cases 1271 to 1300). It applies to the profile `spag.diagram@1`, whose rules are in `standard/codex/SPAG-RULES.md`. A spaghetti diagram shows the paths that people,
materials or documents travelled over a layout (a floor plan or a yard), **as the author drew them**: places at the positions the author gave, a numbered arrow for each step, and a table with the length of each alternative.
The picture records what was written: it never measures real movement, never optimises a route, never names a longest, shortest or best alternative, and never claims a physical distance unless the author wrote a calibration (`spag_scale`).
Every size is a fixed number, a position the author wrote, or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `spag.diagram@1`:

- The view options `spag_scale` (a number above 0, or text that reads as one), `spag_unit` (text, trimmed) and `spag_note` (text, trimmed): section 3 and section 6.
- An element with the role `object` is a **place** when its `x_spag.kind` is `place` or is not written. Its title is the place name. Its **position** is `position.x`, `position.y` of its appearance (the top-left corner, in drawing units; both numbers are needed) and its **size** is `size.width`, `size.height` (each a number above 0; **140** wide and **56** high when not written). An object with another kind is **not a place** and is written under the table (section 8).
- A connect with the relation role `assoc` is a **step** when its `x_spag.kind` is `step` or is not written, from its first end to its second. `x_spag.path` (trimmed text) names its alternative, `x_spag.order` orders it and `x_spag.note` is a note. A step whose kind is another word, whose end is not a place, or whose two ends are the same place is **not read**: it is not drawn and not counted, and is written under the table.
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
is one empty line, which draws nothing. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text.

## 3. Alternatives, order and length

- The **alternatives** are the distinct `path` names of the steps that are read, compared ignoring capital letters and extra spaces (a name is trimmed, lowercased and its white space made one space); a step with no `path` belongs to the unnamed alternative, written `(unnamed)`. They are taken in the order their first step is written. The name drawn is the first one written.
- The **order of a step** is its `order` when that is a whole number; otherwise (no `order`, or a value that is not a whole number) it is the position of the step among the steps of its alternative in the order written, counted from 1. The steps of an alternative are sorted by that number; steps with the same number keep the order written. The **step number** `n` drawn on a step is its position after sorting, counted from 1.
- The **centre** of a place is `(x + width / 2, y + height / 2)` from the position and size the author wrote. A place with no position has no centre.
- The **length of a step** is the distance between the centres of its two places, `sqrt(dx^2 + dy^2)`, in drawing units; a step with an end that has no centre is **not measured**.
- The **length of an alternative** is the sum of the lengths of its measured steps. Its **places** are the number of distinct places its steps start or end at. Its **steps** are the number of its steps.
- **Writing a number**: `round(n x 100) / 100` (half up), written in the shortest decimal form (no trailing zeros, no point for a whole number).
- **The length text**: with `spag_scale` written as a number above 0 (or text that reads as one), `number(length x spag_scale)` followed by a space and `spag_unit` when it is written; otherwise `number(length)` followed by ` drawing units (uncalibrated)`. When some steps are not measured, ` (k steps not measured)` (`1 step`) follows; when no step is measured the text is `not measured`.
- **The caption** is `p places, a alternatives, s steps` (`1 place`, `1 alternative`, `1 step`): p counts the places, a the alternatives and s the steps that are read.

## 4. The places

- The places that have no position stand in a row under the others: the first at the smallest `x` of the places that have one (0 when none has) and at `y = (the largest bottom edge, y + height, of those places, or 0) + 40`, each next one `24` to the right of the last one's right edge, all with their own size.
- The **drawn box** of a place keeps its centre `(cx, cy)`. Its width is `max(width, ceil(widest(title, 12)) + 16)`. The title is wrapped at the box width minus 16 (12, bold 600), 15 per line; the height is `max(height, 16 + 15 x lines)`. The box is `cx - w / 2`, `cy - h / 2`, `w`, `h`: a rounded rectangle (radius 6, fill `#f8fafc`, outline `#64748b` 1.5 wide). The lines are centred on `cx`; the first baseline is `cy - 15 x lines / 2 + 12 - 1`, each next one 15 lower. An empty title draws no text.
- The **plan** is the frame of the picture: `minX`, `minY`, `maxX`, `maxY` are the extremes of the drawn boxes; the plan is `max(360, maxX - minX + 32)` wide and `max(200, maxY - minY + 32)` high (120 high when there is no place), a rounded rectangle (radius 6, no fill, outline `#94a3b8` 1 wide). **The drawn position of a point of the layout** is `(left + X - (minX - 16), planTop + Y - (minY - 16))`, `left = 32`: the layout is moved so that the plan's top left lands on (left, planTop). Distances do not change.

## 5. The steps

For a step from the place A to the place B (drawn centres `a` and `b`):

1. **Side by side.** The steps between the same two places, **in either direction** and in any alternative, are taken in the order written, `k` from 0, `m` of them. Let `first` be the place written first of the two and `second` the other (by the order the places are written), `u` the unit vector from `first` to `second` and `nrm = (-u.y, u.x)`. The offset is `(k - (m - 1) / 2) x 20`. The line runs from `a + nrm x offset` to `b + nrm x offset`; let `d` be its unit direction and `len` its length. (Two places with the same centre have no direction: the step is not drawn and is written under the table, section 8.)
2. **Facing edges.** The part of the line inside the drawn box of A is cut off at the point where the line leaves it (`t0`, counted from the start), and the part inside the drawn box of B at the point where it enters it (`t1`). A line that misses a box (a large offset) is cut by that box grown by `|offset|` on every side. When `t1 - t0` is less than 20, the whole line from `a` to `b` is used (`t0 = 0`, `t1 = len`).
3. **Arrowhead.** The tip is the point at `t1`; the head is a filled triangle (fill and outline the colour of the alternative, outline 1 wide) with its base 10 back from the tip (`base = tip - 10 d`) and its corners 4 either side of the base: the path is `tip`, `(base.x - d.y x 4, base.y + d.x x 4)`, `(base.x + d.y x 4, base.y - d.x x 4)`, closed. The line is drawn from the point at `t0` to the base, 2 wide, in the colour and dash of the alternative.
4. **Number.** At the middle of the visible part (between the points at `t0` and `t1`) a circle of radius 9 (fill `#f8fafc`, outline the colour 1.5 wide) holds the step number (10, bold 700, centred, baseline 3.5 below the middle).
5. **Style.** The alternative number `i` (from 0) takes colour `#337DB7`, `#34976E`, `#AC6538`, `#8259B1`, `#967421`, `#347D8E` and dash `none`, `8 5`, `2 4`, `10 4 2 4`, `16 6`, `10 4 2 4 2 4` by `i mod 6`.

The item of a step has the bounds of its line, its tip and its circle. Several lines can cross: the numbers of lines that cross at their middle can touch; the author changes a position to separate them. No program moves a number.

## 6. The note, the legend and the table

- **The note** (`spag_note`, wrapped at `limit`, 12, opacity 0.8, 15 per line, baseline 12 below the line's top) is drawn first at `y = 64`; the plan starts `8` under it (at `y = 64` when there is no note).
- **`limit`** is `max(contentW, 360)`, `contentW = max(planW, tableW)`.
- Under the plan, 16 below it, **a line** `No place is written` or `No step is written` (14, opacity 0.7) when there is no place or no step.
- **The legend**, 16 below, lists the alternatives in order, one row each: a sample line 36 long in the colour and dash, with an arrowhead (tip at 36, base 10 back, 4 either side) at the row's vertical centre, then the name (12, wrapped at `limit - 52`, 15 per line) 46 from the left. A row is `max(18, 15 x lines)` high. Under the rows, 4 below, two lines of 11 (opacity 0.8, 14 per line): `The number on a line is the order of the step in its alternative. Steps between the same two places are drawn side by side.` (wrapped at `limit`).
- **The table**, 16 below the legend, has four columns: `Alternative`, `Steps`, `Places`, `Length`. `nameW = max(120, ceil(max(widest(Alternative, 11), widest of the names at 12)) + 12, min(260, ceil(max whole(name, 12)) + 12))`; each number column is `max(56, ceil(max(whole(head, 11), whole of the values at 12)) + 12)`. The header row is 28 high; a row is `max(28, 15 x lines + 13)` high, the name wrapped at `nameW - 12`. Every cell is a rounded rectangle (radius 4, outline `#cbd5e1` 1 wide, fill `#f1f5f9` for the header and `#ffffff` for the rows). The header words are 11 bold, the name column's left-aligned 6 from the cell's left and the others right-aligned 6 from its right, centred vertically (baseline `row height / 2 + 11 / 3`); a name line is at `6 + 12 - 1` plus 15 per line; the other cells are 12, right-aligned 6 from the right edge, baseline `row height / 2 + 12 / 3`. The table is not drawn when there is no alternative.

## 7. Under the table, the caption and the notes

- **Under the table**, 16 below it (or below the legend or the plan when there is no table), one block of lines (11, opacity 0.8, wrapped at `limit`, 14 per line) in this order: `Not a place, title: kind word` for each object of another kind; `Step not read (reason): from to to` (a missing title is `-`; the reason is `kind word`, `an end is not a place` or `from a place to itself`); `Step n of name joins two places at the same position and is not drawn: A to B`; for each step with a note, in the order of the table, `name, step n, A to B: note`; and `No position is written, so these places stand in a row under the plan and no length is measured for a step that touches them: A, B` when a place has none.
- **The caption** is a rounded rectangle (radius 6, `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `whole(caption, 13) + 16` wide, 24 below the last block, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand 24 to the right of the widest block, from `y = 64`, 220 wide, 20 apart.

## 8. A worked example: the full diagram (`spag-full`)

Six places of the default size 140 by 56: Goods in (40, 300), Shelves (330, 40), Pack bench (330, 300), Label printer (640, 40), Dispatch (640, 300), Office (640, 190). `spag_scale 0.05`, `spag_unit m`, and a note. The centres are (110, 328), (400, 68), (400, 328), (710, 68), (710, 328) and (710, 218). The extremes are `minX = 40`, `maxX = 780`, `minY = 40`, `maxY = 356`, so the plan is 772 wide (740 + 32) and 348 high (316 + 32), at (32, 87) under the one-line note (64 + 15 + 8). The layout moves by `dx = 32 - (40 - 16) = 8` and `dy = 87 - (40 - 16) = 63`, so Goods in is the box at (48, 363).

The **current** alternative has 7 steps: Goods in to Shelves, to Pack bench, to Label printer, back to Pack bench, to Dispatch, to Office, to Goods in. Its lengths are 389.49, 260, 404.58, 404.58, 310, 110 and 609.96 drawing units: 2488.68 in all, times 0.05 is `124.43 m`. It visits 6 places. The **proposed** alternative has 4 steps (Goods in, Shelves, Pack bench, Dispatch, Office): 389.49 + 260 + 310 + 110 = 1069.49, times 0.05 is `53.47 m`, 5 places. The caption is `6 places, 2 alternatives, 11 steps`. Nothing says which is better.

The first step of `current` (Goods in to Shelves) shares its two places with the first step of `proposed`: `m = 2`, offsets -10 and 10. The line of `current` runs between the facing edges of the two boxes; the number 1 stands at the middle of the visible part. `rendering-spaghetti.test.mjs` recomputes the places, the steps, the table and the caption from the conformance cases and compares them with the committed scenes.

## 9. Side by side and missing positions

`spag-same-pair` draws four steps between two places (two alternatives, both directions): `m = 4`, offsets -30, -10, 10 and 30. The places are 120 high there, so every line meets the box; with a 56 high box the outer lines would miss it and the grown box of section 5 would cut them. `spag-no-position` has two places with no position: they stand in the row under the plan, a step that touches one is drawn but not measured, and the table says `19 m (2 steps not measured)` for the alternative that has two such steps among its three.

## 10. The night theme

The pale fills become the background colour of the theme and the text takes the theme's ink; the outlines, the lines and the arrowheads (strong colours) are kept. `spag-dark` is `spag-full` under the night theme and has the same geometry.
