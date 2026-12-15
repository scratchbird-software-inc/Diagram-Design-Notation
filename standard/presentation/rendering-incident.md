# Rendering: Incident timeline

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`incidentTimeline` in `graph-profiles.ts`, with `incident.ts` for the order, the checks and the figures) and the
conformance cases whose names begin `incident-` (cases 677 to 692). It applies to the profile `incident.timeline@1`, whose
rules are in `standard/codex/INCIDENT-RULES.md`. An incident timeline is a header, a summary strip and then one row for each
entry, one under another in time order, with a rail down the page. There is no search, and every size is a fixed number or the
label estimate of `rendering-labels.md`, section 2. Nothing in it is guessed: every row is an entry the author wrote, and the
only figures are the counts of section 3.

## 1. The input

In a view of `incident.timeline@1`:

- The view options `projection.options.severity`, `status`, `impact` and `lead` (text) fill the header (section 4). Leading and
  trailing spaces are dropped; an option that is empty is not set.
- An element with the role `object` is an **entry**. It sets `x_incident.time` (a date and time), `x_incident.kind` (`detected`,
  `update`, `hypothesis`, `action`, `mitigated` or `resolved`) and may set `x_incident.who`, `x_incident.state` and
  `x_incident.runbook` (text). Its title is the text of the entry.
- An element with the role `note` is a **note** (section 8). Relations are not drawn.
- The picture needs at least one element (an entry or a note) in the view; a view with none draws nothing.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The view's title
band keeps the content at least 64 below the top of the view, so the picture starts at `top = frame.y + 64`, and `left = frame.x
+ 20`. Every other number below is added to those.

## 2. Counting text

