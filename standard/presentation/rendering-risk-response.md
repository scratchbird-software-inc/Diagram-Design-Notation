# Rendering: risk response plan

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`rrpPlan` in `graph-profiles.ts`, with the levels, the rows, the Change words, the caption and the checks in `profiles/src/rrp.ts`) and the conformance cases whose names
begin `rrp-` (cases 1461 to 1488). It applies to the profile `rrp.plan@1`, whose rules are in `standard/codex/RRP-RULES.md`. A plan record lists the risks the author chose to plan for and, for each,
the response, the owner, the trigger, the actions, the assessment before and after, who accepted what is left and the evidence, **as the author wrote them**. The picture never accepts a residual risk for anyone,
never runs or schedules a remedy, never scores a risk and never says that a plan is adequate. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**:
columns and rows grow, nothing is cut.

## 1. The input

In a view of `rrp.plan@1`:

- The view options `rrp_plan`, `rrp_levels` and `rrp_note` (text, trimmed): sections 3 and 5.
- An element with the role `object` is a **plan**, in the order written (an `x_rrp.kind` other than `plan` is an error but the element is still a plan). Its title is the risk statement. `x_rrp.id`, `response`, `owner`, `trigger`, `actions`, `before`, `after`, `accepted_by`, `evidence`, `status` and `note` are text, trimmed.
- An element with the role `note` is a **note of the drawing** (section 8). The profile has no relation; other connects are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text, rounded up to a whole number.

## 3. Levels, assessments, the Change word, the numbers and the caption

- The **levels** are `rrp_levels` split at every semicolon, each name trimmed, empty names dropped; `n` is how many. Two texts are **the same** when they are equal ignoring capital letters, spaces at both ends and repeated spaces.
- An **assessment** (`before` or `after`) is **at level k** (from 0) when it is the same as the k-th level name, the first one when a name repeats. Otherwise (missing, not a level, or no levels at all) it has **no level**.
- The **Change word** of a plan is `lower` when both assessments have a level and `after` is below `before`, `same` when they are equal, `higher` when `after` is above, and nothing (blank) when either has no level.
- The **number** of a plan is its place in the order written, from 1.
- The **actions** are `actions` split at every semicolon, each item trimmed, empty items dropped; each is one **action**.
- The **caption** is `n plans: m mitigate, a avoid, t transfer, c accept, e escalate; r lower, s same, h higher`, where `n` counts the plans and each other number the plans with that response (in that order) or that Change word. A zero count is left out of its list, `1 plan` stands for one plan, a plan with a missing or unknown response counts only in `n`, and the `;` and the Change list are left out when no plan has a Change word (`0 plans`, `1 plan: 1 mitigate`).
- The **name** shown in a Before or After cell is the level name as written in `rrp_levels` when the assessment has a level, otherwise the text as written (nothing when it is missing).

## 4. The columns

Twelve columns, left to right: **No.**, **Risk**, **Response**, **Owner**, **Trigger**, **Actions**, **Before**, **After**, **Change**, **Accepted by**, **Evidence**, **Status**, at least `44, 220, 112, 110, 160, 200, 120, 120, 72, 130, 180, 90` wide. Each is also at least `widest(heading, 11) + 12`, and the **ladder** is `stripW = 12 n - 2` wide when `n > 0` (`n` boxes 10 wide, 2 apart), 0 otherwise.

- No.: `whole(count of plans, 13) + 12`.
- Risk: `widest(x, size) + 12` for the identifier (13), the statement (12) and the note (11).
- Response: `whole(word, 11) + 26 + 12` for every response written (the chip, section 7).
- Owner, Trigger, Accepted by, Evidence, Status: `widest(word, 12) + 12` for every word the column holds.
- Actions: `10 + widest(word, 12) + 12` for every word of every action (10 is the room of the bullet).
- Before and After: `stripW + 12` and `widest(name, 12) + 12` for every name shown in the column.
- Change: `whole("higher", 12) + 12`.

`tableW` is the sum. The columns stand side by side from `left`. Before and After are **not** forced to the same width (each takes its own words).

## 5. The band

The band is drawn when `rrp_plan`, a level, or `rrp_note` is written. Its width is `bandW = max(tableW, 360, widest(plan, 16) + 24, widest(note, 13) + 24, chipW + 24)` for every chip (below). Its text area is `bandW - 24` wide, starting 12 from `left`.

- **The plan name** is wrapped at the text area (16, bold 700, 20 per line); the first baseline is 8 + 16 below the top of the band.
- **The ladder of names** follows the name, 4 below it. Each level name is a **chip**: a rounded rectangle (radius 6, fill `#ffffff`, outline `#cbd5e1` 1 wide) with the name wrapped at 184 (12, 15 per line), `width = widest line (rounded up) + 16`, `height = max(24, 10 + 15 x lines)`. Chips stand left to right in the order of the levels from the left of the text area; between two neighbours on a line there are 18, holding an **arrow**: the path `M x-15,cy H x-3` (no fill, outline in the box ink of section 9, 1.5 wide) and a filled triangle `M x-2,cy L x-7,cy-3 L x-7,cy+3 Z`, where `x` is the left of the later chip and `cy` the middle of its line. A chip that would pass the right edge of the text area (`x + 18 + width > text area`) starts a new line of chips, 6 below the tallest chip of the line before, with no arrow. A line of chips is as high as its tallest chip. The lines of a name are 8 from the left of the chip, the first baseline `5 + 12` below its top, then 15 per line.
- **The note** follows, 4 below the ladder, wrapped at the text area (13, 17 per line), the first baseline 13 below its start.

