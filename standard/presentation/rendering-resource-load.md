# Rendering: Resource load

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`resourceLoad` in `graph-profiles.ts`, with `resource-load.ts` for the figures) and the conformance cases whose names begin
`load-` (cases 650 to 663). It applies to the profile `resource.load@1`, whose rules are in `standard/codex/RESOURCE-LOAD-RULES.md`.
A resource-load picture is a header of time buckets above one row for each resource: its assignments as bars, and under them the
load of every bucket. There is no search, and every size is a fixed number or the label estimate of `rendering-labels.md`,
section 2. Nothing in it is guessed: every figure comes from the capacities, dates and amounts the author wrote.

## 1. The input

In a view of `resource.load@1`:

- The view options `projection.options.bucket` (`day`, `week` or `month`; `week` when absent), `projection.options.range_start`
  and `projection.options.range_end` (dates `YYYY-MM-DD`) choose the columns. Two more options, both off by default (sections 11 and 12):
  `projection.options.count` (`full` or `prorate`; `full` when absent) and `projection.options.calendar` (`none` or `business`; `none` when absent).
- An element with the role `container` is a **resource**. It sets `x_load.capacity` (a number) and may set `x_load.unit` (text) and, with `calendar: business`, `x_load.days_off` and `x_load.weekdays` (section 12). The
  resources are in the order of the view.
- An element with the role `object` that is one of a resource's members (written indented under it) is an **assignment** of that
  resource. It sets `x_load.from`, `x_load.to` (dates, both included) and `x_load.amount` (a number). The assignments of a resource
  are in the order written.
- An element with the role `note` is a **note** (section 9). Relations are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The view's title band
keeps the content at least 64 below the top of the view, so the picture starts at `top = frame.y + 64`, and `left = frame.x + 20`.
Every other number below is added to those.

## 2. Counting text

