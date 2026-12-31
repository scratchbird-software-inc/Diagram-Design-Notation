# Control chart (`spc.chart@1`)

Catalogue entry C066, "Control charts" (initial statistical-control pack: "individuals/moving-range chart with baseline mean, mean two-point moving range, individuals limits and individuals outside-limit flags").
`spc.chart@1` draws **one individuals and moving-range chart**: a run of measurements in the order written, the **baseline mean** (X-bar) and the **natural process limits** (UCL and LCL), a **flag** on
every point strictly outside the limits, and under it the **moving-range chart** with its mean line (MR-bar). It records **numbers the author wrote** and computes **only the values listed below** with fixed
formulas. It **never chooses a baseline**, applies **no run rules** (no Western Electric, no Nelson), makes **no process-capability claim**, and **never says** that a process is "in control" or "out of control".
The catalogue entry excludes "all SPC chart families, automatic baseline selection, Western Electric/Nelson rule suites and process-capability claims", and so does this profile.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The picture**: the individuals chart, the moving-range chart, the caption, the lists under the caption |
| `object` element | A **point**: one measurement. Points are plotted in the order written, evenly spaced |
| `note` | A note of the drawing (a remark on the picture). It stands to the right. It is not a point |

No role was added: `object` already means "a plain box". There are no relations and no containers.

## Settings

View options, written under `projection.options` of the view:

| Option | Meaning |
|---|---|
| `unit` | Text. The label of the vertical axis of the individuals chart as written, drawn above the axis. (The same option the burndown chart uses.) |
| `spc_baseline` | A whole number of at least 2: how many of the **first valid points** form the baseline. When it is absent the baseline is **all valid points**. The profile never chooses it for the author. **The option is not called `baseline`** because that name already belongs to the chart axes (a number on other profiles) |

On a point (`metadata.x_spc`), all optional:

| Field | Meaning |
|---|---|
| `value` | A **number**, the measurement. A point whose value is missing, or present but not a finite number, is **not plotted**, **breaks the line** (nothing is interpolated), is **skipped by every computation**, and is written under the charts (`Not plotted`, the label and the value as written, or `no value`) |
| `label` | Text (or a number, shown as written). The label on the horizontal axis, never read as a date or a number. When it is absent the element title is used |
| `note` | Text. Drawn under the caption as `label: note`, in the order written |

## The computed values (the only ones)

Take the points in the order written. A point is **valid** when its `value` is a finite number. Let the **baseline points** be the first `spc_baseline` valid points (all valid points when `spc_baseline` is absent).

- **X-bar** is the arithmetic mean of the values of the baseline points, summed in the order written: `X-bar = (x1 + x2 + ... + xb) / b`.
- A **moving range** is `MR(i) = |x(i) - x(i-1)|` for each pair of **consecutive valid points** in the order written. A missing or non-numeric point between two valid points does not stop them being consecutive.
  It is plotted at the **later** point of the pair.
- **MR-bar** is the arithmetic mean of the moving ranges of the pairs in which **both** points are baseline points (there are `b - 1` of them). It needs `b >= 2`.
- **UCL = X-bar + 2.66 x MR-bar** and **LCL = X-bar - 2.66 x MR-bar**. The constant 2.66 is 3 divided by 1.128 (1.128 is the usual constant for moving ranges of two points).
- A point (a baseline point or a later one) is **flagged** when its value is **strictly greater than UCL** or **strictly less than LCL**.
- The **moving-range chart** draws every moving range between consecutive valid points (not only the baseline ones) and a dashed line at MR-bar. It draws **no upper limit** in this version.
- Every computed value is rounded to **12 significant digits** to remove binary noise (so that six values of 0.1 have the mean 0.1) before it is compared or drawn. Numbers in the **labels** are rounded to
  **at most 4 decimals with trailing zeros removed** (`10.0667`, `3`, `5.66`); this is for display only: flags use the 12-digit values, never the displayed ones.
- A series whose values are all equal has MR-bar 0, UCL and LCL equal to X-bar, and no flagged point.
- With **fewer than 2 baseline points** nothing is computed (no X-bar, no MR-bar, no limits) and the points are drawn alone. A `spc_baseline` that is **not valid** (below 2, not a whole number, or larger than
  the number of valid points) computes nothing either: **the profile does not fall back to all points**, because that would choose a baseline for the author. The text written is shown under the charts.

## What is drawn

- **The individuals chart**: a vertical axis whose range covers every valid value and both limits (the rule is in `rendering-control-chart.md`), grid lines and tick labels, a solid line with a marker at each valid
  point (broken at every point not plotted), the dashed centre line, the dashed limit lines, the labels `X-bar = n`, `UCL = n` and `LCL = n` in a column at the right of the plot, a **ring** and the word **outside**
  beside each flagged point (above it when it is above UCL, below it when it is below LCL), the point labels under the horizontal axis (long labels wrap at spaces and the slot grows to the longest word; no label is
  cut) and a thin **bracket** under the labels spanning the baseline points.
- **The moving-range chart** under it: its own axis from 0, a marker and a line for the moving ranges, and a dashed line with the label `MR-bar = n`.
- **The caption**: `n points, b in the baseline, k outside the limits` (`n` counts the valid points, `b` the baseline points, 0 when nothing was computed, and `k` the flagged points).
- **Under the caption**, every written text that has no place in the charts: the point notes (`Notes`), and the points that were not plotted and a baseline that could not be used (`Not plotted`).

**A flagged point is not a diagnostic.** It is drawn and counted in the caption only.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-SPC-VALUE` | error; warning when the value is missing | a `value` that is present but not a finite number is an error; a point with no `value` is a warning. The point is not plotted either way |
| `SBN-SPC-BASELINE` | error; or warning while drafting and error in a review | `spc_baseline` present but not a whole number of at least 2, or larger than the number of valid points: error (no limits are computed). Fewer than 2 valid points in the baseline, so no limits can be computed: warning while drafting, error in a review |
| `SBN-SPC-EMPTY` | warning | no points |
| `SBN-SPC-DUPLICATE` | warning | two points with the same label (ignoring capitals and the spaces at the ends); both are plotted |

There is **deliberately no check on the number of points, the shape of the data, stability or the number of flagged points.**

## Not included in this version

- Other chart families (X-bar and R, p, c, u).
- Automatic baseline selection.
- Western Electric or Nelson rule suites, or any run rule.
- The moving-range upper limit.
- Capability indices, any claim about capability, and any statement that a process is in or out of control.
- Sub-grouping, phases or recalculated limits, specification limits.
- Dates parsed from labels.

Gallery example: `website/examples/basics/183-spc-chart.sbnd`.
