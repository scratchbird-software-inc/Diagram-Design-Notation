# Rendering: radar, parallel-coordinate and candlestick charts

**Status: data-chart chapter 5 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (the `radar`, `parallelcoords` and `candlestick` marks of `drawChart` in `data-charts.ts`) and the
conformance cases whose names begin `chart-radar`, `chart-parallel` and `chart-candle`. The records, the bindings, the plot, the
colours, the legend and the caption are in `rendering-chart-common.md`. The radar and the parallel-coordinate chart are one piece of
code in the reference and are specified together; the candlestick uses the common axes of the bar chapter.

## 1. What radar and parallel coordinates share

Each record is a point with an **axis** (its x, a category), a value (y) and, normally, a **series**. The chart is a table of series
by axes.

- **Axes** are the distinct x in order of first appearance; **series** the distinct series values in order of first appearance (a
  record without a `series` binding has the one series named `""`).
- The data must have **no two records for one (axis, series)**, and **3 to 40 axes** for a radar, **2 to 24** for parallel
  coordinates; otherwise the whole view is an error (`Axes and series must have unique samples and stay within the axis bound.`;
  `chart-radar-two`). Aggregation is not available.
- x must be a category (`radar requires categorical x.`). Options admitted besides the common ones: `series` for both.
- Items are drawn in this order: the **legend** (the common one: one swatch and the series name, or the last dotted part of the `y` binding when
  the series is `""`), for a radar the four **rings**, then one **axis** item for each axis, then one item for each series, then the
  **caption**. Colour `s mod 7` of the palette belongs to series `s`.
- A series item is named after the series (or `radar` / `parallelcoords`), its target is the first of its records and its
  contributors are all of them; its bounds are the plot (extended to hold its texts). It is a path 1.5 wide in the series colour with
  the opacity of the fill 0.12, and a **marker** (a circle of radius 3, filled in the series colour, outlined white 1 wide) at each
  vertex.

## 2. Radar

The centre is the middle of the plot, `(plot.x + plot.width / 2, plot.y + plot.height / 2)` = (496, 342), and the radius
`R = 0.42 × min(plot.width, plot.height)` = 196.56. `max` is the largest value of the chart, or 1 when that is less. Axis `i` of `n`
points at the angle `a(i) = i × 360° / n − 90°` (the first is straight up; they run **clockwise**), and the vertex of value `v` on
it is `(cx + R × v / max × cos a, cy + R × v / max × sin a)`. **Values below 0 are an error** for the whole view (`Radar values must
be nonnegative.`; `chart-radar-negative`); the scale is shared by every axis.

- **Rings.** Four items named `Radar scale`, for `k` = 1 to 4: the closed polygon through the vertices of value `max × k / 4` of
  every axis, `#D9E3EF`, 1.5 wide, no fill, and the label of that value (five significant digits) at `(cx + 6, cy − R × k / 4)`,
  size 10, started at that x.
- **An axis** is the line from the centre to the vertex of value `max`, `#cbd5e1`, 1.5 wide, and the name of the axis, size 11,
  centred at `(end x, end y − 6)`.
- **A series** is the **closed** polygon through its vertices in the order of the axes, filled and stroked in its colour. A series
  that lacks a value on an axis is **not drawn at all**, and an error `Radar requires a declared value at every series/axis
  intersection.` is reported for it (the other series are drawn; `chart-radar-absent`).
- The caption is `Shared radial scale: 0–max.` with ` unit` before the full stop when `unit` is set (`chart-radar-unit`); the unit
  appears nowhere else.

## 3. Parallel coordinates

There must be a `series` (`parallelcoords requires a series binding.`). The axes are **vertical lines** at
`x(i) = plot.x + i × plot.width / (n − 1)` (the first at the left edge of the plot, the last at the right), each from `plot.bottom`
to `plot.top`, `#cbd5e1`, 1.5 wide. Every axis has **its own scale**: the domain is the lowest and highest value of that axis
(widened by `max(0.5, 1 %)` on both sides when they are equal), the low value at the bottom of the plot and the high at the top.

- **An axis** item also has its name, size 11 centred at `(x, plot.y − 6)`, the **high end** of its domain size 10 at
  `(x + 6, plot.y + 14)` and the **low end** at `(x + 6, plot.bottom − 4)`.
- **A series** is the **open** polyline through the points `(x(i), scale value)` (no fill), with its markers.
- An axis on which all the values are equal, or on which a series has no value, is **UNKNOWN**: the point is drawn at the middle of
  the plot's height, `plot.y + plot.height / 2`, and one **warning** `Constant or missing axes are UNKNOWN at mid-height.`
  (code `DDN-PJW04`) is reported for each series that has such a point (`chart-parallel-flat`, `chart-parallel-absent`). The
  chart is still complete.
- The caption is `Each axis is normalized independently; constant or missing values are UNKNOWN at mid-height.`

