# Rendering: process performance

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`processPerformance` in `process-performance.ts`, with the log, the cases, the variants and the checks in `profiles/src/pperformance.ts` and `profiles/src/eventlog.ts`) and the conformance cases whose names
begin `pperf-`. It applies to the profile `process.performance@1`, whose rules are in `standard/codex/PROCESS-PERFORMANCE-RULES.md`. A process performance view shows **the times of an event log as tables**: the **variants** with their
elapsed times, the **cases**, the **activities** with the durations that were measured, and the **events** as written.
The picture records what was written and does arithmetic on the times: it **estimates nothing, infers no waiting or service time and names no bottleneck**. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `process.performance@1` (it has no options of its own):

- An element with the role `object` and `x_pperformance.kind` `event` is an **event**: `x_pperformance.case` and `x_pperformance.activity` (text, compared exactly after the surrounding white space is removed), `x_pperformance.at` (the finish time) and optionally `x_pperformance.start`.
  Its title (a label) and an optional `x_pperformance.note` are listed in the notes (section 6). Events are taken in the order written.
- A **time** is written `YYYY-MM-DD`, `YYYY-MM-DDTHH:MM` or `YYYY-MM-DDTHH:MM:SS`, optionally followed by `Z`, and is read as UTC (a date alone is midnight). A day that does not exist (the 29th of February outside a leap year), an hour past 23, a minute or second past 59, a time with an offset and any other text are **not read**.
- An event is **not read** when it has no kind, another kind, no case, no activity, no finish time, a finish time or start time that is not read, or a start after its finish, and when it comes **after a limit**: the shared log reads at most 500 events, 60 cases and 30 activities, in the order written, and an event that would be the 501st read event, would start a 61st case or would add a 31st activity is not read. Each is written under the picture (section 6). Everything else is read.
- An element with the role `note` is a **note of the drawing** (section 7). An object inside another object is read as written.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The values

For each case, the events in order of **finish time** and, for equal times, in the order written (two such events are a warning).
**Elapsed time of a case** = its last finish - the earliest of every start and every finish written for it. **From** is the text of the time it began, as written (the start when the earliest time is a start, else the finish; the first such event in order), **To** the text of the last finish.
**Variants.** The sequence of activities of a case is its **trace**; cases with equal traces are one variant. Variants are numbered `V1`, `V2`, ... by the number of cases, the most first, and equal numbers in the order of the first case of each, in the order the cases first appear. The **Cases** column is the number of cases of the variant; **Min**, **Mean** and **Max** are the smallest, the sum divided by the number of cases, and the largest elapsed time of its cases. The last row, `All cases`, has the same three values over all cases and the number of all cases; its Path cell is empty.
**Duration of an event** = finish - start, for an event that has a start; an event with no start is `not measured`. **Activities** are listed in the order they first appear in the log (cases in the order they first appear, events of a case in order). For each: **Events** (all its read events), **Measured** (those with a start) and, over the measured ones, **Min**, **Mean** and **Max** of the duration; with no measured event the three cells read `not measured`.
**A length of time** `ms` is written: `t = round(ms / 1000)` seconds; under 60, `t s`. Otherwise `m = round(t / 60)` minutes (a half rounded up) and the text is `d d`, `h h` and `mi min` in that order, each only when it is not 0 (`mi min` is always written when the others are both 0), `d = floor(m / 1440)`, `h = floor((m mod 1440) / 60)`, `mi = m mod 60`, separated by one space: `2 d 3 h 5 min`, `1 d`, `45 min`, `31 s`. Means are written the same way; a mean of 30.5 s is `31 s`, a mean of 80 s is `1 min`.
**The caption** is `e events, c cases, v variants` (`1 event`, `1 case`, `1 variant`): e the events read, c the cases, v the variants.

## 4. The tables

A table has a **heading** (13 bold; the item is `whole(title, 13)` wide and 15 high, the baseline 13 below its top), 6 below it a **heading row** and under it the **rows**; the tables are `Variants`, `Cases`, `Activity durations` and `Events` in that order, each only when the log has at least one case. All are **left aligned**.

- **The columns.** Each table has a minimum width for each column: Variants `90, 260, 60, 120, 120, 120` (Variant, Path, Cases, Min, Mean, Max); Cases `100, 70, 60, 150, 150, 120` (Case, Variant, Events, From, To, Elapsed); Activity durations `140, 60, 80, 120, 120, 120` (Activity, Events, Measured, Min, Mean, Max); Events `100, 140, 150, 150, 120` (Case, Activity, Start, Finish, Duration). The width of a column is `max(minimum, 12 + max(widest(heading, 11), widest of each cell, 12))`, so no word is ever split; `tw` is the sum of the widths of the table. The Path of a variant is its activities in order joined by ` > `.
  An **Events** row is one event read, listed by case (cases in the order they first appear) and, in a case, in time order; **Start** is the text as written or `not written`, **Finish** the text as written, **Duration** the length or `not measured`.
