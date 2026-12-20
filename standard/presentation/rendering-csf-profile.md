# Rendering: cybersecurity current and target profile

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`csfProfile` in `graph-profiles.ts`, with the levels, the rows, the gap words, the caption and the checks in `profiles/src/csf.ts`) and the conformance cases whose names
begin `csf-` (cases 1384 to 1410). It applies to the profile `csf.profile@1`, whose rules are in `standard/codex/CSF-RULES.md`. A profile record lists the outcomes the author chose, and for each
the current state, the target state, the evidence and the improvement action, **as the author wrote them**. The picture never certifies anything, never scores or rates maturity, never says that a profile
is complete and never supplies or checks an outcome catalogue. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: columns and
rows grow, nothing is cut.

## 1. The input

In a view of `csf.profile@1`:

- The view options `csf_profile`, `csf_levels` and `csf_note` (text, trimmed): sections 3 and 5.
- An element with the role `object` is an **outcome**, in the order written (an `x_csf.kind` other than `outcome` is an error but the element is still an outcome). Its title is the outcome statement. `x_csf.outcome` (the identifier), `function`, `category`, `current`, `target`, `evidence`, `action` and `note` are text, trimmed.
- An element with the role `note` is a **note of the drawing** (section 8). The profile has no relation; other connects are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text, rounded up to a whole number.

## 3. Levels, states, gaps, headings and the caption

- The **levels** are `csf_levels` split at every semicolon, each name trimmed, empty names dropped; `n` is how many. Two texts are **the same** when they are equal ignoring capital letters, spaces at both ends and repeated spaces.
- A **state** (`current` or `target`) is **at level k** (from 0) when it is the same as the k-th level name, the first one when a name repeats. Otherwise (missing, not a level, or no levels at all) it has **no level**.
- The **gap** of an outcome is `below target` when both states have a level and the current one is lower, `at target` when equal, `above target` when higher, and nothing (blank) when either state has no level.
- A **heading** stands above an outcome when its function text is not empty and is not the same as the function text of the outcome before it (the first outcome counts as having an empty function before it): the heading shows the function **as written** on this outcome. An outcome with an empty function that follows an outcome with a function has a heading of the fixed words `No function written`; an outcome with an empty function that follows another one with none has no heading.
- The **caption** is `n outcomes: b below target, a at target, o above target (u unset)`, where `n` counts the outcomes, `b`, `a` and `o` the outcomes with that gap word, and `u` the outcomes with a blank gap. A zero count is left out of the list, the parentheses and the number in them are left out when `u` is 0, and `1 outcome` stands for one outcome. When no outcome has a gap word nothing follows the count, except the unset part: `0 outcomes`, `2 outcomes (2 unset)`.
- The **name** shown in a Current or Target cell is the level name as written in `csf_levels` when the state has a level, otherwise the state text as written (nothing when it is missing).

## 4. The columns

Six columns, left to right: **Outcome**, **Current**, **Target**, **Gap**, **Evidence**, **Action**. The **ladder** is `stripW = 12 n - 2` wide when `n > 0` (`n` boxes 10 wide, 2 apart), 0 otherwise.

- Outcome: at least 220, and `widest(heading, 11) + 12`, and for every outcome `widest(x, size) + 12` for the identifier (13), the statement (12), `Category: ` and the category (11) and the note (11).
- Current and Target (both **the same width**): at least 120, and `stripW + 12`, `widest("Current", 11) + 12`, and `widest(name, 12) + 12` for every name shown in either column.
- Gap: at least 96, and `widest("Gap", 11) + 12`, and `max(whole(w, 12)) + 12 + 12` over the three words `below target`, `at target` and `above target` (so that a gap word is never wrapped; the second 12 is room for the bold weight).
- Evidence and Action: at least 160, and `widest(heading, 11) + 12`, and `widest(word, 12) + 12` for every word the column holds.

`tableW` is the sum. When `widest(function, 13) + 12` (or of `No function written`) for some heading is wider than `tableW`, the **Outcome column grows by the difference**. The columns stand side by side from `left`.

## 5. The band

The band is drawn when `csf_profile`, a level, or `csf_note` is written. Its width is `bandW = max(tableW, 360, widest(profile, 16) + 24, widest(note, 13) + 24, chipW + 24)` for every chip (below). Its text area is `bandW - 24` wide, starting 12 from `left`.

- **The profile name** is wrapped at the text area (16, bold 700, 20 per line); the first baseline is 8 + 16 below the top of the band.
- **The ladder of names** follows the name, 4 below it. Each level name is a **chip**: a rounded rectangle (radius 6, fill `#ffffff`, outline `#cbd5e1` 1 wide) with the name wrapped at 184 (12, 15 per line), `width = widest line (rounded up) + 16`, `height = max(24, 10 + 15 x lines)`. Chips stand left to right in the order of the levels from the left of the text area; between two neighbours on a line there are 18, holding an **arrow**: the path `M x-15,cy H x-3` (no fill, outline in the box ink of section 10, 1.5 wide) and a filled triangle `M x-2,cy L x-7,cy-3 L x-7,cy+3 Z`, where `x` is the left of the later chip and `cy` the middle of its line. A chip that would pass the right edge of the text area (`x + 18 + width > text area`) starts a new line of chips, 6 below the tallest chip of the line before, with no arrow. A line of chips is as high as its tallest chip. The lines of a name are 8 from the left of the chip, the first baseline `5 + 12` below its top, then 15 per line.
- **The note** follows, 4 below the ladder, wrapped at the text area (13, 17 per line), the first baseline 13 below its start.

