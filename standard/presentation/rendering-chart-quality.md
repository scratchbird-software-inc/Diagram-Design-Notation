# Rendering: histogram, Pareto and waterfall charts (the quality transforms)

**Status: data-chart chapter 6 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (`drawQuality` in `data-quality.ts`) and the conformance cases whose names begin `chart-hist`,
`chart-pareto`, `chart-waterfall` and `chart-quality`. It applies to a `chart.*` view whose `transform` is `histogram`, `pareto` or
`waterfall` (the *retained transforms*; the fourth, `boxplot`, belongs to the statistics chapter, and the histogram *mark* drawn
from raw samples without boundaries is specified there too). The records, the bindings and the colours are in
`rendering-chart-common.md`; the bar chart's own arrangements, stacking and top-k are in `rendering-chart-bar.md`.

## 1. What the three share

- **The measurements are raw.** Each record is one measurement (a finite number, never a text such as `"12"`): `y` names the
  field. For the Pareto and the waterfall `x` names the category label (a text or a number); the histogram has no x. A record with a
  missing value is an error unless `missing` is `skip`, which leaves it out. A record whose `unit` differs from the chart's `unit`
  is an error. With no record at all nothing is drawn.
- **The mark is the bar** (the default). `series`, `layers`, `arrangement` and `aggregate` are not admitted
  (`Option series does not apply to bar`, `chart-quality-series`), and `x_type` must be `category` for the Pareto and the waterfall.
  The options admitted besides the common ones are, for the histogram, `bins`, `normalize` and `outside`; for the waterfall `step`
  and `baseline`; for the Pareto none.
- **A different plot.** The plot of these charts is `(allocated x + 52, allocated y + 50, w, h)` with `w = max(80, W − 110)` and
  `h = max(80, H − 122)`: with the default view **(84, 108), 786 by 468**, not the 800 by 468 of the other charts. The axes are
  one item named `histogram axes`, `pareto axes` or `waterfall axes`, drawn as in the common chapter, section 3, except that the
  tick labels of the y axis end at `plot.x − 6` = 78 (as before) and that **the y axis is titled with `unit` or the `y` binding as
  written**. The y domain is zero-based, six equal ticks.
- **Errors** are those of the data (section 1 of the common chapter) and, for the three operations, a message from the operation
  itself. An operation error is shown as text at (40, 82), **the message alone** (`A sample is outside the declared histogram
  boundaries.`), and nothing else is drawn.
- The **caption** is below.

## 2. Histogram

The options give the **boundaries** `bins` (a list of 2 to 101 finite numbers, strictly increasing: otherwise `Histogram needs 2..101
finite, strictly increasing bin boundaries.`; no list at all: `Histogram transform requires explicit bin boundaries.`;
`chart-hist-nobins`, `chart-hist-order`). Bin `k` is `[b(k), b(k+1))`, **except that the last bin includes its upper boundary**.

- **Outside** says what happens to a sample that is below the first boundary or above the last: `error` (the default; the whole chart
  is an error, `chart-hist-outside`), `drop` (the sample is left out) or `clip` (it is counted in the first or last bin).
  If every sample is dropped, the chart is an error.
- **Normalize** `count` (the default; `false` is the same), `probability` (`true` is the same) or `density`. The value of a bin is
  its count `c`, or `c / n`, or `c / n / (its width)`, where `n` is the number of samples that were kept.
- The **x axis** has six numeric labels, `interpolate(first, last, i / 5)` at `plot.x + i / 5 × plot.width`, and the **y domain** is
  `[0, the largest value]`.
- **A bar** for each bin, **including empty ones**: x `xs(b(k))`, width `0.96 × (xs(b(k+1)) − xs(b(k)))`, top `ys(value)`, down to
  `plot.bottom`, filled `#337DB7`, no outline, where `xs` maps the boundaries linearly onto the plot's width. Its item is named
  `low–high: value`, its target is the first sample in it (the view for an empty bin) and its contributors are all of its samples;
  its description is `N measurements; normalization; final upper boundary included`.
- The **caption** is `Explicit bins; left inclusive, right exclusive except final upper boundary; ` followed by the normalization
  as authored (`count` by default).

## 3. Pareto

The records are grouped by their label (the text of x), **summing** the measurements of a group (so duplicates are allowed and
added). A measurement below 0, or a total that is not above 0, is an error (`Pareto requires nonnegative finite category
measurements.`). The groups are sorted **from the largest sum down**, a tie keeping the order of the first record of each group
(`chart-pareto`: B 20, then A 10, then C 10).

With `n` groups the band is `plot.width / n`; group `k` has the centre `x = plot.x + (k + ½) × band`, and its y domain is `[0, the
largest sum]`. Items, in this order, for each group in turn:

1. its **bar**: x `x − 0.4 × band`, width `0.8 × band`, top `ys(sum)` to the bottom; colour `k mod 7` of the palette (a different
   colour for each bar); named `label: sum`, targeting the first record of the group, its contributors the group's records;
