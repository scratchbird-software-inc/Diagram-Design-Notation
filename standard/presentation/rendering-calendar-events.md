# Rendering: calendar of events

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code (`calendarEvents` in `presentation/src/calendar-events.ts`, with the days, the pieces, the lanes and the checks in `profiles/src/calevents.ts`)
and the conformance cases whose names begin `calendar-`. It applies to the profile `calendar.events@1`, whose rules are in `standard/codex/CALENDAR-EVENTS-RULES.md`. A calendar of events shows **one month** as a grid of weeks in which
each **entry** is a chip (one day) or a bar (several days), coloured by its kind and marked with its status, then **a legend**, **a note** of the entries that belong to other months, and **a list of every entry in full**.
The picture reads **no clock** and **no locale**: every day is a whole-day count from the dates written. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn** except the `id` of an entry, which is data and is never drawn.

## 1. The input

In a view of `calendar.events@1` the options are `month` (year-month), `week_start` (one of the seven days in lower case, `monday` by default), `language` (names the month) and `today` (a date year-month-day). An **entry** is an `object` with `x_calevent`: `title`, `start`, `end`, `kind`, `status`, `link` and `id` (section 1 of the rules).
At most **120 entries** are counted, in the order written. Elements with the role `note` stand to the right (section 10). An entry is drawn only when its `start` is a real date, its `end` (when written) is a real date after the start, and one of its days is in the month. The others are counted as in section 9.

## 2. Counting text and dates

**Counting text** is the label estimate: each character counts 1 if it is outside the Latin range (code above U+024F), 0.9 for `M W @ # %`, 0.4 for `i l . , ' : ;` and a space, and 0.65 for any other; the width of a text is the sum times the font size, plus 8, and `whole(text, size)` is that width rounded up to a whole number.
**To wrap** a text at a limit, take its words (split at spaces) and put each on the current line unless the line, with a space and the word, would be wider than the limit; a word wider than the limit stands alone and is never split.
**A day** is counted from 1970-01-01 (day 0, a Thursday) in the proleptic Gregorian calendar; the weekday of day d, Monday 0 to Sunday 6, is `(d + 3) mod 7`. A date is **real** when it is written `YYYY-MM-DD` with four digits for the year, a month of 1 to 12 and a day that exists in that month (February has 29 days in a year divisible by 4 and not by 100, or by 400).
**The month** is the option `month` when it is a real year-month; otherwise the month of the earliest `start` among the entries that can be placed (a real start, a real end after it); with neither, there is no month (section 11).
**The first day** of the month is f, its number of days n. **The offset** is the number of columns before the first day: `(weekday(f) - w) mod 7`, where w is 0 for `monday` up to 6 for `sunday`. **The week rows** are `ceil((offset + n) / 7)`; the first day of row r is `f - offset + 7r`, and column c of row r is the day `f - offset + 7r + c`.
**The last day** of an entry is its `end` minus one day, or its `start` when it has no `end`. An entry **belongs to the month** when its last day is not before f and its start is not after the last day of the month.
**The month label** is the label of the gantt chart's month band for the language: the alphabetic languages write `Mar 2026` (the three or four letter month of the table of `rendering-grid.md` section 14.6 and the year), Chinese and Japanese `2026年3月`, Korean `2026년 3월`; an unknown language is English.

## 3. The title and the weekday names

Everything is placed from `left = 32` and `top = 64`. **The title** is the month label, at `x = left`, baseline `y + 18`, size 18, bold (24 high, `whole(label, 18)` wide) at `y = top`. The row of weekday names is at `y = top + 36`: seven cells, each a rounded rectangle 120 wide and 24 high (fill `#f1f5f9`, outline `#cbd5e1`, radius 4, 1 wide) at `x = left + 120c`,
with the name at `x + 6`, baseline `y + 16`, size 12, bold. The names are `Mon Tue Wed Thu Fri Sat Sun` starting with the `week_start` day, in English for every language. The row is one item 840 wide.

## 4. The week rows

Row r is one item 840 wide and **86 high** at `y = top + 36 + 24 + 86r`. In it seven day cells, each a rectangle 120 wide and 86 high at `x = left + 120c` (fill `#ffffff`, outline `#cbd5e1`, 1 wide); a day that is not in the month has the fill `#f1f5f9` and carries no entry.
Each cell has its **day number** (the day of the month of that day, also for the days of other months) at `x + 7`, baseline `y + 15`, size 12; the number of a day of another month has the opacity .45. **Today** (the option `today`, when it is a day of the month): an ellipse with no fill, outline `#0077b6`, 1.5 wide, at `(x + 3, y + 2)`, 22 wide and 18 high.
The line k (0 to 3) of a cell is at `y + 20 + 16k`.

## 5. The pieces and the lanes

An entry has one **piece** in each week row it touches: the days from the later of its first day, the first day of the month and the first day of the row, to the earlier of its last day, the last day of the month and the last day of the row. A piece **continues to the left** when its first day is after the first day of the entry, **to the right** when its last day is before the last day of the entry.
The pieces of a row are sorted by first column, then by length (longer first), then by the order of the entries as written. Each takes the **lowest lane** (0, 1, 2 and so on) that no earlier piece of the row occupies in any of the columns the piece covers.
When the row needs **four lanes or fewer**, every piece is drawn on its lane. When it needs more, only the pieces of lanes 0, 1 and 2 are drawn; for each column the pieces of lane 3 and beyond that cover it are counted, k, and when k is not 0 the text `+k more` stands on line 3 of that cell (section 7).

## 6. A chip and a bar