Text is never measured with the font. A string at size s is `estimate = (sum of a factor per character) × s + 8`, the label
estimate of `rendering-labels.md`, section 2 (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for
`M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). **Wrapping** breaks a text into lines at white space: words are
added to the line while the estimate of the line, with a single space before each added word, is no more than the limit; a word that
would make it longer starts a new line. A word is never split, so a word wider than the limit stands alone on its line (and may
reach past its bar). A text with no words is one empty line, which draws nothing.

## 3. Days, buckets and loads

A **date** is `YYYY-MM-DD` and must be a real calendar day. It is counted as a whole number of days (the number of days since
1970-01-01 in UTC; that day was a Thursday), so there is no time zone and no clock.

**Numbers.** A capacity and an amount are read in **hundredths**: the number written, times 100, rounded to the nearest whole
number. Sums and comparisons use these whole numbers. A value is written back as its whole part, then, when the hundredths are not
zero, a point and the two digits of the hundredths with a trailing zero dropped (4000 is `40`, 750 is `7.5`, 25 is `0.25`).

**A bucket** is a run of days: one day (`day`); the days from a **Monday** to the Sunday after it (`week`: for a day d, the Monday on or
before it is `d − ((d + 3) mod 7)`, taking the remainder as 0 to 6); or a calendar month (`month`). The buckets are numbered from 0.

**The range.** The range starts on `range_start` when given, else on the earliest `from` among the assignments that are valid
(section 4), and ends on `range_end` when given, else on the latest `to`. The columns are the buckets from the one that holds the first
day of the range to the one that holds its last day, so the first and last bucket may reach beyond the range. If the range cannot be
found (no valid assignment and no stated range), ends before it starts, or needs **more than 60 buckets**, there are no columns.

**Which assignments count.** An assignment is *invalid*, and counts nowhere, when its `from` or `to` is missing or not a real date, its
`to` is before its `from`, or its `amount` is not a number of 0 or more; the same assignment written under a second resource is
invalid there. A valid assignment is **clipped** to the range: it keeps the days from `max(from, range start)` to `min(to, range end)`.
If no day is left it is *outside the range*: not drawn, counting nowhere. Otherwise its **first bucket** and **last bucket** are the
buckets that hold the first and the last of the days it kept.

**The load** of a resource in a bucket is the sum of the amounts (in hundredths) of the resource's assignments whose first bucket is not
after it and whose last bucket is not before it. An assignment counts **fully in every bucket it touches**; nothing is pro-rated. A
load is **over capacity** when it is greater than the resource's capacity; equal is within it. *(Annotation, 2026-12-29: "an assignment counts
fully in every bucket it touches; nothing is pro-rated" and "the resource's capacity" are the defaults and stay true unless the options `count: prorate`
or `calendar: business` are written; section 11 changes the first and section 12 the second.)* A resource whose capacity is not a number
of 0 or more has no capacity: it is never over capacity.

**Lanes.** The valid assignments of a resource that are inside the range are taken in the order written. Each goes in the first lane
(numbered from 0) that is free, that is, whose last assignment so far ends in a bucket before this one's first bucket; if there is none,
in a new lane. So two assignments that touch the same bucket are never in one lane.

## 4. The header and the grid

`rowsTop = top + 34`. The rows (section 5) are laid out from there; `rowsBottom` is the bottom of the last row, or `rowsTop` with no
rows. Let `n` be the number of buckets, `BW` the width of a bucket (**60** for months, **44** for days and weeks) and
`PX = left + 208` the left edge of the first bucket; `plotRight = PX + n × BW`.

The header and the grid are one item of the scene targeting the view, with the bounds `(PX, top, n × BW, rowsBottom − top)`, listed
before the rows so that the bars are above the grid. For each bucket i (from 0), with `x = PX + i × BW`, it holds in this order: a vertical line
from `(x, top + 14)` to `(x, rowsBottom)`, colour `#cbd5e1`, width 1; the **year** (four digits) at `(x + 2, top + 10)`, size 10, muted (below), when the year of the bucket's first day differs from the year of the bucket before (always for bucket 0); and the **label**
at `(x + BW / 2, top + 26)`, size 10, muted, anchored at its middle: the month and day of the bucket's first day as `MM-DD` for a day
or a week, the month as `MM` for a month. Last, a vertical line at `plotRight` like the others.

**No columns.** The grid is not drawn. In its place one item targeting the view, with the bounds `(left, top, 200, 24)`, holds the
line `No time range to show: add assignments with from and to dates, or set range_start and range_end.` at `(left, top + 16)`,
size 14. The rows below have a label and no bars and no load strip.

## 5. The rows

One row for each resource, in the order of the view. For a resource:

- **Titles.** The title is wrapped at size 13 to the limit 192 into T lines; the caption (`capacity ` and the capacity, then a space and
  the unit when there is one; `capacity missing` when there is no capacity) is wrapped at size 11 to the limit 192 into C lines.
  `labelHeight = 20 + 18 (T − 1) + 16 + 14 (C − 1) + 8`.
- **Bars.** For each assignment kept (section 3) of the resource, the title is wrapped at size 11 to the limit
  `(last − first + 1) × BW − 16` into L lines. The height of lane k is `H_k = 8 + 14 × the greatest L among the bars in it`. The lanes
  take `lanesHeight = max(26, Σ (H_k + 4))`.
- **The row height** is `max(lanesHeight + 30, labelHeight)`.

*(With `calendar: business` the strip is 34 high, not 24: the row height is then `max(lanesHeight + 40, labelHeight)`; section 12.)* The first row is at `y = rowsTop`; each next row is at the previous `y + height + 10`. A row is an item of the scene targeting its
element, with the bounds `(left, y, 208 + n × BW, height)`. It holds, in this order: the title lines at `(left, y + 20 + 18 j)`, size 13,
weight 600; the caption lines at `(left, y + 20 + 18 (T − 1) + 16 + 14 j)`, size 11, muted; the **rule** under the row, a line from
`(left, y + height + 5)` to `(max(plotRight, left + 200), y + height + 5)`, `#cbd5e1`, width 1; and the load strip (section 7).

## 6. The bars

The assignments' bars are items of the scene after all the rows, resource by resource and in the order written, each targeting its
element. Lane k starts at `laneTop_0 = y + 4`, `laneTop_(k+1) = laneTop_k + H_k + 4`. The bar of an assignment in lane k with first
bucket f and last bucket l is the rectangle `(PX + f × BW + 2, laneTop_k, (l − f + 1) × BW − 4, H_k)`, filled `#dbeafe`, outlined `#2563eb`,
width 1, with the title lines at `(x + 6, laneTop_k + 15 + 14 j)`, size 11, where x is the left of the rectangle.

## 7. The load strip

`stripY = y + 4 + lanesHeight + 2`. For each bucket i, with `cx = PX + i × BW + BW / 2`, the load is written at `(cx, stripY + 16)`,
size 11, anchored at its middle:

- **over capacity:** weight 700, on a **pill**: a rounded rectangle `(PX + i × BW + 3, stripY + 2, BW − 6, 20)` with corner radius 10, drawn
  before the number, filled `#b91c1c` at opacity 0.15 and outlined `#b91c1c`, width 1.5;
- **within capacity:** plain, in the view's text colour;
- **zero:** muted.

## 8. The key and the unlisted

When there are columns and at least one resource, the **key** is one item targeting the view, with the bounds
`(left, rowsBottom + 12, 120, 20)`: a pill like those of section 7 at `(left, rowsBottom + 12, 36, 20)`, then the text `over capacity` at
`(left + 44, rowsBottom + 26)`, size 11. Let `below` be `rowsBottom + 32` with a key, `rowsBottom` without.

Assignments that are not drawn are **listed**, one line each, the assignments under no resource first (written `title (no resource)`), then,
resource by resource, in the order written, those with an error (`title (check its dates and amount)`) or outside the range
(`title (outside the range)`). Line i is at `y = below + 28 + 22 i`: an item targeting its element, with the bounds
`(left, y − 14, estimate(text, 13) + 22, 18)`, holding a square `(left, y − 10, 10, 10)` with no fill, outlined `#94a3b8`, width 1.2, and the
text at `(left + 16, y)`, size 13. (An assignment written under no resource is an error, and a resource without a capacity is
drawn, not listed: its caption says `capacity missing`.)

## 9. Notes, colour and the scene

A **note** stands to the right: `x = max(plotRight, left + 200) + 24`, the first at `y = top`, 220 wide and as high as the element's own
height (80 when it has none), 20 apart, drawn as its own glyph when it has one, otherwise as a box filled `#fff7d6` outlined `#d4b84a`.

The scene lists the grid, the rows, the bars, the key, the unlisted and the notes. All text takes the view's text colour; **muted** text (the year and the labels of the header, the captions and the zero loads) is the same colour
drawn at opacity 0.7. Colour that carries meaning is on shapes. Under a dark theme the pale fills follow the theme
(`vision-aids.md`, "Dark themes on drawn surfaces"); nothing moves (case 663).

## 10. Worked examples, recomputed by a test

All come from the conformance cases `load-*`, tested by `rendering-resource-load.test.mjs`, which recomputes every number below from this
chapter, not from the code.

1. **A board** (`load-board`, weeks, no options; three resources). *Priya Shah* (capacity 40 hours) has *Website redesign* (24, 03-02 to 03-20)
   and *Customer support rota* (20, 03-09 to 03-27); *Marcus Webb* (40) has *Data migration* (30, 03-02 to 03-13) and *Staff training* (16, 03-16 to
   03-27); *Aisha Khan* (20) has *Survey analysis* (20, 03-09 to 03-20) and *Year-end report* (10, 03-16 to 03-30). The earliest `from` is 03-02 (a Monday)
   and the latest `to` is 03-30 (a Monday), so the range is 28 days and there are **5 buckets**, the Mondays 03-02, 03-09, 03-16, 03-23 and 03-30; `n = 5`,
   `BW = 44`, `PX = 20 + 208 = 228`, `plotRight = 448`. The website redesign touches buckets 0 to 2, the support rota 1 to 3. **Loads.** Priya:
   24, 24 + 20 = 44, 44, 20, 0; she is over capacity (above 40) in buckets 1 and 2, and a red pill is drawn there. Marcus: 30, 30, 16, 16, 0. Aisha: 0, 20
   (at capacity, plain), 20 + 10 = 30 (over), 10, 10. **Lanes.** The two bars of Priya overlap in buckets 1 and 2, so they are in lanes 0 and 1; so are Aisha's
   (survey in lane 0, buckets 1 to 2; the report in buckets 2 to 4, lane 1). Marcus's two bars touch no common bucket, so both are in lane 0. **Layout.**
   The title of the first bar wraps at the limit `3 × 44 − 16 = 116` into `Website` and `redesign` (the estimate of the whole, 116.9, is above the limit), so
   its lane has `H = 8 + 28 = 36`; Priya's lanes take `(36 + 4) × 2 = 80`, her row is `80 + 30 = 110` high, at `y = rowsTop = 98`; her title, one
   line, and caption, one line, need `labelHeight = 20 + 16 + 8 = 44`. Marcus's row is at `y = 98 + 110 + 10 = 218`, `(36 + 4) + 30 = 70` high; Aisha's at `y = 298`,
   96 high (a lane of 36 and a lane of 22: `40 + 26 = 66`, plus 30). `rowsBottom = 394`. The first bar is `(230, 102, 128, 36)`; the report is
   `(318, 342, 128, 22)`. The strip of Priya is at `stripY = 98 + 4 + 80 + 2 = 184`: the numbers at y = 200, the pills `(275, 186, 38, 20)` and
   `(319, 186, 38, 20)`. The key is at `(20, 406, 120, 20)`.
2. **At capacity** (`load-at-capacity`): 25 and 15 in one week make exactly 40 for a capacity of 40: the number is plain, no pill.
3. **Over capacity** (`load-over`): 30 and 20 make 50, above 40: a pill.
4. **Lanes** (`load-lanes`): four bars in three lanes: the platform upgrade (buckets 0 to 2) in lane 0, the security review (1 to 2) in lane 1, the
   onboarding (bucket 0 only) in lane 2, because lanes 0 and 1 are both in use up to bucket 2, and the release (bucket 3) back in lane 0, which has ended by then.
5. **Clipped** (`load-clipped`, `range_start` 03-09, `range_end` 03-20): two buckets; *Long project* (03-02 to 03-27) keeps 03-09 to 03-20 and counts
   in both; *Later project* (03-23 to 03-27) has no day left and is listed `Later project (outside the range)`.
6. **An error** (`load-error-dates`): *Backwards* has `to` before `from`: no bar, listed `Backwards (check its dates and amount)`, counting nowhere.
7. **Days** (`load-day`): five buckets of one day, 03-02 to 03-06; a load of 5 + 4 = 9 on 03-04 is over a capacity of 8.
8. **A week starts on Monday** (`load-week-start`): a two-day assignment on Saturday 03-07 and Sunday 03-08 is in the week of 03-02; one on Monday 03-09 is in the
   next week; so each week has a load of 10 and not 20.
9. **Months** (`load-month`, capacity 100 `%`): 2026-01 to 2026-04, `BW = 60`; the labels are `01` to `04`; the load in February is 80 + 40 = 120.
10. **Under no resource** (`load-no-resource`): the assignment that is not a member of the resource is listed `Nobody has this (no resource)`.
11. **No capacity** (`load-no-capacity`): the caption is `capacity missing`; the load is drawn plain, never as a pill.
12. **Nothing to show** (`load-empty`): no assignment and no range, so no columns; the line of section 4 and the row's label.
13. **Night** (`load-dark`): the bounds are those of `load-board`; fills and text follow the theme.

## 11. Option: counting by share (`count: prorate`)

Off unless `projection.options.count` is `prorate` (any other value but `full` is the error `DDN-LOAD-DATES`, and `full` is used). Nothing
else in the picture changes: the buckets, the bars, the lanes and the strip are placed as before; only the numbers of the loads differ.

For an assignment whose bar is drawn (section 3), let `n` be the number of days from its `from` to its `to`, both included (**the whole dated
span**, before clipping), and, for each bucket i from its first bucket to its last, `k` the number of days of the **kept** span (after clipping to
the range) that lie in bucket i, a bucket counted as a whole even where it reaches past the range. Its contribution to the load of bucket i is

> `contribution = ⌊(2 × amount × k + n) / (2 × n)⌋`, with `amount` in hundredths

that is, `amount × k / n` rounded to the nearest hundredth, half up. **Each contribution is rounded on its own** and the load of a bucket is the sum
of the whole numbers, so a load is exact and the contributions of one assignment can add to a hundredth more or less than its amount (10 shared in
thirds is 3.33 + 3.33 + 3.33 = 9.99). The load is shown, and compared with the capacity, as those rounded hundredths.

**Worked example** (case `load-prorate`, weeks, capacity 40 hours): *Audit* from Thursday 03-05 to Tuesday 03-10, amount 20. `n = 6`: Thursday to
Sunday, 4 days, are in the week of 03-02 (`k = 4`) and Monday and Tuesday in the week of 03-09 (`k = 2`). The loads are `⌊(2×2000×4 + 6) / 12⌋ = 1333`
and `⌊(2×2000×2 + 6) / 12⌋ = 667`: **13.33 and 6.67**. With no `count` (case `load-prorate-off`) it is 20 and 20.
**With a range** (`load-prorate-clipped`, range 03-09 to 03-20, *Long project* 03-02 to 03-27, amount 40): `n = 26`; the week of 03-09 keeps
`k = 7` days and the week of 03-16 keeps `k = 5`, so the loads are 40 × 7/26 = **10.77** and 40 × 5/26 = **7.69**; the other 14 days count in no bucket.

## 12. Option: calendars (`calendar: business`)

Off unless `projection.options.calendar` is `business` (any other value but `none` is the error `DDN-LOAD-DATES`, and `none` is used). With
`none`, `x_load.days_off` and `x_load.weekdays` are **ignored**, not checked, and one note says so (`DDN-LOAD-RANGE`, a warning); the picture is the
plain one (case `load-calendar-note`).

**The calendar of a resource.** `weekdays` is a list of distinct whole numbers 1 (Monday) to 7 (Sunday), default 1 to 5 (the vocabulary of
`rendering-timelines.md`, section 7). `days_off` is a list; an entry is a date `YYYY-MM-DD` (that one day) or a range `YYYY-MM-DD/YYYY-MM-DD`
(from the first date up to **but not including** the second, which must be later). A day is a **day of the week** when its weekday is in `weekdays`
and a **working day** when it is also in no `days_off` entry. A wrong `weekdays` or `days_off` is the error `DDN-LOAD-DATES` and that list is ignored
(`weekdays` is then 1 to 5, `days_off` empty).

**Per bucket.** For bucket i of a resource, over the *whole* bucket (even where it reaches past the range), `D` is the number of its days of the
week and `W` the number of its working days.

- **Capacity of the bucket** = `⌊(2 × capacity × W + D) / (2 × D)⌋` in hundredths, and 0 when `D = 0`. A week of Monday to Friday with Wednesday off:
  `D = 5`, `W = 4`, capacity 40 gives **32**; a day bucket is the whole capacity on a working day and **0** on a day off or a day that is not of the week;
  March 2026 with the 4th off: `D = 22`, `W = 21`, capacity 160 gives `⌊(2×16000×21 + 22) / 44⌋ = 15273`, **152.73**.
- **Load.** An assignment counts on its working days only: `n` (section 11) is the number of **working** days of its whole dated span, `k` the number of
  working days of its kept span in bucket i. With `count: full` it counts its whole amount in each bucket where `k ≥ 1`; with `count: prorate` the
  contribution of section 11. An assignment with `n = 0` counts nowhere (the warning `DDN-LOAD-RANGE`) but its bar is drawn as always.
- **Over capacity** is the load of the bucket greater than the capacity **of that bucket**, as the shown hundredths; the red pill is drawn then, and
  `DDN-LOAD-OVER` gives the capacity of the bucket.

**What is drawn differently.** Only when the calendar is `business`:

- the strip is `STRIP = 34` high instead of 24 (so the row is `max(lanesHeight + 40, labelHeight)` high);
- a bucket with `W = 0` for the resource is **tinted**, not hatched: before its number a rectangle `(PX + i × BW + 1, stripY, BW − 2, 34)` with fill
  `#64748b` at opacity 0.14 and no outline (one fill, so every program draws it alike);
- a bucket whose capacity is **less than the resource's capacity** has, under its load, the capacity written as `/` and the number (`/32`, `/0`,
  `/152.73`) at `(cx, stripY + 29)`, size 9, muted, anchored at its middle. A bucket with the whole capacity has no such text;
