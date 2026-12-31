# Burndown chart (`burndown.chart@1`)

`burndown.chart@1` is added to catalogue entry **C042, "Daily progress inspection"**, next to `daily.board@1` (there is no catalogue entry of its own).
It draws **the work remaining on each day of a sprint, as a line of points, against an ideal line the author supplies**. Everything drawn comes from numbers
the author wrote. **Nothing is computed** except the axis scale and the number of days.

C042 includes "a chart of work remaining per day against the ideal line, from author-written numbers" and excludes forecasts, velocity, trend lines and computed
ideal lines. This version keeps to that: no forecast, no velocity, no trend line, no projected finish date, no "ahead" or "behind" verdict, no interpolation of a
missing day, and an ideal line that is not derived from anything.

## The items

| Item | Drawn as |
|---|---|
| The view | **The plot**, with its options `unit` and `sprint` |
| `object` element | **One day**: a slot on the horizontal axis, with its point, its number and its label |
| `note` | A note. It stands to the right of the picture. It is not a day |

No role was added and there is no relation role: a burndown chart has no links.

## Settings

On the view (`projection.options`), text: `unit` is the label of the vertical axis, for example `story points`, drawn as written above the axis; `sprint` is a label
for the sprint, drawn as written at the left of the header row. The title of the view is the normal view title. Nothing is computed from either.

On a day (`metadata.x_burndown`):

| Field | Meaning |
|---|---|
| `day` | The label on the horizontal axis, as written, for example `1` or `Mon`. A number is shown as written. It is **never parsed** as a date or a number. Missing is a draft warning and a review error |
| `remaining` | A number that is not negative: the work remaining at the end of that day. Absent means a day still to come: it is not plotted and is not an error |
| `ideal` | Optional. A number that is not negative: the author's own ideal-line value for that day. It is never derived |

The days are plotted **in the order written**, evenly spaced. The schema accepts a number or text in each field so that a wrong value is the diagnostic
`SBN-BURNDOWN-NUMBER` and not a schema error.

## The axis

The vertical axis starts at 0. Take the largest valid number written, `remaining` or `ideal`. The **step** is the smallest of 1, 2 or 5 times a power of ten (including
0.1, 0.2, 0.5 and smaller) for which at most 5 steps reach that number; the **maximum** is the step times the number of steps (at least one). With no valid number, or
only zeros, the step is 1 and the maximum 1. Ticks stand at 0, the step, twice the step, and so on to the maximum. Examples: 40 gives step 10, maximum 40; 41 gives 10 and
50; 12 gives 5 and 15; 7 gives 2 and 8; 1234 gives 500 and 1500; 0.3 gives 0.1 and 0.3.

## What is drawn

- The **plot**: horizontal grid lines and tick labels, the two axes, the unit above the vertical axis, and the day labels.
- The **remaining series**: a solid line through the points of days that stand next to each other, a point and the number as written at each day.
- The **ideal series**: a dashed line through the ideal values of days that stand next to each other.
- A day with no valid `remaining` is **not plotted** and leaves a **gap**: nothing is interpolated and nothing joins two runs.
- A small **legend**: "Remaining", and "Ideal" when some ideal value is drawn.
- A **caption**: the number of days written, `n days` (`1 day`) and nothing else.

The drawing arithmetic is in `standard/presentation/rendering-burndown.md`. Existing chart code reused: the grid and tick-label conventions, the line colour, `numberLabel` and
`pointsPath` of the chart drawing (`data-common.ts`).

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-BURNDOWN-DAY` | missing: error in a review, warning while drafting | a day element has no `day` |
| `SBN-BURNDOWN-NUMBER` | error | `remaining` or `ideal` is present but is not a finite number, or is negative |
| `SBN-BURNDOWN-EMPTY` | warning | the chart has no day elements |
| `SBN-BURNDOWN-DUPLICATE` | warning | two day elements have the same `day` text |
| `SBN-BURNDOWN-IDEAL` | warning | some days have an `ideal` and others do not, so the dashed line would have gaps |

There is **deliberately no diagnostic about whether the sprint is on track**, and none about a remaining number that goes up.

## Not included in this version

- Any **forecast, velocity, trend line or projection**, and any projected finish date.
- A **computed ideal line**: the ideal is the author's numbers.
- **Scope-change markers**, and a **burnup** chart.
- **Several sprints on one chart.**
- **Dates parsed from labels.**

Gallery example: `website/examples/basics/169-burndown.sbnd`.
