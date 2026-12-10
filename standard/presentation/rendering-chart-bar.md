# Rendering: bar charts

**Status: data-chart chapter 2 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (the `bar` and `topk` marks of `drawChart` in `data-charts.ts`) and the conformance cases whose names
begin `chart-bar`. It applies to `chart.basic@1` with `mark` `bar`, and to the `topk` mark. The records, the bindings, the plot, the
axes, the domain, the colours and the legend are in `rendering-chart-common.md` and are not repeated.

## 1. What is drawn

Everything is drawn in this order: the **axes** (one item), the **legend** when there is a series, the caption of a top-k chart,
then **one rectangle per point** in the order of the points (the order of the records after `order`, `filter` and aggregation), then
the **error intervals**. The bar chart needs a categorical x: a `number` or `date` x is an error (`Bar/top-k require categorical
x.`). A bar is one item whose target is its record (when records were aggregated, the first of them; the others are contributors, so
selecting the bar selects them all). Its accessible name is `x: y` (with ` (series)` when there is a series), the y written with
five significant digits.

## 2. One bar

Let `n` be the number of categories (the distinct x, in order of first appearance), `plot` the plot and `ys` the linear scale of
the domain onto `[plot.bottom, plot.top]` (`rendering-chart-common.md`, section 4). The **band** of a category is
`band = plot.width / n`, and category k has its centre at `cx = plot.x + (k + ½) × band`.

With no series, or the series of section 3 not grouped, the bar is the rectangle:

| | |
| --- | --- |
| x | `cx − 0.4 × band` |
| width | `max(1, 0.8 × band − 1)` |
| top | `ys(max(base, base + y))` |
| height | `max(0, ys(min(base, base + y)) − top)` |

where `base` is 0 (for a stack, section 3). The bar is therefore 80 % of its band, less 1, centred on it; a negative value hangs
**below zero**, between `ys(0)` and `ys(y)`; a value of 0 is a rectangle of height 0 at `ys(0)`; the rectangle has no outline and the
opacity 1.

**Colour.** A chart with one series (or none) colours its bars **by category**: category k takes colour `k mod 7` of the palette. A
chart with several series colours **by series**: series s takes colour `s mod 7`. (The bars of the `chart-bar` case are blue, green,
orange.)

**A gap** (`missing` `gap`, a record with no y) is not a bar: the category keeps its place and the text `missing` is drawn centred at
`(cx, plot.bottom + 34)`, size 10, in an item of 48 by 18 at `(cx − 24, plot.bottom + 22)`. With `missing` `skip` the record is
dropped before the categories are counted, so the category does not exist.

**With `transform`** the bars have the transformed values and the axis its numbers (`log` of 1, 10, 100 is 0, 2.303, 4.605; a bar
of height 0 is drawn for the first).

## 3. Several series

`series` names the field that holds the series label; the categories are still the x. The `arrangement` is `group` (the default),
`stack` or `percent`.

- **`group`**: the categories' bands are divided among the series. With `m` series the width of a bar is
  `0.8 × band / m − 1` (at least 1) and series i (from 0, in the order of first appearance) starts at `cx − 0.4 × band + i × (0.8 ×
  band / m)`. A record the category lacks leaves its slot empty.
- **`stack`**: all the series of a category share the band and the bar width of section 2. In the order of the points (the records), each value is
  placed on the **running total** of those of its category before it: a positive value from the total of the positive values, a negative one from
  the total of the negative values (so negative segments hang below zero separately). `base` is that total, and the domain takes
  every top. A stack needs **complete data**: every category must have every series, or `series_missing` `zero`
  fills the absent ones with 0 (an error otherwise: `Stacks require complete data or explicit zero-filled series.`; with a gap:
  `Missing stacked values require explicit zero filling.`).
- **`percent`**: a stack in which each y is first replaced by `y / (the total of its category) × 100`, so that every stack is 100
  tall and the domain is 0 to 100. It needs non-negative values and a positive total for each category (`Percent stacks require
  nonnegative values and positive totals.`).

The legend lists the series in order, each with the colour of its bars.

## 4. Top-k

