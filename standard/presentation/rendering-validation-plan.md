# Rendering: validation plan

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`valPlan` in `graph-profiles.ts`, with the rows, the matches, the tallies, the caption and the checks in `profiles/src/val.ts`) and the conformance cases whose names
begin `val-` (cases 1653 to 1676). It applies to the profile `val.plan@1`, whose rules are in `standard/codex/VAL-RULES.md`. A validation plan records what a thing is intended to be used for, the stakeholders, the scenarios chosen to
test whether it fits that use, the acceptance criteria of each scenario, what was observed and the result, **as the author wrote them**. A result in the picture is only the author's recorded word: the picture never certifies fitness
for use, never decides that a scenario passed, never computes a percentage and never judges how well the scenarios cover the intended use. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: columns, chips and rows grow, nothing is cut.

## 1. The input

In a view of `val.plan@1`:

- The view options `val_plan`, `val_use` and `val_note` (text, trimmed): section 5.
- An element with the role `object` and `x_val.kind` `stakeholder` is a **stakeholder** (a chip, section 5); with the kind `scenario` it is a **scenario** (a row, section 6), both in the order written. Any other object (no kind, or another kind) is listed under a last heading (section 8). Its title is the stakeholder or the scenario as written. `x_val.id`, `concern`, `observed`, `result` and `note` are text, trimmed; `stakeholders`, `criteria` and `met` are semicolon lists (section 3).
- An element with the role `note` is a **note of the drawing** (section 8). The profile has no relation.

The **frame** is the view's content area; (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`). A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up. `whole(text, s)` is the estimate of the whole text, rounded up.

## 3. Lists, matches, criteria, the numbers and the caption

- A **list** is the text split at every semicolon, each item trimmed, empty items dropped. Two texts are **the same** when they are equal ignoring capital letters and spaces at both ends (inner spaces count).
- A `stakeholders` item **matches** the first stakeholder whose title is the same; the Stakeholders cell then holds that title as the stakeholder element wrote it. An item that matches nothing is held as written.
- A criterion is **met** when a `met` item is the same as it. A `met` item that is the same as no criterion is **not in criteria**.
- The **tally** of a scenario is `p of n`, where `n` is the number of its criteria and `p` the number that are met. A scenario with no criteria has no tally; a `met` item that is not in criteria is not counted.
- The **number** of a scenario is its place in the order written, from 1.
- The **caption** is `n scenarios` followed, when at least one scenario has a known result, by `: ` and one `name count` for each result in the fixed order `not run`, `passed`, `failed`, `inconclusive`, separated by `, `, then `; s stakeholders`. `n` counts the scenarios, `s` the stakeholders, `count` the scenarios whose result is that word (lowercase, as written). A result with a count of zero is left out; `1 scenario` and `1 stakeholder` stand for one; a scenario with a missing or unknown result counts only in `n`. Elements of a missing or unknown kind are counted nowhere. Examples: `0 scenarios; 0 stakeholders`, `2 scenarios: passed 1, failed 1; 2 stakeholders`.

## 4. The columns

Six columns, left to right: **No.**, **Scenario**, **Stakeholders**, **Acceptance criteria**, **Observed**, **Result**, at least `44, 220, 150, 240, 200, 120` wide. Each is also at least `widest(heading, 11) + 12`. A **chip** for a word is `chipW(word) = whole(word, 11) + 26` wide.

- No.: `whole(count of scenarios, 13) + 12`.
- Scenario: `widest(x, size) + 12` for the id (13), the scenario (12) and the note (11).
- Stakeholders: `widest(word, 12) + 12` for every word of every item as held in the cell.
- Acceptance criteria: `16 + widest(word, 12) + 12` for every word of every criteria line (16 is the room of the box and the gap; the line of a met item that is not in criteria is the item followed by `(not in criteria)`), and `whole(tally, 11) + 12` for every tally.
- Observed: `widest(word, 12) + 12` for every word. Result: `chipW(result) + 12` for every result written.

`tableW` is the sum. The columns stand side by side from `left`.

## 5. The band and the stakeholder chips

**The chips.** A stakeholder chip has a text width limit of 184. Its title is wrapped at 184 (12, bold 600) and its concern at 184 (11, opacity 0.75). Its width is `max(whole of every line) + 16` and its height `max(28, 16 + 15 x titleLines + (2 + 14 x concernLines when there is a concern))`. A chip is a rounded rectangle (radius 6, fill `#ffffff`, outline `#cbd5e1` 1 wide); the title lines start 8 from its left, the first baseline `8 + 12` below its top, 15 per line; the concern lines follow with a first baseline `8 + 15 x titleLines + 2 + 11` below the top, 14 per line.

