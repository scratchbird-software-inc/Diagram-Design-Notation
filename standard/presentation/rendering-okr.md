# Rendering: OKR trees

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`okrTree` in `graph-profiles.ts`, with the kinds, the checks and the progress formula in `profiles/src/okr.ts`) and the conformance cases whose names
begin `okr-` (cases 932 to 952). It applies to the profile `okr.tree@1`, whose rules are in `standard/codex/OKR-RULES.md`. An OKR tree is a band that
names the review period, the objectives in a row beneath it, and under each objective its key results and initiatives. The objectives are placed as
the tree layout of `rendering-layout.md` (section 5) places a row of roots; everything under them is stacked by the arithmetic below. Every size is a fixed
number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `okr.tree@1`:

- An element with the role `object` is a **node**. Its `x_okr.kind` is `objective`, `result` (a key result) or `initiative`; a node with no kind, or with
  any other word, is drawn as a `result`. A node may set `x_okr.owner` and `x_okr.note` (text). A key result may set `x_okr.start`, `x_okr.current`,
  `x_okr.target` (numbers) and `x_okr.unit` (text); an initiative may set `x_okr.status` (text). A number that is not a finite number is not used.
  `start`, `current`, `target` and `unit` are read on a key result only, and `status` on an initiative only.
- The view option `period` (text) is the **review period**, taken as written (trimmed); it is never parsed. With no period there is no band.
- A connector with the relation role `assoc` between two nodes is a **link**, written from the parent to the child. A link to something that is not a
  node is ignored. A link repeated between the same two nodes in the same direction counts once.
- An element with the role `note` is a **note** (section 10).

The **parent** of a key result is the first node of kind `objective` linked to it, and the parent of an initiative is the first node of kind `result` or
`objective` linked to it (the order of the links as written). A node of the wrong kind linked to it is not its parent. The order of the objectives, and
of what stands under an objective, is the order the elements are written. The **frame** is the view's content area; its top left is (frame.x, frame.y),
(0, 0) in the conformance cases. All numbers below are relative to it. After the drawing, the view moves the whole picture right by a transform on each
item when something would lie left of its margin of 20; the rule belongs to the view and is not repeated here (open point 2). The primitives are not moved.

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a
space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a
word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words is one empty line, which draws
nothing.

## 3. The progress formula

This is the **only computed value** of the tree. It is read on a key result, and it is the same formula for every key result: **progress by the linear
formula**.

    progress = (current - start) / (target - start)

It is worked out only when `start`, `current` and `target` are all finite numbers and `target` is not equal to `start`; otherwise the key result has
**no progress**. The value drawn is the whole number `round(progress × 100)`, in these steps:

1. `ratio = (current - start) / (target - start)` and `percent = ratio × 100`.
2. Take `percent` to 12 significant digits (so `14.499999999999998` becomes `14.5`).
3. Round to the nearest whole number; **a half rounds up**, towards the larger number: `12.5` is `13` and `-12.5` is `-12`.
4. A result of minus zero is `0`.

**There is no clamping.** `150` and `-20` are drawn as they come. The formula works when the target is below the start: from 40 down to 10, with 25 now, is
`(25 − 40) / (10 − 40) = 0.5`, so `50`. The text is `Progress: ` followed by the number and `%`, for example `Progress: 60%`.

The **numbers line** of a key result is the list of the numbers it has: `start s` (when `start` is a finite number), `now c` (for `current`) and `target t`,
in that order, each number as the program writes the number (3.8 as `3.8`, 4 as `4`), joined by `, `, followed by a space and the unit when there is a unit;
it is not drawn when no number is a finite number. A key result with a missing or invalid number draws the numbers it has and no progress line.

## 4. The size of a box

The padding is **10**. Each kind has a width, a title size and line height, a smallest height and an **indent**:

| Kind | Width | Title size / line | Smallest height | Indent |
|---|---|---|---|---|
| objective | 256 | 15 / 19 | 52 | 0 |
| result | 232 | 14 / 18 | 48 | 24 |
| initiative | 208 | 13 / 17 | 40 | 48 |

The limit for text is `width − 2 × 10`. The title is wrapped at its size into `t` lines. The **detail texts**, in this order, are: `Owner: ` and the owner (when there
is an owner); the numbers line (a key result); `Status: ` and the status (an initiative, when it has a status); the note. Each detail text is wrapped at size 11 and the
lines of all the detail texts are counted together as `d` lines (line height 14). The **progress line** is present when the key result has a progress (size 12, line height 16).
The height is `max(smallest height, 10 + line × t + (4 + 14 × d when d > 0) + (4 + 16 when there is a progress line) + 10)`. Every right edge of a column is the same: objective
`x + 256`, key result `(x + 24) + 232`, initiative `(x + 48) + 208`.

## 5. The band and the objectives

The objectives stand in one row, left to right in the order written, each in a cell 256 wide, with 48 between cells (this is the row of roots of the tree layout of
`rendering-layout.md`, section 5: `gap` 48). Objective `i` (from 0) has its left edge at `x = frame.x + 32 + 304 × i`.

