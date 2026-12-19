# Rendering: burndown charts

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`burndownChart` in `graph-profiles.ts`, with the days, the axis and the checks in `profiles/src/burndown.ts`) and the conformance cases whose
names begin `burndown-` (cases 914 to 931). It applies to the profile `burndown.chart@1`, whose rules are in
`standard/codex/BURNDOWN-RULES.md`. A burndown chart is a plot of the work remaining on each day of a sprint: a vertical axis from 0 to a nice maximum, one slot for each
day, a solid line with a point and a number for the remaining series, a dashed line for the author's ideal series, a small legend and a caption.
Everything is placed by the arithmetic below. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `burndown.chart@1`:

- The view options `projection.options.unit` and `projection.options.sprint` are text. A text is trimmed; empty after trimming counts as absent. There is no other option.
- An element with the role `object` is a **day**. Its `x_burndown` fields are `day` (text, or a number shown as written), `remaining` and `ideal` (numbers). A number counts only
  when it is finite and not negative; any other value is **not valid**: the value is not drawn, and the rules file reports it (`DDN-BURNDOWN-NUMBER`). An absent `remaining` or `ideal` is also not drawn
  and is not reported. A day with no `remaining` that is valid is **not plotted**; a day with no `ideal` that is valid has no ideal value. The `day` label is drawn as written and is never read as a date or a number.
- An element with the role `note` is a **note** (section 9). There is no relation.

The days are taken in the order written: day `i` (counted from 0) stands in slot `i`. Let `n` be the number of days.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it, with `left = 20` and
`top = 64`. After the drawing, the view moves the whole picture right by a transform on each item when something would lie left of its margin of 20; the rule belongs to the
view and is not repeated here (open point 2). The primitives are not moved.

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`,
`:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). A text is **cut** to a limit when its estimate at its size is more than the limit: remove its last two characters, add `…`,
and repeat while the estimate is still more than the limit and more than one character is left.

## 3. The axis

Let `largest` be the largest valid number among all the `remaining` and `ideal` values written (0 when there is none). The **step** is the first of these that satisfies
`ceil(largest / step) ≤ 5`, trying the powers of ten `10^e` from `e = floor(log10(largest)) − 1` upwards, and in each power the factors 1, 2 and 5 in that order: `step = factor × 10^e`.
When `largest` is 0 the step is 1. The number of **steps** is `max(1, ceil(largest / step))` and the **maximum** is `step × steps`. The **ticks** are `0, step, 2 × step, …, maximum`.
Numbers are rounded to 12 significant digits so that 0.1 + 0.2 is 0.3 (the quotient `largest / step` is rounded the same way before `ceil`).

| largest | step | maximum | ticks |
|---|---|---|---|
| 0 | 1 | 1 | 0, 1 |
| 0.3 | 0.1 | 0.3 | 0, 0.1, 0.2, 0.3 |
| 1 | 0.2 | 1 | 0, 0.2, 0.4, 0.6, 0.8, 1 |
| 7 | 2 | 8 | 0, 2, 4, 6, 8 |
| 12 | 5 | 15 | 0, 5, 10, 15 |
| 40 | 10 | 40 | 0, 10, 20, 30, 40 |
| 41 | 10 | 50 | 0, 10, 20, 30, 40, 50 |
| 1234 | 500 | 1500 | 0, 500, 1000, 1500 |

## 4. The plot

`W = max(280, 56 × n)` is the plot's width and `slot = W / max(1, n)` the width of a slot (56 for five days or more). The vertical axis is at `PX = 20 + 56 = 76`; the plot's top is
`plotTop = 64 + 58 = 122`, its height is **240** and its bottom `plotBottom = 362`; its right edge is `plotRight = 76 + W`. A value `v` stands at `y(v) = plotBottom − v / maximum × 240`; day `i` stands at
`x(i) = PX + (i + 0.5) × slot`.

The plot is one item (bounds `(20, 64, 56 + W, 58 + 240 + 24)`) with, in this order:

