# Rendering: sample charts (histogram, density, Q–Q and quantile dots)

**Status: data-chart chapter 7 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (`drawSamples` in `data-charts.ts` and `data-statistics.ts`) and the conformance cases whose names begin
`chart-hist` (the direct histogram: the cases `chart-hist-auto` and following; the cases of the *transform* are in
`rendering-chart-quality.md`), `chart-density`, `chart-qq` and `chart-quantiledot`. The records, the colours and the caption are in
`rendering-chart-common.md`; the plot and the axes are the common ones (section 3 of that chapter) with the changes below.

## 1. What the four share

A sample chart draws **one list of numbers** and nothing else.

- **The samples.** Each record gives one sample: the number in the field named by `x`. There is **no `y` and no `series`** (a binding
  of either is an error, `histogram accepts raw x samples without y or series.`), and `x_type` is `number`: it **defaults to `number` for these marks** when the view does not set it (a view that sets another
  type is an error, `histogram has an incompatible x-axis type.`, or with `date` the numbers are read as dates and rejected, `chart-hist-date`). A record with no usable x is an error as
  in section 2 of the common chapter. **At least two samples** are needed (`histogram requires at least two observations.`).
  Aggregation does not apply.
- **The plot** is the common one, (96, 108), 800 by 468. The x axis is **numeric** (the domain is the lowest and the highest value
  of what is drawn, not zero-based) and the y axis is the chart's own. The mark of each chart is below.
- **Options admitted** besides the common ones: the histogram `bin_count`, `bins`, `normalize`, `outside` and `step`; the others none.
- The order of items is the axes, then the marks, then the caption — except for quantile dots, where the caption comes before
  the dots (section 5).

## 2. Histogram (the mark)

**Bins.** `bins` is a number (the count of bins), or an object `{count, min, max, step}`, or absent; `bin_count` is a number or
`auto`. (A *list* of boundaries is an error here, `Direct histogram uses equal-width bins; explicit boundaries belong to the histogram
transform.`; a `bins` count that disagrees with `bin_count` is `Explicit bins and bin_count disagree.`.)

- The **domain** is `[min, max]` of the object, else the lowest and highest sample; when the two are equal **and neither was given**
  it is widened by 0.5 on each side (`chart-hist-flat`: all samples 4 give [3.5, 4.5]). It must be finite and increasing.
- The **number of bins** is `count`, else `ceil((high − low) / step)` for `step` (which must divide the domain exactly,
  `Bin step must divide the declared domain into equal-width bins.`; a count and a step that disagree is an error), else
  `min(40, max(5, ceil(√n)))`. It must be a whole number from 2 to 100 (`Histogram needs data and 2..100 bins.`).
- **Bin `k`** is `[low + k × w, low + (k+1) × w)` with `w = (high − low) / count`, **except that the last bin includes `high`**; a
  sample is put in the bin whose boundaries contain it (the boundaries are compared, not computed by division).
- **Outside** is `error` (the default: `A sample is outside the declared histogram domain.`), `drop` or `clip` as in
  `rendering-chart-quality.md`; when every sample is dropped the chart is an error.
- **Normalize** is `count` (also `false`), `probability` (also `true`) or `density` (`count / n / w`), where `n` is the number of
  samples **kept**; the y domain is `[0, the largest value]`.

**What is drawn.** The axes (the y title is the normalization by name, `count`, `probability` or `density`, the **x axis** has six numeric labels at `plot.x + i / 5 ×
plot.width` and a title, the `unit` or the last dotted part of the `x` binding, centred at `(plot.x + plot.width / 2, plot.bottom + 38)`, size 11),
then one **bar for each bin, empty bins included**: x `xs(low)`, width `max(0.1, (xs(high) − xs(low)) − min(1, 0.1 × (xs(high) −
xs(low))))`, top `ys(value)` down to `plot.bottom`, `#337DB7`, no outline. The item is named `low–high: value` (five significant
digits), its target is the first sample in the bin (the view for an empty one), its contributors all the samples, its description
`N contributing observations; normalization X`. The caption is `n=N; K equal-width bins; left inclusive, right exclusive except
final bin; X.` with `N` the number of samples **kept** (those counted in the bins) and `X` the normalization by name (`true` is
`probability`, `false` and nothing are `count`).