**The band** is drawn when `val_plan`, `val_use` or `val_note` is written. Its width is `bandW = max(tableW, 360, widest(plan, 16) + 24, widest(use, 13) + 24, widest(note, 11) + 24, the widest chip)`. Its text area is `bandW - 24` wide, starting 12 from `left`.

- **The plan name** is wrapped at the text area (16, bold 700, 20 per line); the first baseline is 8 + 16 below the top of the band.
- **The intended use** follows (4 below the name): the words `Intended use` (11, bold 700, first baseline 11 below, 14 high), then the text wrapped at the text area (13, 17 per line, first baseline 13 below its start). It is left out when `val_use` is empty.
- **The note** follows (4 below the block before), wrapped at the text area (11, opacity 0.75, 14 per line, first baseline 11 below its start).

The height is `8 + (the heights of the blocks present: 20 x name lines; 14 + 17 x use lines; 14 x note lines) + 4 per gap between blocks + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top). Under it, 16 lower (at `top` when there is no band), stands the word `Stakeholders` (11, bold 700, baseline 11 below, 14 high) when there is at least one stakeholder, and 4 under that the chips, left to right in the order written, 8 apart; a chip that would pass `bandW` from `left` starts a new line 8 under the tallest chip of the line before. The head of the table starts 16 under the lowest chip (under the band, or at `top`, when there is none).

## 6. The head and the rows

- **The head** is one row of six cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide) at the column positions, `max(28, 12 + 14 x lines)` high, where `lines` is the most lines a heading takes when wrapped at its column width minus 12 (11, bold 700, 14 per line); a line is 6 from the left of its cell, the first baseline `6 + 11` below its top.
- **A scenario row** starts where the head (or the previous row) ended. Its six cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for No. and Scenario, `#ffffff` for the others) as wide as their columns. Every text is wrapped at the column width minus 12 and starts 6 from the left of its cell:
  - No.: the number (13, bold 700), the first baseline `6 + 13` below the top.
  - Scenario: the id (13, bold 700, 17 per line), then the scenario (12, 15 per line), then the note (11, opacity 0.75, 14 per line); the first baseline is `6 + 13` below the top.
  - Stakeholders: each item wrapped, one after the other (12, 15 per line; first baseline `6 + 12`), so every item starts on a new line.
  - Acceptance criteria: the criteria lines and the tally (section 7). Observed: the text (12, 15 per line; first baseline `6 + 12`). Result: the chip (section 7).
- **The row height** is the largest of 28, `12 + 17 x idLines + 15 x scenarioLines + 14 x noteLines`, `12 + 15 x (all stakeholder lines)`, `12 + 15 x (all criteria lines) + (4 + 14 when there is a tally)`, `12 + 15 x observedLines` and `12 + 20 when there is a result`.

## 7. The boxes, the ticks and the result chip

**Criteria.** The cell holds one **criteria line** for each criterion in the order written, then one for each met item that is not in criteria, in the order written (its text is the item, a space and `(not in criteria)`). A line is wrapped at the column width minus 12 minus 16 (12, 15 per line) and starts a line after the last line of the one before. The **box** stands on the first line of the item: a rounded rectangle 10 by 10 (radius 1, outline 1 wide in the box ink of section 9) at `x = cell left + 6`, `y = (top of the line) + 3`, where the top of the line is `row top + 6 + 15 x (the lines before it)`. It is **filled** with the box ink and holds a **tick** when the item is met (and always for a line that is not in criteria), and **empty** (no fill) otherwise. The tick is a **filled shape with no outline**: the closed path through the six points `(bx+1.2, by+5.2)`, `(bx+2.4, by+4)`, `(bx+4.2, by+5.8)`, `(bx+7.6, by+1.8)`, `(bx+8.8, by+3)`, `(bx+4.2, by+8.2)` (`M` the first point, `L` each next point, `Z`), filled in white (under a dark theme in the surface colour of the theme, section 9), where `(bx, by)` is the top left of the box. The text starts 16 from the left of the box, the first baseline 12 below the top of the line. The **tally** `p of n` (11, opacity 0.75) stands 4 below the last line, its left 6 from the left of the cell, the first baseline 11 below that point; it is drawn only when the scenario has criteria.

