# Rendering: line, area and point charts

**Status: data-chart chapter 3 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (the `line`, `area` and `point` marks, the trend and the layers of `drawChart` in `data-charts.ts`) and
the conformance cases whose names begin `chart-line`, `chart-area`, `chart-point`, `chart-trend` and `chart-layers`. It applies to
`chart.basic@1` with `mark` `line`, `area` or `point`. The records, the bindings, the plot, the axes, the domain, the colours and the
legend are in `rendering-chart-common.md`; the stacking arrangements are those of `rendering-chart-bar.md`, section 3.

## 1. The three marks

All three take their points as the bar does (`rendering-chart-common.md`, section 2) and share the plot, the axes and the y domain,
which starts at zero. Unlike a bar they also accept a **number** or **date** x (`x_type` `number` or `date`, the default being
`category`).

- A **category** x is placed at the centre of its band, `cx = plot.x + (k + ½) × plot.width / n`.
- A **number** or **date** x is placed linearly: the x domain is the lowest and the highest x (not zero-based; widened by
  `max(0.5, 1 %)` on both sides when they are equal, `rendering-chart-common.md`, section 4) onto `[plot.x, plot.right]`. The axis
  has six labels at `plot.x + i / 5 × plot.width`, the value `interpolate(low, high, i / 5)` (a date is written `YYYY-MM-DD`, the
  time dropped). The ticks are equal parts of the domain, not tidy values (`chart-line-date` has `2026-01-05`, `2026-01-09`, …).

Items are drawn in this order: the **points** (the `point` mark), then for each series in order its **lines and areas**, then the
**trend**, then the **error intervals** (`rendering-chart-bar.md`, section 5, which are the same).

## 2. Line

A series is one polyline, an item named after the series (or `line`), whose target is the first record of the line and whose
contributors are all of them, with the bounds of the plot. Its path is `M x₀,y₀ L x₁,y₁ …` through the points in the order of the
categories on a category axis, and in the order of the records on a number or date axis (a number axis is not sorted), with the coordinates written to at most three decimals. It is:

- stroked in the colour of its series (series s takes colour `s mod 7` of the palette), **2 wide**, no fill;
- **dashed `6 3`** when the series is odd (the second, the fourth, …), solid otherwise;
- marked at each point by a circle of **radius 3**, filled in the colour of the series, with a white outline 1 wide (omitted when a
  layer has the `point` mark, section 8).

Two points with the same x in a series are an error (`Duplicate coordinates require an applicable explicit aggregation.`;
aggregation does not apply to lines, so the records must be made unique).

## 3. Number and date axes

On a number or date axis a series is drawn through **its own** points only: nothing is ever "absent". (`chart-line-number`,
`chart-line-date`.)

## 4. Gaps and absent points

A line is made of **segments**; each segment is its own item and path.

- A record with no y under `missing` `gap` ends the segment and starts a new one; the text `missing` is drawn for it under the axis
  (`rendering-chart-bar.md`, section 2). `chart-line-gap`: Mon–Tue, then Thu–Fri, with `missing` under Wed.
- On a **category axis**, a category that another series has and this one has not is **absent**. By default it also ends the
  segment (`chart-line-absent`); with `series_missing` `zero` a point of 0 is put in its place (`chart-line-zero`); with
  `series_missing` `error` an error `Series B is missing Tue.` is reported, and the line goes on across the missing category.
- A segment of **one** point is the path `M x,y` and its marker: only the marker can be seen.

## 5. Area

An area is drawn like a line, as a closed polygon: the points of the line, then the points of the base **in the reverse order**,
`M top₀ L top₁ … L base₁ L base₀ Z`, filled in the colour of the series at opacity **0.2**, stroked in the colour of the series 2
wide (dashed `6 3` for an odd series), with **no markers**. The base of a point is `ys(offset)`, with `offset` 0 for the arrangement
`group` (the default: the areas of the series overlap, each from zero) and the running total of the points before it of the same x
for `stack` and `percent`, which follow section 3 of the bar chapter (including its demand for complete data and, for percent,
non-negative values; `chart-area-stack`). A gap or an absent point cuts the polygon as it cuts a line.

## 6. Point

A point is a circle centred at `(x, ys(y))` with the radius `√size`, where `size` is the value of the field named by `size` (a
finite number not below 0), or **25** when `size` is not set, so the radius is 5. It is filled in its colour, with a white outline
1 wide; its item has the circle's bounding box. A single series colours its points **by category** (as bars), several series by
series. A size that is not a finite number ≥ 0 is an error for that point (`Point size requires a finite nonnegative value.`).

## 7. Trend

