# Rendering: AI risk assessment

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`airRisk` in `graph-profiles.ts`, with the stages, the stakeholders, the risks, the numbers, the caption and the checks in `profiles/src/air.ts`) and the conformance cases whose names
begin `air-` (cases 1411 to 1436). It applies to the profile `air.risk@1`, whose rules are in `standard/codex/AIR-RULES.md`. A record lists the AI system, its purpose, its lifecycle stages, the
stakeholders and the risks the author identified, each with the evaluation, the response and the action, **as the author wrote them**. The picture never judges a system safe, fair or legally compliant,
never scores or ranks a risk, never says that the list of risks is complete and never supplies or checks the catalogue of a framework. Every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2. **Every authored text is drawn**: columns and rows grow, nothing is cut.

## 1. The input

In a view of `air.risk@1`:

- The view options `air_system`, `air_purpose`, `air_stages` and `air_note` (text, trimmed): sections 3 and 5.
- An element with the role `object` and `x_air.kind` `stakeholder` is a **stakeholder**, in the order written; its title is the stakeholder or group and `x_air.interest` is text, trimmed.
- Any other element with the role `object` is a **risk**, in the order written (a missing kind, `risk`, or an unknown kind, which is an error but still a risk). Its title is the risk statement; `x_air.stakeholders` (a list), `stage`, `framework`, `evaluation`, `response`, `action`, `status` and `note` are text, trimmed.
- An element with the role `note` is a **note of the drawing** (section 9). The record has no relation; other connects are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text, rounded up to a whole number.

## 3. Lists, numbers and the caption

- A **list** (`air_stages` and `x_air.stakeholders`) is split at every semicolon, each item trimmed, empty items dropped.
- The **risk number** is its place among the risks, from 1, in the order written (stakeholders are not counted).
- The **response** of a risk is **known** when it is one of the fixed lowercase words `mitigate`, `accept`, `transfer`, `avoid`, `monitor` (compared exactly after trimming); otherwise it is drawn as written (and a missing one is not drawn).
- The **caption** is `n risks: m mitigate, a accept, t transfer, v avoid, o monitor; s stakeholders`, where `n` counts the risks, the five counts are in that fixed order with the risks of each known word, `s` counts the stakeholders. A zero count is left out of the list, the colon and the list are left out when no risk has a known response, `1 risk` stands for one risk and `1 stakeholder` for one stakeholder. Examples: `3 risks: 1 mitigate, 1 accept, 1 monitor; 2 stakeholders`, `2 risks; 2 stakeholders`, `0 risks; 0 stakeholders`.

There is no score, rank, level, percentage, coverage or completeness statement.

## 4. The columns

Nine columns, left to right: **No.**, **Risk**, **Stakeholders**, **Stage**, **Framework**, **Evaluation**, **Response**, **Action**, **Status**, with the base widths `44, 220, 140, 100, 120, 200, 112, 180, 96`. Each column is its base width, or more when one word it holds (or its heading at size 11) is wider than the room for text, which is `width - 12`:

- No.: `whole(n, 13) + 12`, where n is the number of risks.
- Risk: `widest(title, 12) + 12` and `widest(note, 11) + 12` for every risk.
- Stakeholders, Stage, Framework, Evaluation and Action: `widest(word, 12) + 12` for every word of the column (every name of the list for Stakeholders).
- Response: `whole(word, 11) + 26 + 12` for every response written, known or not (the chip of section 8 is `whole(word, 11) + 26` wide).
- Status: `widest(word, 12) + 12` for every word, and `whole(in progress, 12) + 12 = 100` always, so that the fixed word `in progress` is never wrapped.

`tableW` is the sum. The columns stand side by side from `left`.

## 5. The band

The band is drawn when `air_system`, `air_purpose` or `air_note` is written. Its width is `bandW = max(tableW, 360, widest(system, 16) + 24, widest(purpose, 13) + 24, widest(note, 11) + 24)` and also at least the width of every stage box and every stakeholder chip (sections 6 and 7). Its text area is `bandW - 24` wide, starting 12 from `left`.

- **The system** is wrapped at the text area (16, bold 700, 20 per line); the first baseline is 8 + 16 below the top of the band.
- **The purpose** follows, 4 below the system, wrapped at the text area (13, 17 per line), the first baseline 13 below its start.
- **The note** follows, 4 below the purpose, wrapped at the text area (11, opacity 0.75, 14 per line), the first baseline 11 below its start.