- The **band** is the first row, at `y = frame.y + 64`, 32 high (it is drawn as section 9 says). The objectives follow it, 12 below the band: `top = frame.y + 64 + 32 + 12 = frame.y + 108`.
- With **no period** there is no band and `top = frame.y + 64`.
- The objectives all have their top at `top`, each with its own height; `rowHeight` is the tallest objective.

## 6. A box

A box is a rounded rectangle, corner radius 8. Its colours: the objective is filled `#eff6ff`, outlined `#1d4ed8`, 2.5 wide; a key result is filled `#ffffff`, outlined
`#64748b`; an initiative is filled `#f0fdf4`, outlined `#15803d`; both are 1.5 wide. The text is drawn from the top down, the cursor `c` starting at `y + 10`: title line `j`
at `(x + 10, c + size + line × j)`, weight 700 on an objective, 600 on a key result, 400 on an initiative, colour `#1e293b`; then `c = c + line × t`; the detail lines, line `j`,
at `(x + 10, c + 4 + 11 + 14 × j)`, size 11, opacity 0.7, then `c = c + 4 + 14 × d` (when there are detail lines); the progress line at `(x + 10, c + 4 + 12)`, size 12, weight 700.
Nothing else is drawn in a box: there is no bar, no colour that depends on the progress and no mark.

## 7. The stacks

Under each objective is its column: first every key result and initiative whose parent is that objective, in the order written, and after each key result the initiatives whose parent
is that key result, in the order written. The first box has its top at `top + rowHeight + 28`; each box after it is `14` below the one before. A box's left edge is the objective's left
edge plus its indent (section 4): a key result is 24 right of its objective, an initiative 48 right of it, whether it hangs under a key result or directly under its objective.

A key result or initiative that hangs under nothing right (no parent, or no parent of the right kind: a key result under a key result, a node linked only from an initiative) goes in
one more column, at `x = frame.x + 32 + 304 × (the number of objectives)` (which is the largest objective right edge plus 48), its top at `top`, stacked the same way in the order written, each key
result followed by the initiatives whose parent it is, each box at the column's `x` plus its indent. With no objective the column is at `frame.x + 32`.

## 8. Links

Each link is drawn once, behind the boxes, in the order written. 1.5 wide, `#64748b`, no fill:

- **Objective to key result, objective to initiative and key result to initiative**: `M sx,sy V ey H cx` where `sx` is the parent's `x + 12`, `sy` its bottom, `ey` the middle of the child's
  height and `cx` the child's left edge. Several children share the rail.
- **Any other link** (reported as an error): a dashed line, `4 3`, `#b91c1c`, from the middle of the bottom of its start to the middle of the top of its end.

## 9. The band and the caption

The **band** is a rounded rectangle `(left, frame.y + 64, w, 32)`, corner radius 6, 1 wide, filled `#f1f5f9`, outlined `#94a3b8`, where `left` is the smallest box x and
`w = max(right − left, estimate + 24)`, `right` being the largest box `x + width` and `estimate` that of the text at size 14. The text is `Review period: ` and the period, at
`(left + 12, frame.y + 64 + 21)`, size 14, weight 600. No box lies in its row.

The **caption** is a rounded rectangle `(left, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, where `bottom` is the largest `y + height`
and `estimate` that of the text at size 13. The text is `o objectives, r key results, i initiatives` (`1 objective`, `1 key result`, `1 initiative` when the number is 1) at
`(left + 8, bottom + 24 + 19)`, size 13, weight 600. The numbers count the nodes of each kind as drawn, whatever their links.

## 10. Colours, notes and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change. A note stands at
`x = right + 24`, `y = frame.y + 64` (the top of the band, or the top of the objectives when there is no band), 220 wide and as high as the note, where `right` is the largest `x + width` of
the boxes and the band; the next note is 20 below.

## 11. What the drawing does not say

The drawing shows what the author wrote and one formula. It does not say that an objective is on track or achieved, does not combine key results into a score or an average, uses no colour for
good or bad, and draws nothing for a key result with no numbers. The warnings of the rules file are diagnostics; the picture is the same with or without them.

## 12. Worked examples, recomputed by a test

All come from the conformance cases `okr-*`, tested by `rendering-okr.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **The smallest tree** (`okr-small`): the objective `Keep customers longer` is one line with an owner: `10 + 19 + 4 + 14 + 10 = 57` high, at `(32, 108)` below the band `(32, 64, 256, 32)`
   (`w = max(288 − 32, …) = 256`). The key result `Raise renewals` has `start 40`, `current 50`, `target 60` and the unit `percent`: its progress is `(50 − 40) / (60 − 40) = 0.5`, so `50` and the text
   `Progress: 50%`. Its numbers line is `start 40, now 50, target 60 percent`, which wraps at size 11 into `start 40, now 50, target 60` and `percent` (`d = 2`), so its height is
   `10 + 18 + 4 + 28 + 4 + 16 + 10 = 90`. The stack starts at `108 + 57 + 28 = 193`, so the key result is at `(56, 193)`; its title is at `(66, 217)` (`193 + 10 + 14`), the numbers at `(66, 236)` and
   `(66, 250)` (`c = 221`, `221 + 4 + 11 = 236`, then `+ 14`) and the progress at `(66, 269)` (`c = 221 + 4 + 28 = 253`, `253 + 4 + 12 = 269`). The link is `M44,165V238H56` (`32 + 12`, the objective's
   bottom `108 + 57`, the middle of the key result `193 + 45`, its left edge). The caption is at `(32, 307)` (`bottom = 283`): `1 objective, 1 key result, 0 initiatives`.
