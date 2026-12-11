# Rendering: distribution charts (box, violin, dot plot and beeswarm)

**Status: data-chart chapter 8 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (`drawDistributions` in `data-charts.ts`, `fiveNumber` and `kernelDensity` in `data-statistics.ts`) and
the conformance cases whose names begin `chart-box`, `chart-violin`, `chart-dotplot` and `chart-beeswarm`. It applies to
`chart.basic@1` and the single-kind profiles with the marks `boxplot`, `violin`, `dotplot` and `beeswarm`, and to the **boxplot
transform**. The records, the bindings, the colours and the caption are in `rendering-chart-common.md`; the one-list sample charts
(histogram, density, Q–Q, quantile dots) are in `rendering-chart-samples.md`.

## 1. What the four share

A distribution chart compares **groups of measurements**.

- **The points.** Each record has an x (the *group*, a category) and a y (the measurement); there is **no `series`** (`Option series
  does not apply to boxplot`, `chart-box-series`). x must be a category. A group is the records with the same x, the groups in order
  of first appearance, **at most 40** (`Distribution charts are bounded to 40 categories.`, `chart-box-many`). Aggregation does not apply.
- **The plot** is the common one, (96, 108), 800 by 468. The **y domain is not zero-based**: the lowest to the highest value that
  is drawn (for a violin, of the densities, section 3); six equal ticks. The y axis is titled `unit` or the last dotted part of the `y` binding;
  the x axis has one label for each group, centred in its band, `band = plot.width / n`, group `k` having its centre at
  `x = plot.x + (k + ½) × band`. The axes are the one item of the common chapter.
- **Colour** `k mod 7` of the palette belongs to group `k`.
- **Order of items:** the axes, the **caption**, then for each group in turn its items (a box or a violin, then for a box its
  outliers; for a dot plot or a beeswarm its dots).
- **Options admitted** besides the common ones: `boxplot` `quartiles` and `whiskers`; the others none.

## 2. Box plot

A box is drawn for each group from its **five-number summary**, computed from the group's y values with the **R-7 quantiles**
(position `(n − 1) × p` in the sorted values, interpolated linearly): `q1`, `median`, `q3` for `p` = 0.25, 0.5, 0.75; `iqr = q3 − q1`;
the **whiskers** reach the lowest and the highest value that lies inside `[q1 − 1.5 × iqr, q3 + 1.5 × iqr]`; a value outside is an **outlier**.

With `w = min(70, band × 0.45)` the item of a group is named `label: median M`, with the bounds `(x − 0.45 × band, plot.y, 0.9 ×
band, plot.height)` extended by its text, the group's first record as target, all its records as contributors, and the description
`R-7 quartiles q1, M, q3; Tukey whiskers low, high` (`Min/max whiskers` for the min/max transform, and for a violin only `R-7 quartiles q1, M, q3`). It holds, in this order:

1. the **whiskers**: `M x,ys(low) V ys(q1) M x,ys(q3) V ys(high) M x − w/3,ys(low) h 2w/3 M x − w/3,ys(high) h 2w/3` in the group colour, 1.5 wide;
2. the **box**: x `x − w/2`, y `ys(q3)`, width `w`, height `max(1, ys(q1) − ys(q3))`, filled and stroked in the colour, 2 wide, with a fill opacity of 0.22;
3. the **median**: `M x − w/2,ys(M) h w`, in the colour, 3 wide;
4. the text `n=N` (the size of the group), size 10, centred at `(x, plot.bottom + 34)`.

Then one **item for each outlier**, named `Outlier v`: a circle of radius 4 (box 8 by 8), filled white, stroked in the group colour, at
`(x, ys(v))`, its target the record. The caption is `R-7 quartiles; median; Tukey 1.5-IQR whiskers and outliers.`

**A group of one value** is a box of height 1 with all lines at `ys(v)` (`chart-box-one`: with nothing else on the chart the value is at mid-height, y = 342).

