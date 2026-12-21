# Rendering: change enablement

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`chgLog` in `graph-profiles.ts`, with the rows, the matches, the tallies, the approval records, the caption and the checks in `profiles/src/chg.ts`) and the conformance cases whose names
begin `chg-` (cases 1570 to 1597). It applies to the profile `chg.log@1`, whose rules are in `standard/codex/CHG-RULES.md`. A change log lists changes and, for each, its type,
the objects it affects, the plan, the criteria the review will use, the approvals **as written records** (who recorded which decision), the status and the observed outcome, **as the author wrote them**. An approval in the picture is only
a written record of someone's decision: the picture never approves, blocks, schedules or performs a change, never rates a risk and never judges whether a change was good. Every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2. **Every authored text is drawn**: columns and rows grow, nothing is cut.

## 1. The input

In a view of `chg.log@1`:

- The view options `chg_log` and `chg_note` (text, trimmed): section 5.
- An element with the role `object` is a **change**, in the order written (an `x_chg.kind` other than `change` is an error but the element is still a change; a missing kind is accepted). Its title is the change as written. `x_chg.id`, `type`, `plan`, `status`, `outcome`, `result` and `note` are text, trimmed; `affected`, `criteria`, `met` and `approvals` are semicolon lists (section 3).
- An element with the role `note` is a **note of the drawing** (section 8). The profile has no relation; other connects are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text, rounded up to a whole number.

## 3. Lists, criteria, approval records, the numbers and the caption

- A **list** is the text split at every semicolon, each item trimmed, empty items dropped. Two texts are **the same** when they are equal ignoring capital letters and spaces at both ends (inner spaces count).
- The **criteria** are the `criteria` list; the **met items** are the `met` list. A criterion is **met** when a met item is the same as it. A met item that is the same as no criterion is **not in criteria**.
- The **tally** of a change is `p of n`, where `n` is the number of its criteria and `p` the number of them that are met. A change with no criteria has no tally. A met item that is not in criteria is not counted.
- An **approval record** is an item of the `approvals` list, split at its **last colon**: `Who` is the text before it and the **decision** the text after it, both trimmed. A record **parses** when it has a colon and both parts are not empty. A parsed record whose decision is `approved`, `rejected` or `deferred` (lowercase, as written) has a **known** decision.
- The **number** of a change is its place in the order written, from 1.
- The **caption** is `n changes: ` followed by one `name count` for each status in the fixed order `proposed`, `approved`, `scheduled`, `implemented`, `closed`, `cancelled`, separated by `, `, where `n` counts the changes and `count` the changes whose status is that word (lowercase, as written). A status with a count of zero is left out, `1 change` stands for one change, a change with a missing or unknown status counts only in `n`, and the colon and the list are left out when no change has a known status (`0 changes`, `1 change: cancelled 1`).

## 4. The columns

Nine columns, left to right: **No.**, **Change**, **Type**, **Affected**, **Plan**, **Review criteria**, **Approval records**, **Status**, **Outcome**, at least `44, 200, 90, 150, 200, 220, 220, 110, 150` wide. Each is also at least `widest(heading, 11) + 12`. A **chip** (section 7) for a word is `chipW(word) = whole(word, 11) + 26` wide.

- No.: `whole(count of changes, 13) + 12`.
- Change: `widest(x, size) + 12` for the identifier (13), the change (12) and the note (11).
- Type, Plan: `widest(word, 12) + 12` for every word the column holds.
- Affected: `widest(word, 12) + 12` for every word of every affected item.
- Review criteria: `16 + widest(word, 12) + 12` for every word of every criteria line (16 is the room of the box and the gap; the line of a met item that is not in criteria is the item followed by `(not in criteria)`, so its words include `(not`, `in` and `criteria)`), and `whole(tally, 11) + 12` for every tally.
- Approval records: `max(widest(Who, 12), chipW(decision)) + 12` for a parsed record, `widest(word, 12) + 12` for every word of a record that does not parse.
- Status: `chipW(status) + 12` for every status written. Outcome: `chipW(outcome) + 12` for every outcome written and `widest(word, 12) + 12` for every word of a result.

`tableW` is the sum. The columns stand side by side from `left`.

## 5. The band

The band is drawn when `chg_log` or `chg_note` is written. Its width is `bandW = max(tableW, 360, widest(log, 16) + 24, widest(note, 13) + 24)`. Its text area is `bandW - 24` wide, starting 12 from `left`.

- **The log name** is wrapped at the text area (16, bold 700, 20 per line); the first baseline is 8 + 16 below the top of the band.
- **The note** follows, 4 below the name, wrapped at the text area (13, 17 per line), the first baseline 13 below its start.

