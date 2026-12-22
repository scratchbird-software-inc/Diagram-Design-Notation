# Rendering: run lineage record

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`runlinRecord` in `graph-profiles.ts`, with the jobs, the runs, the datasets, the events, the matches, the numbers, the caption and the checks in `profiles/src/runlin.ts`) and the conformance cases whose names
begin `runlin-` (cases 1704 to 1726). It applies to the profile `runlin.record@1`, whose rules are in `standard/codex/RUNLIN-RULES.md` (catalogue entry C091). A run lineage record lists the jobs an author chose, the runs of those jobs,
the datasets each run **is recorded as** having read and written, and the run events, **as the author wrote them**. The picture never schedules, runs or captures anything, never reads a real system, never checks that a run really read or wrote
what is listed, and never claims that the record is complete. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: boxes, columns and rows grow, nothing is cut.

## 1. The input

In a view of `runlin.record@1`:

- The view options `runlin_record`, `runlin_namespace` and `runlin_note` (text, trimmed): section 5.
- An element with the role `object` and `x_runlin.kind` `job` is a **job** (a strip and its rows, section 6); with the kind `dataset` it is a **dataset** (a box, drawn once for each use); with the kind `run` it is a **run** (a row of its job); with the kind `event` it is an **event** (a row of the events table, section 8). Each kind stands in the order written. Any other object (no kind, or another kind) is listed under a last heading (section 9). Its title is the job, dataset, run label or event as written. `x_runlin.id`, `job`, `state`, `started`, `ended`, `run`, `type`, `time` and `note` are text, trimmed; `inputs` and `outputs` are semicolon lists (section 3).
- An element with the role `note` is a **note of the drawing** (section 9). The profile has no relation.

The **frame** is the view's content area; (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`). A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up. `whole(text, s)` is the estimate of the whole text, rounded up.

## 3. Lists, matches, the numbers and the caption

- A **list** is the text split at every semicolon, each item trimmed, empty items dropped. Two texts are **the same** when they are equal ignoring capital letters and spaces at both ends (inner spaces count).
- A text **matches** the first element of the wanted kind (in the order written) whose title is the same as the text, or whose `id` (when it has one) is the same. A run's `job` matches a job; each item of its `inputs` and `outputs` matches a dataset; an event's `run` matches a run. An empty text matches nothing. An item that matches nothing is kept as written.
- The **number** of a job is `J` and its place in the order written among the jobs, from 1; of a dataset `D`, of a run `R` and of an event `E` in the same way (every element of that kind counts). A dataset keeps its own number in every copy that is drawn.
- A run's **state** is its `state` word; a run with no `state` has the state `unknown`. An event's **type** is its `type` word; an event with no `type` has the type `other`. A word that is not one of the fixed words is an error and is drawn as written.
- The **caption** is `j jobs, r runs, d datasets, e events`, then (when at least one run has one of the five state words) a colon, a space and one part for each state in the order `running`, `completed`, `failed`, `aborted`, `unknown`, written as the word, a space and the count, joined with `, `; a state with the count 0 is left out. `1 job`, `1 run`, `1 dataset` and `1 event` stand for one. A run with a state that is not one of the five words is counted in `r` only. Elements of a missing or unknown kind are counted nowhere. Examples: `0 jobs, 0 runs, 0 datasets, 0 events`, `3 jobs, 6 runs, 6 datasets, 8 events: running 1, completed 2, failed 1, aborted 1, unknown 1`.
- A dataset is **used** when at least one `inputs` or `outputs` item of a run matches it; a dataset that is not used is listed under Datasets not used (section 7). A run belongs to the job its `job` matches; a run whose `job` is empty or matches no job belongs to no job (section 7).

## 4. The columns

**The width of a dataset box**, `dsW = max(150, 16 + the largest of ...)`: `widest(x, size)` for every dataset's title (12), id (11) and note (11), `whole("D" and the number, 11)`, and for every input or output of a run that matches no dataset `widest(text, 12)`.