`trend` is `{method, show}` with `method` `linear` (the default) or `loess`; `show` `false` hides it. It uses **all** plotted
points, whatever their series, and needs a **number** x; otherwise a warning (not an error) is reported (`Trend requires numeric
x.`) and nothing is drawn. It is one item named `Linear trend` or `LOESS trend`, with the bounds of the plot, a dashed
(`6 3`) `#dc2626` path 1.5 wide.

- **Linear**: the least-squares line `y = intercept + slope × x` (`slope = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)²`), from the low end to the high end of the x
  domain: `M plot.x,ys(f(low)) L plot.right,ys(f(high))`. It needs at least two points with different x.
- **LOESS**: a local line with tricube weights, a span of two thirds and no robust iterations, evaluated at each distinct x (at
  most 201, evenly chosen from the sorted ones when there are more). For an evaluation point `x`: `count = max(3, ⌈n × 2/3⌉)`, the
  `radius` is the distance to the `count`-th nearest point (the first non-zero distance if that is 0), the weight of a point at distance `d ≤ radius` is
  `(1 − (d / (radius × (1 + 10⁻¹²)))³)³` and 0 beyond; the weighted least-squares line through the points is evaluated at `x`. It needs 3
  to 10,000 points and two different x. The path joins the evaluations in order of x.

## 8. Layers

`layers` is a list of `{mark, x, y, color, opacity}` with the marks `bar`, `point`, `line` and `area`; it requires the identity
transform. Without `series` each layer is a series named `Layer 1`, `Layer 2`, … and every record is drawn once in every layer, with the layer's own
`x` and `y` fields (or the chart's); with `series` there must be exactly one layer for each series, in the order of the series. The
layer's `color` (default the palette in order) and `opacity` (default 1) replace the colour and the opacity of its marks. All the
layers share the plot and the domain, and the **bars of a layered chart are laid out as a group** (`rendering-chart-bar.md`,
section 3) of as many series as there are **bar layers**: a line, point or area layer takes no part of the band (owner, 2026-12-10). A layered bar and a `line` must have the same kind of x as the chart.
(`chart-layers`: a bar layer and a line layer.)

## 9. Worked examples

All come from the conformance cases named above, tested by `rendering-chart-line.test.mjs`. The plot is (96, 108), 800 by 468.

1. **A line** (`chart-line`; 3, 7, 5): the path is `M229.333,375.429 L496,108 L762.667,241.714` with three markers.
2. **A numeric axis** (`chart-line-number`; (0, 1), (10, 5), (20, 3)): the labels are 0, 4, 8, 12, 16, 20 and the path
   `M96,482.4 L496,108 L896,295.2`.
3. **A date axis** (`chart-line-date`): the labels are `2026-01-01`, `2026-01-05`, …, `2026-01-21`.
4. **Two series** (`chart-line-series`): the second path is dashed `6 3` and in `#34976E`; the legend has both.
5. **A gap** (`chart-line-gap`): two segments and `missing` under Wed; **zero** (`chart-line-zero`): B goes to 0 at Tue (576);
   **absent** (`chart-line-absent`): B is two one-point segments.
6. **Area** (`chart-area`): `M229.333,375.429 L496,108 L762.667,241.714 L762.667,576 L496,576 L229.333,576 Z`; **stacked**
   (`chart-area-stack`): B's polygon sits on A's.
7. **Points** (`chart-point`): circles of radius 5, coloured by category; **sizes** (`chart-point-size`, areas 100 and 400): radius 10 and 20.
8. **Trend** (`chart-trend`; (1, 2), (2, 3), (3, 5), (4, 4), (5, 7)): slope 1.1, intercept 0.9; the line goes from (96, 442.286) to (896, 148.114);
   **LOESS** (`chart-trend-loess`) has five vertices, the first at (96, 450.293); `show: false` (`chart-trend-hidden`) draws none.
9. **Layers** (`chart-layers`): the bar is 212.33 wide (`0.8 × 266.67 − 1`: it has its whole band) and the line is the second layer: green, dashed.

## Decisions of the owner (2026-12-10) on the open points of the first version

1. **Only odd series are dashed**, as intended: colour is the main cue.
2. **A one-point line shows only its marker**, and a one-point area nothing, as intended.
3. **Only the bar layers share a band** (section 8).
4. **The trend is of all the points together**, never of one series; a trend for each series may come later as an option.
5. **Absent points exist only on a category axis**, as intended.
6. **A date axis shows only the date**, its ticks equal parts of the time, as intended.
7. **The areas of series overlap by default** (`group`); a stack has to be asked for, as intended.
