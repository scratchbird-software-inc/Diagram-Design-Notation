# Rendering: timelines (`timeline.basic@1`)

**Status: timeline chapter of the rendering specification, written for the owner's review.** It is generated from, and checked against,
the reference code (`drawTimeline`, `timelineMoment`, `civilTime`, `businessDays` and `businessCalendarPosition` in `data-surfaces.ts`) and
the conformance cases whose names begin `timeline-`. It applies to the one profile `timeline.basic@1`. The records, their fields, `filter`,
`order` and `width` are those of `rendering-chart-common.md`, section 2; the text measure and wrapping are those of `rendering-labels.md`
and `rendering-tables.md`; the colours are the chart palette (`rendering-chart-common.md`, section 5).

## 1. What a timeline shows, and its settings

A timeline is a list of **records that each have a start and, usually, an end**, drawn as bars in rows against one shared time axis. It
has no elements to place: every row comes from a record. The settings are in `projection.options` (the view's over the profile's
defaults):

| setting | meaning | default |
| --- | --- | --- |
| `records` | the records to draw (a list of references; without it, the view's `selection.include`) | |
| `start`, `end`, `label` | the keys of the fields holding the start, the end and the row text | `start`, `end`, `label` |
| `timezone` | the zone in which dates are read and written (an IANA name) | `UTC` |
| `calendar` | `gregorian`, `fiscal` or `business` (sections 6 and 7) | `gregorian` |
| `fiscal_year_start` | the month (1 to 12) in which a fiscal year starts; the profile's `calendar.fiscal_start_month` when not given | 1 |
| `dependencies` | a list of references to relations that join one bar to another (section 8) | none |
| `filter`, `order`, `width` | as in `rendering-chart-common.md` | |

The view also carries a `calendar` object, `{weekdays, holidays, fiscal_start_month}`: the **working weekdays** as ISO numbers (1 Monday to 7
Sunday; default 1 to 5), the **holidays** as `YYYY-MM-DD` dates (default none), and the fiscal start month.

**Checks, in this order.** Each replaces the timeline by its message (as one text at the top left of the surface, like a chart,
`rendering-chart-common.md`, section 1):

1. a `calendar` that is not one of the three: `Timeline calendar must be gregorian, fiscal or business.` (`timeline-calendar-error`);
2. a start or end that is not a date (`YYYY-MM-DD`, which must exist) or a timestamp with a zone (`…T hh:mm[:ss[.fff]]` followed by `Z` or
   `±hh:mm`), or a `timezone` the host does not know: `Timezone/date <zone>: <reason>` (`timeline-date-error`, `timeline-zone-error`). The reason for a
   date is `Timeline dates must be ISO dates or zoned timestamps.`; for a zone it is the host's own text, which differs between hosts, so only the prefix is specified;
3. an end before its start (compared as instants): `Timeline end cannot precede start.` (`timeline-order-error`);
4. no record: nothing is drawn but the view's own `No records`;
5. a fiscal start that is not a whole number from 1 to 12: `Fiscal year start must be in 1..12.` (the schema already refuses such a file, so this is a guard);
6. a business calendar longer than 366,000 days: `Calendar span exceeds 366000 days.`; weekdays that are not distinct whole numbers 1 to 7:
   `Weekdays must be distinct ISO weekday numbers 1..7.`; holidays that are not distinct valid dates: `Holidays must be distinct valid date-only values.`

## 2. Records, rows and the axis

Each record gives one **row**, in the order of the records after `filter` and `order` (**not sorted by date**: a plan written out of order is
drawn out of order; `timeline-order` has `order` by `start` descending). The row's text is the field `label` (the record's title when the field is
missing); the bar goes from its `start` to its `end`; a record with **no end, or an end equal to its start**, is a **milestone** (section 3).

The **time axis** has its low end at the earliest start and its high end at the latest end, over the same width for every bar; the position of a
moment is `(its coordinate − the lowest) / (the highest − the lowest)` of the axis width (`span`; 1 when they are equal). The coordinate is the **instant** in
milliseconds for the gregorian and the fiscal calendars, so a bar is as wide as the **elapsed time** it covers, and the **working-day count** for
the business calendar (section 7).

