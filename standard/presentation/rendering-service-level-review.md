# Rendering: service-level review

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`slrReview` in `graph-profiles.ts`, with the observations, the results, the margins, the gauge ranges, the caption and the checks in `profiles/src/slr.ts`) and the conformance cases whose names
begin `slr-` (cases 1598 to 1623). It applies to the profile `slr.review@1`, whose rules are in `standard/codex/SLR-RULES.md`. A service-level review shows the objectives an author wrote down, the measurement
window of each, the observations the author supplied and the **explicit comparison** of each observation with its target, **as the author wrote them**. The picture never reads or interprets a contract, never computes a penalty,
credit or fee, never ranks suppliers, and never says that a service is good or bad beyond the fixed words `met` and `missed`. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: columns and rows grow, nothing is cut.

## 1. The input

In a view of `slr.review@1`:

- The view options `slr_review`, `slr_agreement` and `slr_note` (text, trimmed): section 5.
- An element with the role `object` is an **objective**, in the order written, numbered 1, 2, 3 (an `x_slr.kind` of `objective`, or no kind; any other kind is an error, and the element is drawn like any other). Its title is the objective as written.
  `x_slr.id`, `service`, `window`, `measure`, `unit` and `note` are text, trimmed. `x_slr.target`, `observed`, `good`, `total`, `min` and `max` are numbers; `x_slr.goal` is a word.
- An element with the role `note` is a **note of the drawing** (section 8). The profile has no relation; other connects are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text, rounded up to a whole number.
A number is **shown** with at most 4 decimals and trailing zeros removed (`42.123456` is `42.1235`, `1.50` is `1.5`, `-0` is `0`).

## 3. The calculations

These are the only calculations. **Rounding.** Every number that is compared, and the computed percentage, is first rounded to 12 significant digits, so that `0.1 + 0.2` (which is 0.30000000000000004) is `0.3`.

**The observation.** It is `observed` when that is written as a finite number; or, when `good` and `total` are written, **good / total x 100** (each rounded to 12 significant digits, the quotient times 100 rounded again), drawn with the words `computed from good / total`.
**There is no observation** (and no marker, no result and no margin; the written `observed`, `good` and `total` are still drawn as written, section 4) when anything about it is wrong: `observed` and `good` or `total` together, only one of `good` and `total`, a `good` or `total` or `observed` that is not a finite number, a negative `good`, a `total` that is not above 0, or a `good` above the `total`
(each of these is an error). The **unit** is the written `unit`; a computed observation with no `unit` has the unit `%`; an observed number with no `unit` has none.

**The result.** The **goal** is one of the words `atleast` and `atmost`. With a target, a goal and an observation: the result is `met` when the goal is `atleast` and `observation >= target`, or the goal is `atmost` and `observation <= target`; otherwise `missed`.
**A value exactly on the target is `met`.** With no target, no goal (or a goal that is not one of the two words), or no observation there is **no result**.

**The margin.** `observation - target`, rounded to 12 significant digits, with the unit of the observation. It is **shown** with an explicit sign: `+` before a positive margin and `-` before a negative one, then the absolute value shown; a margin that is zero (the two numbers are equal at 12 significant digits) is shown as `0` with no sign.
A margin that is not zero but shows as zero (for example `-0.0000333333`, which is `-0` at 4 decimals) keeps its sign. There is no margin when the target or the observation is missing; the margin does not need a goal.

**The gauge range.** `min` is the written `min`, or 0. `max` is the written `max`, or the **nice maximum** of the largest of 0, the target and the observation (those that are written): the step is the smallest of `1`, `2` and `5` times a power of ten (tried in the order 1, 2, 5 for the powers `10^(floor(log10(largest)) - 1)` upward) for which `ceil(largest / step)` is at most 5, and the maximum is `step x max(1, ceil(largest / step))` (1 when the largest is 0).
So the largest 42 gives 50, 99.95 gives 100, 800 gives 800 and 0.62 gives 0.8. When `min` is not less than `max` the objective has **no range** (an error). An objective has a **gauge** when it has a target, an observed number, a `good`, a `min` or a `max` (written as numbers or not).

**A position** of a number `v` is `(v - min) / (max - min)` clamped to 0 to 1. An observation with a position clamped (it is below `min` or above `max`) is **off scale**.

**The caption** is `n objectives` followed, when some count is not zero, by `: ` and the counts `m met` and `x missed` (those that are not zero, in this order, separated by `, `). `1 objective` stands for one; with none it is `0 objectives`.
An objective with no result is counted only in `n`. There is no percentage of objectives met, no average, no weighting and no overall verdict.

