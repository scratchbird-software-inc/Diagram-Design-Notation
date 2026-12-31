# Cohort retention matrix (`cohort.retention@1`)

Catalogue entry C159, "Cohort retention matrix" (new, added after C158; cloned field for field from C068 "Kano model", so it reuses C068's element, relation, view, module and capability ids). Use: "Cohort retention data and bounded derived percentages". Included: "authored cohorts with their sizes, counts per period since the start, derived retention percentages and a shaded matrix". Excluded: "forecasting, churn prediction, customer lifetime value, segmentation methodology and judging a retention figure good or bad".
`cohort.retention@1` draws **a record of cohorts**: groups of people or accounts that started together, how many there were at the start (the **size**), and how many were still active, or returned, in each later period (the **count**). It records **what the author wrote** and derives **only percentages**. It never forecasts, never labels a figure good or bad and defines no retention method.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the matrix, a legend of the shade ramp, the notes and anything not drawn as a cell |
| `container` with `kind` `cohort` | **One row**: the cohort label (the title), its size as `n = size`, and one cell for each period. Rows are in the order written |
| `object` with `kind` `period`, written inside a cohort | **One cell** of that cohort's row, in the column of its period number |
| `note` | A note of the drawing. It stands to the right |

No role was added. A period count is held by its cohort the way every `container` holds what is written inside it. A period outside every cohort, a cohort inside a cohort and an object inside an object are errors.

## Settings

| Option | Meaning |
|---|---|
| `period_label` | Text, optional, default `Period`. The word for the columns, drawn in the column heading |
| `period_unit` | Text, optional. The unit of a period (for example `month`), drawn after the label in brackets: `Period (month)` |

(These two names are not prefixed, as the owner brief named them; no other profile uses them.)

On a cohort (`metadata.x_cohort`): `kind` (`cohort`, optional), `size` (a whole number that is not negative; required) and `note` (text, drawn in the Notes list).
On a period (`metadata.x_cohort`): `kind` (`period`, optional), `period` (the periods since the start, a whole number that is not negative; 0 is allowed), `count` (a whole number that is not negative) and `note` (text, drawn in the Notes list). Period 0, when written, is only another period: it is **not assumed to equal the size**.
A number may be written as a number. A value that is not a number is a schema error.

## The derived values (the only ones)

- **Percent of a cell**: `count / size`, rounded to the nearest whole percent (a half rounds up), by whole-number arithmetic: `floor((200 * count + size) / (2 * size))`. The cell reads `count (percent%)`, for example `78 (65%)`. A cohort of size 0 gives `n/a`; a count above the size is drawn as written (for example `130 (108%)`).
- **Columns**: every whole period number from the smallest to the largest written in any cohort. A cell the author did not write is **blank, never zero**.
- **The row all cohorts**: for each column, the **sum of the counts divided by the sum of the sizes, over only the cohorts that have that period written** (a cohort without a valid size is left out). The cell reads `sum (percent%)` and, smaller, `of sum of sizes`. The row's caption reads `weighted, cohorts with this period only`.
- **Caption**: `c cohorts, p periods` (`1 cohort`, `1 period`); p is the number of columns.
- **Shade**: one ramp from 0 to 100 percent (above 100 is shaded as 100); the count and the percent are always written, so the colour is never the only carrier. There is no threshold and no good or bad colouring.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `SBN-COHORT-SIZE` | error | a size that is not a whole number or is negative; a cohort with no size is a warning while the file is a draft and an error in a review |
| `SBN-COHORT-SIZE` | warning | a size of 0 (the percent is `n/a`) |
| `SBN-COHORT-PERIOD` | error | a period with a non-integer or negative `period` or `count`; a period with no `period` or no `count` written is a warning while the file is a draft and an error in a review; it is written under the matrix |
| `SBN-COHORT-OVER` | warning | a count greater than the size (cohorts may count returners) |
| `SBN-COHORT-DUPLICATE-PERIOD` | error | two periods with the same number in one cohort; the first is drawn, the second is written under the matrix |
| `SBN-COHORT-DUPLICATE` | warning | two cohorts with the same title ignoring capital letters |
| `SBN-COHORT-KIND` | error | a kind other than `cohort` on a container or other than `period` on an object |
| `SBN-COHORT-OUTSIDE` | error | a period outside every cohort, a cohort inside a cohort, or an object inside an object |
| `SBN-COHORT-EMPTY` | warning | no cohort, or a cohort with no period |

There is no diagnostic about a sample size, a trend or a drop.

## Not in version 1

Retention curves or line charts, rolling or unbounded retention, revenue cohorts, segment comparison, forecasting, calendar-aligned cohort generation from event data, and statistical significance.

The picture and its arithmetic are in `standard/presentation/rendering-cohort.md`.
