# Rendering: Flow metrics

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`flowMetrics` in `graph-profiles.ts`, with `flow-metrics.ts` for the figures) and the conformance cases whose names begin
`flow-` (cases 639 to 649). It applies to the profile `flow.metrics@1`, whose rules are in `standard/codex/FLOW-METRICS-RULES.md`.
A flow picture is four tiles of figures above a list of bars on a day axis; there is no search, and every size is a fixed number or
the label estimate of `rendering-labels.md`, section 2. Nothing in it is guessed: every figure comes from dates the author wrote.

## 1. The input

In a view of `flow.metrics@1`:

- The view option `projection.options.cutoff` is the **observation cutoff**, a date `YYYY-MM-DD`. The option
  `projection.options.window_start` is the optional first day of the **throughput window**.
- An element with the role `object` is a **work item**. It may set `x_flow.arrived`, `x_flow.started`, `x_flow.finished` (dates)
  and `x_flow.class` (text). The items are in the order of the view.
- An element with the role `note` is a **note** (section 7). Relations are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The view's title band
keeps the content at least 64 below the top of the view, so the picture starts at `top = frame.y + 64`, and `left = frame.x + 20`.
Every other number below is added to those.

## 2. Counting text

Text is never measured with the font. A string at size s is `estimate = (sum of a factor per character) × s + 8`, the label
estimate of `rendering-labels.md`, section 2 (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for
`M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). **Wrapping** breaks a text into lines at white space: words are
added to the line while the estimate of the line, with a single space before each added word, is no more than the limit; a word that
would make it longer starts a new line. A word is never split, so a word wider than the limit stands alone on its line. A text with
no words is one empty line, which draws nothing.

## 3. Days and the figures

A **date** is `YYYY-MM-DD` and must be a real calendar day (30 February is not). It is counted as a whole number of days (the
number of days since 1970-01-01 in UTC), so a difference of two dates is a whole number of days and **the same day is 0**. There is no
weekend or holiday calendar: every day counts.

**Which items count.** An item with a `finished` list of two dates, an unreal date, a `finished` and no `started`, or a finish
before the start is *in error* (section 5): it is listed, with no bar, and counted nowhere. Of the others, an item with any date after the
cutoff is *ignored*: not drawn, not counted. The rest have a **status**: *done* (has `finished`), *in progress* (has `started`, no
`finished`), *waiting* (has `arrived` only), or *no dates*.

**The window.** It starts on `window_start` when given and not after the cutoff. Otherwise it starts on the earliest `arrived`
date among the counted items; with no arrival, on the earliest date of any kind among them; with no dates at all, on the cutoff. Its
**length** is cutoff − start, in days. It includes both its first day and the cutoff.

The four figures, as of the cutoff:

| Figure | Value |
|---|---|
| WIP | the number of in-progress items |
| Throughput | the number of done items with `finished` ≥ the window start |
| Average cycle time | over those items, the sum S of (finished − started) and their number n; `n/a` when n = 0, otherwise `⌊(20 S + n) / (2 n)⌋ / 10`, written with one decimal (halves round up: 29 over 5 is 5.8, 11 over 2 is 5.5) |
| Oldest age | the greatest cutoff − started among in-progress items (the first written when equal), with that item's title; `n/a` with none |

## 4. The tiles

Four tiles side by side: tile k (from 0) is at `x = left + 216 k`, `y = top`, 200 wide, and the same height for all. The constants are:
tile width **200**, gap **16**, text width **172** (the tile less 14 on each side). The four are, in this order:

| k | Heading (size 13, weight 600) | Value (size 30, weight 700) | Unit (size 12) | Meaning (size 11) |
|---|---|---|---|---|
| 0 | `WIP` | the WIP | `item` or `items` (`item` for exactly 1) | `Started and not yet finished at the cutoff` |
| 1 | `Throughput` | the throughput | `items in N days` (`item`, `day` for exactly 1; N the window length) | `Finished inside the window` |
| 2 | `Average cycle time` | the average, or `n/a` | `days`, or `no item finished in the window` when n = 0 | `Finished minus started, averaged` |
| 3 | `Oldest age` | the age, or `n/a` | `D days: title` (`day` for exactly 1), or `nothing in progress` | `Cutoff minus started, oldest item in progress` |

The unit and the meaning are wrapped to the limit 172 at their sizes: U is the greatest number of unit lines of the four tiles
(at least 1) and M the greatest number of meaning lines (at least 1). **The height of every tile** is
`82 + 15 (U − 1) + 20 + 14 (M − 1) + 14`: 130 for one line of each, 145 for two of each.

A tile is drawn as a rectangle `(x, top, 200, height)` filled `#f1f5f9`, outlined `#cbd5e1`, width 1, then: the heading at
`(x + 14, top + 24)`; the value at `(x + 14, top + 62)`; unit line j at `(x + 14, top + 82 + 15 j)`; meaning line j at
`(x + 14, top + 82 + 15 (U − 1) + 20 + 14 j)`. The meaning text is slate `#64748b`; the rest take the view's text colour. The four are
one item of the scene, targeting the view, with the bounds `(left, top, 848, height)`.

## 5. The bar list

Let `bottom = top + tile height`, `axisTop = bottom + 36` and `rowsTop = axisTop + 14`.

**The rows.** One row for each item that is not ignored, in the order of the view. The title (with ` (no dates)` added for an item
with no dates and ` (check its dates)` for an item in error) is wrapped at size 12 to the limit 192 (the label column of 200 less 8),
into L lines; the row is `12 + 16 L` high (28 for one line). The first row is at `y = rowsTop`, each next one `height + 4` below the
one before. Row `rowsBottom` is the bottom of the last row (`rowsTop` with no rows). A row is an item of the scene targeting its
element, with the bounds `(left, y, 848, height)`; its title lines are at `(left, y + 18 + 16 k)`, size 12.

**The day axis.** `axisStart` is the smallest of: the cutoff, the window start, and every date of every item that has a bar (a done,
in-progress or waiting item). `span = max(1, cutoff − axisStart)`. A day d is at
`X(d) = left + 216 + (d − axisStart) × 616 / span`: the plot is 616 wide, starting 216 from `left`; the cutoff is at `left + 832`. The
**tick step** is the first of 1, 2, 5, 7, 14, 30, 60, 90, 180, 365, 730, 1825, 3650 for which `step × 616 / span ≥ 72` (the last when
none). There is a tick at `axisStart + k × step` for every k with a day not after the cutoff.

**The bars.** Each is 14 high, at `barY = row y + (row height − 14) / 2`, in the colour of its class (below):

- **done:** a rectangle from `X(started)` to `X(finished)`, at least 2 wide (the same day is 2 wide), no outline;
- **in progress:** an arrow from `x0 = X(started)` to `x1 = max(X(cutoff), x0 + 8)`: the path through `(x0, barY)`, `(x1 − 8, barY)`,
  `(x1, barY + 7)`, `(x1 − 8, barY + 14)`, `(x0, barY + 14)`, filled, no outline;
- **waiting:** a **stub**, a rectangle `(X(arrived), barY, 6, 14)` with no fill and an outline of the class colour, width 1.5;
- an item with no dates or in error has no bar.

**Colour by class.** Classes are taken in the order in which they first appear among the items that are not ignored, and given in
turn `#2563eb`, `#d97706`, `#059669`, `#7c3aed`, `#db2777`, `#0891b2`, starting again after six. An item with no class is `#64748b`.

**The axis block** is one item of the scene targeting the view, with the bounds `(left, axisTop − 12, 848, rowsBottom + 46 − (axisTop − 12))`.
It is listed before the rows, so that the bars are above the grid. It holds, in this order: for each tick, a vertical line from
`(X, axisTop + 4)` to `(X, rowsBottom)`, colour `#cbd5e1`, width 1, and the date at `(X, axisTop)`, size 10, slate, anchored at its
middle; the **cutoff line**, a vertical line at `X(cutoff)` over the same height, colour `#7b8aa0` (a mid-tone, so that it shows on a light and on a dark surface), width 1.5, dashed `4 3`; the caption
`Cutoff YYYY-MM-DD` at `(left + 832, rowsBottom + 18)`, size 11, anchored at its end; and the **key**, for each class in order, a
square `(x, rowsBottom + 30, 10, 10)` filled with its colour and the class name at `(x + 16, rowsBottom + 40)`, size 11, the first
`x = left` and each next `16 +` the estimate of the name at size 11 `+ 20` further right.

## 6. When there is no cutoff

The tiles and the axis are not drawn. In place of the tiles one item targeting the view, with the bounds `(left, top, 848, 24)`, holds
the line `Add a cutoff date (projection.options.cutoff, YYYY-MM-DD) to see the figures.` at `(left, top + 16)`, size 14. The rows are
laid out as above from `bottom = top + 24`, but have no bars.

## 7. Notes, colour and the scene

A **note** stands to the right: `x = left + 848 + 24`, the first at `y = top`, 220 wide and as high as the element's own height (80
when it has none), 20 apart, drawn as its own glyph when it has one, otherwise as a box filled `#fff7d6` outlined `#d4b84a`.