## 4. The columns

The table has the columns **No.**, **Objective**, **Window**, **Target**, **Observed**, **Gauge**, **Result**, **Margin** and **Note**, at least `44, 210, 120, 110, 140, 240, 100, 90, 180` wide. Each column is also at least `widest(heading, 11) + 12`.

A **chip** (section 7) for a word is `whole(word, 11) + 26` wide. The **target text** is the symbol `>=` (goal `atleast`) or `<=` (goal `atmost`; for any other goal word the word as written, and nothing when no goal is written), a space, the target shown and, after a space, the unit; a target that is not a number is the text as written, with no symbol.
The **observed text** is the observation shown, a space and the unit; when there is no observation it is the `observed` as written (a number or text, with no unit), or nothing when none is written. The **good line** is `good ` and the good number shown when the observation is computed, and, when there is no observation, `good ` and the `good` as written; the **total line** is the same with `total`; each is left out when nothing is written. The **margin text** is the margin shown (section 3), a space and the unit. The **service line** is `Service: ` and the service, the **measure line** is `Measure: ` and the measure; each is left out when nothing is written.

- No.: `whole(count, 13) + 12`.
- Objective: `widest(x, 13) + 12` for the identifier, `widest(x, 12) + 12` for the title and `widest(x, 11) + 12` for the service line and the measure line.
- Window: `widest(x, 12) + 12`.
- Target: `widest(target text, 12) + 12`.
- Observed: `widest(observed text, 12) + 12`; also `widest(x, 11) + 12` for the good line and the total line and, when the observation is computed, `whole(computed from good / total, 11) + 12`.
- Gauge: `whole(label, 11) + 12` for every gauge label (section 7).
- Result: the chip width of the word plus 12.
- Margin: `widest(margin text, 12) + 12`. Note: `widest(x, 12) + 12`.

`T` is the sum of the columns. The columns stand side by side from `left`.

## 5. The band

The band is drawn when `slr_review`, `slr_agreement` or `slr_note` is written. Its width is `bandW = max(T, 360, widest(review, 16) + 24, widest(agreement line, 13) + 24, widest(note, 13) + 24)`. Its text area is `bandW - 24` wide, starting 12 from `left`.

- **The name** (`slr_review`) is wrapped at the text area (16, bold 700, 20 per line); the first baseline is 8 + 16 below the top of the band.
- The **lines** follow, 4 below the name: the agreement line `Agreement: ` and `slr_agreement` (when written), then the note, each wrapped at the text area (13, 17 per line), the first baseline 13 below the start.

The height is `8 + (20 x name lines) + (17 x lines) + 4 when both are present + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top). The head starts 16 under the band (at `top` when there is no band).

## 6. The head

**The head** is one row of cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide) at the column positions, `max(28, 12 + 14 x lines)` high, where `lines` is the most lines a heading takes when wrapped at its column width minus 12 (11, bold 700, 14 per line);
a line is 6 from the left of its cell, the first baseline `6 + 11` below its top.

## 7. The rows

A row starts where the head (or the previous row) ended. Its nine cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for No. and Objective, `#ffffff` for the others) as wide as their columns. Every text is wrapped at the column width minus 12 and starts 6 from the left of its cell:

- No.: the number (13, bold 700; first baseline `6 + 13`).
- Objective: the identifier (13, bold 700, 17 per line; first baseline `6 + 13`), then the title (12, 15 per line), then the service line and the measure line (11, opacity 0.75, 14 per line); each block starts where the one above ended.
- Window, Target, Margin and Note: the text (12, 15 per line; first baseline `6 + 12`).
- Observed: the observed text (12, 15 per line), then, when computed, the words `computed from good / total`, then the good line and the total line (11, opacity 0.75, 14 per line; the first baseline is `6 + 15 x observed lines + 11`). The good and total lines are also drawn, without the words, when the numbers cannot be used.
- Result: the chip, at (cell left + 6, row top + 6).
- Gauge: below.

**A chip** for a word stands at (x, y): a rounded rectangle `whole(word, 11) + 26` by 20 (radius 10, fill `#ffffff`, outline 1.5 wide), an ellipse 8 by 8 at (x + 6, y + 6) (fill and outline 1 wide), and the word (11, bold 700) at (x + 18, y + 14).
The colour of the outline and the dot is `met` `#16a34a` and `missed` `#dc2626`. The chip is white and the word takes the ink of the theme, so that it reads on a light and on a dark surface (section 9).

