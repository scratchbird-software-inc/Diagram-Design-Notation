# Rendering: data charts, the common part

**Status: data-chart chapter 1 of the rendering specification, written for the owner's review.** The data-chart profiles (`chart.*`,
`matrix.*`, `geo.*` and the others that draw numbers) share one way to get their records and one frame. This chapter specifies
that common part for `chart.basic@1` and what every chart kind uses; `rendering-chart-bar.md` specifies the bar chart. It is
generated from, and checked against, the reference code (`data-common.ts`, `data-charts.ts`) and the conformance cases whose names
begin `chart-`. It does not yet cover the other chart kinds; each will have a chapter of its own.

## 1. What a chart view is

A chart view has a profile of the `chart.*` family and **no elements of its own to place**: it draws numbers taken from
**records**. Its settings are in `projection.options` (the view's, over the profile's defaults); the ones used by every kind:

| Setting | Meaning |
| --- | --- |
| `records` | the records to draw: a list of references (a single reference is a list of one); without it, the view's `selection.include` |
| `mark` | the kind of mark (`bar` for `chart.basic@1`; the chart kinds are the other chapters) |
| `x`, `y` | the **bindings**: the key of the field that gives the coordinate (section 2) |
| `series` | the binding of the series label (bar, line, area, point, radar, heatmap, parallel coordinates; a pie, donut, funnel or gauge rejects it) |
| `unit` | a text naming the unit of y; it is the title of the y axis |
| `x_type` | `category` (the default for bars), `number` or `date` |
| `aggregate`, `order`, `filter`, `missing`, `transform`, `width`, `height` | sections 2 and 3 |

The view's frame is the ordinary one (`rendering-sequence.md`, section 1): 960 by 680 unless the view gives a size. A chart view
leaves 32 on each side and 58 above and 32 below for its own title and footer: the **allocated area** is
`(32, 58, width − 64, height − 90)`. After drawing, a view whose size is not fixed takes the size of its content plus 32
(so `width: 500` gives a view of 564); the footer of the view adds 30 to its height, as for every view.

## 2. From records to points

**The records.** A reference resolves to a record in one of three ways:

1. a **record with a table** (`data` with `columns` and `rows`, or a data record, or a snapshot): each row is one datum, its values
   the cells by the column id;
2. any **other element**: one datum whose values are the element's own fields together with the fields of its `x_record` metadata
   (so the key `label` and the key `metadata.x_record.label` give the same value). A key is read as a direct field first, then as
   a dotted path;
3. a reference that does not resolve: the error `A selected record does not resolve.`

**Filter, then order.** `filter` is a list of `{key, op, value}`; a record stays when its value at `key` is the `value` (op `eq`,
the default) or one of the list `value` (op `in`). A filter that removes every record is an error. `order` is a list of
`{key, direction}`; records are compared on each key in turn (numbers as numbers, anything else as text), `direction` `desc`
reverses it, and the order the records were selected in breaks ties. More than **10,000** records is an error and nothing is drawn.

**The points.** Each datum becomes a point with an x, a y and a series, by the bindings `x`, `y`, `series`:

- without `x`, or without `y`, nothing can be drawn: `Choose the required x and y channel bindings.`;
- a **missing** y (absent or null) is by default an error naming the record and the field (`Record R has no value for y (field F).`);
  `missing` `skip` leaves the record out; `missing` `gap` keeps it as a gap for the marks that can show one (bar, line, area, point). A y that
  is not a finite number, **including a number written as text**, is the error `Record R has a y value that is not a number (field F).`:
  nothing is converted;
- x is a text or a finite number for `category`, a finite number for `number`, and for `date` an ISO date (`2026-12-09`) or a
  date with a time and a zone, read as a time; anything else is an error;
- a series is a text or a finite number; anything else is an error;
- when `unit` is set and a record has a `unit` of its own that differs, the record is an error and is left out.

An error is reported as a diagnostic on the record and the view is marked partial; when **nothing at all** can be drawn, the view
shows the first message as text at `(32 + 8, 58 + 24)`, size 12, so that the reason is visible.

**Aggregation.** `aggregate` is `none` (the default), `sum`, `count`, `min`, `max`, `average` or `median`; it applies to the bar,
pie, donut and top-k marks only (for another mark it is an error: `Aggregation does not apply to line.`). Records with the same x **and** series
are combined into one point, the first record standing for it (the others remain its contributors, so selecting the bar selects
all of them); `count` is the number of records, `median` the middle value (the mean of the two middle ones for an even number).
Aggregating a view that has a gap is an error, since a missing value is never silently made zero. Without aggregation, two
records at the same coordinate (same x and series) are an error for the bar, line, area, pie, donut, funnel, candlestick and
top-k marks: `Duplicate coordinates require an applicable explicit aggregation.`