- the key, when at least one bucket is tinted, has a second entry to the right of the first: a rectangle `(left + 140, rowsBottom + 12, 36, 20)` with the
  same tint and the text `no working day` at `(left + 184, rowsBottom + 26)`, size 11; the key's bounds are then 270 wide.

**Worked examples.** *Audit* of section 11 with `calendar: business` and `count: prorate` (`load-calendar-prorate`): the working days of the
span are Thursday, Friday, Monday and Tuesday, `n = 4`; each week has `k = 2`; the loads are 20 × 2/4 = **10 and 10**. Case `load-calendar`: *Dana Cruz*
(capacity 40) has `days_off` of 03-04 and `2026-03-23/2026-03-25` (Monday and Tuesday); her weeks are 32 (03-02), 40 (03-09), 40 (03-16) and
`⌊(2×4000×3 + 5) / 10⌋ = 2400`, **24** (03-23, `W = 3`); *Audit* (40, 03-02 to 03-13) is over the 32 of the first week and not over the second; the handover
(30, week of 03-16) is within 40, and the rota (40, week of 03-23) is over 24. *Sam Okoye* has `weekdays` 2 to 6 (Tuesday to Saturday): a bucket of a week is `D = 5`, whole capacity; the
bar of *Weekend cover* (40) over two weeks counts in both. Case `load-calendar-day`: day buckets from Monday 03-02 to Sunday 03-08, Wednesday off: the Wednesday,
Saturday and Sunday are tinted, capacity 0 (`/0`), load 0; *Audit* (8) counts 8 on each of the four working days. Case `load-calendar-month`
(months, capacity 160, 4th of March off): February 160 of 160; March 160 over `/152.73`. Case `load-calendar-no-working-day`: *Weekend work*
(Saturday and Sunday) counts nowhere.