**Dates and zones.** A date alone (`2026-03-07`) means **the start of that day in the zone** (so in `America/New_York` it is 05:00 UTC in winter and 04:00 UTC in
summer); a timestamp keeps its instant. What is *written* is the wall clock of the zone: a date alone as `YYYY-MM-DD`, a timestamp as `YYYY-MM-DD` in the
zone (`en-CA` format) on the items and as `hh:mm` (24 hours, zone time) on the axis when the whole timeline lies within one day. A date that has no single midnight in the zone
is the error `The date has no unambiguous midnight in the selected timezone.` Because positions follow elapsed time, the day of a change to summer time
is a tick narrower than the others (`timeline-zone-dates`: 03-07 to 03-08 spans 271.275, 03-08 to 03-09 spans 259.971).

## 3. Milestones and bars

For a row, with `x = left + position(start) × width` and `x2 = left + position(end) × width`:

- an **interval** is the rectangle `(x, y, max(4, x2 − x), 22)`, filled in its colour, no outline;
- a **milestone** (start and end the same instant) is a **diamond**: the closed path `M x,y  L x+7,y+11  L x,y+22  L x−7,y+11 Z`, filled and
  stroked in its colour (`timeline-milestone`: Kick-off, Launch (no end)).

`y` is the row's top plus `(row height − 22) / 2`. The colour of row *k* (from 0) is colour `k mod 7` of the palette. Its **item** is named
`title: start–end` (the dates written as in section 2, `–` an en dash), has the record as target and the record's contributors, the bounds of the **bar**
widened to hold the row's text, and the description `<hours> elapsed hours; <hours> wall hours in <zone>.` — the elapsed hours from instant to instant and the wall hours from
wall clock to wall clock, which differ across a change of summer time (23 against 24) — followed, for the business calendar, by ` Business days are end-exclusive; local weekdays and holidays are excluded.`

## 4. The axis ticks and their labels

The ticks are the **first** moment (the earliest start), some **intermediate** ones, and the **last** (the latest end; omitted when it is the same instant as the first).

- `n = max(2, min(7, ⌊width / 110⌋))` (`⌊width / 200⌋` for the fiscal calendar), `days = (the last − the first) / 1 day` on the wall clock.
- When `days ≥ 1`: `step = max(1, ⌈days / n⌉)` days; the intermediate ticks are the dates `first date + step, + 2 × step, …` that lie before the last, each read as a date alone (the start of the day in the zone), kept
  when its coordinate lies strictly between the lowest and the highest (`timeline-basic`: 53 days, `n = 7` on the 816.654 wide axis, `step = 8`: 01-13, 01-21, 01-29, 02-06, 02-14 and 02-22, whose text is left out; `timeline-years` ticks are 209 days apart).
- When `days < 1`: `n − 1` instants evenly spaced between the first and the last (`timeline-hours`, seven hours: 09:00, 10:00, … 16:00; `timeline-newyork`, three hours in 7 parts: 09:00, 09:25, 09:51, 10:17, …). **The ticks are equal parts of the
  time, not tidy hours or months.**

**A tick's text** is `hh:mm` in the zone when `days < 1` and the moment is a timestamp; otherwise the date as in section 2, followed for the fiscal calendar by ` · FY<year> Q<quarter>` (section 6).

**The axis item**, named `Timeline axis`, with the bounds `(left, y, width, axis − y + body)` where `body` is the height of all the rows, draws in this order: the **base line**
`M left,axis h width` (`#64748b`, 1.5 wide), then for each tick in order its **grid line** `M x,axis v body` (`#dbe3ed`, 1.5 wide), then its **text**: size 10, at `(x, axis − 10)`,
`start`-aligned for the first tick, `end`-aligned for the last and centred for the others. The first and the last text are always drawn. An intermediate text is **left out** (its grid line stays) when
it would start before `previous + 10` (the right end of the last text drawn), or when `x + (its width) / 2 > left + width − (the width of the last text) − 12`. So grid lines can be
doubled at one `x` (the business calendar, section 7) and a line can have no text (`timeline-business`).

