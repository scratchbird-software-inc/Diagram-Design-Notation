# Rendering: quality plan

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`qplanSheet` in `graph-profiles.ts`, with the steps, the lists, the links and the checks in `profiles/src/qplan.ts`) and the conformance cases whose names
begin `qplan-` (cases 1301 to 1326). It applies to the profile `qplan.sheet@1`, whose rules are in `standard/codex/QPLAN-RULES.md`. A quality plan lists the steps of a process in order
and, for each step, the characteristics to be controlled, the method, the acceptance criterion, the owner and the evidence kept, **as the author wrote them**. The picture never certifies a plan,
never says that a criterion was met and computes no coverage, completeness, pass or fail. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: columns and rows grow, nothing is cut.

## 1. The input

In a view of `qplan.sheet@1`:

- The view options `plan` (text, trimmed) and `qplan_scope` (text, trimmed): section 5.
- An element with the role `object` is a **step**, in the order written (an `x_qplan.kind` other than `step` is an error but the element is still a step). Its title is the name of the step. `x_qplan.number` (text, trimmed, or a number: its digits), `owner` and `note` (text, trimmed) and the four lists `characteristics`, `methods`, `criteria`, `evidence` (section 3).
- A connect with the relation role `sysml.trace` from one step to a **later** step is a **link** (section 3). Other connects are not drawn.
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text.

## 3. Lists, numbers, controls and links

- A **list** text is split at **every** semicolon (also inside brackets) and each item is trimmed. Empty items at the end are dropped; an empty item in the middle is kept. The four lists of a step are aligned by position: item k of each list is in **row k** of the step.
- The **rows** of a step are as many as the longest of its four lists. A step with four empty lists has no row but is drawn with one row of height 28 (section 6).
- The **number** of the step is its `number` when one is written, otherwise its **position among all steps in the order written, counted from 1**.
- The **controls** of a step are its non-empty `characteristics` items. The **caption** is `s steps, c controls` (`1 step`, `1 control`): s counts the steps, c the controls of all steps.
- A **link** is kept when both ends are steps, they differ, the end comes **later** in the order written than the start, and the same pair was not kept before. Kept links are numbered from 1 in the order written; a link that is not kept is not drawn and not counted.

## 4. The columns

Six columns, left to right: **Step**, **Characteristic**, **Method**, **Acceptance criterion**, **Owner**, **Evidence**. The widths are at least `160, 160, 140, 160, 110, 140`; each is
also at least `widest(heading, 11) + 12` and `widest(word, size) + 12` for every word it holds: in Step the number and the title (13) and the note (11), in Owner the owner (12), in the others each item (12).
`tableW` is the sum. With `k` kept links there is a **flow column** of width `flowW = 16 + 22 x (k - 1) + 9 + 12` (0 when there are no links) between `left` and the table, so the table starts at `tableX = left + flowW`.
The columns stand side by side from `tableX`.

## 5. The band and the head

- **The band** is drawn when `plan` or `qplan_scope` is written. Its width is `bandW = max(flowW + tableW, 360, widest(plan, 16) + 24, widest("Scope: " + scope, 13) + 24)`. The plan is wrapped at `bandW - 24` (16, bold 700, 20 per line), then `Scope: ` and the scope (13, wrapped at `bandW - 24`, 17 per line). Its height is `8 + 20 x planLines + 4 (when both are written) + 17 x scopeLines + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top); the first plan baseline is 8 + 16 below its top, the first scope baseline is 13 below the end of the plan lines and the 4. The head starts 16 under the band (at `top` when there is no band).
- **The head** is one row of six cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide) at the column positions. Its height is `max(28, 12 + 14 x lines)` where `lines` is the most lines a heading takes when wrapped at its column width minus 12 (11, bold 700, 14 per line). A heading line is 6 from the left of its cell with baseline `6 + 11 + 14 x j` below the top.

## 6. The blocks

A step is one block, starting where the previous one ended (the first at the bottom of the head).

- **Row heights.** For row j, `max(28, 12 + 15 x L)` where L is the most lines of its four cells, each wrapped at its column width minus 12 (12, 15 per line; an empty item has no line). A step with no row has one row of height 28.
- **Step cell.** The number (13, bold 700), then the title wrapped at the column width minus 12 (13, bold 600, 17 per line), then the note (11, opacity 0.75, 14 per line, same limit). Its need is `max(12 + 17 x (1 + titleLines) + 14 x noteLines, 12 + 15 x ownerLines)`, the owner being wrapped at the Owner width minus 12 (12). When the rows are lower than the need, the **last row grows** by the difference. The block height is the sum of the row heights.
- **Cells.** The step cell (fill `#f1f5f9`) and the owner cell (fill `#ffffff`) each span the block; the other cells are rounded rectangles (radius 4, fill `#ffffff`, outline `#cbd5e1` 1 wide), one for each row and column. A line of a cell is 6 from its left; the first baseline is 6 + the size below its top (in the step cell, number at `6 + 13`, the first title line `17` lower, the note after the title lines), each next line one line step lower.