## 4. Candlestick

Each record is one candle with four numbers, taken from the fields named by the options `open`, `high`, `low`, `close` (default
the keys `open`, `high`, `low`, `close`, read like the other bindings; `chart-candle-fields`). **No `y` binding is needed**. x is a
`category` or a `date` (`x_type`), **not a number** (`Candlestick x must be category or UTC date.`), and two candles may not have the
same x (`chart-candle-duplicate`). Every candle must have four finite numbers with `low ≤ min(open, close)` and `high ≥ max(open,
close)`, or the whole view is an error (`OHLC values must be finite and enclosed by low/high.`; `chart-candle-invalid`).

- The **domain** is the lowest `low` to the highest `high` (not zero-based; widened by `max(0.5, 1 %)` when equal) and the **axes**
  are the common ones of `rendering-chart-common.md`, section 3, with one category label for each candle, in the order of the
  records (not sorted, even for dates; a date is written `YYYY-MM-DD`).
- With `n` candles, `step = plot.width / n` and candle `i` has its centre at `x = plot.x + (i + ½) × step`.
- The **wick** is `M x,ys(high) V ys(low)`, 1.5 wide; the **body** is the rectangle of width `0.44 × step` centred on `x`, from
  `ys(max(open, close))` down, of height `max(1, ys(min(open, close)) − ys(max(open, close)))`, 1 wide outline `#cbd5e1`. Both are
  filled / stroked **`#34976E` (green) when `close ≥ open`** and **`#AC6538` (brown)** otherwise. The item's bounds are the body's
  width and the wick's height.
- The y axis title is the **`unit`** when it is set and **empty** otherwise (`chart-candle-unit`; owner, 2026-12-10): a candle has no single y.
- The accessible description is `Open o; high h; low l; close c`. The caption is `OHLC: bodies span open to close; wicks span low
  to high; green indicates close at or above open, brown indicates a fall.`

## 5. Worked examples

All come from the conformance cases named above, tested by `rendering-chart-radar.test.mjs`. The plot is (96, 108), 800 by 468.

1. **A radar** (`chart-radar`; A: 4, 8, 6; B: 7, 3, 5 on Speed, Power, Range): `max` is 8; the rings are triangles, the first
   `M496,292.86 L538.556,366.57 L453.444,366.57 Z` with the label `2` at (502, 292.86); the Power axis ends at (666.226, 440.28);
   A is `M496,243.72 L666.226,440.28 L368.331,415.71 Z`; the caption is `Shared radial scale: 0–8.`
2. **Without a series** (`chart-radar-single`; 4 axes): the legend has one swatch and the last dotted part of the binding (`value`); the axes point up,
   right, down, left.
3. **Parallel coordinates** (`chart-parallel`): the axes are at x = 96, 496 and 896; Speed is labelled 7 above and 4 below; A is
   `M96,576 L496,108 L896,108`, B `M96,108 L496,576 L896,576`.
4. **A flat axis** (`chart-parallel-flat`; Power 5 for both): both lines end at (896, 342) and the labels on that axis are 5.5 and 4.5.
5. **Candles** (`chart-candle`; Mon 10/14/9/13, Tue 13/15/11/12, Wed 12/12/12/12): the domain is [9, 15] and the ticks 9, 10.2, 11.4,
   12.6, 13.8, 15; Mon is green, a wick `M229.333,186 V576` and a body 117.33 wide at x = 170.67, y = 264, 234 high; Tue is brown;
   Wed is green with a body of height 1 and a wick of length 0.
6. **Other fields** (`chart-candle-fields`) and **dates** (`chart-candle-date`: `2026-03-01`, …) give the same shapes.
7. **Errors**: `chart-radar-two`, `chart-radar-negative`, `chart-parallel-noseries`, `chart-candle-invalid`, `-number`, `-duplicate`
   show their message as text at (40, 82).

## Open points for the owner

1. **A radar with a missing value draws the other series and omits that one without saying so in the picture**: only the error
   in the diagnostics says why it is absent, whereas parallel coordinates draw it at mid-height.
2. **Mid-height is not neutral**: an unknown value on a parallel axis is drawn as a real value in the middle of the scale (with only
   a warning), and a constant axis likewise.
3. **A radar has a single scale for all axes**, so axes with different units are not comparable; there is no per-axis scale as in
   parallel coordinates.
4. **The radar's rings carry labels only up the first axis**, and the axis names are not moved away from the ring.
5. **The radar and the parallel chart have no unit** apart from the radar's caption; the legend of a series-less chart shows the
   binding as written.
6. **A candlestick item is named `x: 0`**: the generic name uses the (unused) y value, which is 0, instead of the closing value.
7. **A candle is not sorted** and a body of 1 high is drawn for a flat day, which also looks like a "rise" (green).
8. **The candlestick's y axis is titled with the `y` binding** when it has one (or nothing), not `close` or a unit-less `price`.