The height is `8 + (the heights of the blocks present: 20 x name lines, 17 x note lines) + 4 per gap between blocks + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top). The head starts 16 under the band (at `top` when there is no band).

## 6. The head and the rows

- **The head** is one row of nine cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide) at the column positions, `max(28, 12 + 14 x lines)` high, where `lines` is the most lines a heading takes when wrapped at its column width minus 12 (11, bold 700, 14 per line); a line is 6 from the left of its cell, the first baseline `6 + 11` below its top.
- **A change row** starts where the head (or the previous row) ended. Its nine cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for No. and Change, `#ffffff` for the others) as wide as their columns. Every text is wrapped at the column width minus 12 and starts 6 from the left of its cell:
  - No.: the number (13, bold 700), the first baseline `6 + 13` below the top.
  - Change: the identifier (13, bold 700, 17 per line), then the change (12, 15 per line), then the note (11, opacity 0.75, 14 per line); the first baseline is `6 + 13` below the top.
  - Type, Plan: the text (12, 15 per line; first baseline `6 + 12`).
  - Affected: each affected item wrapped, one after the other (12, 15 per line; first baseline `6 + 12`), so every item starts on a new line.
  - Review criteria: the criteria lines and the tally (section 7).
  - Approval records: the records (section 7). Status and Outcome: the chips and the result (section 7).
- **The row height** is the largest of 28, `12 + 17 x idLines + 15 x changeLines + 14 x noteLines`, `12 + 15 x (all affected lines)`, `12 + 15 x (all criteria lines) + (4 + 14 when there is a tally)`, `12 + recordsHeight`, `12 + 20 when there is a status`, `12 + outcomeHeight` and `12 + 15 x lines` for Type and Plan; `lines` is the number of lines the cell's text takes (0 for no text).

## 7. The boxes, the ticks, the approval records, the chips and the outcome

**Criteria.** The cell holds one **criteria line** for each criterion in the order written, then one for each met item that is not in criteria, in the order written (its text is the item, a space and `(not in criteria)`). A line is wrapped at the column width minus 12 minus 16 (12, 15 per line) and starts a line after the last line of the one before. The **box** stands on the first line of the item: a rounded rectangle 10 by 10 (radius 1, outline 1 wide in the box ink of section 9) at `x = cell left + 6`, `y = (top of the line) + 3`, where the top of the line is `row top + 6 + 15 x (the lines before it)`. It is **filled** with the box ink and holds a **tick** when the item is met (and always for a line that is not in criteria), and **empty** (no fill) otherwise. The tick is a **filled shape with no outline**: the closed path through the six points `(bx+1.2, by+5.2)`, `(bx+2.4, by+4)`, `(bx+4.2, by+5.8)`, `(bx+7.6, by+1.8)`, `(bx+8.8, by+3)`, `(bx+4.2, by+8.2)` (`M` the first point, `L` each next point, `Z`), filled in white (under a dark theme in the surface colour of the theme, section 9), where `(bx, by)` is the top left of the box. The text starts 16 from the left of the box (`cell left + 22`), the first baseline 12 below the top of the line, and further lines of the same item start at the same x. The **tally** `p of n` (11, opacity 0.75) stands 4 below the last line, its left 6 from the left of the cell, the first baseline 11 below that point; it is drawn only when the change has criteria.

**Chips.** A **chip** for a word at (x, y) is a rounded rectangle `chipW(word)` by 20 (radius 10, fill `#ffffff`, outline 1.5 wide in the colour of the word), a **dot** (an ellipse 8 by 8 at (x + 6, y + 6), filled and outlined 1 wide in the colour of the word) and the word (11, bold 700) at (x + 18, y + 14). The colours: `proposed #3b82f6`, `approved #16a34a`, `scheduled #8b5cf6`, `implemented #0d9488`, `closed #64748b`, `cancelled #dc2626`, `successful #16a34a`, `partial #d97706`, `failed #dc2626`, `rolled back #8b5cf6`, `rejected #dc2626`, `deferred #d97706`; any other word (an error) has a chip in `#94a3b8`. A chip is white and the colour is a mid-tone, so that it is read on a light and on a dark surface (section 9).

**Approval records.** The cell holds the records in the order written, each starting at `qy` (the first at `row top + 6`, each next 4 below the one before). A record that **parses** is drawn on **one line** when `Who` wrapped at the column width minus 12 is one line and `whole(Who, 12) + 6 + chipW(decision)` is no more than the column width minus 12: the `Who` text (12) at (cell left + 6, qy + 14) and the chip at x = cell left + 6 + whole(Who, 12) + 6, y = qy; the record is 20 high. Otherwise `Who` is drawn on as many lines as it takes (12, 15 per line, first baseline `qy + 12`) and the chip at (cell left + 6, qy + 15 x lines + 4); the record is `15 x lines + 4 + 20` high. A record that **does not parse** is drawn as written on as many lines as it takes (12, 15 per line, first baseline `qy + 12`) with no chip; it is `15 x lines` high. `recordsHeight` is the sum of the heights plus 4 between records.

