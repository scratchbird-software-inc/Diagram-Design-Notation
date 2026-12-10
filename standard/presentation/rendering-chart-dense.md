# Rendering: dense charts (heatmap, density heatmap, calendar and word cloud)

**Status: data-chart chapter 11 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (`drawDense` in `data-charts.ts` and `colorScale` and `DataScene.intensity` in `data-common.ts`) and the
conformance cases whose names begin `chart-heatmap`, `chart-density-heatmap`, `chart-calendar` and `chart-wordcloud`. It applies to
`chart.basic@1` and the single-kind profiles with the marks `heatmap`, `densityheatmap`, `calendar` and `wordcloud`. The records, the
bindings, the colours and the caption are in `rendering-chart-common.md`.

## 1. What the four share

The dense charts draw **a surface of many small marks**: cells coloured by a value, or words sized by one.

- **The plot** is the common one, (96, 108), 800 by 468, and the marks are placed inside it. There are **no axes in the sense of the bar chart**: the
  heatmap and the calendar label their own rows and columns.
- **Options admitted** besides the common ones: `heatmap` `series`; `densityheatmap` `bin_count`; `calendar` `iso`; `wordcloud` none.
- **The colour scale** `colorScale(v, [lo, hi])` is a ramp from pale to deep blue: with `t = clamp((v − lo) / (hi − lo), 0, 1)` (`t = 0.5` when `lo = hi`)
  the colour is `rgb(round(240 − 189 t), round(245 − 120 t), round(250 − 67 t))`: `rgb(240,245,250)` at `t = 0` and `rgb(51,125,183)` at `t = 1`.
- **The scale legend** (not the word cloud) is the first item, named `Intensity scale`: twenty boxes 6 by 10 at `(96 + 6 i, 66)`, `i` from 0 to 19, filled with the
  colour of `interpolate(lo, hi, i / 19)`, and the text `lo → hi` (the numbers with five significant digits, then ` unit` when `unit` is set) at `(226, 76)`, size 11.
  The domain `[lo, hi]` is the lowest and highest y (not zero-based) for the heatmap and the calendar, `[0, the fullest bin]` for the density heatmap (whose text always ends
  ` observations / bin`).
- **Errors that arrive after the legend is drawn are not shown** (section 6, point 1): the legend is already an item, so the view's own message is not written. They are
  diagnostics, and the chart shows only the legend.

## 2. Heatmap

x is the **column** and `series` the **row** (a heatmap needs a series: `heatmap requires a series binding.`, `chart-heatmap-noseries`); y is the cell's value. The columns are the distinct x and the rows the
distinct series, **each in order of first appearance**, at most 60 of each (`Heatmap is bounded to 60 by 60 cells.`). Two records for one (column, row) are an error (`Heatmap has duplicate category/series
cells.`, `chart-heatmap-duplicate`). A missing pair is simply blank (`chart-heatmap-missing`).

With `cw = plot.width / columns` and `rh = plot.height / rows` the items, in order, are: the **scale legend**; the **caption** `Color encodes cell value; missing category/series pairs are blank.`
(it comes before the cells); one item for each **column**, whose text is the name at `(plot.x + (i + ½) × cw, plot.bottom + 16)`, size 11, centred; one for each **row**, the name at
`(plot.x − 6, plot.y + (j + ½) × rh)` size 11, ending there (the rows from the top down); then one **cell** for each record, in order of the records, named `x, series: value`: the rectangle
`(plot.x + i × cw, plot.y + j × rh, cw, rh)` filled with `colorScale(v, [lo, hi])`, outlined `#fff` 1 wide, with the value (five significant digits) centred at `(x + cw / 2, y + rh / 2 + 4)`, size 11.

## 3. Density heatmap

Here x **and y are both numbers** (`x_type` `number`; the points are not a series). All the x equal, or all the y equal, is `Density heatmap is UNKNOWN when either coordinate has zero range.`
(`chart-density-heatmap-flat`); `bin_count` is a whole number from 2 to 60, default 20 (`Density heatmap requires 2..60 bins per axis.`, `chart-density-heatmap-bins`).