- **The heading row** is `hT = max(24, 12 + 14 x (the most lines of a heading wrapped at width - 12, size 11))` high; each cell is a rounded box (radius 4, outline `#cbd5e1`, 1 wide, fill `#f1f5f9`) with the heading (11 bold) at 6 from the left, the first baseline `6 + 11` below the top, 14 between lines.
- **A row** is `max(24, 12 + 15 x (the most lines of a cell wrapped at width - 12, size 12))` high. Each cell is a rounded box (radius 4, outline `#cbd5e1`, 1 wide, fill `#ffffff`) with the text (12) at 6 from the left, the first baseline `6 + 12` below the top, 15 between lines. The last row of Variants (`All cases`) is the **heavy** row: fill `#e2e8f0`, outline `#94a3b8`, 1.5 wide, the text bold. Under a theme marked dark, the theme repairs white, the two palest greys and the ink; the heavy fill, which no theme repairs, takes its deep form `#16233a`.
- The heading, the heading row and each row are separate items (so a program can find each by its bounds), the heading row and each row `tw` wide, at `x = 32`.

## 5. The layout

The **caption** is a rounded strip (radius 6, outline `#94a3b8`, fill `#f8fafc`) at (32, 64), `whole(caption, 13) + 16` wide and 28 high, with the text (13, semi-bold) at (40, 83).
`wide = max(the caption strip, 360, every tw)`.
The **two fixed lines** stand 8 below the strip, at `y = 100`, each a paragraph wrapped at `wide - 24` (size 11), 14 between lines and 2 more after a paragraph, the text at `x = 32`, the first baseline `11` below the top of the paragraph. The item is `wide` wide. The lines are:
`Times are read as UTC. The elapsed time of a case runs from its first start or finish to its last finish; the duration of an event is its finish minus its start.`
`An activity with no start written is not measured: nothing is estimated, no waiting or service time is inferred and no bottleneck is named.`
Each table starts **16** below what is above it (the fixed lines, the table before): the heading, then 6 below the heading box (15 high) the heading row, and the rows one under the other with no gap.

## 6. The notes and what is not drawn

- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold with its baseline 15 below the top, then one line, wrapped at `wide - 24`, size 11, at `x = 44`, for each, the first baseline 11 below the top of the line, 14 between lines and 2 after each): one line for each event read that has a title or a note, in the order written: `case, activity, finish: title - note`, with the finish as written, the title alone, or the note alone when only one is written.
- **Not drawn** (a list in the same form, the heading `Not drawn`), in the order written: one line for each event that is not read and each element that is not an event, `Event not read (reason): label`, then `: note` when it has a note. The **label** is the title, the case and the activity as written, each when it is written, separated by `, ` (`an event with nothing written` when there is none). The **reason** is one of: `no kind written`; `kind written: task`; the missing values in the order case, activity, finish time, each as `case not written`, `activity not written` or `finish time not written`, separated by `, `; `finish time not read: text`; `start time not read: text`; `start is after finish`; `past the limit of 500 events`; `past the limit of 60 cases`; `past the limit of 30 activities`.
The item of a list is `wide` wide; a list is not drawn when it has no line.

## 7. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 8. The worked example

Case `pperf-worked`: eleven events of four cases. Cases A, B and D follow Register, Check, Approve; case C follows Register, Reject. The Check events of A, B and D have a start; no other event does.
**The cases** (section 3): A runs from 2026-03-02T09:00 (the Register finish; the Check started later, at 09:30) to 11:00, so **2 h**; B from 10:00 to 12:00, **2 h**; C from 2026-03-03T09:00 to 09:10, **10 min**; D from 2026-03-03T10:00 to 2026-03-04T10:00, 1440 min, **1 d**.
**The variants**: V1, Register > Check > Approve, 3 cases (A, B, D): min 2 h, mean (120 + 120 + 1440) / 3 = 560 min, written **9 h 20 min**, max 1 d. V2, Register > Reject, 1 case: 10 min three times. All cases: 4, min 10 min, mean (120 + 120 + 10 + 1440) / 4 = 422.5 min = 25350 s, which rounds to 423 min, written **7 h 3 min**, max 1 d.
**The activities**: Register 4 events, 0 measured; Check 3 events, 3 measured, durations 30 min, 1 h and 15 min: min **15 min**, mean 105 / 3 = **35 min**, max **1 h**; Approve 3 events, 0 measured; Reject 1 event, 0 measured. The three activities that have no start say `not measured`: nothing is worked out from the gap before them.
**The sizes**: the caption is `11 events, 4 cases, 2 variants`, the strip `252` wide. The Variants table has the columns `90, 260, 60, 120, 120, 120` (no heading or cell needs more), so `tw = 770` and `wide = 770`; the fixed lines wrap at `746` into two lines each, `4 x 14 + 2 x 2 = 60` high, so they end at `100 + 60 = 160`. Every cell is one line, so a heading row is `12 + 14 = 26` and every row `12 + 15 = 27`.
**The positions**: Variants: heading at `y = 176`, heading row at `197`, rows at `223`, `250` and `277` (the last is `All cases`), ending at `304`. Cases (columns `100, 70, 63, 150, 150, 120`, because the heading `Events` is 51 wide, `tw = 653`): heading at `320`, heading row `341`, rows `367`, `394`, `421`, `448`, ending at `475`. Activity durations (`140, 63, 80, 120, 120, 120`, `tw = 643`): heading `491`, heading row `512`, rows `538`, `565`, `592`, `619`, ending at `646`. Events (`100, 140, 150, 150, 120`, `tw = 660`): heading `662`, heading row `683`, eleven rows from `709` every 27, the last at `979`, ending at `1006`. `not measured` is 12 characters at size 12 and needs `99 + 12 = 111`, so the width 120 of the duration columns keeps it on one line (and a length such as `1 d 3 h 30 min` as well).
The test `project/tests/sbn/verification/rendering-pperformance.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