## 5. Layout

`s = font_size / 16`; `W` is `width` if given, else the width of the content area (896 in the conformance set); `(x₀, y₀)` is the top left of the content area, (32, 58).

- the **label column** is a grid (`rendering-grid.md`, section 13): one auto column, as wide as the widest label written on one line (size 12, regular) plus the padding (12 each side), **at least 120 and at most 320** (the minimum is 120, not the 48 of other grids, unless the file sets `column_width`); a label wraps (at spaces and after a slash, never inside a word) to `labelWidth − 24`
  at size 12 (`timeline-label-long`, `timeline-label-capped`); `projection.options.grid` sets its width, padding, fonts, alignment, colours, stripes and row heights;
- the **axis** is `width = max(360, W − labelWidth − 16)` wide, starting at `left = x₀ + labelWidth` (so `width: 500` with a label column of 320 still gives 360, `timeline-narrow`; `width: 1200`, `timeline-width`);
- the **axis line** is at `y₀ + 36` (`y₀ + 52` for the fiscal calendar, which has room for its longer labels);
- a **row** is as tall as its lines and its bar: `max(40, lines × 18 + 18)` (the bar's 22 and 9 of padding each side; the grid's `row_height` replaces it), its text at `x₀ + 12` (left; the alignment of the grid otherwise), the first baseline at `top + (height − lines × 18) / 2 + 9 + 12 × 0.35` for `middle` (the default), size 12, line height 18,
  and under it a **row line** `M x₀,top+height H left+width` (`#e2e8f0`, 1.5 wide); the first row's top is the axis line. The **bar** is centred in the row: `y = top + (height − 22) / 2`. When the grid has stripes or a row, column or cell background, a rectangle of it is the **first** primitive of the row's item (the whole row for stripes and rows, the label cell for columns and cells);
- a **header** over the label column is drawn only when `grid.header.visible` is `true`: a box of the label column and the band of the axis (from `y₀` to the axis line), filled with `header.background` (none if not given), the column's `title` in the header's font (size 12, weight 600 by default) and alignment, as one item named after the title (`timeline-grid-header`);
- the **caption** item, named `Timeline calendar`, is at `(x₀, rows end + 10)`, `labelWidth + width` wide and `lines × 16 + 20` high, its text at `x₀`, the first baseline 28 below the rows, size 11, line height 16, wrapped to `labelWidth + width`.
  Its text is `<Calendar> calendar · <zone> · Intervals are end-exclusive; diamonds are milestones.`, and for the business calendar the sentence ` Non-working weekdays and holidays are excluded.` is added.
- the **surface** is `labelWidth + width + 16` wide and `(axis − y₀) + rows + (caption lines × 16 + 30)` high.

## 6. The fiscal calendar

`calendar: fiscal` draws as the gregorian one (the axis is elapsed time) but every date text carries ` · FY<year> Q<quarter>`. With `m` the month of the
date (from the wall clock) and `f` the fiscal start month: the fiscal year is the calendar year, **plus 1 when `f > 1` and `m ≥ f`** (a fiscal year is named for the year it ends in), and
the quarter is `⌊((m − f + 12) mod 12) / 3⌋ + 1`. `timeline-fiscal` (`f = 7`): every date from January to February 2026 is `FY2026 Q3`; `timeline-fiscal-view`: `f = 1`, a date in April is `FY2026 Q2`.
The ticks are wider apart (200 per tick, section 4) and the axis line 16 lower.

## 7. The business calendar