1. for each tick, from 0 up: a **grid line** (not for 0) `M PX,y H plotRight`, no fill, `#e2e8f0`, 1 wide; then its **tick label**, the tick as a number with at most 5 significant digits, at `(76 − 6, y + 4)`, size 10, anchored at its end;
2. the **axes**: `M PX,plotTop V plotBottom H plotRight`, no fill, `#64748b`, 1.5 wide;
3. when a unit is written, the **unit** at `(76, 64 + 32)`, size 12, cut to `W`;
4. when there is no day, the words `No days written` at `(76 + W / 2, plotTop + 120)`, size 14, opacity 0.7, anchored in the middle.

## 5. The series

A **run** is a list of days next to each other that all have a value. A day with no valid value ends the run: nothing joins two runs, nothing is drawn before the first or after the last day of a
run, and nothing is interpolated.

- **Ideal.** When some ideal value is valid, one item (bounds `(76, 122, W, 240)`) with one path for each run, in order. A run of two or more days is the path `M x,y L x,y …` through its points, no fill, `#64748b`, **2** wide, dashed `6 4`.
  A run of one day is a short dash `M x−4,y L x+4,y`, the same colour and width, not dashed.
- **Remaining.** When some run has two or more days, one item (same bounds) with one path for each such run: `M x,y L x,y …`, no fill, `#337DB7`, **2.5** wide. A run of one day has no line, only its point.

The ideal item stands before the remaining item, and both stand before the days, so the points are on top.

## 6. The days

Each day is one item, bounds `(76 + i × slot, 122, slot, 264)`, with in this order:

- when the day has a valid `remaining`: its **point**, an ellipse 8 by 8 centred on `(x(i), y(remaining))`, filled `#337DB7`, outlined `#ffffff`, 1.5 wide; then its **number**, as written (`String`, never rounded), at `(nx, y − 9)`, size 11, weight 600, anchored in the middle,
  where `nx = max(x(i), 76 + 4 + estimate(number, 11) / 2)` (the number is moved right only when it is so wide that it would reach within 4 of the vertical axis; with a slot of 56 that needs a number of about nine digits);
- when the day has a label: the **label**, cut to `slot − 4`, at `(x(i), 362 + 18)`, size 10, anchored in the middle.

**The clear band (no number touches the unit or a tick label).** A point's number is drawn over its point, and the highest a point can stand is `plotTop = 122`, so the highest a number can reach is its baseline `113`
and its top about `113 − 0.8 × 11 = 104`. The unit therefore stands in the band above the plot, with its baseline at `64 + 32 = 96` (size 12, so its glyphs end at about `98.4`): at least 5 above the top of any number. The sprint
label (baseline `80`, size 14, glyphs ending at about `82.8`) stands above the unit, which starts at about `86.4`, so the three texts keep apart. Seen from the side, the tick labels stand left of the vertical axis (their right end is `76 − 6 = 70`)
and the numbers never reach left of `76 + 4 = 80` (the move `nx` above), so no number touches a tick label. Before this rule the unit stood at `64 + 40 = 104`, level with the number of a point on the top gridline (the first point of
a sprint that starts at the maximum), and the two touched.

## 7. The legend and the caption

The **legend** is one item (bounds `(76, 64, W, 24)`). Its entries are `Remaining` and, when some ideal value is valid, `Ideal`. An entry is `24 + 6 + estimate(word, 12)` wide; entries are 16 apart and the row ends at `plotRight`
(the first entry starts at `plotRight − total`). An entry is a sample line `M x,76 L x+24,76` (at `y = 64 + 12`; solid `#337DB7` 2.5 wide for Remaining, dashed `6 4` `#64748b` 2 wide for Ideal) and its word at `(x + 30, 64 + 16)`, size 12.
When a sprint label is written it is the last text of the item, at `(76, 64 + 16)`, size 14, weight 700, cut to `max(W − total − 16, 40)`.