The scene lists the tiles, the axis block, the rows, then the notes. All text takes the view's text colour, except the meaning
lines and the tick dates (`#64748b`); colour that carries meaning is on shapes. Under a dark theme the pale fills and the pale lines
follow the theme (`vision-aids.md`, "Dark themes on drawn surfaces"); nothing moves (case 649).

## 8. Worked examples, recomputed by a test

All come from the conformance cases `flow-*`, tested by `rendering-flow-metrics.test.mjs`, which recomputes every number below from this
chapter, not from the code.

1. **A board** (`flow-board`, cutoff 2026-03-31; six items). *Fix the order emails* (bug) arrived 03-02, started 03-04, finished 03-09:
   cycle time 5. *Rewrite the help search* (feature) arrived 03-02, started 03-10: in progress, age 21. *Refund backlog* (bug) 03-03,
   03-05, 03-17: 12. *Welcome message* (feature) arrived 03-12, started 03-23: in progress, age 8. *Train two new agents* arrived 03-24:
   waiting. *Update the holiday hours* (chore) 03-25, 03-26, 03-26: 0. The earliest arrival is 03-02, so the window is 29 days. WIP is 2;
   throughput is 3 (items 1, 3 and 6); S = 5 + 12 + 0 = 17, n = 3, `⌊(340 + 3) / 6⌋ = 57`, so the average is **5.7**; the oldest age is **21**
   (`Rewrite the help search`). The unit of the last tile, `days: Rewrite the help search`, wraps at 172 into `days: Rewrite the help` and
   `search`, and the meaning of the first tile into two lines, so U = M = 2 and every tile is `82 + 15 + 20 + 14 + 14 = 145` high; the tiles are at
   x = 20, 236, 452 and 668, y = 64. The value of the first is at (34, 126). The span is 29 days (axisStart 03-02), a day is 616 / 29 = 21.241
   pixels, and the step is 5 (2 days would be 42.5 apart, 5 days 106.2): ticks at 03-02, 03-07, 03-12, 03-17, 03-22 and 03-27, at x = 236,
   342.207, 448.414, 554.621, 660.828 and 767.034; the cutoff is at x = 852. `axisTop = 209 + 36 = 245`, the first row is at y = 259, the rows at
   259, 291, 323, 355, 387 and 419 (each 28 + 4 below the last), `rowsBottom = 447`, so the axis block is `(20, 233, 848, 260)`, the caption at y = 465
   and the key at y = 477 (squares) and 487 (names); the classes are bug (blue), feature (amber) and chore (green), the second square
   at x = 20 + 16 + 29.45 + 20 = 85.45. The first bar starts at X(03-04) = 236 + 2 × 21.241 = 278.483, is 5 days = 106.207 wide, at y = 266.
   The arrow of the second item starts at x = 236 + 8 × 21.241 = 405.931 and ends at 852: its path is `M405.931,298L844,298L852,305L844,312L405.931,312Z`.
   The stub of the waiting item is at x = X(03-24) = 703.310, y = 394, 6 × 14. The same-day item is a rectangle 2 wide at x = 745.793.