**The gauge cell.** With a gauge, `barW` is the column width minus 12, the bar is at `x = cell left + 6` and `barY = row top + 6 + 14`.

1. The **track** is a rounded rectangle `barW` by 10 (radius 3, fill `#ffffff`, outline `#94a3b8` 1 wide) at (bar x, barY).
2. With a range and an observation, when its position `f` is above 0, the **filled part** is a rounded rectangle `f x barW` by 10 (radius `min(3, width / 2)`, fill the **bar colour**, no outline) at (bar x, barY).
3. With a range and a target that lies within `min` to `max`, the **target tick** is a rectangle 2 by 16 at `x = bar x + position x barW - 1`, `y = barY - 3`, no outline, filled `#8b5cf6`.
4. With a range and an observation, the **marker** is the filled triangle `M mx,barY-1 L mx-5,barY-9 L mx+5,barY-9 Z` (bar colour, no outline), where `mx = bar x + f x barW`; the observation is clamped to the bar by its position. An **off scale** observation also has the words `off scale`
   (11, opacity 0.75, baseline `barY - 3`), ending 8 left of the marker when the observation is above the maximum (`mx - 8 - whole(words, 11)`) and starting 8 right of it when it is below the minimum.
5. The **labels** (11, opacity 0.75) stand under the bar. They are, in this order: the minimum and the maximum shown (or, with no range, the words `no scale`), then `target ` followed by the target shown, when a target is written as a number;
   a target outside the range adds ` (off scale)` to its label and has no tick. A label is `w = whole(label, 11)` wide and starts at `x0` from the bar's left: the minimum, the words `no scale` and a target below the range at 0; the maximum and a target above the range at `barW - w`;
   a target within the range at `min(max(position x barW - w / 2, 0), barW - w)`. A label goes on the first line (numbered from 0) on which no label already placed has `x0 < its right + 6` and `x0 + w > its left - 6`; its baseline is `barY + 10 + 5 + 11 + 14 x line`.
   `labelLines` is one more than the highest line used.

The **gauge height** is `6 + 14 + 10 + 5 + 14 x labelLines + 6`; an objective with no gauge has none. A gauge with no observation has no filled part and no marker.

The **row height** is the largest of 28, `12 + 17 x identifier lines + 15 x title lines + 14 x (service lines + measure lines)`, `12 + 15 x lines` for Window, Target, Margin and Note, `12 + 15 x observed lines + 14 x (the lines of the words, the good line and the total line)`, the gauge height and 32 when there is a chip (`12 + 20`).

## 8. The caption and the notes

- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the last row, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the widest block (`max(bandW, T)`), from `y = 64`, 220 wide, 20 apart.

## 9. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept.
A bar filled with the theme's own ink would be mapped to the surface and vanish, so under a theme marked dark the **bar colour** (the filled part and the marker) is the **accent** of the theme (a mid-tone the mapping leaves alone), and under any other theme it is the ink `#1e293b`.
The chips are white with a mid-tone outline and dot, so they keep their colours and their words take the ink of the theme. The target tick and the dots are filled shapes with no outline and not lines, because the dark-surface and the high-contrast mappings recolour lines (any line below 7:1 against the surface takes the rule colour).
`slr-dark` is a review under the night theme and has the same geometry as the light picture of the same content.

## 10. A worked example: `slr-worked`

The review `Demo`, with three objectives. `S-1` `Pages answer quickly`, window `Month`, unit `ms`, target 800, goal `atmost`, `observed` 742. `S-2` `Few errors`, window `Month`, unit `%`, target 0.5, goal `atmost`, `observed` 0.62.
`S-3` `Site is up`, window `Month`, target 99.9, goal `atleast`, `good` 43178, `total` 43200, `min` 99, `max` 100.

**The columns.** Every column stays at its minimum except Observed: `S-3` is computed, so the words `computed from good / total` need `whole(words, 11) + 12 = 181 + 12 = 193`. The columns are `44, 210, 120, 110, 193, 240, 100, 90, 180` (`T = 1287`)
and stand at x = 32, 76, 286, 406, 516, 709, 949, 1049 and 1139.

**The band** is `1287` wide, with the name `Demo` (one line): `8 + 20 + 8 = 36` high, at (32, 64). The head starts at `64 + 36 + 16 = 116` and is 28 high; row 1 starts at 144.

**The observations.** `S-1` and `S-2` are typed in: 742 and 0.62. `S-3` is computed: `43178 / 43200 = 0.99949074074...`, times 100 is `99.949074074...`, rounded to 12 significant digits `99.9490740741`, with the unit `%` (none is written).