**The width of a run box**, `runW = max(240, 16 + the largest of ...)`: `widest(x, size)` for every run's title (12), id (11), note (11), the text `job: ` and the job as written (11, only for a run whose job matches no job), the text `started: ` and the start (11), the text `ended: ` and the end (11), the chip width `chipW(state)` and `whole("R" and the number, 11)`. A **chip** for a word is `chipW(word) = whole(word, 11) + 26` wide.

A run row has three columns and two gaps of 56: the input boxes at `x = left`, the run box at `runX = left + dsW + 56`, the output boxes at `outX = runX + runW + 56`. `rowW = outX + dsW - left`.

**The events table** has five columns, left to right: **No.**, **Run**, **Type**, **Time**, **Event**. The first four are `max(44, widest-based)`, `max(200, ...)`, `max(90, ...)`, `max(140, ...)` wide, where the first is `whole("E" and the count of events, 13) + 12`, the second `widest(word, 12) + 12` for every word of the run column text (section 8), the third `chipW(type) + 12` for every event and the fourth `widest(word, 12) + 12` for every word of every time. The last column is as wide as the band leaves; its least width is `max(260, widest(x, size) + 12 for every event's title (12) and note (11))`. `tableMin` is the sum of the first four columns plus that least width; it is 0 when there is no event.

## 5. The band

The **band** is drawn when `runlin_record`, `runlin_namespace` or `runlin_note` is written. Its width is `bandW = max(rowW, tableMin, 360, widest(record, 16) + 24, widest(namespace, 13) + 24, widest(note, 11) + 24)`. Its text area is `bandW - 24` wide, starting 12 from `left`.

- **The record name** is wrapped at the text area (16, bold 700, 20 per line); the first baseline is 8 + 16 below the top of the band.
- **The namespace** follows (4 below the name): the word `Namespace` (11, bold 700, first baseline 11 below, 14 high), then the text wrapped at the text area (13, 17 per line, first baseline 13 below its start). It is left out when `runlin_namespace` is empty.
- **The note** follows (4 below the block before), wrapped at the text area (11, opacity 0.75, 14 per line, first baseline 11 below its start).

The height is `8 + (the heights of the blocks present: 20 x name lines; 14 + 17 x namespace lines; 14 x note lines) + 4 per gap between blocks + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top). The block after it starts 16 lower (at `top` when there is no band). Every block of the picture ends at an **end** line; the next block starts 16 below the end.

A **heading** (`Runs without a job`, `Datasets not used`, `Events`, `Kind missing or unknown`) is a text (11, bold 700, baseline 11 below its top) 14 high, at `left`; what it heads starts 4 below it.

## 6. Jobs, boxes, run rows and arrows

**A job** stands in the order written. Its **strip** is a rounded rectangle (radius 8, fill `#dbeafe`, outline `#1d4ed8` 1.5 wide) `bandW` wide at `left`, `16 + 14 + 17 x titleLines + 14 x (idLines + noteLines)` high: `J` and the number (11, bold 700, first baseline `8 + 11` below the top, 12 from the left), then the title wrapped at `bandW - 24` (13, bold 700, 17 per line, first baseline 13 below its start), then the id and the note (11, opacity 0.75, 14 per line, first baseline 11 below its start). The first row of the job starts 8 below the strip. A job with no runs has under the strip the words `no runs written` (12, opacity 0.75, baseline 12 below its top, 12 from the left, 15 high); the end line is 15 below its top.

**A dataset box** is `dsW` wide, a rounded rectangle (radius 6, fill `#f1f5f9`, outline `#94a3b8` 1.5 wide), `16 + 14 + 15 x titleLines + 14 x (idLines + noteLines)` high, its text wrapped at `dsW - 16` and starting 8 from the left: `D` and the number (11, bold 700, first baseline 8 + 11 below the top), then the title (12, bold 600, 15 per line, first baseline 12 below its start), then the id and the note (11, opacity 0.75, 14 per line, first baseline 11 below its start). **A text that matches no dataset** is drawn as a box of the same width with a **dashed outline** (a rounded rectangle, radius 6, fill `#ffffff`, outline `#64748b` 1.5 wide, dash `4 3`) and only the text as written (12, regular, 15 per line), `16 + 15 x lines` high, with no number.