**Status and Outcome.** The Status chip is at (cell left + 6, row top + 6) when a status is written (nothing is drawn when it is missing). The Outcome chip is at (cell left + 6, row top + 6) when an outcome is written; the **result** is wrapped at the column width minus 12 (12, 15 per line) and starts `row top + 6` (`row top + 6 + 24` under a chip), first baseline 12 below. `outcomeHeight` is `20 + 4 + 15 x lines` with a chip and a result, `20` with a chip only and `15 x lines` with a result only.

## 8. The caption and the notes

- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the table, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the wider of band and table, from `y = 64`, 220 wide, 20 apart.

## 9. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. A box filled with the theme's own ink would be mapped to the surface and vanish, so under a theme marked dark the filled boxes are drawn with the **accent** of the theme (a mid-tone the mapping leaves alone) and the tick with the **surface** colour of the theme, and under any other theme the boxes with the ink `#1e293b` and the tick in white. The tick is a filled shape with no outline and not a line, because the dark-surface and the high-contrast mappings recolour lines and a tick drawn as a line would take the colour of its box. A chip is white (the night theme turns it into the surface colour and the word takes the ink of the theme), with a mid-tone outline and dot that the mapping keeps. `chg-dark` is a log under the night theme and has the same geometry as the light picture of the same content.

## 10. A worked example: `chg-worked`

The log `Demo` (no note) and three changes: `C-1` (`Patch the web server`, type `standard`, affected `Web server`, plan `Patch at night`, criteria `Backup taken; Site up`, met `backup taken`, approvals `Ana: approved`, status `closed`, outcome `successful`, result `Site stayed up`); `C-2` (`Move the printer`, type `emergency`, affected `Printer; Cable`, plan `Move it`, approvals `Ben: deferred; Cleo: approved`, status `scheduled`); `C-3` (`Rename the share`, criteria `Owner agrees`, status `proposed`).

The columns are the minimum, except Type: `emergency` is `ceil(9 x 0.65 x 12 + 8) = 79` wide at 12, so the column is `79 + 12 = 91`. The columns are `44, 200, 91, 150, 200, 220, 220, 110, 150` and `tableW = 1385`. The band has only the name: it is `8 + 20 + 8 = 36` high and `1385` wide at (32, 64); the head starts at `64 + 36 + 16 = 116` and is 28 high.

Row 1 starts at 144. The criteria cell has two lines: `Backup taken` (met, because `backup taken` is the same ignoring capitals) and `Site up` (not met). The first box is at (723, 153), filled, with the tick `M724.2,158.2 L725.4,157 L727.2,158.8 L730.6,154.8 L731.8,156 L727.2,161.2 Z`; its text is at (739, 162). The second box is at (723, 168), empty, and its text at (739, 177). The tally `1 of 2` is at (723, 195): `144 + 6 + 15 x 2 + 4 + 11`. The row is `12 + 15 x 2 + 4 + 14 = 60` high. The approval record `Ana: approved` parses; `Ana` is `ceil(3 x 0.65 x 12 + 8) = 32` wide, `approved` is `ceil(8 x 0.65 x 11 + 8) = 66` wide, so the chip is `66 + 26 = 92` wide and `32 + 6 + 92 = 130` fits in `220 - 12`: one line, with `Ana` at (943, 164) and the chip at (981, 150) with its dot at (987, 156) and its word at (999, 164). The Status chip `closed` (`ceil(6 x 0.65 x 11 - 0.25 x 11 + 8) = 49`, so 75 wide) is at (1163, 150); the Outcome chip `successful` is 103 wide at (1273, 150) and the result `Site stayed up` is at (1273, 186): `144 + 6 + 24 + 12`.

Row 2 (starts 204, 56 high) has two records on one line each: `Ben` and the chip `deferred` at (981, 210), `Cleo` and the chip `approved` at (986, 234) (`210 + 20 + 4`), so the cell needs `12 + 20 + 4 + 20 = 56`. Its two affected items are on two lines (`Printer` at (373, 222), `Cable` at (373, 237)), it has no criteria (no tally, no box) and no outcome. Row 3 (starts 260, 45 high: `12 + 15 + 4 + 14`) has the empty box at (723, 269), the tally `0 of 1` and the chip `proposed`; the table ends at 305. The caption is `3 changes: proposed 1, scheduled 1, closed 1`, at (32, 329), `estimate(caption, 13) + 16 = 356.8` wide. `rendering-change-enablement.test.mjs` recomputes the columns, band, head, rows, criteria boxes, ticks, records, chips, results and caption of this and of every other case from the chapter and compares them with the committed scenes.