The height is `8 + (the heights of the blocks present: 20 x system lines, 17 x purpose lines, 14 x note lines) + 4 per gap between blocks + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top). The next block starts 16 under the band (at `top` when there is no band).

## 6. The strip of stages

Drawn only when `air_stages` names at least one stage (and not highlighted for any risk: it is the same for every risk). It starts at `y`, with the label `Lifecycle stages` (11, bold 700) at `x = left`, first baseline `y + 11`. The boxes start at `by = y + 14 + 4`.

- Each stage name, in the order written, is a **box**: a rounded rectangle (radius 6, fill `#ffffff`, outline `#1d4ed8` 1.5 wide) with the name wrapped at 184 (12, 15 per line), `width = widest line (rounded up) + 16`, `height = max(24, 10 + 15 x lines)`; the text is 8 from the left of the box, the first baseline `5 + 12` below its top.
- Boxes stand left to right from `left`; between two neighbours on a line there are 18, holding an **arrow**: the path `M x-15,cy H x-3` (no fill, outline 1.5 wide in the arrow ink of section 11) and a filled triangle `M x-2,cy L x-7,cy-3 L x-7,cy+3 Z` (the same ink), where `x` is the left of the box after the arrow and `cy` the middle of that box.
- A box that would end to the right of `bandW` (that is, `cx + 18 + width` greater than `bandW`, from `left`) starts a new line, 6 below the tallest box of the line before, with no arrow before it.

The strip is `14 + 4 + (the height of its lines)` high, and the next block starts 16 below it.

## 7. The stakeholder chips

Drawn only when there is at least one stakeholder. The label `Stakeholders` (11, bold 700) stands at `left`, first baseline `y + 11`; the chips start at `y + 14 + 4`.

- A **chip** is a rounded rectangle (radius 6, fill `#ffffff`, outline `#cbd5e1` 1 wide). The title is wrapped at 184 (12, bold 600, 15 per line, first baseline `8 + 12` below the top, 8 from the left); the interest is wrapped at 184 (11, opacity 0.75, 14 per line) from 2 below the last title line. `width = widest line of either (rounded up) + 16`, `height = max(28, 16 + 15 x title lines + (2 + 14 x interest lines when there is an interest))`.
- Chips stand left to right from `left`, 8 apart, in the order written; a chip that would end to the right of `bandW` starts a new line, 8 below the tallest chip of the line before.

The next block starts 16 below the last line of chips.

## 8. The head, the rows and the response chips

- **The head** is one row of nine cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide) at the column positions, `max(28, 12 + 14 x lines)` high, where `lines` is the most lines a heading takes when wrapped at its column width minus 12 (11, bold 700, 14 per line); a line is 6 from the left of its cell, the first baseline `6 + 11` below its top.
- **A risk row** starts where the head (or the previous row) ended. Its nine cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for No. and Risk, `#ffffff` for the others) as wide as their columns. Every text is wrapped at the column width minus 12 and starts 6 from the left of its cell:
  - No.: the number (13, bold 700), first baseline `6 + 13` below the top.
  - Risk: the title (12, 15 per line; first baseline `6 + 12`), then the note (11, opacity 0.75, 14 per line, 11 below the end of the title lines).
  - Stakeholders: the names as written in the risk, **one list item after the other**, each wrapped (12, 15 per line).
  - Stage, Framework, Evaluation, Action and Status: the text as written (12, 15 per line; first baseline `6 + 12`). The stage is drawn as written whether or not it is one of the stages of the strip.
  - Response: the **chip** (below), when a response is written.