The x and y ranges are the lowest to the highest values. A point falls in the bin `(ix, iy)`, `ix = min(n − 1, floor((x − x₀) / (x₁ − x₀) × n))` and `iy` likewise for y, so the highest value
belongs to the last bin; `n` is `bin_count`. Items, in order: the **scale legend**; an item `Density heatmap axes` (the plot extended by its texts) with the six x labels at `plot.x + i / 5 × plot.width`,
`plot.bottom + 18`, centred, and the six y labels at `(plot.x − 7, plot.bottom − i / 5 × plot.height + 4)`, ending there, all size 10, the values `interpolate(low, high, i / 5)`; the
**caption** `n × n bins; color encodes observation count; empty bins are blank.`; then one **cell for each non-empty bin**, in the order in which the bins first receive a point, named `Bin ix:iy: count`: the rectangle
`(plot.x + ix × w, plot.y + (n − 1 − iy) × h, w, h)` with `w = plot.width / n`, `h = plot.height / n`, filled with `colorScale(count, [0, fullest])`, outlined `#fff`, the first record in the bin as target and all of them as contributors.
(Row `iy = 0` is at the bottom.)

## 4. Calendar

x is a **date** (`x_type` `date`, the default for this mark), y the value of that day; the days are UTC and the time of day is ignored. Two records on one UTC day are an error (`Calendar has more than one value for a UTC day.`,
`chart-calendar-duplicate`), and a span of more than 5,220 weeks (100 years) too.

The weeks start on **Monday**: `start` is the Monday on or before the earliest day, `weeks = floor((latest − start) / 7 days) + 1`, and `cell = min(28, plot.width / weeks, plot.height / 7)`. Day `d` is in column
`floor(d / 7)` (counted from `start`) and row `d mod 7` (Monday 0). Items, in order:

