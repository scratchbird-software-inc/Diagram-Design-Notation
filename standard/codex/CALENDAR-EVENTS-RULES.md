# Calendar of events (`calendar.events@1`)

Catalogue entry C141, "Timelines and calendar views" (it already existed with `timeline.basic@1`, `timeline.gantt@1` and `chart.calendar@1`; this profile is added to its list, no new entry). Kind `process`, decision GO, bounded proposal; the view contract is VW09, the one the entry lists. The entry's own words: "Timeline/calendar views of events and intervals ... or automatic schedule optimisation" are excluded, and so are a complete calendar or groupware system.
The request behind it (ScratchRobin planning findings, 2.1): "a calendar that names things: a day or a range, a title, a kind, a status, and a link to the element it comes from. Today only the numeric calendar heatmap (`chart.calendar@1`) exists."

`calendar.events@1` draws **one month** as a grid of weeks. Each **entry** is a chip (one day) or a bar (several days, split at the end of each week row), coloured by its **kind**, with a **mark** for its **status**, a **legend**, and a **list of every entry in full**. The id and the link of an entry are **data** kept for the program that reads the file: the link is written in the list, the id is never drawn, and DDN resolves neither. Levelling, suggestions, scheduling and execution are not in DDN and are not added here.

Where the catalogue entry or the request leaves a choice, the **narrower reading** is taken and written here; each such choice that the owner may want otherwise is marked **Open: owner decision** in the last section.

## The elements

| Item | Drawn as |
|---|---|
| The view | The month title, the weekday names, the grid, the legend, the note of the entries in other months, the lists |
| `object` with `metadata.x_calevent` | An **entry**: a chip when it lasts one day, a bar when it lasts more |
| `note` | A note of the drawing. It stands to the right |

No role was added and there is no relation: a link of an entry is text, not a connect. **The metadata key is `x_calevent`, not `x_event`**: `x_event` already belongs to the process-diagram events (`flow.start`, `flow.end`, `flow.intermediate`; the check `DDN-METADATA-OWNER` rejects it on an `object`). See the open points.

An **entry** (`metadata.x_calevent` on an `object`):

| Part | Meaning |
|---|---|
| `id` | text, **data only**: kept as written, compared only to warn of a repeat, never drawn |
| `title` | text: what the entry is called. The title of the element is used when this is not written |
| `start` | a date written year-month-day (`2026-03-05`) that is a real calendar day: the first day |
| `end` | optional, a date of the same form: the **first day after** the entry (exclusive, as in the timeline). When it is not written the entry lasts the one day of `start` |
| `kind` | text: compared ignoring capital letters and extra spaces; it decides the colour |
| `status` | text: `planned`, `active`, `done` and `cancelled` (any capital letters) have a mark; any other word is allowed and has a neutral mark; no status has no mark |
| `link` | text, **data only**: the key of the element the entry comes from. Written in the list of entries (`from KEY`), never resolved |

**The view options:**