**A run box** is `runW` wide, a rounded rectangle (radius 8, fill `#ffffff`, outline `#1d4ed8` 1.5 wide) as high as its row. Its content starts 8 from the top and 8 from the left, wrapped at `runW - 16`: `R` and the number (11, bold 700, 14 high), the title (12, bold 600, 15 per line, first baseline 12 below its start), the id (11, opacity 0.75, 14 per line), then 4 lower the **state chip**, 18 high, then 4 lower (in this order, each only when it has text, 11, 14 per line, first baseline 11 below its start) the `job: ` text of a run whose job matches no job, `started: ` and the start, `ended: ` and the end, and the note (opacity 0.75). The **height of the content** is `16 + 14 + 15 x titleLines + 14 x idLines + 4 + 18 + 4 + 14 x (the lines of the four texts)`.

**A chip** is a rounded rectangle `chipW(word)` by 18 (radius 9, fill `#ffffff`, outline 1.5 wide in the colour of the word), the **dot** at (x + 6, y + 5), 8 by 8 (an ellipse, filled and outlined 1 wide in the colour), and the word (11, bold 700) at (x + 18, y + 13), where (x, y) is the top left of the chip. The colours (mid-tones, so that a chip is read on a light and on a dark surface): `running` and `start` `#2563eb`, `completed` and `complete` `#16a34a`, `failed` and `fail` `#dc2626`, `aborted` and `abort` `#d97706`, `unknown` and `other` `#64748b`; a word that is not one of the fixed words (an error) has `#94a3b8`. The word is always drawn, so the colour is never the only sign.

**A run row** starts at the end of the strip plus 8 (or 12 below the row before it, in the same section). Its **height** is the largest of the height of the content of the run box, the height of the stack of the input boxes and the height of the stack of the output boxes, where a **stack** is the heights of its boxes plus 8 between boxes (0 for no box). The run box has the height of the row. Each stack is centred on the row: its first box starts at `rowTop + (rowHeight - stackHeight) / 2` (fractions are kept). The input boxes stand at `left` and the output boxes at `outX`, one for each matched or unmatched item in the order written. **A dataset used by several runs is drawn once for each use**, with the same number, so that no line crosses another.

**An arrow** is a straight line with a filled head. For the `k`-th (from 0) of `n` boxes of a stack the arrow ends on the run box at `rowTop + rowHeight x (2k + 1) / (2n)`: from the right side of the input box (its middle height, `x = left + dsW`) to the left side of the run box (`x = runX`) for an input, and from the right side of the run box (`x = runX + runW`) to the left side of the output box (`x = outX`, at its middle height) for an output. The arrows of a stack therefore keep the order of the boxes and never cross. Let `a` be the start, `z` the tip and `u` the unit vector from `a` to `z`. The **head** is a filled triangle (fill and outline `#64748b`, outline 1 wide) with the vertices `z`, `b - 5 x perp(u)` and `b + 5 x perp(u)`, where `b = z - 10 x u` is its base and `perp(u) = (uy, -ux)` (the vertices are `(bx - 5 uy, by + 5 ux)` and `(bx + 5 uy, by - 5 ux)`). The line (colour `#64748b`, 1.5 wide) runs from `a` to `b`, so that the line does not show through the head. Every coordinate is rounded to two decimals. The head is a **filled shape**: the dark-surface and the high-contrast mappings recolour lines, and no mark is drawn with a line alone.

## 7. Runs without a job and datasets not used