The gap between the bars and the items of empty bins are as specified (owner, 2026-12-10): the bars separate on purpose, and an empty bin
is an item of height 0 so that it can be selected and read as `0 contributing observations`.

## 3. Density

A **Gaussian kernel density estimate** of the samples (two or more, not all equal: `KDE is UNKNOWN for zero-variance samples.`). With `n` samples, mean `m`, the standard deviation `s` (**population**, dividing by `n`) the bandwidth is
`h = 1.06 × s × n^(−1/5)`. 81 evaluation points `x(i) = low + (high − low) × i / 80` run over `low = min − 3h` to `high = max +
3h`, with `f(x) = Σ exp(−½ ((x − v) / h)²) / (n × h × √(2π))`.

The x domain is `[low, high]` and the y domain `[0, the largest f]`. The y axis is titled `Density`, the x axis as the histogram's.
One item, `Gaussian density estimate`, with the bounds of the plot: the closed path through the 81 points, then
`(plot.right, plot.bottom)` and `(plot.x, plot.bottom)`, filled and stroked `#337DB7` 1.5 wide at a fill opacity of 0.18. Its
description is `Bandwidth h; 81 evaluation points`. The caption is `Gaussian KDE; n=N; bandwidth h; area under curve ≈ 1.`

## 4. Q–Q