2. **No item finished** (`flow-none-finished`): throughput 0, so the average is `n/a` and the unit reads `no item finished in the window`.
3. **The oldest item** (`flow-oldest`): three items in progress; the one that started 02-10 is 49 days old, and its long title makes
   the unit of the fourth tile wrap, so the tiles are taller than 130.
4. **Waiting items** (`flow-waiting`): three stubs, WIP 0, the average and the oldest age `n/a` (`nothing in progress`).
5. **The same day** (`flow-same-day`): an item that started and finished on 03-10 has cycle time 0 and a bar 2 wide; with an item of
   29 days the average is 29 / 2 = 14.5.
6. **A window start** (`flow-window`, `window_start` 2026-03-10): the window is 21 days; only items finished from 03-10 count (two),
   so item 1, finished on 03-09, is drawn but not counted.
7. **After the cutoff** (`flow-after-cutoff`): the item that started on 04-05 is ignored: it has no row and no count.
8. **An error** (`flow-error-no-start`): the item with a finish and no start has a row, `Finished without a start (check its dates)`, and no bar.
9. **No cutoff** (`flow-no-cutoff`): one line of text and the rows, no figures.
10. **A long span** (`flow-many-days`, 2025-01-06 to 2026-03-31, 449 days): 616 / 449 = 1.37 pixels a day, so the step is 60 (ticks 72 pixels
    apart need 53 days; the list gives 60).
11. **Night** (`flow-dark`): the bounds are those of `flow-board`; the tile fills become the theme surface and the text the theme ink.

## Open points for the owner

1. **The length of the window** is cutoff − start (29 days from 03-02 to 03-31), not that plus one, to match the way every other day count
   is made. Say if the throughput window should count both end days (30).
2. **Ignored items** are not drawn at all. They could instead be drawn greyed with a note.
3. **Average and rounding.** One decimal, half up by whole-number arithmetic, so that every program agrees.
4. **Not in this version:** forecasts, queue time, reopened items, percentile and cumulative-flow charts, weekend and holiday calendars.
