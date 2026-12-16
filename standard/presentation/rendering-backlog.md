# Rendering: product backlogs

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`backlogList` in `graph-profiles.ts`, with the groups, ranks and checks in `profiles/src/backlog.ts`) and the conformance cases whose
names begin `backlog-` (cases 836 to 850). It applies to the profile `backlog.list@1`, whose rules are in
`standard/codex/BACKLOG-RULES.md`. A product backlog is a header band with the product goal, then the items in the order written as
numbered rows, grouped under the sprint they were selected into and then under "Backlog". Everything is stacked by the arithmetic
below. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `backlog.list@1`:

- The view options `projection.options.product_goal` and `projection.options.sprint_goal` are text. A text is trimmed; empty after
  trimming counts as absent.
- An element with the role `object` is an **item**. Its `x_backlog` fields `size`, `ready`, `sprint`, `owner`, `note` and `evidence` are
  text, trimmed, each optional. `ready` counts only when it is `yes` or `no`; any other word draws no mark.
- An element with the role `note` is a **note** (section 8). There are no relations.

The **rank** of an item is its position among the items in the order written, counted from 1.

The **groups** are made from the items' `sprint` text: one group for each different sprint text, in the order the texts first appear
among the items, each holding its items in the order written; then, when any item has no sprint, one group headed **Backlog**
holding those items in the order written. Rank numbers are not renumbered in a group.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are
relative to it, with `left = 20` and `top = 64`. After the drawing, the view moves the whole picture right by a transform on each item
when something would lie left of its margin of 20; the rule belongs to the view and is not repeated here (open point 2). The primitives
are not moved.

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most
characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin).
Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is
never split; a text with no words is one empty line, which draws nothing.

## 3. The header band

The band is a rounded rectangle at `(20, 64)`, **720** wide, corner radius 8, 1.5 wide, filled `#eff6ff`, outlined `#1d4ed8`. The goal is
wrapped at size 15 with the limit `720 − 2 × 10 = 700` into `g` lines (the text `No product goal written` when there is none, and then
the outline is dashed `4 3`). The sprint goal, when present, is wrapped at size 14 with the same limit into `s` lines.

The cursor `c` starts at `64 + 10`. "Product goal" is drawn at `(30, c + 11)`, size 11, weight 600, opacity 0.7; then `c = c + 15`; goal line `j` at
`(30, c + 15 + 19 × j)`, size 15, weight 700 (weight 400 and opacity 0.7 for the placeholder); then `c = c + 19 × g`. With a sprint goal:
`c = c + 6`, "Sprint goal" at `(30, c + 11)`, size 11, weight 600, opacity 0.7; `c = c + 15`; line `j` at `(30, c + 14 + 18 × j)`, size 14, weight 600.
The height is `10 + 15 + 19 × g + (6 + 15 + 18 × s when there is a sprint goal) + 10`.

## 4. Headings

The first heading's top is `y = 64 + (band height) + 20`. A heading is a rectangle `(20, y, 720, h)`, 1 wide, filled `#f1f5f9`, outlined `#cbd5e1`. The name
(the sprint text, or `Backlog`) is wrapped at size 13 with the limit **580** into `n` lines; `h = 28 + 17 × (n − 1)`. Line `j` is drawn at
`(30, y + 19 + 17 × j)`, size 13, weight 600. The count is drawn at `(730, y + 19)`, size 12, opacity 0.8, anchored at its end:
`1 item` or `n items`. It is the only value the drawing works out for a group.

The first row of a group has its top at `y + h + 6`. After the last row of a group, the next heading's top is `20` below the bottom of that row
(`bottom + 20`).

## 5. A row

A row is a rounded rectangle `(20, y, 720, height)`, corner radius 6, 1 wide, filled `#ffffff`, outlined `#94a3b8`. Its text is the title wrapped at size 14 with
the limit **360** into `t` lines, then the small lines: the owner as `Owner: ` and the text, the note, and the evidence as `Evidence: ` and the text, each wrapped
at size 11 with the same limit, in that order, `k` lines in all. The height is `max(40, 10 + 18 × t + (4 + 14 × k when k > 0) + 10)`. Rows in a group are `6` apart.

- The **rank** is drawn at `(42, y + 24)`, size 13, weight 700, anchored in the middle.
- Title line `j` at `(64, y + 10 + 14 + 18 × j)`, size 14, weight 600.
- Small line `j` at `(64, y + 10 + 18 × t + 4 + 11 + 14 × j)`, size 11, opacity 0.7.
- The **size badge**, when a size is written: the size text is cut while its estimate at size 12 is more than **240**: remove its last two
  characters and add `…`, and repeat. With `bw = max(32, estimate of the shown text at size 12)` the badge is a rounded rectangle at
  `(740 − 46 − bw, y + 10)`, `bw` by 20, corner radius 10, 1 wide, filled `#f1f5f9`, outlined `#94a3b8`; the text is at the middle of the badge,
  `(740 − 46 − bw / 2, y + 10 + 14)`, size 12, weight 600, anchored in the middle. The size is not read: `5`, `M` and `3 to 5 points` are the same to the drawing.