The `topk` mark draws the `k` largest values (`k` is a whole number from 1 to 100, default 10), each a bar, **in descending order of
value** (ties by x as text, then by the order of the records), instead of the order of the records. The other values are added up
into one more bar at the right named `Others` in colour `#C6D5E6`, unless `others` is `false`; the bar of `Others` stands for the first of the
records it replaces. The chart has a caption: `Top k categories by value; remaining values grouped as Others.` (without the second half
when `others` is `false`). The data is aggregated first if `aggregate` is set.

## 5. Error intervals

When `error` is given as `{value, low, high}` (fields of the record), every bar has an interval drawn after the bars: with
`amount = value` the interval is `y − amount` to `y + amount`; `low` and `high` give the two ends directly. The path is one
vertical line at the bar's centre with a cap 8 wide at each end, `#334155`, 1.5 wide:
`M cx,ys(low) V ys(high) M cx−4,ys(low) h8 M cx−4,ys(high) h8`. The ends enter the domain (so the domain grows to hold them).
An end that is not a finite number, or `low > high`, is an error for that bar (`Error bounds must be finite and increasing.`).
The interval is centred on the **category**, even for a grouped bar.

## 6. Worked examples

All come from the conformance cases `chart-bar*`, tested by `rendering-chart-bar.test.mjs`. The plot is (96, 108), 800 by 468.

1. **Three bars** (`chart-bar`; 3, 7, 5): the domain is [0, 7]; the ticks are 0, 1.4, 2.8, 4.2, 5.6, 7; `band = 266.67`, so the
   first bar is at x = 122.67, 212.33 wide (`0.8 × 266.67 − 1`), and its top is `576 − 3 / 7 × 468 = 375.43`; the categories are
   centred at 229.33, 496 and 762.67 and have colours blue, green and orange.
2. **A unit** (`chart-bar-unit`): the y axis is titled `ms` instead of the binding.
3. **A negative value** (`chart-bar-negative`; 3, −2, 5): the domain is [−2, 5]; zero is at `576 − 2 / 7 × 468 = 442.29`; the second bar
   hangs from there to 576, and the **zero line** `M96,442.286 H896` is drawn (`#64748b`, 1.5 wide).
4. **One bar** (`chart-bar-one`): the band is the whole 800, so the bar is 639 wide at x = 176; the domain is [0, 4].
5. **All zero** (`chart-bar-zero`): the domain is [0, 1] and both bars have height 0 at y = 576.
6. **Grouped** (`chart-bar-group`): the band is 400 and the bars 159 wide: series A starts at `296 − 160 = 136` and series B at 296.
7. **Stacked** (`chart-bar-stack`; Mon 3 + 4, Tue 6 + 2): the domain is [0, 8]; on Mon, A is 175.5 high from 576 and B 234 high above it.
8. **Percent** (`chart-bar-percent`): the ticks are 0, 20, …, 100; on Mon A is 75 % (351 high) and B 25 % (117).
9. **Top-k** (`chart-bar-topk`; 5, 9, 2, 4 with k = 2): B and A, then `Others` of 6, in `#C6D5E6`, and the caption at (48, 638).
10. **Duplicates** (`chart-bar-duplicate`) are an error and the view shows its message; `aggregate` `sum` (`chart-bar-sum`) adds
    them (Mon 7), and `count` (`chart-bar-count`) counts them (Mon 2).
11. **An error interval** (`chart-bar-error`): Tue 7 ± 1: the line from `ys(6) = 225` to `ys(8) = 108` at x = 696.
12. **A gap** (`chart-bar-gap`) and **skip** (`chart-bar-skip`), **a missing value** (`chart-bar-missing`) and **no binding**
    (`chart-bar-nobinding`) show the rules of section 2 of the common chapter.

## Open points for the owner

1. **A bar of height 0 is still drawn** as a rectangle of no height (and a bar of `log` 1 is drawn as nothing); it could be omitted.
2. **A bar is at least 1 wide but may be less than 1 high**: a very small value is a line too thin to see.
3. **The colour by category** means one series is a rainbow while two series are two colours; a chart of one series and a chart of
   two series do not use the same colours for the same series.
4. **Grouped and stacked bars can have an `Others`** only through top-k, which does not accept a series.
5. **The error interval is centred on the category**, not on its bar, so in a grouped chart it does not touch the bar it belongs to.