**The result chip.** When a result is written, a **chip** for the word at (cell left + 6, row top + 6) is a rounded rectangle `chipW(word)` by 20 (radius 10, fill `#ffffff`, outline 1.5 wide in the colour of the word), a **dot** (an ellipse 8 by 8 at (x + 6, y + 6), filled and outlined 1 wide in the colour of the word) and the word (11, bold 700) at (x + 18, y + 14). The colours: `not run #64748b`, `passed #16a34a`, `failed #dc2626`, `inconclusive #d97706`; any other word (an error) has a chip in `#94a3b8`. Nothing is drawn when the result is missing. A chip is white and the colour a mid-tone, so that it is read on a light and on a dark surface (section 9).

## 8. Other elements, the caption and the notes

- **Missing or unknown kind.** When at least one object has no kind or an unknown kind, the heading `Kind missing or unknown` (11, bold 700, baseline 11 below its top, 14 high) stands 16 under the table at `left`, and under it (4 lower) one entry for each such object: its title followed by ` (kind written: k)` or ` (no kind written)`, wrapped at `max(tableW, bandW) - 24` (12, 15 per line), starting 12 from `left`, first baseline `2 + 12` below the top of the entry; an entry is `4 + 15 x lines` high.
- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the table (under the last other entry when there are some), at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the wider of band and table, from `y = 64`, 220 wide, 20 apart.

## 9. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. A box filled with the theme's own ink would be mapped to the surface and vanish, so under a theme marked dark the filled boxes are drawn with the **accent** of the theme and the tick with the **surface** colour of the theme, and under any other theme the boxes with the ink `#1e293b` and the tick in white. The tick is a filled shape with no outline and not a line, because the dark-surface and the high-contrast mappings recolour lines. A chip is white (the night theme turns it into the surface colour and the word takes the ink of the theme), with a mid-tone outline and dot that the mapping keeps. `val-dark` has the same geometry as the light picture of the same content.

## 10. A worked example: `val-worked`

The plan `Demo` with the intended use `Take orders` (no note); stakeholders `Staff` (concern `Quick`) and `Customers`; scenario `S1` (`Take an order`, stakeholders `Staff; Customers`, criteria `Saved; Total shown`, both met, observed `Seen`, result `passed`) and `S2` (`Print a slip`, stakeholder `Customers`, criteria `Number shown; Prints fast`, met `Number shown`, observed `Slow`, result `failed`).

The columns are the minimum: `44, 220, 150, 240, 200, 120`, `tableW = 974`. The band holds the name (20) and the use block (`14 + 17 = 31`) with one gap of 4 between them: `8 + 20 + 31 + 4 + 8 = 71` high and 974 wide at (32, 64); the name's baseline is at 88, `Intended use` at 107 and the use at 123. The word `Stakeholders` is at (32, 162) (`64 + 71 + 16 = 151` plus 11). The chip `Staff` is 63 wide (`Quick` at 11 is `ceil(5 x 0.65 x 11 + 8) = 44`, `Staff` at 12 is `ceil(5 x 0.65 x 12 + 8) = 47`, so `47 + 16 = 63`) and `16 + 15 x 1 + (2 + 14 x 1) = 47` high, at (32, 169); `Customers` (`ceil(9 x 0.65 x 12 + 8) = 79`, plus 16 = 95) is 31 high (`16 + 15`) at (103, 169) (`32 + 63 + 8`). The head starts at `169 + 47 + 16 = 232` and is 28 high.

Row 1 starts at 260. Its criteria cell has two lines, both met: the boxes are at (452, 269) and (452, 284), filled, with the first tick `M453.2,274.2 L454.4,273 L456.2,274.8 L459.6,270.8 L460.8,272 L456.2,277.2 Z`; the texts `Saved` and `Total shown` are at (468, 278) and (468, 293). The tally `2 of 2` is at (452, 311): `260 + 6 + 15 x 2 + 4 + 11`. The row is `12 + 15 x 2 + 4 + 14 = 60` high; the result chip `passed` (`ceil(6 x 0.65 x 11 + 8) = 51`, so 77 wide) is at (892, 266) with its dot at (898, 272) and its word at (910, 280). Row 2 starts at 320 and is 60 high: the second box (452, 344) is empty and the tally is `1 of 2`; the chip `failed` is 72 wide at (892, 326). The table ends at 380. The caption `2 scenarios: passed 1, failed 1; 2 stakeholders` is at (32, 404) (`380 + 24`), `estimate(caption, 13) + 16 = 375.65` wide. `rendering-validation-plan.test.mjs` recomputes the columns, band, chips, head, rows, boxes, ticks, chips, results and caption of this and of every other case from the chapter and compares them with the committed scenes.