The height is `8 + (the heights of the blocks present: 20 x name lines, the height of the ladder, 17 x note lines) + 4 per gap between blocks + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top). The head starts 16 under the band (at `top` when there is no band).

## 6. The head, the heading rows and the rows

- **The head** is one row of six cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide) at the column positions, `max(28, 12 + 14 x lines)` high, where `lines` is the most lines a heading takes when wrapped at its column width minus 12 (11, bold 700, 14 per line); a line is 6 from the left of its cell, the first baseline `6 + 11` below its top.
- **A heading row** (section 3) is a rounded rectangle across the whole table (radius 4, fill `#f1f5f9`, outline `#94a3b8` 1 wide), `max(28, 12 + 17 x lines)` high, the text wrapped at `tableW - 12` (13, bold 700, 17 per line), 6 from the left, the first baseline `6 + 13` below its top.
- **An outcome row** starts where the heading row (or the previous row) ended. Its six cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for Outcome, `#ffffff` for the others) as wide as their columns. Every text is wrapped at the column width minus 12 and starts 6 from the left of its cell:
  - Outcome: the identifier (13, bold 700, 17 per line), then the statement (12, 15 per line), then `Category: ` and the category followed by the note (11, opacity 0.75, 14 per line, one block); the first baseline is `6 + 13` below the top.
  - Current and Target: the name (12, 15 per line; first baseline `6 + 12`), then the ladder (section 7).
  - Gap: the gap word (12, bold 600). Evidence and Action: the text (12, 15 per line).
- **The row height** is the largest of 28, `12 + 17 x idLines + 15 x titleLines + 14 x (categoryLines + noteLines)`, `12 + 15 x lines + (4 when lines > 0) + 10` for a Current or Target cell (`12 + 15 x lines` when `n = 0`) and `12 + 15 x lines` for each of Gap, Evidence and Action; `lines` is the number of lines the cell's text takes (0 for no text).

## 7. The ladder boxes

In a Current or Target cell the ladder stands 4 below the last line of the name (at `top + 6` when there is none), its left 6 from the left of the cell. Box k (from 0) is a rounded rectangle 10 by 10 (radius 1, outline 1 wide in the box ink of section 10) at `x = cell left + 6 + 12 k`. It is **filled** with the box ink (section 10) when the state has a level and `k` is not above it, and **empty** (no fill) otherwise: a state with no level gives `n` empty boxes. The ladder is the same in the Current and the Target cell, so the two can be compared by eye.

## 8. The caption and the notes

- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the table, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the wider of band and table, from `y = 64`, 220 wide, 20 apart.

## 9. A worked example: `csf-worked`

The profile `Demo`, the levels `none; some; full` (`n = 3`: `stripW = 34`) and three outcomes: `A-1` Govern some to full, `A-2` Govern full to full and `B-1` Protect full to some. The widths stay at their minima except Gap: `whole("above target", 12) = ceil(0.65 x 11 x 12 + 0.4 x 12 + 8) = 99`, so `gapW = 99 + 12 + 12 = 123`; the columns are `220, 120, 120, 123, 160, 160` and `tableW = 903`.

The chips are `none` (`ceil(0.65 x 4 x 12 + 8) = 40`, so `40 + 16 = 56` wide), `some` (56) and `full` (`ceil(0.4 x 2 x 12 + 0.65 x 2 x 12 + 8) = 34`, so 50 wide), each 25 high (`max(24, 10 + 15)`), at x = 44, 118 and 192 (the width of the one before plus 18), with an arrow before the second and the third chip at `y = 108.5`. The band is `8 + 20 + 4 + 25 + 8 = 65` high, `903` wide; the head starts at `64 + 65 + 16 = 145` and is 28 high; the first heading row (`Govern`) starts at 173 and is `max(28, 12 + 17) = 29` high.

Row `A-1` starts at 202: identifier and one statement line make `12 + 17 + 15 = 44`; the ladder cells need `12 + 15 + 4 + 10 = 41`; the row is 44 high. Its states: `some` is level 1, `full` level 2, so the Current ladder is two filled boxes and one empty (at x = 258, 270, 282; y = 227 = 202 + 6 + 15 + 4) and the Target ladder is three filled boxes; the gap is `below target`. Row `A-2` starts at 246 (`full`, `full`: `at target`), the heading `Protect` at 290 (29 high), row `B-1` at 319 (`full` to `some`: `above target`) and ends at 363. The caption is `3 outcomes: 1 below target, 1 at target, 1 above target`, at (32, 387), `estimate(caption, 13) + 16 = 443.25` wide. `rendering-csf-profile.test.mjs` recomputes the columns, band, chips, head, headings, rows, ladder boxes and caption of this and of every other case from the chapter and compares them with the committed scenes.

## 10. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. So the pale fills of this chapter become the background or the surface, the text takes the ink of the theme and the outlines of the cells are kept. A box filled with the theme's own ink would be mapped to the surface and vanish, so under a theme marked dark the ladder boxes and the chip arrows are drawn with the **accent** of the theme (a mid-tone the mapping leaves alone; its outline is then mapped to the rule colour) and under any other theme with the ink `#1e293b`. Filled and empty boxes therefore stay different in every theme. `csf-dark` is `csf-full` under the night theme and has the same geometry.