Text is counted with the label estimate of `rendering-labels.md`, section 2: for a string at size s, `estimate(text, s)` is the sum
of a factor per character (0.65 for most, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`,
1.0 outside Latin) times s, plus 8. **Wrapping** at a limit, for text at size s: split the text at white space into words; a line
takes the next word while `estimate(line + " " + word, s)` is not more than the limit; otherwise the word starts the next line (a
word that is too wide stays alone on its line). No words give one empty line.

## 3. Order and figures

**Reading a time.** A time is `YYYY-MM-DD`, then `T` or one space, then `HH:MM`, optionally `:SS` and a fraction of a second, and
optionally `Z` or an offset `+HH:MM` or `-HH:MM`. The date must be a real calendar day, the hour 00 to 23, the minutes and the
seconds 00 to 59, and the offset hours 00 to 23. Anything else cannot be read (`DDN-INCIDENT-TIME`). A time with an offset names
the instant that offset gives; a time with none is read as if it were UTC. Only the order and the minute counts use this; the
text is always drawn as written. The machine's own time zone is never used.

**The order.** Entries whose time can be read come first, by the instant they name, and entries at the same instant stay in the
order written. Entries whose time cannot be read follow, in the order written.

**The summary.** Take the first entry of the kind `detected`, the first `mitigated` and the first `resolved` in that order (only
entries with a readable time count). The span to mitigated is the whole minutes from the detected instant to the mitigated one,
**rounded down** (so 30.5 minutes is 30); likewise to resolved. A span is `n/a` when either entry is missing, or when the entry is
earlier than the detected one. The other figures: the **number of entries** (all of them, including those with an unreadable
time), the **open actions** (entries of kind `action` with state `open`) and the **open hypotheses** (kind `hypothesis`, state
`open`). An entry whose state is missing, or not one its kind has, counts as neither open nor closed.

## 4. The header

When at least one of `severity`, `status`, `lead` and `impact` is set, the header is one item, at `(left, top)`, as wide as the
columns of section 5 (`totalW`) and `height` high. Let `y = top`.

1. A row of **pills**, in the order severity, status, then the lead as plain text. A pill for the word `W` (`Severity: ` and the
   text, or `Status: ` and the text) is `pw = estimate(W, 12) + 8` wide and 22 high: a rounded rectangle `(x, y, pw, 22)` with corner
   radius 11, outline width 1, and the word at `(x + pw / 2, y + 15)`, size 12, weight 600, anchored at its middle; the next `x`
   is `x + pw + 8`. The first `x` is `left`. The severity pill is filled `#f1f5f9` and outlined `#475569`; the status pill is filled
   and outlined by the status word, `open` `#fef2f2` and `#b91c1c`, `mitigated` `#fef3c7` and `#b45309`, `resolved` `#dcfce7` and
   `#15803d`, any other word like the severity. The lead is the text `Lead: ` and the name at `(x + 4, y + 15)`, size 12. The row
   makes `height = 30` when any of the three is set.
2. The **impact**, when set: the text `Impact: ` and the impact, wrapped (section 2) at `totalW` at size 12; line i at
   `(left, top + height + 14 + 16 i)`, size 12. It adds `16 n + 4` to `height`, for n lines.

The next part starts at `y = top + height + 12`. With no header option, `y = top`.

## 5. The columns

Let `timeW` be the greatest of 116 and `estimate(text, 12)` for the time text of every entry (the word `no time` for an entry that
has none). Then

- `timeX = left`, and the time is written at `(left, rowY + 20)`, size 12;
- `railX = left + timeW + 14`;
- `badgeX = railX + 16`, and a badge is 88 wide;
- `titleX = badgeX + 88 + 12`, and a title wraps at 300;
- `right = titleX + 300`, and `totalW = right - left`.

## 6. The summary strip

One item at `(left, y)`, `totalW` wide: a rectangle filled `#f1f5f9` and outlined `#cbd5e1`, width 1. Its text is the five parts

`N entries` (`1 entry`), `detected to mitigated: M min` (or `n/a`), `detected to resolved: R min` (or `n/a`), `A open actions`
(`1 open action`), `H open hypotheses` (`1 open hypothesis`),

joined by ` · ` (a space, U+00B7 and a space), in lines: a part joins the line before it when `estimate(joined, 12)` is not more
than `totalW - 20`, otherwise it starts a new line. With n lines the strip is `12 + 16 n` high, and line i is written at
`(left + 10, y + 20 + 16 i)`, size 12. The rows start at `y + 12 + 16 n + 16`.

## 7. The rows

Rows are stacked one under another from the first row's `y`, with no gap. For the entry written as `e`:

- `T` is the number of lines of the title wrapped at 300, size 13; `R` the lines of `runbook: ` and the runbook text wrapped at 300,
  size 10 (none without a runbook); the **detail line** is present when the entry has a valid state or a `who`.
- `height = max(34, 8 + 17 T + 18 (detail line) + 13 R + 8)`.

Drawing, for a row at `y`:

1. The time text at `(left, y + 20)`, size 12.
2. The **dot** on the rail: an ellipse `(railX - 4, y + 12, 8, 8)` filled and outlined `#475569`, width 1; for an entry whose time
   cannot be read, no fill and a `#b91c1c` outline of width 1.5.
3. The **badge**: a rounded rectangle `(badgeX, y + 7, 88, 18)`, radius 9, outline width 1, with the kind word at `(badgeX + 44,
   y + 20)`, size 11, weight 600, middle. Fill and outline by kind: `detected` `#fef2f2` and `#b91c1c`, `update` `#f1f5f9` and
   `#475569`, `hypothesis` `#f5f3ff` and `#6d28d9`, `action` `#eff6ff` and `#1d4ed8`, `mitigated` `#fef3c7` and `#b45309`,
   `resolved` `#dcfce7` and `#15803d`. An entry with no kind has the word `no kind`, and one with a kind that is not one of the
   six has the word `unknown`; both have no fill and a dashed outline (`stroke-dasharray` `3 2`, colour `#94a3b8`).
4. The **title** lines, line i at `(titleX, y + 21 + 17 i)`, size 13, weight 600. For a **rejected** hypothesis each line also has
   a strike: a line from `(titleX, b - 4.5)` to `(titleX + estimate(line, 13) - 8, b - 4.5)`, where b is the baseline of the line,
   colour `#b91c1c`, width 1.5.
5. The **detail line** at the baseline `d = y + 8 + 17 T + 13`. With a state, a **marker**, a ring of 12 by 12 at `(titleX, d - 10)`
   (centre `(titleX + 6, d - 4)`), and the state word at `(titleX + 18, d)`, size 11, weight 600. `open`: no fill, outline `#475569`
   width 1.5. `done` and `confirmed`: filled and outlined `#15803d`, width 1.5. `rejected`: no fill, outline `#b91c1c` width 1.5, and two
   diagonal lines across the ring from `(cx - 3.5, cy - 3.5)` to `(cx + 3.5, cy + 3.5)` and from `(cx - 3.5, cy + 3.5)` to
   `(cx + 3.5, cy - 3.5)`, colour `#b91c1c`, width 1.5. Then `who`, size 11, muted (opacity 0.7), at `x = titleX` when there is no
   state and at `x = titleX + 18 + estimate(state, 11) + 12` when there is.
6. The **runbook** lines, line j at `(titleX, y + 8 + 17 T + 18 (detail line) + 11 + 13 j)`, size 10, muted (opacity 0.7).
7. A rule under the row from `(left, y + height)` to `(right, y + height)`, colour `#e2e8f0`, width 1.

The item of the row is `(left, y, totalW, height)`. When there are two or more rows, one more item draws the **rail** from
`(railX, a)` to `(railX, b)`, colour `#cbd5e1`, width 2, with `a` = the first row's `y + 16` and `b` = the last row's `y + 16`; its bounds are
`(railX - 1, a, 2, b - a)`. It is listed before the rows, so the dots lie over it. With no entry at all, a line of size 14, `No entries yet: add
elements with a time and a kind (x_incident.time, x_incident.kind).`, stands at `(left, y + 16)` where the rows would start.

## 8. Notes

A note is a box of 220 by its own height (80 when it has none) at `x = right + 24`, the first at `y = top` and each next one 20 under
the one before; its drawing is that of any note.

## 9. Colour and the scene

All text takes the view's text colour; the colours above are fills and strokes of shapes, so that colour is never the only sign:
the badge and the marker always say the word. Every fill is a pale colour with a luminance between 0.85 and 0.97, so that under a
dark theme it becomes the theme's background and the text stays readable. Under a dark theme the fills and strokes follow the theme (`vision-aids.md`, "Dark
themes on drawn surfaces") while nothing moves (case 692). The scene lists, in order: the header, the summary strip, the rail, the
rows in the order drawn, the notes.

## 10. Worked examples, recomputed by a test

All come from the conformance cases `incident-*`, tested by `rendering-incident.test.mjs`, which recomputes the numbers below from
this chapter and the scene, not from the code.

1. **A small complete incident** (`incident-complete`): header Severity sev2, Status resolved, Lead Maria Santos, an impact line;
   five entries from 14:05 to 16:15. The longest time text is `2026-03-03T14:05:00Z`: twenty characters, of which 14 digits, 2 hyphens,
   `T` and `Z` have the factor 0.65 and 2 colons 0.4, so `estimate = (18 × 0.65 + 2 × 0.4) × 12 + 8 = 158`. Hence `timeW = 158`, `railX =
   20 + 158 + 14 = 192`, `badgeX = 208`, `titleX = 308`, `right = 608`, `totalW = 588`. The header: the pill `Severity: sev2` is
   `estimate = 108.2`, so 116.2 wide, from x = 20 to 136.2; the next pill starts at 144.2; the lead at `x = 288`; the header is
   `30 + 16 + 4 = 50` high. The summary starts at `y = 64 + 50 + 12 = 126`; its text needs two lines (the fourth part would
   make the first line wider than 568), so it is `12 + 32 = 44` high; the rows start at `y = 126 + 44 + 16 = 186`. The rows are
   51, 68, 81, 34 and 51 high (the third has a two-line title, a detail line and a runbook line: `8 + 34 + 18 + 13 + 8 = 81`; the
   fourth has neither detail nor runbook: `max(34, 8 + 17 + 8) = 34`), so the rail runs from `186 + 16 = 202` to `420 + 16 = 436`. The spans
   are 47 and 130 minutes (14:05 to 14:52 and to 16:15).
2. **An open incident** (`incident-open`): no mitigated and no resolved entry, so both spans are `n/a`; one open action.
3. **Each kind** (`incident-kinds`) and **each state** (`incident-states`): six badges in the colours of section 7; the markers
   open (empty ring), confirmed and done (filled), rejected (crossed). The summary of the states case counts 1 open action and 1
   open hypothesis.
4. **A rejected hypothesis** (`incident-rejected`): the title (two lines) is struck through, each line by its own estimate.
5. **The same time** (`incident-same-time`): the entries written second and fourth, both at 10:10, keep that order; the one written
   third, at 10:30, moves below them.
6. **A runbook** (`incident-runbook`): the line `runbook: ...` at size 10, wrapped at 300.
7. **Out of order** (`incident-out-of-order`): a `mitigated` entry at 09:00 and a `detected` at 10:00; the mitigated one is drawn
   first, by its time, the summary says `detected to mitigated: n/a`, and the verifier warns.
8. **A time that cannot be read** (`incident-error-time`): `2026-02-30T10:10` is drawn last, as written, with an empty red dot.
9. **Long titles** (`incident-long-titles`): titles and the impact line wrap at spaces; the row height grows by 17 for each extra
   line.
10. **No kind** (`incident-no-kind`): the dashed grey badges `no kind` and `unknown`.
11. **Offsets** (`incident-offsets`): `2026-03-03T15:05+01:00`, `2026-03-03T09:30-05:00` and `2026-03-03T14:35:30Z` are 14:05:00,
    14:30:00 and 14:35:30 UTC, drawn in that order and as written; the span to mitigated is 30 minutes and 30 seconds, shown as 30.
12. **No header** (`incident-no-header`): the summary strip starts at `top`.
13. **No entries** (`incident-empty`): only a note; the summary shows `0 entries` and the line of section 7 stands where the rows
    would.
14. **A note** (`incident-note`): at `x = right + 24`.
15. **Night** (`incident-dark`): the bounds of the picture are those of `incident-complete`; fills and text follow the theme.

## Open points for the owner

1. **The strike through a rejected title** is as wide as the label estimate says, which is a little wider than most fonts draw
   the text. Say if it should end at the measured width instead.
2. **Several `detected`, `mitigated` or `resolved` entries.** The first of each by time is used, and the others are just rows.
3. **A time with no offset is read as UTC** for the order and the counts, so a time with an offset and one without are only
   comparable if the author means the same zone. Say if a view option should set the zone of such times.
4. **Not in this version:** causes and blame (C110), problem records (C111), service requests (C112), monitoring feeds (C113),
   paging, remediation, followed links, time-zone conversion and service-level judgement.
