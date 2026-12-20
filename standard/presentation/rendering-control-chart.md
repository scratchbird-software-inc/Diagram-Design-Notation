# Rendering: control charts

**Status: diagram-family chapter, written for the owner's review.** It is checked against the reference code (`spcChart` in `graph-profiles.ts`, with the statistics and the checks in
`profiles/src/spc.ts` and the vertical range in `presentation/src/spc-axis.ts`) and the conformance cases whose names begin `spc-` (cases 1201 to 1220). It applies to the profile
`spc.chart@1`, whose rules are in `standard/codex/SPC-RULES.md`. The test `project/tests/ddn/verification/rendering-control-chart.test.mjs` recomputes everything below from
these formulas, without the shared calculation code, and compares it with the committed scenes. A control chart here is an **individuals and moving-range chart**: the measurements in
the order written, a mean line, two limits, a flag for each point beyond a limit, and a second chart of the moving ranges. Everything is placed by the arithmetic below. Every size is a fixed
number or the label estimate of section 4. The chapter says nothing about whether a process is "in control": no such judgement exists in this profile.

## 1. The input

In a view of `spc.chart@1`:

- The view options are `projection.options.unit` (text: the label of the vertical axis) and `projection.options.spc_baseline` (a number: how many of the first valid points form the baseline). A text is trimmed.
- An element with the role `object` is a **point**. Its `x_spc` fields are `value` (a number), `label` (text or a number; the element title when it is absent or empty) and `note` (text). The label is
  drawn as written and is never read as a date or a number.
- A point is **valid** when its `value` is a finite number. Any other point (no value, or a value that is text, a boolean and so on) is **not plotted** and is skipped by every computation.
- An element with the role `note` is a **note** (section 9). There is no relation.

Let `n` be the number of points written. Point `i` (counted from 0) stands in slot `i`. The frame's top left is (0, 0) in the conformance cases; `left = 20` and `top = 64`.

## 2. The statistics

Take the valid points in the order written. Let `b` be `spc_baseline` when it is written and **usable**, that is a whole number with `2 <= b <= v` where `v` is the number of valid points; when it is not written,
`b = v` and the baseline is usable when `v >= 2`. When the baseline is not usable **nothing is computed**: there is no X-bar, no MR-bar and no limit (a written `spc_baseline` that is not usable is **not**
replaced by all the points). The **baseline points** are the first `b` valid points.

- `X-bar = (x1 + ... + xb) / b`, the sum taken in the order written.
- `MR(i) = |x(i) - x(i-1)|` for each pair of consecutive **valid** points, whatever lies between them in the written order. It is plotted at the later point.
- `MR-bar` is the mean of the moving ranges of the pairs in which both points are baseline points (that is `b - 1` numbers).
- `UCL = X-bar + 2.66 x MR-bar` and `LCL = X-bar - 2.66 x MR-bar`. (2.66 is 3 divided by 1.128.)
- Each of these four numbers is rounded to 12 significant digits (`Number(v.toPrecision(12))`) so that the binary sum of six values of 0.1 gives 0.1. A point is **flagged** when its value, rounded the same way, is
  strictly greater than UCL or strictly less than LCL. All points are tested, the baseline points and the later ones.
- A number in a label is `String(Number(v.toFixed(4)))`: at most 4 decimals, trailing zeros removed (`10.0667`, `3`, `5.66`, never `-0`). This is for display only; flags never use a displayed number.
- The caption is `n points, b in the baseline, k outside the limits`: `n` is the number of valid points (`1 point` for one), `b` the number of baseline points (0 when nothing was computed), `k` the number of flagged points.

## 3. The two vertical axes

**Individuals chart.** Let `lowest` be the smallest and `highest` the largest of the valid values and, when limits exist, LCL and UCL (`lowest = 0`, `highest = 1` when there is nothing). When `highest` is not greater
than `lowest` the range is widened to `lowest - 1` .. `highest + 1`. Let `span = hi - lo`. The **step** is the first of these for which `ceil(hi / step) - floor(lo / step) <= 6`, trying the powers of ten
`10^e` from `e = floor(log10(span)) - 1` upwards and in each power the factors 1, 2 and 5: `step = factor x 10^e`. The axis runs from `floor(lo / step) x step` to `ceil(hi / step) x step`, with a tick at every
multiple of the step. (Quotients and products are rounded to 12 significant digits first.) The range may include negative numbers and does not start at 0.

**Moving-range chart.** The axis starts at 0. Let `largest` be the largest moving range or MR-bar (0 when there is none). The step is the first of `factor x 10^e` (the same order) with `ceil(largest / step) <= 5`
(starting from `e = floor(log10(largest)) - 1`; the step is 1 when `largest` is 0); the number of steps is `max(1, ceil(largest / step))` and the maximum is `step x steps`. This is the axis of the burndown chart.

A **tick label** is `Number(v.toPrecision(5)).toString()`.

| lowest .. highest | axis | step | ticks |
|---|---|---|---|
| 8.3 .. 11.9 | 8 .. 12 | 1 | 8, 9, 10, 11, 12 |
| 7 .. 7 (all values 7) | 6 .. 8 | 0.5 | 6, 6.5, 7, 7.5, 8 |
| -5.44 .. 1.5 | -6 .. 2 | 2 | -6, -4, -2, 0, 2 |