## Open points for the owner

1. **Whole buckets.** An assignment counts fully in every bucket it touches, even when it covers one day of a week. This was your direction
   (no pro-rating); it means a Friday-only assignment of 40 hours uses a whole week's capacity. *(Annotation, 2026-12-29: still the default; the option
   `count: prorate` of section 11 is the exception, on your approval of finding 2.5.)*
2. **At most 60 columns.** A longer range is an error rather than a very wide picture; say if the limit should be different.
3. **Colour of bars.** All bars are one blue; the load strip, not the bar, carries the warning.
4. **Not in this version:** levelling, optimal staffing, performance inference, skills matching, calendars and holidays, pro-rata, costs.
   *(Annotation, 2026-12-29: calendars and pro-rata are now optional, off by default: sections 11 and 12. The rest is still not in.)*
5. **Decided by the owner, 2026-12-29: what `prorate` shares.** Implemented as you wrote it: the share of the assignment's **dated span** that falls in the bucket,
   times the amount. Then the amount behaves as a total spread over the span (20 over four weeks is 5 a week; a one-day assignment still gives its whole
   amount in its week). The other reading, the share of the **bucket** the assignment covers, keeps "units per bucket" (a Monday to Friday 40 would be
   40 × 5/7 = 28.57 a week without a calendar). Only the definition of `k / n` would change.
6. **Open: owner decision, rounding.** Each contribution is rounded to the hundredth on its own, and the shown loads are compared with the capacity; the
   contributions of one assignment can add up to a hundredth off (9.99 for three thirds of 10).
7. **Decided by the owner, 2026-12-29: two kinds of end.** An assignment's `to` is included, as before; a `days_off` range ends **before** its second date (as you
   directed, like the timelines). One profile therefore has both.
8. **Open: owner decision, working days with `full`.** On a calendar even `count: full` counts an assignment only in buckets where it has a working day,
   so that a weekend or a holiday week is not shown as over a capacity of 0. Taken literally ("every bucket it touches") it would be.
9. **Open: owner decision, tinted, not hatched.** A bucket with no working day is one flat tint, and a reduced capacity is written as `/N`; a hatch or another
   mark is a matter of look only.
10. **Public holidays** are not kept by the standard: they are written as `days_off` of each resource that observes them.