- **Runs without a job.** When at least one run belongs to no job, the heading `Runs without a job` stands at the end of the block before plus 16 and the rows of those runs follow (4 under the heading) in the order written, 12 apart, in the same form as the rows of a job; the run box also holds `job: ` and the job as written when the run wrote one.
- **Datasets not used.** When at least one dataset is used by no run, the heading `Datasets not used` stands in the same way and under it the boxes of those datasets in the order written, in rows of `n = max(1, floor((bandW + 12) / (dsW + 12)))` boxes, `dsW` wide, 12 apart, from `left`; a row is as high as its highest box and the rows are 8 apart.

## 8. The events table

Drawn under the heading `Events` when there is at least one event.

- **The head row** is five rounded rectangles (radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide) 28 high at the column positions, each with its heading (11, bold 700, 6 from the left, first baseline `6 + 11 + 2` below the top).
- **A row** per event in the order written, starting where the head (or the row before) ended. The five cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for No., `#ffffff` for the others). Every text is wrapped at the column width minus 12 and starts 6 from the left of its cell: No. holds `E` and the number (13, bold 700, first baseline `6 + 13`); Run holds `R`, the number, a space and the title of the matched run, or the run text as written when nothing matches, or `no run written` when the event wrote none (12, 15 per line, first baseline `6 + 12`; opacity 0.75 when nothing matches); Type holds the type chip (at 6 from the left and 6 from the top); Time holds the time as written (12, 15 per line); Event holds the title (12, 15 per line) and under it the note (11, opacity 0.75, 14 per line, first baseline 11 below its start).
- **The row height** is the largest of 28, `12 + 15 x runLines`, `12 + 18`, `12 + 15 x timeLines` and `12 + 15 x titleLines + 14 x noteLines`.

## 9. Lists under the table, the caption and the notes

- **Missing or unknown kind.** When at least one object has no kind or an unknown kind, the heading `Kind missing or unknown` and then one entry for each such object in the order written: its title followed by ` (kind written: k)` or ` (no kind written)`, wrapped at `bandW - 24` (12, 15 per line), starting 12 from `left`, first baseline `2 + 12` below the top of the entry, `4 + 15 x lines` high.
- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the end of the last block, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the band, from `y = 64`, 220 wide, 20 apart.

## 10. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. The arrow lines and the heads (`#64748b`), the chip outlines and the dots are mid-tones that the mapping keeps; the chips, the boxes and the table cells take the surface colour and the words the ink of the theme. The heads and the dots are filled shapes. `runlin-dark` has the same geometry as the light picture of the same content (plus one run with an input that matches no dataset, drawn with its dashed outline).

## 11. A worked example: `runlin-worked`

The record `Demo` with the namespace `shop` (no note); the job `Load` (id `j`); datasets `Orders`, `Clean` (id `c`) and `Spare`; the run `run-1` of job `Load` (state `completed`, started `Mon 01:00`, ended `Mon 01:10`, input `Orders`, output `Clean`), the run `run-2` of job `load` (state `failed`, inputs `Orders; Spare`); the events `Done` (run `run-1`, type `complete`, time `Mon 01:10`) and `Stopped` (run `run-2`, type `fail`, note `Disk full`).

**Columns.** `dsW = 150` and `runW = 240` (every word is narrower). `runX = 32 + 150 + 56 = 238`, `outX = 238 + 240 + 56 = 534`, `rowW = 534 + 150 - 32 = 652`. The events table: No. `44`; Run `200`; Type `101` (the chip `complete` is `whole = ceil(4.95 x 11 + 8) = 63`, so `63 + 26 = 89` wide, and `89 + 12 = 101` is over 90); Time `140`; the least width of the last column is `260`; `tableMin = 44 + 200 + 101 + 140 + 260 = 745`. `bandW = max(652, 745, 360, ...) = 745`, so the last column is `745 - 485 = 260` wide.

**Band.** The name (20) and the namespace block (`14 + 17 = 31`) with one gap of 4: `8 + 20 + 31 + 4 + 8 = 71` high, at (32, 64), 745 wide; the name's baseline is at 88, `Namespace` at 107 and `shop` at 123. The block after it starts at `64 + 71 + 16 = 151`.