## 4. Counting text, and the widths

As in `rendering-labels.md`, section 2: a string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`,
`%`, and 1.0 for a character outside Latin). To **wrap** a text to a limit: take the words, and start a new line before a word when the line with that word has an estimate above the limit. A word is never split.

- `AXIS_W = max(56, ceil(widest tick label of either axis, estimate at size 10) + 14)`.
- `SLOT = max(44, ceil(widest word of any point label, estimate at size 10) + 8)`. `W = max(280, SLOT x n)` and the slot is `slot = W / max(1, n)`.
- `GUT` is 0 when there are no limits, otherwise `ceil(widest of the four line labels, estimate at size 11) + 12`.
- `PX = left + AXIS_W` is the left end of the plot and `plotRight = PX + W` its right end. The x of point `i` is `PX + (i + 0.5) x slot`.

## 5. The individuals chart

`plotTop = top + 62` and `plotBottom = plotTop + 240`. The value `v` stands at `y = plotBottom - 26 - (v - lo) / (hi - lo) x 188` (the plot keeps 26 above and below the extreme ticks so that a ring and its word fit).
The first item (**plot**) has the bounds `(left, top, AXIS_W + W, plotBottom - top)` and holds, in this order: the heading `Individuals` (at `PX`, `top + 14`, size 13, weight 700); for each tick a grid line `M PX,y H plotRight`
and the tick label (right-aligned at `PX - 6`, `y + 4`, size 10); the two axes `M PX,plotTop V plotBottom H plotRight`; the unit (at `PX`, `top + 38`, size 12) when written; and, when no point was written,
`No points written` in the middle of the plot (size 14).

When limits exist the **limits** item follows. `yU`, `yX`, `yL` are the y of UCL, X-bar and LCL; three dashed strokes `M PX,y H plotRight` (`6 4`, width 1.5) are drawn in that order, red for the limits and grey for
X-bar. The labels `UCL = n`, `X-bar = n`, `LCL = n` stand in the right column at `x = plotRight + 8`, size 11, with the baselines `min(yU + 4, yX - 10)`, `yX + 4` and `max(yL + 4, yX + 18)`: lines that are closer
than 14 are moved apart, away from the centre line. The item's bounds are `(PX, y0, W + GUT, max(yL, third baseline) - y0 + 10)` with `y0 = min(yU, first baseline - 10)`.

The **line** item (bounds `(PX, plotTop, W, 240)`) holds one stroke for each run of two or more points that are next to each other and valid (`M x,y L x,y ...`, width 2.5). A point that is not plotted ends a run;
nothing is drawn across it.

## 6. The moving-range chart

The rows below depend on the point labels: a label wrapped to the slot width minus 4 (size 10) takes one line of 12 for each wrapped line, the first line at `plotBottom + 16`. With `L` the most lines
of any label, `labelsBottom = plotBottom + 16 + 12 x (L - 1) + 3`. When there are baseline points, `bracketY = labelsBottom + 10` and `belowBracket = bracketY + 16`, otherwise `belowBracket = labelsBottom`.
Then `mrTop = belowBracket + 24`, `mrPlotTop = mrTop + 26`, `mrPlotBottom = mrPlotTop + 120`, and a moving range `m` stands at `y = mrPlotBottom - 14 - m / max x 92`.

The **moving-range plot** item has the bounds `(left, mrTop, AXIS_W + W, mrPlotBottom - mrTop)` and holds the heading `Moving range` (at `PX`, `mrTop + 14`, size 13, weight 700), a grid line and a tick label for each tick, and
the axes `M PX,mrPlotTop V mrPlotBottom H plotRight`. When limits exist the **mean** item (bounds `(PX, y - 10, W + GUT, 20)`, `y` the position of MR-bar) holds a dashed stroke and the label `MR-bar = n` at
`plotRight + 8`, `y + 4`, size 11. The **moving-range line** item (bounds `(PX, mrPlotTop, W, 120)`) holds one stroke for each run of two or more points that have a moving range and are next to each other. There is
**no upper limit** on this chart in version 1.

## 7. The points

One item for each point, in order, with the bounds `(PX + i x slot, plotTop, slot, mrPlotBottom - plotTop)`. It holds, in this order: for a **flagged** point a ring (an ellipse 18 wide and 18 high around the marker, no fill,
red outline of width 2) and the word `outside` (size 11, weight 600, centred on `x`) with its baseline at `y - 14` when the value is above UCL and `y + 20` when it is below LCL; the **marker** (an ellipse 8 wide, 8 high,
filled blue, or red when flagged, with a white outline of 1.5); the label lines (size 10, centred on `x`, the baselines `plotBottom + 16 + 12 k`); and the moving-range marker (8 by 8, at the y of the moving range) when the
point has one. A point that is not plotted has only its label.

## 8. The baseline bracket and the caption

When there are baseline points the **bracket** item runs from `x1 = x(first baseline point) - slot / 2 + 4` to `x2 = x(last baseline point) + slot / 2 - 4`: the stroke `M x1,bracketY-5 V bracketY H x2 V bracketY-5` and the
text `baseline (b)` centred between `x1` and `x2` at `bracketY + 13` (size 10). Its bounds are `(x1, bracketY - 5, x2 - x1, 24)`.

The **caption** is a rounded strip at `(left, mrPlotBottom + 24)`, `estimate(caption, 13) + 16` wide and 28 high, with the caption at `(strip.x + 8, strip.y + 19)` (size 13, weight 600).

## 9. The lists under the caption, and the notes

Everything written that has no place in the charts is drawn, never hidden. A list item (bounds `(left, strip.y + 38, AXIS_W + W, height)`) holds, from `y = strip.y + 52`, the title (size 12, weight 700), 18 lower the lines
(size 11, 14 apart), and 8 more before the next list. The lists are `Notes` (each non-empty note as `label: note`) and `Not plotted` (each point that is not plotted as `label: value as written`, or `label: no value`; and, when
`spc_baseline` was written and could not be used, `spc_baseline was not used: value`). Lines wrap to `AXIS_W + W - 8`.

An element with the role `note` stands to the right of the chart at `x = plotRight + GUT + 24`, from `top` down, 220 wide, with a gap of 20 (its own drawing is moved with it).

## 10. Worked example: case 1201 (`spc-full`)

Twenty points, `unit` mm, `spc_baseline` 12. The baseline values are 10.2, 9.8, 10.5, 10.1, 9.7, 10.3, 10.0, 10.4, 9.9, 10.2, 9.6, 10.1, whose sum is 120.8.

- `X-bar = 120.8 / 12 = 10.0667`.
- The moving ranges: 0.4, 0.7, 0.4, 0.4, 0.6, 0.3, 0.4, 0.5, 0.3, 0.6, 0.5 (sum 5.1). `MR-bar = 5.1 / 11 = 0.4636`.
- `UCL = 10.0667 + 2.66 x 0.4636 = 11.2999` and `LCL = 10.0667 - 1.2333 = 8.8334`.
- Flags: point 14 (11.9 > 11.2999) and point 19 (8.3 < 8.8334). Point 13 (10.3) is inside. The caption is `20 points, 12 in the baseline, 2 outside the limits`.
- Axis: lowest = 8.3, highest = 11.9, span 3.6; the steps 0.1, 0.2 and 0.5 give 36, 19 and 8 steps, too many; the step 1 gives 8 to 12, 4 steps. Ticks 8, 9, 10, 11, 12.
- Moving-range axis: largest 1.9; step 0.1 needs 19 steps, 0.2 needs 10, 0.5 needs 4 (at most 5): step 0.5, maximum 2, ticks 0, 0.5, 1, 1.5, 2.
- Widths: the widest tick label `0.5` has the estimate 25, so `AXIS_W = 56`; the widest point label `20` gives 21, so `SLOT = 44` and `W = 880`; the widest line label `MR-bar = 0.4636` has the estimate 109.75, so
  `GUT = 110 + 12 = 122`. `PX = 76` and `plotRight = 956`.
- Heights: `plotTop = 126`, `plotBottom = 366`; one label line, so `labelsBottom = 385`, `bracketY = 395`, `mrTop = 435`, `mrPlotTop = 461`, `mrPlotBottom = 581`; the caption strip is at y = 605 and is
  `377.2 + 16 = 393.2` wide.
- Point 1 stands at `x = 76 + 22 = 98` and `y = 366 - 26 - (10.2 - 8) / 4 x 188 = 236.6`. Its label `1` is at `(98, 382)`. Point 14 stands at `x = 76 + 13.5 x 44 = 670` and `y = 340 - 3.9 / 4 x 188 = 156.7`;
  its ring is the ellipse `(661, 147.7, 18, 18)` and the word `outside` is at `(670, 142.7)`.
- The label column: `UCL = 11.2999` at the baseline `min(yU + 4, yX - 10)`; the three lines are more than 14 apart here, so each label stands 4 below its own line.

The other cases show what changes: all points as the baseline (1202), no flag (1203), a point below LCL with `outside` under its ring (1204), equal values with the three labels moved apart (1205 and 1206), negative values
(1207), a missing and a non-numeric value with the line broken and the moving range across the gap (1208), a `spc_baseline` of 1 or larger than the points, so that nothing is computed (1209, 1210), one valid point (1211), no
point (1212), repeated labels (1213), the rounding of labels (1214, 1215), long labels (1216), 60 points (1217), a long unit (1218), notes (1219) and the night theme (1220).

## 11. Open points

1. The words drawn by the chart itself (`Individuals`, `Moving range`, `outside`, `baseline`, `Notes`, `Not plotted`, `X-bar`, `UCL`, `LCL`, `MR-bar` and the caption) are English: drawn labels cannot be translated yet
   (the same open point as for the other chart types).
2. The point labels are drawn under the individuals chart only; the moving-range chart has no labels of its own. Both charts share the slots, so a label stands above the moving range it belongs to.
3. The strokes of the night theme are recoloured by the theme as the other charts are; the red of the limits and of the ring is the same in both themes.