## 7. The links

For the link `n` from step A to step B: the lane is `x = left + 16 + 22 x (n - 1)`. `ya` is the middle of the block of A and `yz` the middle of the block of B, each moved by `(i - (m - 1) / 2) x 8`
where the link is the i-th (from 0, in the order written) of the `m` links that start at A (for `ya`) or end at B (for `yz`). The arrow is the path `M tableX,ya H lane V yz H tableX - 10` (no fill, outline `#64748b` 1.5 wide) with a filled
triangle (`#64748b`) with its tip at `(tableX, yz)` and its base corners at `(tableX - 10, yz - 4)` and `(tableX - 10, yz + 4)`. The **badge** is a circle of radius 9 (fill `#ffffff`, outline `#1e293b` 1.5 wide) centred on the lane at the middle of `ya` and `yz`, holding `n` (11, bold 600, centred, baseline 4 below the centre).
Lanes are 22 apart, so two badges never touch. Lines may cross other lines or a badge (the badges are drawn last); the numbered list says what each link joins.

## 8. The caption, the list and the notes

- **The caption** is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `whole(caption, 13) + 16` wide, 24 under the table, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **The list**, 20 under the caption, has one entry for each kept link: `n.` (13, bold 600) at `left`, then `A feeds B` where A and B are the number, a space and the title of the step (the number alone when there is no title), wrapped at `listW - 28` where `listW = max(flowW + tableW, 28 + widest(A) , 28 + widest(B))` (13, 17 per line) starting 28 from `left`, baseline 13 below the entry's top. An entry is `17 x lines` high and 6 separates entries.
- **Notes** stand `24` to the right of the widest of band and table, from `y = 64`, 220 wide, 20 apart.

## 9. A worked example: the full plan (`qplan-full`)

The plan `Steel bracket B-12, revision C` with the scope `Bracket line 2, all shifts`, five steps (numbers 10 to 50) and two links (10 to 40 and 20 to 50). The widths stay at their minima, so `tableW = 870`; two links give `flowW = 16 + 22 + 9 + 12 = 59` and `tableX = 91`. The band is `max(929, 360, ...) = 929` wide and `8 + 20 + 4 + 17 + 8 = 57` high; the head starts at `64 + 57 + 16 = 137` and is 28 high, so the first block starts at 165.

The block of step 10 has two rows of two lines each (`12 + 30 = 42`): height 84; the step cell needs `12 + 17 x 2 = 46` and the owner `12 + 30 = 42`, so nothing grows. Step 20 has one row of 42, but its step cell needs `12 + 34 + 28 = 74` (title and a two-line note), so the row grows to 74. The blocks are 84, 74, 126, 99 and 154 high and stand at 165, 249, 323, 449 and 548; the table ends at 702. There are `2 + 1 + 3 + 2 + 4 = 12` controls: the caption is `5 steps, 12 controls`, at (32, 726), `176.75` wide.

Link 1 runs from the middle of block 10 (`165 + 42 = 207`) to the middle of block 40 (`449 + 49.5 = 498.5`) in the lane `x = 48`: `M91,207H48V498.5H81`, its badge centred at (48, 352.75). Link 2 runs from `249 + 37 = 286` to `548 + 77 = 625` in the lane `x = 70`: `M91,286H70V625H81`, badge at (70, 455.5). The list begins at `726 + 28 + 20 = 774` with `1. 10 Incoming sheet feeds 40 Weld the brace`. `rendering-quality-plan.test.mjs` recomputes the columns, blocks, links, badges, caption and list of this and of every other case from the chapter and compares them with the committed scenes.

## 10. The night theme

The pale fills become the background colour of the theme and the text takes the theme's ink; the outlines, the arrows and the badge outlines are kept. `qplan-dark` is `qplan-full` under the night theme and has the same geometry.