`calendar: business` replaces elapsed time by **working days**: a day counts when its weekday is among the view's `calendar.weekdays` and its date is not among `calendar.holidays`; a part of a day counts as that part
of a working day. The position of a moment is the number of working days from the earliest start (the wall-clock date, not the instant), so **weekends and holidays take no width**:
every bar that covers only non-working days is a bar of no width (a 4-wide mark, or a diamond) and ticks on non-working days coincide with the previous working boundary
(`timeline-business`: the ticks 01-11 and 01-17, a Sunday and a Saturday, are at the end of Friday; `timeline-business-holiday` with 01-12 and 01-13 as holidays; `timeline-business-days`: weekdays 1 to 3, so the ticks 01-09, 01-11 and 01-12 coincide at the right end).
Intervals are end-exclusive: `Review` from Monday 01-05 to Friday 01-09 is four working days.

## 8. Dependencies

`dependencies` lists relations (the profile admits the roles `depends`, `analysis.precedes` and `flow.next`; the drawing takes whatever relations are named, and the verifier reports another role as `DDN-PROFILE-RELATION`); each joins the **first** endpoint's bar to the **second**'s. For a relation whose two endpoints each have **exactly one** bar:

- the **link** is the path `M xa,ya h 8 V yb H xb`, with `(xa, ya)` the **right edge, middle** of the first bar and `(xb, yb)` the **left edge, middle** of the second (`#64748b`, 1.5 wide), and an
  **arrowhead**, the closed path `M xb−6,yb−4 L xb,yb L xb−6,yb+4 Z`, filled and stroked `#64748b`;
- it is one item named after the relation, with the relation as target and the bounds of the two points (at least 1 by 1).

If an endpoint has no bar or more than one bar: the error `Timeline dependency endpoints must identify one unambiguous displayed record each.` and no link; the rest of the timeline is still drawn (`timeline-dependency-outside`: the relation's second end is not among the records
drawn). A reference that does not resolve is the error `Timeline dependency does not resolve.` (the file is refused at the opening, so this is a guard). Links are drawn after the caption.

## 9. What the verifier checks

The verifier (the timeline rules of `projection-rules.ts`) reports: `DDN-TIMELINE-DATE` (a start that is not an ISO date or zoned timestamp, or an end that is neither
absent nor one), `DDN-TIMELINE-ORDER` (end before start, compared with `Date.parse`), `DDN-TIMELINE-HOLIDAYS`, `DDN-TIMELINE-RANGE` (a business span over 366,000 days),
`DDN-TIMELINE-DEPENDENCY` (a reference that is not a relation, or an endpoint that is not one of the records), `DDN-TIMELINE-CALENDAR` (an unknown calendar) and, as a **warning only**,
`DDN-TIMEZONE-UNKNOWN` (a zone the host does not know). The drawing refuses all of these, including the unknown zone. The grid settings of the label column are checked as in `rendering-grid.md`, section 9: `DDN-GRID-SIZE`, `DDN-GRID-COLUMN` (only index 0, no field), `DDN-GRID-ROW`, `DDN-GRID-CELL` and, for a span above 1, `DDN-GRID-MERGE` (`The rows of a timeline cannot be merged.`); a cell row beyond the rows is found only by the drawing (the verifier does not count the rows after `filter`).

**Examples in the gallery** (`examples/basics`): `132-timeline-releases` (bars, a milestone and `depends` links that point forward), `133-timeline-zones` (dates and timestamps in `America/New_York` across the change to summer time),
`134-timeline-business` (the business calendar with two holidays) and `135-timeline-fiscal` (a fiscal year starting in July). Each verifies without a problem. The test `timeline-diagnostics.test.mjs` runs the verifier and the
drawing on the same source for each rule above.

## 10. Worked examples

All come from the conformance cases `timeline-*`, tested by `rendering-timelines.test.mjs`. The content area is (32, 58), 896 wide; the cases have no `style`.

1. **Three intervals** (`timeline-basic`; Design 01-05 to 01-16, Build 01-12 to 02-13, Test 02-02 to 02-27): the widest label, `Design`, is 39.346 wide, which with the padding (63.346) is under the minimum, so `labelWidth = 120`, `left = 152`, `width = 896 − 120 − 16 = 760`,
   the axis line is at `y = 94`, the rows 40 high at 94, 134, 174 (their bars at y = 103, 143, 183, 22 high), the span 53 days. Design is the rectangle (152, 103, 157.736, 22) (11 days: `11 / 53 × 760`), Build starts at
   `152 + 7 / 53 × 760 = 252.377` and Test at `553.509`; the label `Design` is at x = 44, baseline `94 + 11 + 9 + 4.2 = 118.2`. The ticks (`n = 6`, `step = ⌈53 / 6⌉ = 9`) are at 152, 281.057, 410.113, … ; the caption is at y = 224, 36 high, its text at 242.