**The mark and the transform.** `quartiles` can only be `linear` and `whiskers` only `iqr` (or `1.5`): a direct boxplot with anything
else is an error (`Direct boxplots use linear R7 quartiles and Tukey 1.5-IQR whiskers`, `chart-box-whiskers`). The **boxplot transform**
is a view with `transform: boxplot` **and** `mark: boxplot` (with the default mark it is an error, `Boxplot transform requires boxplot mark,
linear quartiles and iqr/1.5 or minmax whiskers.`, `chart-box-bar`) and does not admit `series`, `layers`, `arrangement` or `aggregate`
(`Boxplot transform does not admit authored series.` and so on). It draws exactly the direct box, **except that `whiskers: minmax`
is then allowed**: the whiskers reach the lowest and the highest value of the group and there are **no outliers**
(`chart-box-minmax`: A's upper whisker reaches 30). The caption is then `R-7 quartiles; median; min/max whiskers.` (owner, 2026-12-10).

## 3. Violin

A violin is drawn for each group from a **Gaussian density estimate** of its values, 61 evaluation points (`rendering-chart-samples.md`,
section 3, with 61 points instead of 81). A group with fewer than two values or with all values equal has no density (`KDE is UNKNOWN with fewer than two observations.`, `KDE is UNKNOWN for zero-variance samples.`): it is drawn as **its median only**, a circle of radius 4, filled white and stroked `#334155`, at its median, with its `n=` text, and a **warning** is reported (`chart-violin-flat`, `chart-violin-one`); the other groups are drawn as usual (owner, 2026-12-10).

- The **y domain** is the lowest to the highest *evaluation value* over all groups (each group's values widened by 3 bandwidths), together with the values of the groups that have no density.
- The **half width** at a value is `0.42 × band × f / fmax`, where `f` is the group's density there and `fmax` the **largest density of all the groups** (a
  common scale: a group with a flatter distribution is thinner).
- The item of a group (named and bounded as for a box) holds: the **outline**, the closed path through the left edge `(x − half, ys(v))`
  from the lowest value to the highest, then the right edge `(x + half, ys(v))` back from the highest, filled and stroked in the colour, 2
  wide, fill opacity 0.2; the **interquartile bar** `M x,ys(q1) V ys(q3)`, `#334155`, 5 wide; the **median** a circle of radius 4, filled
  white, stroked `#334155`; and the text `n=N`. The description is `R-7 quartiles q1, M, q3`.
- The caption is `Gaussian KDE; common density scale; median and interquartile range.`

## 4. Dot plot

One **dot** for each record, in order of value from the lowest (a tie by the order of the records) within each group, so the items of a
group are not in the order of the records. The dot has the radius `r = min(9, band / 8)`, and `separation = 2.3 × r`. Its centre is
`(x + offset, ys(v))`, where **`offset` is 0 for a value that is alone** and, for `m` equal values, `(i − (m − 1) / 2) × separation` for the `i`th of
them (from 0), i.e. the equal values are placed side by side, centred on the group. It is filled in the group colour at an opacity of 0.85, outlined
white 1 wide; named `label: v`, its box `2r` square, its target the record; the description is `Horizontal displacement is collision
avoidance only.` The caption is `Each dot is one observation; horizontal displacement has no quantitative meaning.`

## 5. Beeswarm

The same dot, `r` and `separation`, in the same order, but its offset is found by **trying places in turn**: 0, then `+separation`,
`−separation`, `+2 × separation`, `−2 × separation`, …, taking the first at which the centre is **at least `separation` away** (the Euclidean distance) from every
dot already placed in the group. If an offset would be more than `0.45 × band` from the centre, a **warning** (`Swarm extends beyond its category lane; enlarge the
view.`, code `DDN-PJW04`) is reported and the dot is **put at that offset** (so several dots can lie on one another). The caption is that of the dot plot.

## 6. Worked examples

All come from the conformance cases named above, tested by `rendering-chart-distributions.test.mjs`. The plot is (96, 108), 800 by 468.

1. **Boxes** (`chart-box`; A 2, 4, 5, 6, 9, 30 and B 1, 2, 3, 4, 5): the domain is [1, 30]; the bands are 400 and the groups at x = 296 and 696; `w` is
   70. For A, `q1 = 4.25`, the median 5.5, `q3 = 8.25`, `iqr = 4`, the fences −1.75 and 14.25, so the whiskers reach 2 and 9 and **30 is an outlier**: the box is
   `(261, 459)` 70 by 64.55 and the outlier's box is (292, 104). `n=6` is at (296, 610).
2. **The transform** (`chart-box-transform`) is the same; **minmax** (`chart-box-minmax`) draws A's upper whisker to y = 108 and no outlier.
3. **One value** (`chart-box-one`): the box at y = 342, 1 high. **A unit** (`chart-box-unit`): the title `ms`.
4. **Violins** (`chart-violin`; A 2, 4, 5, 6, 9, 10 and B 1, 2, 3, 4, 5, 5): the y labels run from −4.1532 to 16.153; A's interquartile bar is
   `M296,382.332 V290.144`, and both outlines are scaled by the one density maximum of the two groups.
5. **A dot plot** (`chart-dotplot`; A 1, 2, 2, 2, 5): `r = min(9, 400/8) = 9`, `separation = 20.7`; the three 2s are at x = 275.3, 296, 316.7 (boxes 266.3, 287, 307.7).
6. **A beeswarm** (`chart-beeswarm`; A 1, 1.1, 1.2, 1.3, 5): 1 is at the centre; 1.1 is 11.7 px above it, less than 20.7, so it is pushed right by 20.7; 1.2
   is 23.4 px from 1, so it returns to the centre; 1.3 is 11.7 px from 1.2 and is pushed right again (boxes at x = 287, 307.7, 287, 307.7).
7. **Wide** (`chart-beeswarm-wide`; 14 equal values, 3 groups, band 266.67, limit 120): from the eighth dot the offset is past the limit, the
   warning is reported and the dots from the eighth on lie at one place (box 344.53).
8. **Errors**: `chart-box-series`, `-bar`, `-many`, `-whiskers` and `chart-violin-flat` show their message at (40, 82).

## Decisions of the owner (2026-12-10) on the open points of the first version

1. **The caption and the description say min/max** for min/max whiskers (section 2).
2. **`whiskers: minmax` is available only through the transform**, as intended: the direct mark is the simple, fixed form.
3. **The violin's y domain is wider than the data and its density scale is common**, as intended.
4. **A beeswarm that does not fit stacks its dots after the warning**, as intended: the warning asks for a larger view.
5. **The dot plot orders its items by value**, as intended.
6. **A violin group with no density is drawn as its median** (section 3).
7. **The dot radius shrinks with many groups**, as intended.
