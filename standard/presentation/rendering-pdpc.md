# Rendering: process decision program charts

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`pdpcChart` in `graph-profiles.ts`, with the kinds and counts in `profiles/src/pdpc.ts`) and the conformance cases whose names begin
`pdpc-` (cases 821 to 835). It applies to the profile `pdpc.chart@1`, whose rules are in `standard/codex/PDPC-RULES.md`. A process
decision program chart is the objective at the top, the planned steps in a row beneath it, and under each step the failures and
countermeasures the author listed. The top row is placed by the tree layout of `rendering-layout.md` (section 5); everything under it
is stacked by the arithmetic below. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `pdpc.chart@1`:

- An element with the role `object` is a **node**. Its `x_pdpc.kind` is `objective`, `step`, `failure` or `countermeasure`; a node with
  no kind is a `step`. A node may set `x_pdpc.note` (text); a countermeasure may set `x_pdpc.feasible` (`yes` or `no`). A `feasible` on
  any other kind, or any other word, is not drawn.
- A connector with the relation role `assoc` between two nodes is a **link**, written from the parent to the child. A link to something
  that is not a node is ignored. A link repeated between the same two nodes in the same direction counts once.
- An element with the role `note` is a **note** (section 9).

The **parent** of a failure is the first node of kind `step` linked to it, and the parent of a countermeasure is the first node of kind
`failure` linked to it (the order of the links as written). The order of the steps, of the failures under a step and of the
countermeasures under a failure is the order the elements are written. The first node of kind `objective` is **the objective**.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are
relative to it. After the drawing, the view moves the whole picture right by a transform on each item when something would lie left of
its margin of 20; the rule belongs to the view and is not repeated here (open point 2). The primitives are not moved.

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most
characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin).
Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is
never split; a text with no words is one empty line, which draws nothing.

## 3. The size of a box

The padding is **10**. Each kind has a width, a title size and line height, a smallest height, an **indent** and a **mark space**:

| Kind | Width | Title size / line | Smallest height | Indent | Mark space |
|---|---|---|---|---|---|
| objective | 300 | 15 / 19 | 52 | 0 | 0 |
| step | 232 | 14 / 18 | 56 | 0 | 0 |
| failure | 208 | 13 / 17 | 40 | 24 | 0 |
| countermeasure | 184 | 12 / 15 | 34 | 48 | 26 |

The limit for text is `width − 2 × 10 − mark space`. The title is wrapped at its size into `t` lines; a note is wrapped at size 11
(line height 14) into `k` lines. The height is `max(smallest height, 10 + line × t + (4 + 14 × k when there is a note) + (4 + 14 on a step) + 10)`:
the extra `4 + 14` on a step is its count line (section 5). Every right edge of a column is the same: step `x + 232`, failure `(x + 24) + 208`,
countermeasure `(x + 48) + 184`.

## 4. The top row

The cells are placed by the tree layout of `rendering-layout.md` with the **objective** (when there is one) and every **step**: each is a
cell 232 wide and 48 high, `gap` 48, `row_gap` 56, direction down, and a link from the objective to each step in the order the steps are
written (whatever links are written). With `n` steps, step `i` (from 0) has its left edge at `frame.x + 32 + 280 × i` (a cell plus the gap)
and the objective's cell is centred over the steps: its left edge is `frame.x + 32 + 280 × (n − 1) / 2`. The top of the layout is
`top = frame.y + 64`.

- The **objective** box is 300 wide, so its left edge is the cell's left edge `− 34`; its top is `top`.
- The **steps** all have their top at `rowTop = top + objective height + 56` (`top` when there is no objective), each with its own height;
  `rowHeight` is the tallest step.

## 5. A box