2. its **cumulative marker**: a circle of radius 4, `#dc2626`, outlined white, centred at `(x, py(cumulative))`, where `cumulative`
   is the running sum of the groups so far as a percentage of the total (the last is exactly 100) and `py` maps 0–100 onto the
   plot's height; named `Cumulative c%` with `c` written in full (it is not rounded); its contributors are all the records of
   the groups up to and including this one.

Then one item, `Pareto cumulative percentage`, with the bounds of the plot extended by its labels: the polyline `M x₀,py₀ L …`
through the markers (`#dc2626`, 1.5 wide, no fill) and the five labels `0%`, `25%`, `50%`, `75%`, `100%` at `(plot.right + 6, py(v) +
4)`, size 10, started there. The caption is `Descending measurements; line shows cumulative percentage.`

## 4. Waterfall

The option `step` names the field that says what each record is: `delta`, `subtotal` or `total` (anything else is an error,
`Waterfall step values are delta, subtotal or total.`; no `step` binding: `Waterfall requires a step field binding.`). The stages are
in the order of the records and their labels must be **distinct** (`Waterfall requires distinct ordered stage labels.`).

A running total starts at `baseline` (default 0). A **delta** adds its value to the total; a **subtotal** or **total** does not
change it and its value must **equal the running total** (to a relative 10⁻¹⁰), or the chart is an error (`Waterfall subtotal/total
differs from the running total.`; `chart-waterfall-mismatch`). A delta bar runs from the total before to the total after; a subtotal
or total bar runs **from 0** to the running total. The y domain holds every start and end and 0.

With `n` stages and `band = plot.width / n`, stage `k` has its centre at `x = plot.x + (k + ½) × band`, and its bar is the rectangle
x `x − 0.4 × band`, width `0.8 × band`, top `ys(max(start, end))`, height `max(1, |ys(start) − ys(end)|)`, no outline. Its colour is
`#8259B1` for a total, `#337DB7` for a subtotal, `#34976E` for a delta of 0 or more and `#AC6538` for a negative one. Every
stage but the last also draws a **connector**: `M x + 0.4 × band, ys(end) H x + 0.6 × band`, `#64748b`, 1.5 wide, dashed `3 2`
(inside the same item, outside its bounds). The item is named `label: kind value`; its description is `From start to end; totals are
not additional deltas.` The caption is `Running totals; deltas change the total, subtotals and totals summarize it.`

## 5. Worked examples

All come from the conformance cases named above, tested by `rendering-chart-quality.test.mjs`. The plot is (84, 108), 786 by 468.

1. **A histogram** (`chart-hist`; 1, 2, 2, 3, 5, 8, 9, 12 in `[0, 4, 8, 12]`): counts 4, 1, 3; the domain is [0, 4]; the bars are
   251.52 wide (`0.96 × 262`) at x = 84, 346 and 608, 468, 117 and 351 high; the x labels are 0, 2.4, 4.8, 7.2, 9.6, 12 (the 12 is in
   the last bin).
2. **Normalized** (`chart-hist-probability`, `-density`): the y labels end at 0.5 and 0.125 and the bars do not change.
3. **Outside** (a sample 20): an error (`chart-hist-outside`); `drop` gives the bars of 1; `clip` makes the last bin 4, 468 high.
4. **A Pareto** (`chart-pareto`; A 5, B 20, C 10, A 5): B, A, C with 20, 10, 10; the bars are 209.6 wide at 110.2, 372.2, 634.2; the
   cumulative percentages are 50, 75, 100 and the line is `M215,342 L477,225 L739,108`.
5. **A waterfall** (`chart-waterfall`; Start 100, Sales +50, Costs −30, Subtotal 120, Tax −20, Total 100): the domain is [0, 150]; the
   band is 131 and the bars 104.8 wide; Start is green from 576 up to 264; Costs brown from 108 to 201.6; Subtotal blue from 0;
   Total purple. **With a baseline of 10** (`chart-waterfall-baseline`) Start runs from 10 to 110 and the domain is [0, 160].
6. **Errors**: each of `chart-hist-nobins`, `-order`, `chart-pareto-negative`, `chart-waterfall-mismatch`, `-step`, `-nostep`,
   `-duplicate` shows its message at (40, 82).

## Open points for the owner

1. **The quality charts have a different plot** from the other charts (84 and 786 wide against 96 and 800), so a Pareto and a bar
   chart of the same data do not line up.
2. **Decided (owner, 2026-12-10): operation errors are the message alone**, with no `Error: ` in front, as the data errors are; only the first message is shown.
3. **The histogram's bars are 96 % of their bins**, so there is a small gap between them, starting flush at the boundary; the usual
   histogram has no gap.
4. **A Pareto's bars are all different colours**, though they are one measure; the cumulative scale is shown only by the labels at the
   right, with no axis line or title, and the names of the markers carry unrounded percentages (`Cumulative 66.6666666667%`).
5. **A waterfall's baseline moves only the deltas**: a subtotal or total bar still starts at 0, and the baseline is not drawn.
6. **A delta of 0 is a bar 1 high**, the same as a negligible rise.
7. **The connector is outside the bar's bounds**, so a selection highlight does not include it.
8. **The histogram must be given its boundaries here**; the choice of bins from the data is the mark in the statistics chapter.