1. the **scale legend**;
2. seven **day names** `Mon` … `Sun`: the item `(plot.x − 32, plot.y + i × cell, 30, cell)`, the text at `(plot.x − 6, plot.y + (i + 0.65) × cell)`, size 10, ending there;
3. a **month name** (`Mar 2026`, in English, UTC) for each week whose **Monday** is in a different month from that of the week before (the first week counts): the item `(plot.x + week × cell, plot.y − 24, cell, 20)`, the text at `(plot.x + week × cell, plot.y − 10)`, size 10;
4. the **caption** `Monday-first calendar; UTC days; color encodes value; missing days are blank.`;
5. with `iso` set, an item `ISO week YYYY-Www` for each week (the year and number of the **Thursday**'s ISO week) holding the text `Wn` (no leading zero) size 9, centred at `(plot.x + (week + ½) × cell, plot.y − 5)`;
6. a **cell** for each record, in order of the records, named `YYYY-MM-DD: value`: the rectangle `(plot.x + column × cell, plot.y + row × cell, cell − 1, cell − 1)` filled with `colorScale(v, [lo, hi])`, outlined `#fff` 1 wide; it has no text.

## 5. Word cloud

x is the word and y its **weight**: all weights are above 0, the words are distinct, **at most 120** (`Word clouds require at most 120 unique labels with positive weights.`, `chart-wordcloud-zero`, `-duplicate`). There is no legend.

The words are placed **largest first** (a tie by the word as text, then by the order of the records). For the word of weight `v` with the largest weight `vmax`:
`size = 15 + (S − 15) × √(v / vmax)`, `S = max(30, min(58, plot.width / 9))` (58 by default), the box `width = measure(word, size) × 1.08 + 10` and `height = 1.3 × size`
(both times the view's font-size ratio for the height). It is tried at the points of a **spiral**: for `step = 0 … 409`, `a = 0.22 × step`, `r = 5 × a`, the box centred at
`(cx + r cos a, cy + 0.72 × r sin a)` with `(cx, cy)` the middle of the plot; the first position whose box is **inside the plot and at least 3 pixels from every box already placed** is taken. A word that finds none is **left out**
with a warning (`Word w does not fit and is omitted.`, code `DDN-PJW04`).

Each word is one item, in the order of placement: the box as its bounds and the text, size `size`, **bold** (weight 700), centred at `(box centre x, box y + height / 2 + 0.35 × size)`, in the colour `k mod 7` of the palette (`k` the word's position
in the order of placement). The caption is `Word size encodes weight; placement is deterministic and has no quantitative meaning.`

## 6. Worked examples

All come from the conformance cases named above, tested by `rendering-chart-dense.test.mjs`. The plot is (96, 108), 800 by 468.

1. **A heatmap** (`chart-heatmap`; A: Mon 1, Tue 5; B: Mon 3, Tue 9): the scale `1 → 9`; the columns are 400 wide and the rows 234 high; the cells are at (96, 108), (496, 108), (96, 342), (496, 342)
   with `rgb(240,245,250)` (1), `rgb(146,185,217)` (5), `rgb(193,215,233)` (3) and `rgb(51,125,183)` (9); the texts `Mon`, `Tue` at y = 592 and `A`, `B` at x = 90. **Missing** (`chart-heatmap-missing`): no cell for (Tue, B).
   **Flat** (`chart-heatmap-flat`): both cells are `rgb(146,185,217)`.
2. **A density heatmap** (`chart-density-heatmap`; ten points, 4 by 4 bins): the scale `0 → 5 observations / bin`; the first bin `(0, 0)` has 5 points and is the deepest, `rgb(51,125,183)`, at (96, 459), 200 by 117; the x labels run from 1 to 10 in six steps (1, 2.8, 4.6, 6.4, 8.2, 10).
3. **A calendar** (`chart-calendar`; 27 February to 9 March 2026): `start` is Monday 23 February; there are 3 weeks (`cell` 28); 27 February (a Friday) is the cell (96, 220) 27 by 27; the month names `Feb 2026` at x = 96 and `Mar 2026` at x = 124.
   **With `iso`** (`chart-calendar-iso`) the week labels are `W9`, `W10`, `W11`; **over a year end** (`chart-calendar-year`; from Monday 29 December 2025) they are `W1`, `W2` and the month names `Dec 2025`, `Jan 2026`.
4. **A word cloud** (`chart-wordcloud`; alpha 10, beta 6, gamma 4, delta 2, epsilon 1): `alpha` is size 58, box 157.42 by 75.4, the first at the centre of the plot; `beta` is size 48.308; the others follow the spiral.
5. **Errors**: `chart-heatmap-noseries`, `chart-density-heatmap-flat`, `-bins`, `chart-wordcloud-zero` and `-duplicate` show their message at (40, 82); `chart-heatmap-duplicate` and `chart-calendar-duplicate` show **only the scale legend**.

## Open points for the owner

1. **An error after the legend shows no message**: a repeated heatmap cell, a heatmap of more than 60 by 60, a calendar day repeated or a span over 100 years leaves the view with the legend alone and the reason only in the diagnostics. The legend could be drawn after the checks.
2. **The cell text is always dark**: the value on a deep blue cell is dark grey on dark blue and is hard to read.
3. **The calendar's week labels (`iso`) are drawn over the month names** (the week labels at 5 above the grid, the month names at 10 above it), so on the weeks where both appear they overlap.
4. **A month is named from the Monday of its week**, so a week that starts in February and ends in March is labelled February.
5. **The word cloud depends on the font's measure** of each word, so the placement is exact only when the same measure is used; the conformance set fixes it with its recorded widths.
6. **The word cloud drops words silently in the picture** (a warning in the diagnostics only) when the spiral finds no room.
7. **The heatmap has no row or column titles and no way to sort them**; they are in order of first appearance.