2. **Milestones** (`timeline-milestone`): Kick-off (04-01) is the diamond at x = 152 (points (152,103), (159,114), (152,125), (145,114)); Launch has no end and is the diamond at x = 912.
3. **Within one day** (`timeline-hours`): the axis reads 09:00 to 16:00 in six equal parts of 70 minutes (n = 6, the axis being 760 wide); Stand-up (09:00–09:30) is `30 / 420 × 760 = 54.286` wide.
4. **A zone** (`timeline-newyork`): the same instants as 13:00Z are written 09:00, and the caption names the zone. **A date across summer time** (`timeline-zone-dates`): the ticks 03-07, 03-08, 03-09, 03-10 are at 152, 408.901, 655.099 and 912 (the day of the change is the shortest).
5. **Fiscal** (`timeline-fiscal`, `fiscal_year_start` 7): every tick text ends ` · FY2026 Q3`; `n = ⌊816.654 / 200⌋ = 4`, `step = 14`: ticks at 01-05, 01-19, 02-02, 02-16 and 02-27 (the text of 02-16 is left out, it would touch the last); the axis line is at 110.
6. **Business** (`timeline-business`; Review 01-05–01-09, Wait 01-09–01-19, Ship 01-19–01-23): 14 working days across 815.441, so 58.246 per day: Review 96.559 to 329.542, Wait 329.542 to 679.017, Ship 679.017 to 912. With the
   holidays 01-12 and 01-13 (`timeline-business-holiday`) there are 12 working days.
7. **Dependencies** (`timeline-dependency`): Design to Build is `M264.84,114 h8 V154 H203.206`, and its arrowhead `M197.206,150 L203.206,154 L197.206,158 Z`; the link runs **back** over the bars because Build starts before Design ends.
8. **Errors** (`timeline-order-error`, `-date-error`, `-calendar-error`, `-zone-error`): the message alone, as in the other chapters.

## Open points for the owner's review

1. **The axis ticks are equal parts of the time**, not tidy (every Monday, the 1st of each month, whole hours): `09:25`, `2024-07-28`, `2025-02-22`. The chart date axis was decided the same way (`rendering-chart-line.md`); keep it here too, or choose tidy ticks?
2. **A dependency link runs backward through the bars** when the second bar starts before the first ends (as in the example), and the arrowhead points right even when the line arrives from the right. Route it around, or keep it?
3. **Positions follow elapsed time**, so the day of a change to summer time is a tick narrower (23 hours). Keep, or draw the wall clock (all days equal)?
4. **In the business calendar, ticks on non-working days coincide**, so grid lines are doubled at one position and the text of one of them is dropped. Draw ticks only on working days?
5. **The fiscal year is named for the year it ends in** (July start: January 2026 is FY2026), and the label is added to every date. Confirm, and should the label appear on the ticks only?
6. **Rows are in the order of the records**, not sorted by start; there is no grouping into lanes, no "today" line and no progress shown. Confirm.
7. **An unknown time zone is a warning in the verifier but an error in the drawing**, and the drawing's reason is the host's text. Make the verifier an error and fix the text?
8. **A bar of less than 4 wide is drawn 4 wide**, so a very short interval and a milestone differ (rectangle against diamond). Intended?
9. **The label column measures at regular weight 12** and draws the same: nothing to fix, but the column is capped at 320 (a longer label wraps). Intended.
10. **The label column is now a grid with auto sizing** (owner, 2026-12-11): the fixed 180 to 300 width and the 42 high rows are gone, so every timeline picture changed (rows 40 high, the label column as wide as its text). Settings: `rendering-grid.md`, section 13.