- The **ready mark** is centred on `(mx, my) = (740 − 26, y + 20)`. `yes` is a tick, the path `M mx−6,my L mx−2,my+4 L mx+6,my−5`, no fill,
  `#15803d`, 2 wide. `no` is an ellipse of 16 by 16 at `(mx − 8, my − 8)` with no fill, outlined `#64748b`, 2 wide. Absent, and any other word: no mark. The mark is the
  author's judgement: it does not change the row.

## 6. No items

With no items, a dashed rectangle `(20, y, 720, 40)`, radius 6, 1 wide, outlined `#94a3b8`, dash `4 3`, with `No items written` at `(380, y + 25)`, size 13,
opacity 0.7, anchored in the middle, stands where the first heading would be (`y = 64 + band height + 20`).

## 7. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change.

## 8. Notes

A note stands at `x = 20 + 720 + 24 = 764`, `y = 64`, 220 wide and as high as the note; the next note is 20 below.

## 9. What the drawing does not say

The drawing shows what the author wrote. It does not add up sizes, does not say what fits in a sprint, does not assign anyone and does not lock a sprint.
The warnings of the rules file (an item selected that is not ready, a bad `ready` word, a duplicate title, no items, no goal) are diagnostics; the picture is the same
with or without them.

## 10. Worked examples, recomputed by a test

All come from the conformance cases `backlog-*`, tested by `rendering-backlog.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **A plain backlog** (`backlog-plain`): the goal `Shoppers can find, buy and track an order without help` is one line, so the band is `10 + 15 + 19 + 10 = 54` high. The `Backlog` heading is at
   `y = 64 + 54 + 20 = 138`, 28 high, with `5 items` at `(730, 157)`. The rows are one line each, `max(40, 10 + 18 + 10) = 40` high, at `y = 172, 218, 264, 310, 356`
   (`138 + 28 + 6`, then `40 + 6` more each); the rank `1` is at `(42, 196)` and the title at `(64, 196)`. The first badge holds `5`: `bw = max(32, 0.65 × 12 + 8) = 32`, so it is at `(662, 182)`;
   the tick is `M708,192L712,196L720,187` (`mx = 714`, `my = 192`). The third item's circle is at `(706, 276)`, 16 by 16.
2. **A sprint** (`backlog-sprint`): with a sprint goal the band is `10 + 15 + 19 + 6 + 15 + 18 + 10 = 93` high. `Sprint 12` is at `y = 64 + 93 + 20 = 177`, with `2 items`; its rows are at 211 and 257; the next
   heading `Backlog` is at `257 + 40 + 20 = 317`, and the ranks are 3, 4, 5: they continue because the sprint items were written first.
3. **The rank is the written position** (`backlog-rank-order`): written order is `Keep a wish list`, `Pay with a saved card` (sprint), `Search the shop by colour`, `Email a receipt after payment` (sprint).
   The sprint group is drawn first, with ranks 2 and 4; Backlog follows with ranks 1 and 3. Two sprints (`backlog-two-sprints`) are headed in the order their names first appear.
4. **Sizes** (`backlog-scales`): `5`, `S`, `XL` and `3 to 5 points` are drawn as written; a size over 240 wide is cut with `…`.
5. **Marks** (`backlog-ready`, `backlog-bad-ready`): a tick, a circle, and nothing for an absent judgement or a word that is not `yes` or `no`.
6. **Details** (`backlog-details`): the owner, the note and the evidence are the small lines, in that order: three lines make a row `10 + 18 + 4 + 42 + 10 = 84` high.
7. **Warnings** (`backlog-not-ready-selected`, `backlog-no-goal`, `backlog-empty`, `backlog-duplicate`): drawn as written; with no goal the band is dashed and says so, with no items the dashed box stands under the band.
8. **Long text** (`backlog-long-titles`): every text wraps at its limit, the heading grows by 17 for each extra line, and the rows grow. **A note** (`backlog-note`) and **the night theme** (`backlog-dark`): the note at `x = 764`, and the same places.

## Open points for the owner

1. **Words in other languages.** `Product goal`, `Sprint goal`, `Backlog`, `Owner:`, `Evidence:`, `item(s)`, `No product goal written` and `No items written` are fixed English words in the drawing. A reader's
   language is not yet applied to them; DDN has no general way to translate words drawn inside a picture (the same open point as for the SIPOC headings, the PDCA stage titles, the DMAIC phase names,
   the Eight Disciplines panel names, the Five whys words, the A3 section names, the force-field words, the interrelationship words and the PDPC words).
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **The rank rule.** The rank is the written position, so after a regrouping the numbers in a group are not consecutive. Numbering in the order drawn instead is a one-line change if the owner prefers it.
4. **Not in this version:** sprint capacity or velocity arithmetic, a scope freeze, automatic assignment, estimation scales, dependencies between items, burn charts, several products on one page.