| Option | Meaning |
|---|---|
| `month` | text year-month with a month from 01 to 12 (`2026-03`). When it is not written, the month of the earliest entry that can be drawn |
| `week_start` | one of the seven days in lower case; `monday` by default (as on the gantt chart) |
| `language` | an interface language: it writes the month name (the table of the gantt chart's month band); `en` by default. The weekday names are English for every language (open point) |
| `today` | a date year-month-day: in the month it is ringed. **No clock is ever read**: without the option nothing is ringed |

**Limits:** at most **120 entries** are counted, in the order written; the others are an error, are written under "Not drawn" and are not drawn.

## What is derived

Only these; all of it is whole-day arithmetic on the dates written (days counted from 1970-01-01, no time zone, no time of day, no locale).

| Value | Rule |
|---|---|
| The grid | The weeks of the month: the first column is the `week_start` day; the first day of the month stands in the column of its weekday; the number of week rows is `ceil((offset + days) / 7)` where offset is the number of columns before the first day. The days of other months in the first and last row are muted and carry no entries |
| The last day of an entry | `end` minus one day, or `start` |
| The pieces of an entry | The part of the entry inside the month and inside each week row; a piece of one cell is a chip, longer a bar. A piece **continues** to the left when the entry has days before it, to the right when it has days after it (the entry may continue in the next week row or in another month) |
| The lane of a piece | Pieces of a row are sorted by first column, then **longer first**, then the order written; each takes the lowest lane that no earlier piece of the row occupies in any of its columns |
| Four lines | A day cell has four lines (lanes 0 to 3). When a week row needs **more than four lanes**, lanes 0 to 2 are drawn and lane 3 of a cell says `+k more`, k being the number of pieces of lanes 3 and beyond that cover the cell (nothing when k is 0) |
| The kind colours | Taken in order of first appearance among the entries drawn, from the seven colours of `rendering-chart-common.md` section 5, and repeated after seven. An entry with no kind has the neutral colour and the legend says `no kind` |
| The entries outside | The entries that are well-formed and have no day in the month: counted, not drawn, written as `n entries outside <month>` (`1 entry outside ...`) |
| The month name | The label of the gantt chart's month band for the language (`Mar 2026`, `Mär 2026`, `2026年3月`) |

## The diagnostics

Prefix `DDN-CALENDAR-`. **A missing value is a warning while drafting and an error in a review** (the mechanism `incomplete`); **only a wrong value is an error everywhere**; a missing title and the repeated id are warnings.

| Code | Error (wrong value) | Warning (always) | Missing value (a warning while drafting, an error in a review) |
|---|---|---|---|
| `DDN-CALENDAR-MONTH` | a `month` that is not year-month with a month from 01 to 12 (the month of the earliest entry is used) | | |
| `DDN-CALENDAR-DATE` | a `start` or an `end` that is not a real date year-month-day (the entry is not drawn) | | an entry with no `start` (not drawn) |
| `DDN-CALENDAR-ORDER` | an `end` that is not after the `start` (the entry is not drawn) | | |
| `DDN-CALENDAR-NAME` | | an entry with no title (drawn as `Entry n`) | |
| `DDN-CALENDAR-OPTION` | a `today` that is not a date; a `week_start` that is not one of the seven days; a `language` that is not an interface language (the default is used; the last two are also rejected by the schema of the view) | | |
| `DDN-CALENDAR-DUPLICATE` | | two entries with one `id` (both are drawn) | |
| `DDN-CALENDAR-LIMIT` | more than 120 entries (the others are not drawn) | | |
| `DDN-CALENDAR-EMPTY` | | no entry written | |

**An unknown option** (any option other than `month`, `week_start`, `language` and `today`, including the options of other profiles such as `critical_path` or `scale`) is an error of the core verifier, `property.unknown` ("Unknown record property: name"), not a `DDN-CALENDAR-` code; the profile allows no other option.

There is **no diagnostic** about the kind, the status or the link of an entry, about a day that is full, about an entry in another month, or about a `today` outside the month.

## Not in version 1

Not drawn or computed and not planned for this profile: times of day, time zones, all-day versus timed entries, recurrence, reminders, invitations, free or busy, levelling or suggesting a date, a year view or a week view or a day view, dragging an entry to another day, reading or writing calendar file formats, resolving a link, filtering by kind or status.

## Open: owner decision

1. **The metadata key.** The request names `x_event`; it is taken by the process-diagram events, so this profile uses `x_calevent`. Rename if the owner prefers another word.
2. **Weekday names** are English (`Mon` to `Sun`) for every language: no table of weekday names exists (the heatmap of `chart.calendar@1` writes the same English names as fixed labels); the month name follows the language.
3. **An `end` equal to the `start`** is an error (the end is exclusive, so the entry would be empty), not a one-day entry.
4. **Title.** `x_calevent.title` wins over the title of the element; the title of the element is used only when the first is missing. A differing element title is not drawn.
5. **Status words** other than the four are allowed with a neutral mark; the legend writes the word as first written. A missing status has no mark and no legend line.
6. **Four lines to a cell** and a day cell 120 by 86 are fixed numbers of this version, not options.
7. **A title too long for its chip** is cut with three dots; the list of entries writes it in full. The alternative, a taller chip with wrapped text, would change the number of lines of a cell.
8. **One month per view.** A year or a span of months is several views.
9. **The id** is never drawn. A program that needs it reads the file.