A box is a rounded rectangle, corner radius 8. Its colours: the objective is filled `#eff6ff`, outlined `#1d4ed8`, 2.5 wide; a step is
filled `#ffffff`, outlined `#64748b`; a failure is filled `#fef2f2`, outlined `#b91c1c`; a countermeasure is filled `#f0fdf4`, outlined
`#15803d`; all but the objective are 1.5 wide. The text is drawn from the top down, the cursor `c` starting at `y + 10`: title line `j` at
`(x + 10, c + size + line × j)`, weight 700 on the objective, 600 on a step, 400 otherwise; then `c = c + line × t`; the note, line `j`, at
`(x + 10, c + 4 + 11 + 14 × j)`, size 11, opacity 0.7, then `c = c + 4 + 14 × k`. A **step** then draws its count at `(x + 10, c + 4 + 11)`, size
11, weight 600, opacity 0.85: `Failures listed: n`, where `n` is the number of different failures linked from the step (`0` when
there are none; the count says what was written, not that nothing is missing).

The **feasible mark** of a countermeasure is centred on `(mx, my) = (x + 184 − 10 − 9, y + 10 + 9)`. `yes` is an ellipse of 16 by 16 at
`(mx − 8, my − 8)` with no fill, outlined `#15803d`, 2 wide. `no` is two lines, `(mx − 6, my − 6)` to `(mx + 6, my + 6)` and
`(mx − 6, my + 6)` to `(mx + 6, my − 6)`, `#b91c1c`, 2 wide. Absent: no mark. The mark is the author's judgement: it does not change the box.

## 6. The stacks

Under each step is its column: the failures linked from the step, each followed by its countermeasures, in order. The first box has its top
at `rowTop + rowHeight + 28`; each box after it is `14` below the one before. A box's left edge is the step's left edge plus its indent
(section 3). So a failure is 24 right of its step and a countermeasure 48 right of it.

A node that hangs under nothing right (a failure with no step, a countermeasure with no failure, any objective after the first) goes in
one more column, at `x = (the largest step right edge) + 48` (`frame.x + 32` when there are no steps), its top at `rowTop` (`top` when there
are no steps), stacked the same way in the order written, each failure followed by its countermeasures, each box at the column's `x` plus its indent.

## 7. Links and sequence arrows

Each link is drawn once, behind the boxes, in the order written. 1.5 wide, `#64748b`, no fill:

- **Objective to step**: `M sx,sy V bar H ex V ey` where `sx` is the middle of the objective, `sy` its bottom, `bar = sy + 28`, `ex` the middle of the
  step and `ey` its top.
- **Step to failure and failure to countermeasure**: `M sx,sy V ey H cx` where `sx` is the parent's `x + 12`, `sy` its bottom, `ey` the middle of the
  child's height and `cx` the child's left edge. Several children share the rail.
- **Any other link** (reported as an error): a dashed line, `4 3`, `#b91c1c`, from the middle of the bottom of its start to the middle of the top of
  its end.

The **sequence arrows** join neighbouring steps in the order written: at `y = rowTop + 28`, from the right edge of a step `x0` to the left edge of
the next `x1` (always 48 apart): a line `M x0,y L x1 − 8,y` and a filled triangle (`#64748b`) with the tip at `(x1, y)` and the corners
`(x1 − 8, y − 4)` and `(x1 − 8, y + 4)`.

## 8. The caption

The caption is a rounded rectangle `(left, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, where `left` is
the smallest box x, `bottom` the largest `y + height` and `estimate` that of the text at size 13. The text is `n steps, f possible failures, c countermeasures`
(`1 step`, `1 possible failure`, `1 countermeasure` when the number is 1) at `(left + 8, bottom + 24 + 19)`, size 13, weight 600. The numbers count the
nodes of each kind, whatever their links. The caption claims nothing about whether the list is complete.

## 9. Colours, notes and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the
places do not change. A note stands at `x = right + 24`, `y = top`, 220 wide and as high as the note, where `right` is the largest box `x + width` and `top`
the smallest box `y`; the next note is 20 below.

## 10. What the drawing does not say

The drawing shows what the author wrote. It does not say the failures are all the failures, does not say a countermeasure works, does not score or
rank anything and draws nothing for a step with no failure except `Failures listed: 0`. The warnings of the rules file are diagnostics; the picture is
the same with or without them.

## 11. Worked examples, recomputed by a test

All come from the conformance cases `pdpc-*`, tested by `rendering-pdpc.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **The smallest chart** (`pdpc-small`): the objective `Open the new warehouse on 1 March` at size 15 wraps at 280 into `Open the new warehouse on 1` and `March`
   (`t = 2`), so its height is `10 + 19 × 2 + 10 = 58`. With one step, the cell is at `x = 32` and the objective at `32 − 34 = −2`, `y = 64`. `rowTop = 64 + 58 + 56 = 178`. The step `Sign the
   lease` is one line: `10 + 18 + 4 + 14 + 10 = 56`, at `(32, 178)`; its title is at `(42, 202)` (`178 + 10 + 14`) and `Failures listed: 0` at `(42, 221)` (`c = 178 + 10 + 18 = 206`, `206 + 4 + 11 = 221`).
   The link is `M148,122V150H148V178` (the middle of both is `x = 148`, `bar = 122 + 28`). The caption is at `(−2, 258)`: `1 step, 0 possible failures, 0 countermeasures`.