**The job.** The strip is at (32, 151), 745 wide and `16 + 14 + 17 + 14 = 61` high (the title and the id `j`): `J1` at (44, 170), `Load` at (44, 186) (`151 + 8 + 14 + 13`) and `j` at (44, 201). The first row starts at `151 + 61 + 8 = 220`.

**Row R1.** The input box `Orders` is `16 + 14 + 15 = 45` high; the output box `Clean` (with an id) is `16 + 14 + 15 + 14 = 59` high; the run box content is `16 + 14 + 15 + 4 + 18 + 4 + 14 x 2 = 99`, so the row is 99 high. The run box is at (238, 220, 240 x 99). The input stack starts at `220 + (99 - 45) / 2 = 247` (box at (32, 247, 150 x 45), `D1` at (40, 266), `Orders` at (40, 281)); the output stack at `220 + (99 - 59) / 2 = 240` (box at (534, 240, 150 x 59), `D2` at (542, 259), `Clean` at (542, 274) and `c` at (542, 288)). The arrow in ends on the run box at `220 + 99 x 1 / 2 = 269.5`: the line from (182, 269.5) to (228, 269.5) and the head with the vertices (238, 269.5), (228, 274.5) and (228, 264.5) (the line is horizontal, so `u = (1, 0)`). The arrow out runs from (478, 269.5) to (524, 269.5) with the head (534, 269.5), (524, 274.5), (524, 264.5). In the run box: `R1` at (246, 239), `run-1` at (246, 254), the chip `completed` (`whole = ceil(5.6 x 11 + 8) = 70`, so `96` wide) at (246, 261) with the dot at (252, 266) and the word at (264, 274), `started: Mon 01:00` at (246, 294) and `ended: Mon 01:10` at (246, 308).

**Row R2.** It starts at `220 + 99 + 12 = 331`. The two input boxes (`Orders` again, with the same number `D1`, and `Spare`, `D3`) are 45 high each: the stack is `45 + 8 + 45 = 98` high, more than the run box (`16 + 14 + 15 + 4 + 18 + 4 = 71`), so the row is 98 high and the boxes are at (32, 331) and (32, 384). The arrows end at `331 + 98 x 1 / 4 = 355.5` and `331 + 98 x 3 / 4 = 404.5`; they start at the middle of the boxes, 353.5 and 406.5. The first runs from (182, 353.5) to the tip (238, 355.5): `u = (56, 2) / 56.04`, the base is `(228.01, 355.14)` and the other vertices of the head `(227.83, 360.14)` and `(228.19, 350.14)`. The run has no output, so no output box and no arrow out. The chip `failed` is `72` wide at (246, 372).

**Events.** The heading `Events` is at (32, 456) (`331 + 98 = 429`, plus 16 is 445, plus 11). The head row starts at `445 + 14 + 4 = 463` and is 28 high; `No.` at (38, 482). Row `E1` starts at 491, is `12 + 18 = 30` high: `E1` at (38, 510), `R1 run-1` at (82, 509), the chip `complete` (89 wide) at (282, 497) with the word at (300, 510), `Mon 01:10` at (383, 509) and `Done` at (523, 509). Row `E2` starts at 521 and is `12 + 15 + 14 = 41` high (title and note): `R2 run-2` at (82, 539), the chip `fail` at (282, 527), `Stopped` at (523, 539) and `Disk full` at (523, 553). The end line is 562.

**Caption.** `1 job, 2 runs, 3 datasets, 2 events: completed 1, failed 1`, the rectangle at (32, 586), `452.35` wide and 28 high, the text at (40, 605).

`standard/conformance/cases.json` holds every case of this chapter (`runlin-` and the numbers 1704 to 1726); `project/tests/ddn/verification/rendering-run-lineage.test.mjs` recomputes this example and the other cases from the text above.