2. **Two objectives** (`okr-full`): the objectives are at `x = 32` and `x = 336` (`32 + 304`), both at `y = 108`; the first wraps to two lines and has an owner, so `10 + 38 + 4 + 14 + 10 = 76`. The stack starts at
   `108 + 76 + 28 = 212`. Under the first: `Cut the median checkout time` at `(56, 212)`, `10 + 36 + 4 + 42 + 4 + 16 + 10 = 122` high (owner, numbers on two lines, so `d = 3`), progress `(63 − 90) / (45 − 90) = 0.6`, so `60%`;
   then its initiative `Remove the address step` at `(80, 348)` (`212 + 122 + 14`), 86 high; then `Raise the share of paid orders` at `(56, 448)`, 108 high, progress `(68 − 62) / (80 − 62) = 0.3333`, so `33%`; then
   `Offer saved cards` at `(80, 570)`. Under the second: `Reduce old open tickets` at `(360, 212)`, progress `(66 − 120) / (30 − 120) = 0.6`, so `60%` (the target is below the start); `Reach a better customer rating` at
   `(360, 316)`, progress `(4 − 3.8) / (4.5 − 3.8) = 0.2857`, so `29%`; and `Hire two support agents`, an initiative directly under its objective, at `(384, 438)`, with the rail `M348,184V481H384`. The band is
   `(32, 64, 560, 32)`. The caption is `2 objectives, 4 key results, 3 initiatives`.
3. **The four values** (`okr-progress-values`): `0 → 30 of 60` is `50%`; `20 → 20 of 80` is `0%`; `0 → 150 of 100` is `150%`; `50 → 40 of 100` is `-20%`. Nothing is clamped and no colour changes.
4. **Rounding** (`okr-rounding`): `1 of 3` is `33.33…`, so `33%`; `2 of 3` is `66.67`, so `67%`; `1 of 8` is exactly `12.5`, so `13%`; `-1 of 8` is `-12.5`, so `-12%` (the half rounds up, towards the larger number).
   **A target below the start** (`okr-decreasing`): errors from 40 down to 10 with 25 now give `50%`.
5. **No progress line** (`okr-no-numbers`, `okr-no-target`, `okr-target-equals-start`, `okr-bad-number`): a key result with no number draws only its title and owner; with only `start` and `current` it draws the numbers line
   `start 40, now 50 percent` and no progress; with a target equal to the start, or a number that is not a finite number (`current` written as text), it draws the numbers it has and no progress.
6. **Initiatives and errors** (`okr-initiative-under-objective`, `okr-result-under-result`, `okr-two-parents`, `okr-cycle`): an initiative directly under an objective stands at the objective's `x + 48` in the order
   written, after the key result and its initiative if they are written first; a key result under a key result has no objective parent, so it goes in the extra column (`x = 32 + 304 × 1 + 24`) and its link is a dashed
   red line; a key result linked from two objectives hangs under the first and both links are drawn; links in a circle are drawn as written.
7. **Warnings** (`okr-no-owner`, `okr-orphan`, `okr-no-period`, `okr-unknown-kind`, `okr-no-kind`): nothing is drawn for a missing owner; a key result with no parent goes in the extra column at `x = 32 + 304 + 24`, `y = 108`, with its
   initiative under it at `x + 24`; with no period there is no band and the objectives are at `y = 64`; an unknown kind and no kind are both drawn as a key result.
8. **Long text** (`okr-long-titles`): every text wraps at its limit and every box grows. **A note** (`okr-note`) and **the night theme** (`okr-dark`): the note at `x = right + 24`, and the same places.

## Open points for the owner

1. **Words in other languages.** `Review period:`, `Owner:`, `Status:`, `Progress:`, `start`, `now`, `target` and the caption words (`objective`, `key result`, `initiative`) are fixed English words in the drawing. A reader's language is not yet applied to
   them; DDN has no general way to translate words drawn inside a picture (the same open point as for the SIPOC headings, the PDCA stage titles, the DMAIC phase names, the Eight Disciplines panel names, the Five whys words, the A3 section names, the force-field
   words, the interrelationship words, the process decision program chart words and the burndown legend).
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **No routing around boxes.** The rails run inside the indent, so they do not cross boxes in a well-formed tree; a link the rules do not allow may cross boxes.
4. **Numbers are shown the way the program writes them.** `3.8` is `3.8`; very large or very small numbers use the program's own number text, which other languages may write differently.
5. **Not in this version:** scoring conventions, roll-ups, weights, alternative formulas, dates parsed from the period, cascading objectives between teams, confidence ratings.