2. **Three steps** (`pdpc-three-steps`): the steps are at `x = 32, 312, 592`; the third wraps to two lines and is `10 + 36 + 4 + 14 + 10 = 74` high, so `rowHeight = 74` and the stacks start at
   `178 + 74 + 28 = 280`. The objective is at `(278, 64)`: `32 + 280 × 2 / 2 − 34`. Under the first step: `The landlord signs late` at `(56, 280, 208 × 40)`, then its countermeasure at `(80, 334)`
   (`280 + 40 + 14`), three lines at size 12, `10 + 45 + 10 = 65` high, with the circle for yes at `(237, 345)` (`mx = 80 + 184 − 19 = 245`, `my = 334 + 19 = 353`). Under the second step the failure `The racking arrives
   two weeks late` is `10 + 34 + 10 = 54` high, its first countermeasure is at `y = 280 + 54 + 14 = 348` (a note of two lines: `10 + 45 + 4 + 28 + 10 = 97` high) and the second at `348 + 97 + 14 = 459`, with the cross at `(519,472)–(531,484)`. The rail from the second step to its failure is `M324,234V307H336`
   (`312 + 12`, the step's bottom, the middle of the failure `280 + 27`, the failure's left edge). The sequence arrows are `M264,206L304,206` with the head tip at `(312, 206)`, and `M544,206L584,206`. The caption is at `(32, 580)` (`bottom = 556`): `3 steps, 4 possible failures, 5 countermeasures`.
3. **The three marks** (`pdpc-feasible`): yes is an ellipse, no is two crossing lines, absent is the box alone.
4. **A step with no failures** (`pdpc-no-failures`): the second and third steps show `Failures listed: 0`, there is no warning and nothing is drawn under them.
5. **A failure with no countermeasure** (`pdpc-uncovered`): drawn as written, with its warning in the report only.
6. **The errors** (`pdpc-straight`, `pdpc-two-parents`, `pdpc-cycle`, `pdpc-two-objectives`): a countermeasure linked straight to a step has no failure parent, so it goes in the extra column and its link is a dashed red line; a failure linked from two
   steps hangs under the first and both links are drawn; links in a circle are drawn as written; a second objective goes in the extra column.
7. **No objective** (`pdpc-no-objective`): the steps stand at `top = 64` with their arrows. **Marks that are not read** (`pdpc-feasible-warning`) are not drawn. **An orphan** (`pdpc-orphan`) goes in the extra column with what hangs under it.
8. **Long text** (`pdpc-long-titles`): every text wraps at its limit; the row starts below the tallest step. **A note** (`pdpc-note`) and **the night theme** (`pdpc-dark`): the note at `x = right + 24`, and the same places.

## Open points for the owner

1. **Words in other languages.** `Failures listed:`, `step(s)`, `possible failure(s)` and `countermeasure(s)` are fixed English words in the drawing. A reader's language is not yet applied to
   them; DDN has no general way to translate words drawn inside a picture (the same open point as for the SIPOC headings, the PDCA stage titles, the DMAIC phase names, the Eight Disciplines panel
   names, the Five whys words, the A3 section names, the force-field words and the interrelationship words).
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **No routing around boxes.** The rails run inside the indent, so they do not cross boxes in a well-formed chart; a link the rules do not allow may cross boxes.
4. **Not in this version:** completeness or sufficiency checking, risk scoring, proof that countermeasures work, time scheduling, several objectives on one page, linking countermeasures back into steps.