- **The response chip** is a rounded rectangle (radius 10, fill `#ffffff`, outline 1.5 wide) `whole(word, 11) + 26` wide and 20 high, at (cell left + 6, row top + 6). Inside it a **dot** (an ellipse 8 by 8, 6 from the left and 6 from the top of the chip) is filled with the colour of the word and the word (11, bold 700) starts 18 from the left of the chip, first baseline 14 below its top. The outline and the dot have the same colour: `mitigate` `#16a34a`, `accept` `#d97706`, `transfer` `#2563eb`, `avoid` `#dc2626`, `monitor` `#8b5cf6`; a response that is not one of the five words has `#94a3b8`. The chip is white with a coloured outline, not a coloured fill, because a pale fill with light text vanishes under a dark theme (section 11).
- **The row height** is the largest of 28, `12 + 15 x titleLines + 14 x noteLines`, `12 + 15 x (the lines of all the stakeholder names)`, `12 + 15 x lines` for each of Stage, Framework, Evaluation, Action and Status, and 32 (`12 + 20`) when a response is written; `lines` is the number of lines the cell's text takes (0 for no text).

## 9. The caption and the notes

- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the table, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the wider of band and table, from `y = 64`, 220 wide, 20 apart.

## 10. A worked example: `air-worked`

The system `Demo`, the purpose `Sorts mail`, the stages `design; run`, the stakeholders `Ana` (interest `Reads the mail`) and `Ben`, and three risks: 1 `Mail is lost` (Ana, run, mitigate, open), 2 `Wrong folder` (Ana and Ben, design, accept, done) and 3 `Sorting is slow` (Ben, run, monitor, no status). The widths stay at their minima except Status: `whole(in progress, 12) = ceil(6.65 x 12 + 8) = 88`, so the column is `88 + 12 = 100`; the columns are `44, 220, 140, 100, 120, 200, 112, 180, 100` and `tableW = 1216`.

The band is `8 + 20 + 4 + 17 + 8 = 57` high and `1216` wide (at (32, 64)). The strip starts at `64 + 57 + 16 = 137`: the label has its baseline at 148; `design` is `ceil((5 x 0.65 + 0.4) x 12 + 8) = ceil(51.8) = 52` for the word, so `52 + 16 = 68` wide, and `run` is `ceil(0.65 x 3 x 12 + 8) = 32`, so `32 + 16 = 48` wide, each 25 high (`max(24, 10 + 15)`), at x = 32 and 118 (the width of the first plus 18) from `by = 137 + 14 + 4 = 155`, with one arrow before the second box at `cy = 155 + 12.5 = 167.5`: the path `M103,167.5 H115` and the triangle `M116,167.5 L111,164.5 L111,170.5 Z`. The strip is `14 + 4 + 25 = 43` high. The chips start at `137 + 43 + 16 = 196` (the label `Stakeholders` at baseline 207) and at `y = 214`: `Ana` is `ceil(estimate(Reads the mail, 11)) + 16 = 98 + 16 = 114` wide and `16 + 15 + 2 + 14 = 47` high, `Ben` (no interest) `32 + 16 = 48` wide and `16 + 15 = 31` high, 8 apart. The head starts at `214 + 47 + 16 = 277` and is 28 high.

Row 1 starts at 305. Its response chip is `whole(mitigate, 11) + 26 = 60 + 26 = 86` wide, so the Response column needs `86 + 12 = 98`, under its base 112; the chip is at (862, 311), its dot at (868, 317) and the word at (880, 325); the row is `max(28, 12 + 15, 12 + 20) = 32` high. Row 2 starts at 337: the two stakeholder names are two lines, `12 + 30 = 42`, so the row is 42 high; its stakeholders are `Ana` and `Ben` on two lines, its stage `design` is the first box of the strip but is not marked. Row 3 starts at 379 and is 32 high (no status: the last cell is empty); it ends at 411. The caption is `3 risks: 1 mitigate, 1 accept, 1 monitor; 2 stakeholders`, at (32, 435), `estimate(caption, 13) + 16 = 438.7` wide. `rendering-ai-risk.test.mjs` recomputes the columns, band, stage boxes, chips, head, rows, response chips and caption of this and of every other case from the chapter and compares them with the committed scenes.

## 11. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. So the pale fills of this chapter become the background or the surface, the text takes the ink of the theme and the outlines of the cells are kept. The **response chip** is white (so it becomes the surface colour and the word takes the ink of the theme) and its outline and its dot are mid-tones that the mapping leaves alone, so each word keeps its colour on a light and on a dark surface. The **arrows** of the strip are drawn with the **accent** of the theme under a theme marked dark (a mid-tone the mapping leaves alone) and with the ink `#1e293b` under any other theme. `air-dark` is `air-full` under the night theme and has the same geometry.
