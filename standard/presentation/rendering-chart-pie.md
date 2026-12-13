# Rendering: pie, donut, funnel and gauge charts

**Status: data-chart chapter 4 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (the `pie`, `donut`, `funnel` and `gauge` marks of `drawChart` in `data-charts.ts`) and the conformance
cases whose names begin `chart-pie`, `chart-donut`, `chart-funnel` and `chart-gauge`. It applies to `chart.basic@1` and to the
single-kind chart profiles with those marks. The records, the bindings, the colours, the legend and the caption are in
`rendering-chart-common.md`. These four marks have **no axes and no scale**: they are the first to draw their own frame.

## 1. What the four share

- **Categorical x.** x must be a `category` (a `number` or `date` x is an error: `pie requires categorical x.` and so on). Each
  record is one *point* with a label (x) and a value (y).
- **The plot** is that of the common chapter, (96, 108), 800 by 468 by default, but no axis is drawn: the marks are placed inside it.
- **Options.** Only some options are admitted for each mark, on top of the common ones (`rendering-chart-common.md`, section 1):
  `donut` admits `inner_radius`, `gauge` admits `target` and `bands`, `pie` and `funnel` admit nothing more. Any other option is an error
  (`Option series does not apply to pie`), so **a pie, donut, funnel or gauge never has a `series`** (the common chapter's list of
  marks that take a series does not include them; `chart-pie-series`).
- **Duplicates.** Two records with the same label are an error for pie, donut and funnel (`Duplicate coordinates require an applicable
  explicit aggregation.`); `aggregate` `sum`, `count`, `min`, `max`, `average` or `median` combines them for **pie and donut only**
  (`chart-pie-sum`; the first record of a label stands for the group, the groups are in order of first appearance).
- **One item per point**, whose target is its record and whose name is `x: y` (y with five significant digits).

## 2. Pie

The shares are the values divided by their **total**. The values must all be at least 0 and the total above 0, or the whole view is
an error (`Arc shares require nonnegative values and a positive total without series.`; `chart-pie-negative`, `chart-pie-total`).

Let `legendWidth = min(240, plot.width × 0.35)`. The pie is a circle of

| | |
| --- | --- |
| centre x | `plot.x + (plot.width − legendWidth) / 2` |
| centre y | `plot.y + plot.height / 2` |
| radius | `min(plot.width − legendWidth − 24, plot.height) / 2` |

(default: centre (376, 342), radius 234). The slices run **clockwise from the top**: the first starts at the angle −90° (twelve
o'clock) and each ends `share × 360°` later. A slice is the path

`M start-point A r,r 0 large 1 end-point L centre Z`

where the points are `(cx + r cos a, cy + r sin a)`, `large` is 1 when the slice is more than half the circle and 0 otherwise, and
the sweep is 1. It is filled with colour `k mod 7` of the palette, where **k is the position of the label among all the labels**,
and stroked `#fff` 1.5 wide. **A whole circle** (a single slice, or the only slice that is not 0) is drawn as **two half arcs**, `M start A r,r 0 1 1 opposite A r,r 0 1 1 start Z` (the arc of a slice whose end is its start would be omitted by SVG; `chart-pie-one`), and with a hole as the outer circle followed by the inner circle in the opposite direction (`chart-donut-one`). The item's bounds are the **whole circle's square** (468 by 468), the same for every slice.

- A slice of **0** is not drawn (no item, no label), but it keeps its place in the colours and in the legend (`chart-pie-zero`).
- A slice of more than **5 %** of the total has a **label** `NN%` (the share in percent, five significant digits, `30%`), size 11,
  white, centred at the point of its middle angle at **0.72 of the radius** for a pie, and at the **middle of the ring**, `(ri + r) / 2`, for a donut (owner, 2026-12-10). The label is not moved down to its centre line.
- The **legend** is vertical, with one row for each label *including zero ones*: at `left = plot.right − legendWidth` and a first
  row at `y = plot.y + 20`, rows 22 apart; each row is a swatch 10 by 10 at `(left, y − 9)` and the text `label: value` (with
  ` unit` after the value when `unit` is set) at `(left + 16, y)`, size 11.
- The **caption** is `Shares of total T; angles encode values.` (`T` the total, with ` unit` when set).

## 3. Unit

`unit` is not an axis title here: it follows the values in the legend, the funnel's text and the caption (`chart-pie-unit`:
`A: 30 ms`). It has no effect on a gauge.