**The results.** `S-1`: `742 <= 800` is true, so `met`; the margin is `742 - 800 = -58`, shown `-58 ms`. `S-2`: `0.62 <= 0.5` is false, so `missed`; the margin is `0.62 - 0.5 = 0.12` (rounded to 12 digits), shown `+0.12 %`.
`S-3`: `99.9490740741 >= 99.9` is true, so `met`; the margin is `99.9490740741 - 99.9 = 0.0490740741`, shown at 4 decimals as `+0.0491 %`.

**The ranges.** `S-1`: the largest of 0, 800 and 742 is 800; the powers start at `10^1`: step 10 gives `ceil(80) = 80`, step 20 gives 40, step 50 gives 16; at `10^2`, step 100 gives 8 and step 200 gives `ceil(4) = 4`, so the step is 200 and the maximum `200 x 4 = 800`: the range is 0 to 800.
`S-2`: the largest is 0.62; the powers start at `10^-2`: step 0.01 gives 62, 0.02 gives 31, 0.05 gives 13; at `10^-1`, step 0.1 gives 7 and step 0.2 gives `ceil(3.1) = 4`, so the maximum is `0.2 x 4 = 0.8`: the range is 0 to 0.8. `S-3` has the written range 99 to 100.
The positions of the observations: `742 / 800 = 0.9275`, `0.62 / 0.8 = 0.775` and `(99.9490740741 - 99) / (100 - 99) = 0.9490740741`; of the targets: `1`, `0.5 / 0.8 = 0.625` and `0.9`.

**Row 1 (`S-1`)** is 69 high (144 to 213): the gauge has two label lines, `6 + 14 + 10 + 5 + 28 + 6 = 69`. `barW = 240 - 12 = 228`, the bar is at x = 715 and `barY = 144 + 6 + 14 = 164`: the track is (715, 164, 228, 10).
The filled part is `0.9275 x 228 = 211.47` wide; the marker is `M926.47,163 L921.47,155 L931.47,155 Z`. The target tick is 2 by 16 at `x = 715 + 228 - 1 = 942`, `y = 161`. The labels: `0` (width 16) at x0 = 0, `800` (width 30) at `228 - 30 = 198`
and `target 800` (width 77) at `min(228 - 38.5, 228 - 77) = 151`, which touches `800`, so it goes on line 1. The baselines are `164 + 10 + 5 + 11 = 190` (line 0) and 204 (line 1): `0` at (715, 190), `800` at (913, 190), `target 800` at (866, 204).
The chip `met` is `whole(met, 11) + 26 = 30 + 26 = 56` wide, at (955, 150); its dot is at (961, 156) and its word at (973, 164). The text: the number `1` at (38, 163), `S-1` at (82, 163), the title at (82, 179), `Month` at (292, 162), `<= 800 ms` at (412, 162), `742 ms` at (522, 162) and `-58 ms` at (1055, 162).

**Row 2 (`S-2`)** starts at 213 and is 55 high (213 to 268): one label line, `6 + 14 + 10 + 5 + 14 + 6 = 55`. The labels: `0` at 0, `0.8` (width 27) at `228 - 27 = 201` and `target 0.5` (width 74) at `0.625 x 228 - 37 = 105.5`; they are far enough apart to share line 0 (baseline 259).
The filled part is `0.775 x 228 = 176.7` wide, the tick is at `715 + 142.5 - 1 = 856.5`, and the chip is `missed` with a red dot.

**Row 3 (`S-3`)** starts at 268 and is 69 high (268 to 337): the observed cell has the number `99.9491 %` and under it the three small lines `computed from good / total`, `good 43178` and `total 43200`: `12 + 15 + 14 x 3 = 69`, the same as the gauge with two label lines.
The labels: `99` (width 23) at 0, `100` (width 30) at 198 and `target 99.9` (width 82) at `min(0.9 x 228 - 41, 228 - 82) = 146`, which touches `100`, so it is on line 1. The filled part is `0.9490740741 x 228 = 216.389` wide; the tick is at `715 + 205.2 - 1 = 919.2`.

**The caption** is `3 objectives: 2 met, 1 missed`, at (32, 361) (`337 + 24`), `estimate(caption, 13) + 16` wide, with the text at (40, 380).

`rendering-service-level-review.test.mjs` recomputes the observations, the results, the margins, the ranges, the positions, the columns, the band, the head, the rows, the gauge labels, the ticks, the markers, the chips and the caption of this and of every other case from the chapter and compares them with the committed scenes.