**Transform.** `transform` replaces every y: `log` by its natural logarithm (an error when a y is zero or negative), `sqrt` by its
square root (an error when negative), `normalize` by `y / max |y|` (an error when all are zero), `identity` leaves it. The axis
then shows the transformed numbers.

**Series.** The categories are the distinct x, and the series the distinct series values, each in the order of first
appearance. A chart has at most **20 series**, and with a series at most **200 coordinates**.

## 3. The plot and its axes

The **plot** is the rectangle in which the marks are drawn, `(allocated x + 64, allocated y + 50, w, h)`, with
`w = max(80, W − 96)` and `h = max(80, H − 122)`, where W and H are `projection.options.width` and `height` when set, else the
width and the height of the allocated area. With the default view the plot is (96, 108) and 800 by 468. The text sizes below are
multiplied by the view's `style.font_size / 16`, and text is drawn in the view's font.

The **axes** are one item, named "Chart axes", drawn in this order (a text starts at its x unless it says centred or ending):

1. the **title of the y axis**, at `(plot.x, plot.y − 12)`, size 11: the `unit` when it is set, else the **last dotted part of the `y` binding** (`value` for `metadata.x_record.value`);
2. the **axis lines**: the path `M plot.x,plot.y V plot.bottom H plot.right`, `#64748b`, 1.5 wide;
3. **six horizontal lines** and tick labels, for `i` from 0 to 5: a line at `y = plot.bottom − i / 5 × plot.height` from `plot.x` to
   `plot.right` in `#e2e8f0`, **1 wide**, and the label of the value `interpolate(low, high, i / 5)` ending at `(plot.x − 6, y + 4)`,
   size 10; then, **when the domain has both negative and positive values**, one more line at the height of 0, `M plot.x,y₀ H plot.right`,
   `#64748b`, 1.5 wide (the colour and width of the axis lines);
4. for categories, the **label of each category** centred at `(plot.x + (k + ½) × plot.width / n, plot.bottom + 18)`, size 10 (k from
   0 and n the number of categories); for number and date axes, six labels centred at `plot.x + i / 5 × plot.width` (dates written
   as `YYYY-MM-DD`).

A number in a label is written with at most **five significant digits**, without trailing zeros (`1.4`, `0.2`, `12346` for 12345.6).
The ticks are five equal parts of the domain, **not** rounded to tidy values.

## 4. The scale

The y **domain** is `[min(0, lowest value), max(0, highest value)]` for the marks that start at zero (bars, areas and the others
of their chapters), where the values include the tops of stacked segments and the ends of error intervals. Because zero is
always inside, the two ends are equal only when every value is 0, and the domain is then `[0, 1]`. (A domain that does not include
zero, for a number axis, is `[lowest, highest]`, widened by `max(0.5, 1 % of the value)` on both sides when they are equal.) The scale is linear
from `plot.bottom` (the low end) to `plot.top` (the high end).

## 5. Legend, caption, colours

- **Colours** are taken in order from `#337DB7`, `#34976E`, `#AC6538`, `#8259B1`, `#967421`, `#347D8E`, `#AC5573`, and repeat after
  seven.
- The **legend** exists when a series has a name: one swatch (10 by 10 at `(left, 67)`, filled with the colour of the series) and its
  name at `(left + 16, 76)` size 11 for each series in order, from `left = allocated x + 64` and at `y = allocated y + 18`; the next
  swatch is at `left + measure(name, 11) + 32`, and a line that would pass the right edge less 12 starts a new line 20 lower.
- A **caption** is a note under the chart (some kinds add one, 11 on 16, `#53657D`): at `x = allocated x + 16` and at `y` the
  larger of `allocated bottom − 10` and `(the bottom of every item so far) + 20`, wrapped to `width − 32` on spaces, 16 apart.

## Decisions of the owner (2026-12-10) on the open points of the first version

1. **The y axis is titled with the last dotted part of its binding** (`value` for `metadata.x_record.value`) when no `unit` is given (section 3).
2. **The ticks stay unrounded**: tidy ticks would change every chart; they can come later as an option.
3. **There is no x axis title and no legend title**, as intended: category labels name the x axis and the legend names the series.
4. **A zero line is drawn** when the domain has both negative and positive values (section 3).
5. **The gridlines are 1 wide**, the axes 1.5 (section 3).
6. **A missing y and a y that is not a number have two messages that name the field** (section 2).