A **normal Q–Q plot**: the sorted samples against the quantiles of the normal distribution. All samples equal is an error
(`Normal QQ comparison is UNKNOWN for zero-variance samples.`). The samples are sorted ascending (a tie by the order of the records);
point `i` of `n` is `(z, v)` with `z = Φ⁻¹((i + 0.5) / n)` (the inverse normal, by Acklam's rational approximation) and `v` the sample.

- The x domain is the lowest and highest `z`; the y domain the lowest and highest sample (neither zero-based). The y title is the
  `unit` or the `y` binding (empty here); the six x labels are as for the histogram.
- An item `Theoretical normal quantiles` holds the text of that name, size 11, centred at `(plot.x + plot.width / 2, plot.bottom + 40)`.
- One **marker** for each point, named `Rank i: v`: a circle of radius 4, `#337DB7`, outlined white 1 wide, centred at `(xs(z), ys(v))`,
  its target the record.
- The **reference line** (item `Quartile reference`): through the points of the quartiles, `slope = (q3 − q1) / (Φ⁻¹(0.75) −
  Φ⁻¹(0.25))`, `intercept = q1 − slope × Φ⁻¹(0.25)` (`q1`, `q3` the 0.25 and 0.75 quantiles of the samples, R-7), across the whole x
  domain, from `(xs(z low), ys(intercept + slope × z low))` to the high end, **clipped to the plot** (the part below `plot.bottom` or
  above `plot.top` is cut, and the line is not drawn at all when none of it is inside; owner, 2026-12-10); `#64748b`, 1.5 wide,
  dashed `5 3`.
- The caption is `Normal Q–Q: theoretical normal quantiles against sample` (` (unit)` after it when set)`; quartile reference line; n=N.`

**The inverse normal Φ⁻¹(p)** is Acklam's rational approximation, which is the definition (so independent programs get the same digits):

```
a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924]
b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857]
c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878]
d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742]
horner(k, x) = (((k0 × x + k1) × x + k2) × x + …) × x + k_last        (k0 the first coefficient)
p < 0.02425:   q = √(−2 ln p);        Φ⁻¹ =  horner(c, q) / (horner(d, q) × q + 1)
p > 0.97575:   q = √(−2 ln(1 − p));   Φ⁻¹ = −horner(c, q) / (horner(d, q) × q + 1)
otherwise:     q = p − 0.5, r = q²;   Φ⁻¹ =  horner(a, r) × q / (horner(b, r) × r + 1)
```

## 5. Quantile dots

`count = min(20, n)` **equal-probability quantiles** `q(i)` for `p = (i + 0.5) / count`, `i` from 0, each computed by the **R-7**
rule: position `(n − 1) × p` in the sorted samples, interpolated between the two neighbours (so a quantile is generally not a
sample). There is one numeric axis, no y axis: the item `Quantile sample axis` (the bounds of the plot, extended to its text) holds
the baseline `M plot.x,plot.bottom H plot.right` (`#64748b`, 1.5 wide), five vertical lines `M x,plot.y V plot.bottom` (`#E2E8F0`, 1 wide)
and their labels at `plot.x + i / 4 × plot.width`, `i` from 0 to 4, size 10 centred 18 below the plot, and the title `count quantiles
of unit` (the `unit`, else the last dotted part of the `x` binding) at `(plot.x, plot.y − 12)`. The domain is the lowest to the highest sample. The
**caption comes next**: `count equal-probability quantiles[; unit]; vertical displacement avoids overlap and has no quantitative meaning.`

Then one **dot** for each quantile, **in increasing order of probability** (which is left to right, and is the order in which the lanes are taken): a circle of radius 7, `#337DB7`, outlined white, at `x = xs(q)` and
`y = plot.bottom − lane × 16.8 − 7`, where the **lane** is the lowest whole number from 0 at which no earlier dot of that lane is
within 16.8 of `x`. Its name is `Quantile p: q`; its target is the first of its two source samples and its contributors both of
them; its description lists their indices and weights (`R-7 interpolated value; source indices …; weights …`).

## 6. Worked examples

All come from the conformance cases named above, tested by `rendering-chart-samples.test.mjs`; the samples are 2, 3, 3, 4, 5, 5, 5, 6, 8, 9
unless said.

1. **A histogram** (`chart-hist-auto`): `n = 10`, `ceil(√10) = 4` so 5 bins of 1.4 over [2, 9]; the counts 3, 1, 4, 0, 2; the y domain is [0, 4];
   the bars are 159 wide (160 less 1) at x = 96, 256, 416, 576, 736, and 351, 117, 468, 0 and 234 high; the x labels are 2, 3.4, 4.8,
   6.2, 7.6, 9. With `bin_count` 4 (`chart-hist-count`) the bars are 199 wide with counts 3, 4, 1, 2.
2. **A domain** (`chart-hist-domain`, `bins` `{min: 0, max: 10, count: 5}`): the first bin is empty (height 0) and the x labels
   are 0, 2, …, 10. **A step** (`chart-hist-step`, `step` 2) is the same. **Normalized** (`-probability-direct`, `-density-direct`): y labels end at 0.4
   and 0.22857 for 4 bins; the bars do not change.
3. **Outside**: `error` (`chart-hist-outside-error`), `clip` (`-clip`: the 2 and the 9 go to the end bins) and `drop` (`-drop`: they
   are left out, and the caption says `n=8`).
4. **Density** (`chart-density`): bandwidth 1.4029, x labels from −2.2088 to 13.209.
5. **Q–Q** (`chart-qq`): the x labels run from −1.6449 to 1.6449; the first marker's box is (92, 572) and the last (892, 104); the reference
   line, clipped to the plot, is `M167.951,576 L896,205.055`.
6. **Quantile dots** (`chart-quantiledot`): 10 dots; the first at x = 147.43 (box 140.43, 562, 14 wide); the fifth and sixth are
   the same value, so they sit in lanes 0, 1 and 2 (y boxes 562, 545.2, 528.4); with forty samples (`chart-quantiledot-many`) there are 20 dots.
7. **Errors**: `chart-hist-one`, `-list`, `-y`, `-category`, `-date`, `chart-density-flat`, `chart-qq-flat`, `chart-hist-outside-error` show their message at (40, 82).

## Decisions of the owner (2026-12-10) on the open points of the first version

1. **The Q–Q reference line is clipped to the plot** (section 4).
2. **The inverse normal stays Acklam's approximation**, and its coefficients are given in section 4.
3. **`n=` counts the samples kept**, and the normalization is written by name (section 2).
4. **The gap between histogram bars and the items of empty bins are intended** (section 2).
5. **The quantile dots' lanes stay**, with the order of placement stated (section 5).
6. **`x_type` defaults to `number`** for the sample marks (section 1).
7. **Errors are the message alone**, with no `Error: ` in front (here and in `rendering-chart-quality.md`).