The **caption** is a rounded rectangle at `(20, plotBottom + 34)`, `estimate(caption, 13) + 16` wide and **28** high, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`; its text is at `(28, y + 19)`, size 13, weight 600. It reads
`n days` (`1 day`, `0 days`) and nothing else.

## 8. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change.

## 9. Notes

A note stands at `x = 76 + W + 24`, `y = 64`, 220 wide and as high as the note; the next note is 20 below. With a plot 280 wide that is `x = 380`.

## 10. What the drawing does not say

The drawing shows the numbers the author wrote. It draws no forecast, no velocity, no trend line, no projected finish date and no ideal line the author did not write; it does not say whether the sprint is ahead or behind,
and a remaining number that goes up is drawn as written. A day with no valid number is a gap, never a guess.

## 11. Worked examples, recomputed by a test

All come from the conformance cases `burndown-*`, tested by `rendering-burndown.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **A ten-day sprint** (`burndown-full`): `n = 10`, `W = 560`, `slot = 56`, `plotRight = 636`. The largest number is 40, so the step is 10 (`ceil(40 / 10) = 4`), the maximum 40 and the ticks 0, 10, 20, 30, 40.
   The grid line for 30 stands at `y = 362 − 30/40 × 240 = 182`. Day 1 stands at `x = 76 + 28 = 104`, its point at `y(40) = 122` with the number `40` at `(104, 113)`; day 2 at `x = 160`, `y(38) = 362 − 228 = 134`; day 10 at `x = 580`, `y(0) = 362`.
   The ideal path runs through `(104, 122)`, `(160, 146)` and so on, dashed. The legend: `Remaining` is `24 + 6 + 72.2 = 102.2` wide and `Ideal` `24 + 6 + 44 = 74`; the total is `102.2 + 16 + 74 = 192.2`, so the first entry starts at `x = 636 − 192.2 = 443.8`.
   The caption reads `10 days` (estimate `63.9`, so the strip is `79.9` wide) at `(20, 396)`.
2. **No ideal, one day, numbers that go up** (`burndown-no-ideal`, `burndown-one-day`, `burndown-goes-up`): with no ideal value the legend has only `Remaining` and there is no ideal item. One day gives `W = 280`, `slot = 280` and its point at `x = 76 + 140 = 216`, with no line. A remaining that goes up is drawn as written.
3. **Gaps** (`burndown-bad-remaining`, `burndown-negative`, `burndown-future`, `burndown-partial-ideal`): a remaining that is not a number or is negative leaves its day with no point and no number, only its label, and splits the line in two runs; an ideal that is not valid does the same to the dashed line.
   Days still to come (no `remaining`) are not plotted; their ideal values are drawn. In `burndown-partial-ideal` the ideal runs are days 1 and 2, day 4 alone (a short dash), and days 6 and 7.
4. **The axis rule** (`burndown-large`, `burndown-zero`, `burndown-decimal`, `burndown-unit`): 1234 gives step 500 and maximum 1500; all zeros give step 1 and maximum 1 (the points lie on the bottom line); 0.3 gives step 0.1 and ticks `0, 0.1, 0.2, 0.3`. A unit is drawn as written at `(76, 96)`.
5. **Labels and gaps in the row** (`burndown-no-day`, `burndown-duplicate`, `burndown-empty`, `burndown-long-labels`): a day with no label has no label text; duplicate labels are both drawn. With no day the plot says `No days written` and the caption `0 days`.
   Twelve days make `W = 672`; a label longer than `slot − 4 = 52` is cut with `…`. **A note** (`burndown-note`) stands at `x = 380`. **The night theme** (`burndown-dark`): the same places.

## Open points for the owner

1. **Words in other languages.** `Remaining`, `Ideal`, `No days written` and the caption words (`n days`) are fixed English words in the drawing. A reader's language is not yet applied to them; DDN has no general way to translate words drawn
   inside a picture (the same open point as for the SIPOC headings, the PDCA stage titles, the DMAIC phase names, the Definition of Done words and the earlier boards).
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **Numbers may touch the line or each other.** A number is drawn above its point; it keeps clear of the unit and of the tick labels (section 6) but is not moved away from the lines or from a neighbour, so with very close days or values, numbers can overlap each other.
4. **Not in this version:** any forecast, velocity, trend or projection, a computed ideal line, scope-change markers, a burnup chart, several sprints on one chart, dates parsed from labels.