## 4. Donut

A donut is a pie in which each slice has a hole: the path is
`M start-point A r,r 0 large 1 end-point L end-inner A ri,ri 0 large 0 start-inner Z`, with `ri` the inner radius,
`min(0.9 × r, inner_radius)` where `inner_radius` is a number of **pixels** (default `0.55 × r`, 128.7 for the default radius).
`inner_radius` that is not a number is ignored; one that is 0 or negative gives the plain pie slice. Everything else — angles,
colours, legend, caption, labels at the middle of the ring, `(ri + r) / 2` — is a pie's (`chart-donut`, `chart-donut-inner` with 40,
`chart-donut-wide` with 900, which is cut to 210.6).

## 5. Funnel

A funnel needs **at least two distinct stages**, no value below 0 and no series (`Funnel requires at least two distinct stages.`,
`Funnel requires nonnegative values without series.`). The stages are in the order of the records (they are not sorted).

Let `max` be the largest value (at least 1), `height = max(20, plot.height / n)` for `n` stages, and `center = plot.x +
plot.width / 2`. Stage `i` (from 0) is the four-sided shape, with `top = plot.width × y(i) / max` and `bottom = plot.width ×
y(i + 1) / max` (the **last** stage has the width of its own value, so it is a rectangle), at `Y = plot.y + i × height`:

`M (center − top/2, Y) L (center + top/2, Y) L (center + bottom/2, Y + height) L (center − bottom/2, Y + height) Z`

filled with colour `i mod 7`, stroked `#fff` 1.5. The item's bounds are those of the four corners, extended to hold its text.

The **text** is `label: value` with the value written as in English with thousands separators (`1,000`; ` unit` follows when
set), size 12, at `y = Y + height / 2 + 4`. When its width is below `min(top, bottom) − 16` it is **inside**: centred at
`center`, white; otherwise it is **outside**, starting at `center + max(top, bottom) / 2 + 12`, in the text colour. The caption is
`Stage widths encode values; N stages; total T.` (`T` with thousands separators and the unit).

## 6. Gauge

A gauge has **exactly one record**, whose value is between 0 and 100; the optional `target` (a number, in the options, not a
record) is also between 0 and 100. Otherwise the view is an error (`Gauge requires one value and optional target in 0..100.`;
`chart-gauge-range`, `chart-gauge-two`).

**Bands.** The option `bands` is a list of one to eight entries `{to, color}`: band `i` runs from the `to` of the band before it
(0 for the first) to its own `to`. The values of `to` must rise strictly and the last must be 100 (otherwise the view is an error:
`Gauge bands must be one to eight entries whose to rises to 100.`; `chart-gauge-bands-end`, `chart-gauge-bands-order`). `color`
is a whole number (a colour of the palette, taken modulo 7) or a colour in the form `#rgb` or `#rrggbb`; without it the band has
colour `i`. Without `bands` the bands are `25, 50, 75, 100` (`chart-gauge-bands`: `60` in palette colour 2, `90` in `#f59e0b`, `100` in `#dc2626`; the ticks are 0, 60, 90, 100).
The option is registered as `projection.options.bands` in the property codex.

The dial is a half circle open at the bottom: `radius = min(plot.width / 2 − 35, plot.height − 50)`, centre
`(plot.x + plot.width / 2, plot.y + radius + 12)` and `inner = 0.78 × radius` (default: radius 365, centre (496, 485), inner
284.7). Angles run from 180° (the left) over the top to 360° (the right). The item is one, named `label: value`, whose bounds are the plot extended to hold its text. It is drawn in this order:

1. **the bands**, by default four: band `i` from `180° + 1.8° × from` to `180° + 1.8° × to`, each an annular sector as in
   section 4 (outer `radius`, inner `inner`), stroked `#fff` 1.5 (the options `bands`, below, change them); band `i` is colour `i`
   of the palette unless it has a colour of its own;
2. **the tick labels**, one at `0` and one at the `to` of each band (by default `0`, `25`, `50`, `75`, `100`), size 11, centred at
   `(cx + (radius + 22) cos a, cy + (radius + 22) sin a + 4)` with `a = 180° + 1.8° × tick`;
3. the **needle**: a line from the centre to the distance `inner − 10` at the angle `180° + 1.8° × value`, `#1E2D43`, 3 wide, no
   fill; and the **hub**, a circle of radius 5, filled `#1E2D43`;
4. the **value** `NN%` size 26, centred at `(cx, cy − 0.28 × radius)`, and the **label** of the record size 14 centred at
   `(cx, cy + 34)`;
5. when `target` is set, the **target mark**: a line from distance `radius + 2` to `radius + 16` at the angle of the target
   (`180° + 1.8° × target`), `#1E2D43`, 3 wide.

The caption is `Gauge: 0–100%; needle encodes value.` followed, with a target, by `; outer tick marks target T%.` in place of the
full stop.

## 7. Worked examples

All come from the conformance cases named above, tested by `rendering-chart-pie.test.mjs`. The plot is (96, 108), 800 by 468.

1. **A pie** (`chart-pie`; A 30, B 20, C 50): centre (376, 342), radius 234; A is `M376,108 A234,234 0 0 1 598.547,414.31 L376,342 Z`
   with the label `30%` at (512.303, 242.97); C is half the circle and has `large` 0; the legend has `A: 30` at (672, 128), then
   (672, 150) and (672, 172); the caption is `Shares of total 100; angles encode values.` at (48, 638).
2. **Small and zero** (`chart-pie-small`; 96 and 4): the 4 % slice has no label; (`chart-pie-zero`; 5, 0, 5): B has no item, C is
   the third colour and the legend still has `B: 0`.
3. **A donut** (`chart-donut`): the first slice is `M376,108 A234,234 0 0 1 598.547,414.31 L498.401,381.77 A128.7,128.7 0 0 0 376,213.3 Z`.
4. **A funnel** (`chart-funnel`; 1000, 600, 300, 90): the heights are 117; the first shape is `M96,108 L896,108 L736,225 L256,225 Z`
   and the last `M460,459 L532,459 L532,576 L460,576 Z`; the caption `Stage widths encode values; 4 stages; total 1,990.`
5. **An outside text** (`chart-funnel-unit`; 1000 and 90): the text `Visit: 1,000 users` starts at 908; **many stages**
   (`chart-funnel-many`; 8): the height is 58.5.
6. **A gauge** (`chart-gauge`; CPU 62): the needle ends at (597.124, 229.59); `62%` is at (496, 382.8); with `target` 80
   (`chart-gauge-target`) the mark is `M792.909,269.283 L804.235,261.054`.
7. **Errors**: each of `chart-pie-negative`, `-total`, `-series`, `-duplicate`, `chart-funnel-one`, `-negative`,
   `chart-gauge-range` and `-two` shows its message as text at (40, 82).

## Decisions of the owner (2026-12-10) on the open points of the first version

1. **A pie of one slice is drawn as two half arcs** (section 2).
2. **The labels of a donut are at the middle of the ring** (section 2).
3. **A slice of 0 keeps a legend row and a colour but has no item**, as intended.
4. **The funnel overflows** beyond 23 stages and its outside text can leave the view, as documented; a layout for the funnel is a separate design item.
5. **The funnel is not sorted**, as intended: the stages are in the order given.
6. **The gauge has band options** (owner, 2026-12-10, a change from keeping its four fixed bands): the option `bands`, registered in the adopted codex (section 6).
7. **`iso` and `depth`** (extruded pies and donuts) are not specified here; an "extruded charts" chapter is on the work list. **Taken up:** they are specified in `rendering-chart-extruded.md`.