The height is `8 + (the heights of the blocks present: 20 x name lines, the height of the ladder, 17 x note lines) + 4 per gap between blocks + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top). The head starts 16 under the band (at `top` when there is no band).

## 6. The head and the rows

- **The head** is one row of twelve cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide) at the column positions, `max(28, 12 + 14 x lines)` high, where `lines` is the most lines a heading takes when wrapped at its column width minus 12 (11, bold 700, 14 per line); a line is 6 from the left of its cell, the first baseline `6 + 11` below its top.
- **A plan row** starts where the head (or the previous row) ended. Its twelve cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for No. and Risk, `#ffffff` for the others) as wide as their columns. Every text is wrapped at the column width minus 12 and starts 6 from the left of its cell:
  - No.: the number (13, bold 700), the first baseline `6 + 13` below the top.
  - Risk: the identifier (13, bold 700, 17 per line), then the statement (12, 15 per line), then the note (11, opacity 0.75, 14 per line); the first baseline is `6 + 13` below the top.
  - Response: the chip (section 7).
  - Owner, Trigger, Accepted by, Evidence, Status: the text (12, 15 per line; first baseline `6 + 12`).
  - Actions: every action in order. A bullet `•` (12) stands at the cell's left text edge (6 from the left of the cell) on the first line of the action; the lines of the action (wrapped at the column width minus 12 minus 10, 12, 15 per line) start **16** from the left of the cell. The next action starts on the line after the last line of the one before.
  - Before and After: the name (12, 15 per line; first baseline `6 + 12`), then the ladder (section 7).
  - Change: the word (12, bold 600; first baseline `6 + 12`).
- **The row height** is the largest of 28, `12 + 17 x idLines + 15 x titleLines + 14 x noteLines`, 32 when a response is written (the chip), `12 + 15 x (all action lines)`, `12 + 15 x lines + (4 when lines > 0) + 10` for a Before or After cell (`12 + 15 x lines` when `n = 0`) and `12 + 15 x lines` for each of the text cells; `lines` is the number of lines the cell's text takes (0 for no text).

## 7. The response chip and the ladder boxes

The **response chip** is a rounded rectangle at (cell left + 6, row top + 6), `whole(word, 11) + 26` wide and 20 high (radius 10, fill `#ffffff`, outline 1.5 wide), with a dot (an ellipse 8 by 8 at 6 right and 6 below the chip's top left, filled and outlined in the same colour) and the word (11, bold 700) 18 from the chip's left and 14 below its top. The colour is `#16a34a` for mitigate, `#dc2626` for avoid, `#2563eb` for transfer, `#d97706` for accept, `#8b5cf6` for escalate and `#94a3b8` for any other word. The chip is white because a pale fill with light text would vanish under a dark theme.

In a Before or After cell the ladder stands 4 below the last line of the name (at `top + 6` when there is none), its left 6 from the left of the cell. Box k (from 0) is a rounded rectangle 10 by 10 (radius 1, outline 1 wide in the box ink of section 9) at `x = cell left + 6 + 12 k`. It is **filled** with the box ink when the assessment has a level and `k` is not above it, and **empty** (no fill) otherwise: an assessment with no level gives `n` empty boxes. The ladder is the same in both cells so the two can be compared by eye.

## 8. The caption and the notes

- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the table, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the wider of band and table, from `y = 64`, 220 wide, 20 apart.

## 9. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. A box filled with the theme's own ink would be mapped to the surface and vanish, so under a theme marked dark the ladder boxes and the chip arrows are drawn with the **accent** of the theme (a mid-tone the mapping leaves alone) and under any other theme with the ink `#1e293b`. The response chips are white with a mid-tone outline and dot, so they stay readable in every theme. `rrp-dark` is `rrp-full` under the night theme and has the same geometry.

## 10. A worked example: `rrp-worked`

The plan `Demo`, the levels `low; medium; high` (`n = 3`: `stripW = 34`) and three plans: `R-1` mitigate, `high` to `low`, two actions; `R-2` accept, `low` to `low`, accepted by Cleo; `R-3` avoid, `medium` to `low`, one action. Every column stays at its minimum, so the columns are `44, 220, 112, 110, 160, 200, 120, 120, 72, 130, 180, 90` and `tableW = 1558`.

The chips are `low` (`ceil(0.4 x 12 + 0.65 x 2 x 12 + 8) = 29`, so `29 + 16 = 45` wide), `medium` (68) and `high` (53), each 25 high (`max(24, 10 + 15)`), at x = 44, 107 and 193 (the width of the one before plus 18), with an arrow before the second and the third chip at `y = 108.5`. The band is `8 + 20 + 4 + 25 + 8 = 65` high and `1558` wide (at (32, 64)); the head starts at `64 + 65 + 16 = 145` and is 28 high.

Row 1 starts at 173: the Risk cell holds `R-1` (17) and the statement `The shop could run out of stock` wrapped into two lines (30), so `12 + 17 + 30 = 59`; the Actions cell needs `12 + 15 x 2 = 42`; the ladder cells `12 + 15 + 4 + 10 = 41`; the row is 59 high. Its chip is at (302, 179), `whole("mitigate", 11) + 26` wide. The Before ladder (`high`, level 2) has three filled boxes and the After ladder (`low`, level 0) one filled box and two empty, so the Change word is `lower`. Rows 2 (starts 232, `low` to `low`: `same`) and 3 (starts 276, `medium` to `low`: `lower`) are 44 high, and the table ends at 320. The caption is `3 plans: 1 mitigate, 1 avoid, 1 accept; 2 lower, 1 same`, at (32, 344), `estimate(caption, 13) + 16 = 420.5` wide. `rendering-risk-response.test.mjs` recomputes the columns, band, chips, head, rows, response chips, ladder boxes and caption of this and of every other case from the chapter and compares them with the committed scenes.