A drawn piece from column a to column b on lane L is one item: the rectangle at `x = left + 120a + 3`, `y = rowTop + 20 + 16L`, `width = 120 (b - a + 1) - 6`, `height = 14`. It is a rounded rectangle (radius 3, outline 1 wide) whose outline is the colour of its kind (the colour `#94a3b8` for a cancelled entry) and whose fill is the colour of its kind lightened toward white, each channel `c + (255 - c) x 0.8` rounded (`#e5e7eb` for a cancelled entry).
**The colour of a kind** is taken in order of first appearance among the entries that belong to the month, in the order written, from `#337DB7`, `#34976E`, `#AC6538`, `#8259B1`, `#967421`, `#347D8E`, `#AC5573` and again from the first after seven; entries with no kind share the neutral colour `#64748B` and do not use up a colour. Kinds are compared ignoring capital letters and extra spaces.
**A chevron** marks a continuation: for a piece that continues to the left a path from `(x + 4, y + 3)` to `(x + 1, y + 7)` to `(x + 4, y + 11)`, and for one that continues to the right from `(x + w - 4, y + 3)` to `(x + w - 1, y + 7)` to `(x + w - 4, y + 11)` (no fill, the outline colour of the piece, 1.5 wide); `x`, `y` and `w` are those of the rectangle.
**Under a dark theme** (`night`, `dark`, `high-contrast-dark`: a theme whose paint is dark) the fill of a chip is darkened instead, each channel `c x 0.4` rounded, the fill of a cancelled entry is `#16233a`, the ring of today is `#80b3ff` and the marks of the legend and the line through a cancelled title are `#93a8c1`; the cell and the text colours are the theme's own.
**The status mark** is 8 by 8 at `(x + 7, y + 3)`: `planned` a circle with a white fill and the outline colour (1.5 wide); `active` a circle filled with the outline colour; `done` a check (a path from `(0, 4)` to `(3, 7)` to `(8, 1)` from the mark's origin, no fill, 1.5 wide); any other word a square with a white fill and the outline `#1e293b`; **cancelled** and no status have no mark. The words are compared ignoring capital letters.
**The title** is at `x = x + 7` (`x + 19` when there is a mark), baseline `y + 11`, size 11, `#1e293b`; the space for it is `width - (text x - x) - 4`, less 6 for a piece that continues to the right. A title that does not fit (by `whole`) is cut: the longest start of its characters, without trailing spaces, that with three dots `...` fits; when not even one character fits nothing is drawn. **A cancelled entry's title has the opacity .6 and a line through it**: a path from `(text x, y + 7.5)` of the width `whole(text, 11) - 8`, outline `#475569`, 1 wide. The title of a piece is the title of its entry (`Entry n` for none), drawn on every piece of the entry.

## 7. +k more

For a cell with k hidden pieces, one item at `x = left + 120c + 3`, `y = rowTop + 20 + 48`, `whole(text, 11)` wide and 14 high, with the text `+k more` at `x + 4`, baseline `y + 11`, size 11, opacity .75.

## 8. The legend

Under the grid, after a gap of 16, when at least one entry belongs to the month: **the kinds** (one for each colour used, in order, `no kind` for the neutral colour) and then **the marks used** (`planned`, `active`, `done`, `cancelled`, or the other word as first written; once each, in order of first appearance). An item is 12 high and `16 + whole(name, 11)` wide: the marker 10 by 10 at the left of the item (a kind: a square filled and outlined with its colour; `planned` and `active` and `done` and the other word: the mark of section 6 at the size 10 in `#475569`; `cancelled`: a square with the fill `#e5e7eb`, the outline `#94a3b8` and a line across its middle, `#475569`) and the name at `x + 16`, baseline `y + 9`, size 11.
The items stand from `x = left` with 16 between them; an item that would pass `left + 840` (and is not the first of its line) starts a new line 20 lower.

## 9. The note and the lists

**The note of the other months**, when there is one: after a gap of 12, `n entries outside <month label>` (`1 entry outside ...`), size 11, baseline 11 below the top of a 14 high item, `whole` wide. n counts the entries that can be placed and do not belong to the month.
**The lists** each stand after a gap of 16 and are one item 840 wide: the heading (size 15, bold, at `x = left`, baseline 15 below the top) and then one line for each entry, wrapped at 840 - 24 = 816 at size 11 (14 per line, 2 between entries), 12 from the left; the height is `15 + 6 + (sum over the entries of 14 x lines + 2)`. A list with no line is not drawn.

| Heading | Entries, in the order written |
|---|---|
| Entries | for each entry that belongs to the month: the first day written year-month-day, ` to ` and the last day when it lasts more than one day, `: `, the title in full, `, kind ` and the kind when it has one, `, ` and the status as written when it has one, `, from ` and the link when it has one |
| Not drawn | `Title: no start written, not drawn`; `Title: the start X is not a date, not drawn`; `Title: the end X is not a date, not drawn`; `Title: the end D is not after the start D, not drawn`; `n entries past the limit of 120, not drawn` (`1 entry past ...`) |

## 10. Notes

Elements with the role `note` stand to the right of the grid at `x = left + 840 + 24 = 896`, the first at `y = top`, each 220 wide and as high as written (80 when no height is written), 20 apart.

## 11. When there is nothing to show

With **no month** (none written and no entry that can be placed) the title is the sentence `Nothing to show: no month is written and no entry has a date.` (size 14, bold, 20 high) and only the lists follow. A month with no entry is the empty grid and the legend and the Entries list are not drawn. A view with no element draws nothing.

## Open points

The open points of the rules apply: the English weekday names, the cut of a long title, the four lines to a cell and the fixed size of a cell are choices of this version.
