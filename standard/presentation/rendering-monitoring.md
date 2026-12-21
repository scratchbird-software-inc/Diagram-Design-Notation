# Rendering: monitoring snapshot

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`monBoard` in `graph-profiles.ts`, with the states, the freshness words, the gauge ranges, the events, the counts and the checks in `profiles/src/mon.ts`) and the conformance cases whose names
begin `mon-` (cases 1539 to 1569). It applies to the profile `mon.board@1`, whose rules are in `standard/codex/MON-RULES.md`. A monitoring snapshot shows what a set of named sources reported at one moment,
how each reading compares with the thresholds the author wrote, how old each reading was, and the events the author lists, **as the author wrote them**. The picture ingests nothing, stores no time series, sends no alert, takes no action
and never says that a system is healthy or broken beyond the fixed words `ok`, `warning` and `critical`. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**:
columns and rows grow, nothing is cut.

## 1. The input

In a view of `mon.board@1`:

- The view options `mon_board`, `mon_asof` and `mon_note` (text, trimmed) and `mon_stale` (a number): sections 3 and 5.
- An element with the role `object` and an `x_mon.kind` of `source`, or no kind, is a **source**, in the order written. Its title is its identity as written. `x_mon.value`, `age`, `warn`, `crit`, `min` and `max` are numbers; `unit`, `observed`, `bad` and `note` are text, trimmed.
- An element with the role `object` and `x_mon.kind` `event` is an **event**, in the order written. Its title is the event message. `x_mon.time`, `source`, `severity` and `note` are text, trimmed.
- An element with any other kind is **not understood** (an error): it is listed under a last heading (section 8) and counted nowhere.
- An element with the role `note` is a **note of the drawing** (section 9). The profile has no relation; other connects are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text, rounded up to a whole number.
A number is **shown** with at most 4 decimals and trailing zeros removed (`42.123456` is `42.1235`, `1.50` is `1.5`, `-0` is `0`).

## 3. States, freshness, gauge ranges, positions and the caption

**Rounding.** Every number that is compared is first rounded to 12 significant digits, so that `0.1 + 0.2` is `0.3`.

**The state of a source.** A source with a value, a usable `bad` word (`above`, `below` or none, which is `above`) and at least one of `warn` and `crit` has a state; every other source has none.

- With `bad` above: `critical` when `crit` is written and `value >= crit`; otherwise `warning` when `warn` is written and `value >= warn`; otherwise `ok`.
- With `bad` below: `critical` when `crit` is written and `value <= crit`; otherwise `warning` when `warn` is written and `value <= warn`; otherwise `ok`.

A value exactly on a threshold is therefore the worse state. A number that is not a finite number (text, for example) counts as not written.

**Freshness.** With `mon_stale` above 0 and an `age` that is not negative, the word is `stale` when `age > mon_stale` and `fresh` otherwise. With no `mon_stale`, no `age` or a negative `age`, there is no word.

**The gauge range.** `min` is the written `min`, or 0. `max` is the written `max`, or the **nice maximum** of the largest of 0, the value, `warn` and `crit` (those that are written): the step is the smallest of `1`, `2` and `5` times a power of ten (tried in the order 1, 2, 5 for the powers `10^(floor(log10(largest)) - 1)` upward) for which `ceil(largest / step)` is at most 5, and the maximum is `step x max(1, ceil(largest / step))` (1 when the largest is 0). So the largest 42 gives 50, 85 gives 100, 7 gives 8 and 1240 gives 1500. When `min` is not less than `max` the source has **no range**. A source has a **gauge** when it has a value, `warn`, `crit`, `min` or `max` (written as numbers or not).

**A position** of a number `v` is `(v - min) / (max - min)` clamped to 0 to 1. A value with a position clamped (it is below `min` or above `max`) is **off scale**.

**The caption** is `n sources` followed, when some count is not zero, by `: ` and the counts `o ok`, `w warning`, `c critical` and `s stale` (those that are not zero, in this order, separated by `, `), then, when there are events, `; e events`. `1 source` and `1 event` stand for one. With no source and some events the caption is `e events`; with neither it is `0 sources`. A source counts as `ok`, `warning` or `critical` by its state, as `stale` by its freshness word; sources with no state are counted only in `n`. Elements that are not understood are counted nowhere.

## 4. The columns

The **Sources** table has the columns **Source**, **Value**, **Gauge**, **Age** and **Note**, at least `190, 100, 240, 110, 180` wide. The **Events** table has **Time**, **Severity**, **Source** and **Event**, at least `130, 112, 170, 360` wide. Each column is also at least `widest(heading, 11) + 12`. Both tables are sized from their columns even when one of them has no row.

A **chip** (section 7) for a word is `whole(word, 11) + 26` wide. The **value text** of a source is its value shown (or the text written, for a value that is not a number) followed by a space and the `unit`, with nothing for what is missing; the **age text** is the age shown, a space and `min` (or the text written, for an age that is not a number).

- Source: `widest(x, 12) + 12` for the title and `widest(x, 11) + 12` for the observed time.
- Value: `widest(value text, 12) + 12`.
- Gauge: the chip width of the state word and `whole(label, 11)` for every gauge label (section 7), each plus 12.
- Age: `widest(age text, 12) + 12` and the chip width of the freshness word plus 12.
- Note, Time, Source and Event (events): `widest(text, 12) + 12`; the note of an event `widest(text, 11) + 12`.
- Severity: the chip width of the severity word as written, plus 12.

`sT` and `eT` are the sums of the two tables. The columns stand side by side from `left`.

## 5. The band

The band is drawn when `mon_board`, `mon_asof`, `mon_stale` or `mon_note` is written. Its width is `bandW = max(sT, eT, 360, widest(board, 16) + 24, widest(asof line, 13) + 24, widest(stale line, 13) + 24, widest(note, 13) + 24)`. Its text area is `bandW - 24` wide, starting 12 from `left`.

- **The name** (`mon_board`) is wrapped at the text area (16, bold 700, 20 per line); the first baseline is 8 + 16 below the top of the band.
- The **lines** follow, 4 below the name: the as-of line `As of ` and `mon_asof` (when written), the stale line `Stale after ` and the number shown and ` min` (when `mon_stale` is a number above 0), then the note, each wrapped at the text area (13, 17 per line), the first baseline 13 below the start.

The height is `8 + (20 x name lines) + (17 x lines) + 4 when both are present + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top). The first heading starts 16 under the band (at `top` when there is no band).

## 6. Headings and heads

- A **section heading** is its text (`Sources` or `Events`; 15, bold 700), at x = left, first baseline 15 below its top; it takes `15 + 9 = 24`. When its section has no entry it is followed by the words `none written` (12, opacity 0.75) at x = left + 12, baseline `15 + 9 + 14` below the top of the heading, and takes 22 more. `Sources` starts where the band ends plus 16; `Events` starts 16 below the last row of the Sources table (or its heading).
- **A head** is one row of cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide) at the column positions, `max(28, 12 + 14 x lines)` high, where `lines` is the most lines a heading takes when wrapped at its column width minus 12 (11, bold 700, 14 per line); a line is 6 from the left of its cell, the first baseline `6 + 11` below its top.

## 7. The rows of the Sources table

A row starts where the head (or the previous row) ended. Its five cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for Source, `#ffffff` for the others) as wide as their columns. Every text is wrapped at the column width minus 12 and starts 6 from the left of its cell:

- Source: the title (12, 15 per line; first baseline `6 + 12`), then the observed time (11, opacity 0.75, 14 per line), whose first baseline is `6 + 15 x title lines + 11`.
- Value: the value text (12, 15 per line; first baseline `6 + 12`).
- Age: the age text (12, 15 per line), then, 4 below its last line, the freshness chip.
- Note: the text (12, 15 per line).
- Gauge: below.

**A chip** for a word stands at (x, y): a rounded rectangle `whole(word, 11) + 26` by 20 (radius 10, fill `#ffffff`, outline 1.5 wide), an ellipse 8 by 8 at (x + 6, y + 6) (fill and outline 1 wide), and the word (11, bold 700) at (x + 18, y + 14). The colour of the outline and the dot is `ok` and `fresh` `#16a34a`, `warning` and `stale` `#d97706`, `critical` `#dc2626`, `info` `#3b82f6`; a word that is not one of these (an unknown severity) is `#94a3b8`. The chip is white and the word takes the ink of the theme, so that it reads on a light and on a dark surface (section 10).

**The gauge cell.** `gaugeTop = 6 + 24 when the source has a state, 6 otherwise`. With a gauge, `barW` is the column width minus 12, the bar is at `x = cell left + 6` and `barY = row top + gaugeTop + 14`. The state chip stands at (cell left + 6, row top + 6).

1. The **track** is a rounded rectangle `barW` by 10 (radius 3, fill `#ffffff`, outline `#94a3b8` 1 wide) at (bar x, barY).
2. With a range and a value, when the value's position `f` is above 0, the **filled part** is a rounded rectangle `f x barW` by 10 (radius `min(3, width / 2)`, fill the **bar colour**, no outline) at (bar x, barY).
3. With a range, each of `warn` and `crit` that lies within `min` to `max` has a **tick**: a rectangle 2 by 16 at `x = bar x + position x barW - 1`, `y = barY - 3`, no outline, filled `#d97706` for `warn` and `#dc2626` for `crit`.
4. With a range and a value, the **marker** is the filled triangle `M mx,barY-1 L mx-5,barY-9 L mx+5,barY-9 Z` (bar colour, no outline), where `mx = bar x + f x barW`; the value is clamped to the bar by its position. An **off scale** value also has the words `off scale` (11, opacity 0.75, baseline `barY - 3`), ending 8 left of the marker when the value is above the maximum (`mx - 8 - whole(words, 11)`) and starting 8 right of it when it is below the minimum.
5. The **labels** (11, opacity 0.75) stand under the bar. They are, in this order: the minimum and the maximum shown (or, with no range, the words `no scale`), then `warn ` and `crit ` followed by the number shown, for each that is written; a threshold outside the range adds ` (off scale)` to its label and has no tick. A label is `w = whole(label, 11)` wide and starts at `x0` from the bar's left: the minimum, the words `no scale` and a threshold below the range at 0; the maximum and a threshold above the range at `barW - w`; any other threshold at `min(max(position x barW - w / 2, 0), barW - w)`. A label goes on the first line (numbered from 0) on which no label already placed has `x0 < its right + 6` and `x0 + w > its left - 6`; its baseline is `barY + 10 + 5 + 11 + 14 x line`. `labelLines` is one more than the highest line used.

The **gauge height** is `gaugeTop + 14 + 10 + 5 + 14 x labelLines + 6`; a source with no gauge has none. A source with a gauge but no value has no filled part and no marker. A source with a value that is not a number has no filled part and no marker either; its text is drawn in the Value cell.

The **row height** is the largest of 28, `12 + 15 x title lines + 14 x observed lines`, `12 + 15 x value lines`, the gauge height, `12 + 15 x age lines + (24 when there is a freshness chip)` and `12 + 15 x note lines`.

## 8. The Events table and the elements that are not understood

An event row starts where the head (or the previous row) ended. Its four cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for Time, `#ffffff` for the others), texts as in section 7:

- Time: the text (12, 15 per line; first baseline `6 + 12`).
- Severity: the chip of the word as written (at (cell left + 6, row top + 6)); nothing when no severity is written.
- Source: the text as written (12, 15 per line).
- Event: the message (12, 15 per line), then the note (11, opacity 0.75, 14 per line; first baseline `6 + 15 x message lines + 11`).

The row height is the largest of 28, `12 + 15 x lines` for Time and for Source, 32 when there is a severity, and `12 + 15 x message lines + 14 x note lines`.

An element that is not understood is listed after the Events table, 16 below it, under the heading `Kind not understood` (as section 6): each on lines of `title (kind written: kind)` wrapped at the width of the wider block minus 24 (12, 15 per line), the first baseline `2 + 12` below the top, taking `4 + 15 x lines`.

## 9. The caption and the notes

- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the last block, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the widest block (`wide = max(bandW, sT, eT)`), from `y = 64`, 220 wide, 20 apart.

## 10. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. A bar filled with the theme's own ink would be mapped to the surface and vanish, so under a theme marked dark the **bar colour** (the filled part and the marker) is the **accent** of the theme (a mid-tone the mapping leaves alone), and under any other theme it is the ink `#1e293b`. The chips are white with a mid-tone outline and dot, so they keep their colours and their words take the ink of the theme. The ticks and the dots are filled shapes with no outline and not lines, because the dark-surface and the high-contrast mappings recolour lines (any line below 7:1 against the surface takes the rule colour). `mon-dark` is a snapshot under the night theme and has the same geometry as the light picture of the same content.

## 11. A worked example: `mon-worked`

The snapshot `Demo`, as of `noon`, `mon_stale` 10, with two sources and one event. `cpu`: value 42, unit `%`, age 4, `warn` 70, `crit` 90. `disk free`: value 18, unit `GB`, age 12, `warn` 25, `crit` 10, `bad` below. The event `Disk cleaned`: time `11:55`, source `Disk Free`, severity `info`. Every column stays at its minimum, so the Sources columns are `190, 100, 240, 110, 180` (`sT = 820`) and the Events columns `130, 112, 170, 360` (`eT = 772`).

**The band** is `820` wide (`max(820, 772, 360, 74, 66, 75, 24)`), with the name `Demo` (one line), the lines `As of noon` and `Stale after 10 min`: `8 + 20 + 34 + 4 + 8 = 74` high, at (32, 64). The heading `Sources` starts at `64 + 74 + 16 = 154` (baseline 169); the head starts at 178 and is 28 high; row 1 starts at 206.

**States.** `cpu`: with `bad` above, `42 >= 90` and `42 >= 70` are false, so the state is `ok`; `4 > 10` is false, so it is `fresh`. `disk free`: with `bad` below, `18 <= 10` is false but `18 <= 25` is true, so it is `warning`; `12 > 10`, so it is `stale`.

**The ranges.** `cpu`: the largest of 0, 42, 70 and 90 is 90; the powers start at `10^0`: step 1 gives `ceil(90) = 90`, step 2 gives 45 and step 5 gives 18, all above 5; at `10^1`, step 10 gives 9 and step 20 gives `ceil(4.5) = 5`, so the step is 20 and the maximum `20 x 5 = 100`: the range is 0 to 100. `disk free`: the largest is 25: step 1 gives 25, step 2 gives 13, step 5 gives `ceil(5) = 5`, so the step is 5 and the maximum 25: the range is 0 to 25. The positions: `cpu` `42 / 100 = 0.42`, `warn` 0.7, `crit` 0.9; `disk free` `18 / 25 = 0.72`, `warn` `25 / 25 = 1`, `crit` `10 / 25 = 0.4`.

**Row 1 (`cpu`).** The state chip `ok` is `whole(ok, 11) + 26 = 23 + 26 = 49` wide at (328, 212); its dot is at (334, 218) and its word at (346, 226). `gaugeTop = 30`, so `barY = 206 + 30 + 14 = 250` and `barW = 240 - 12 = 228`: the track is (328, 250, 228, 10). The filled part is `0.42 x 228 = 95.76` wide; the marker is `M423.76,249 L418.76,241 L428.76,241 Z` (`mx = 328 + 95.76`). The ticks are 2 by 16 at `x = 328 + 159.6 - 1 = 486.6` (warn, amber) and `328 + 205.2 - 1 = 532.2` (crit, red), `y = 247`. The labels: `0` (width 16) at x0 = 0, `100` (width 30) at `228 - 30 = 198`, `warn 70` (width 56) at `159.6 - 28 = 131.6` (its right end 187.6 is more than 6 from 198, so it stays on line 0) and `crit 90` (width 53) at `min(205.2 - 26.5, 228 - 53) = 175`, which would touch both `warn 70` and `100`, so it goes on line 1. The baselines are `250 + 10 + 5 + 11 = 276` (line 0) and 290 (line 1): `0` at (328, 276), `warn 70` at (459.6, 276), `100` at (526, 276), `crit 90` at (503, 290). Two lines give a gauge height of `30 + 14 + 10 + 5 + 28 + 6 = 93`, the largest of the row, so the row is 93 high (206 to 299). The age text `4 min` is at (568, 224) and the chip `fresh` (`44 + 26 = 70` wide) at (568, 231); the title `cpu` at (38, 224) and the value text `42 %` at (228, 224).

**Row 2 (`disk free`)** starts at 299. Its range is 0 to 25: the labels are `0` at 0, `25` (width 23) at 205, `warn 25` at `min(228 - 28, 228 - 56) = 172` (touching `25`, so on line 1) and `crit 10` at `91.2 - 26.5 = 64.7` on line 0. Its filled part is `0.72 x 228 = 164.16` wide and the tick of `warn` is at the right end of the bar. Two lines again: the row is 93 high (299 to 392). The age chip is `stale`.

**The events.** The heading `Events` starts at `392 + 16 = 408`; its head at 432; the row (432 + 28 = 460) is `max(28, 27, 32, 27, 27) = 32` high: the chip `info` is at (168, 466). The source `Disk Free` matches `disk free` (ignoring capitals), so there is no diagnostic. The caption is `2 sources: 1 ok, 1 warning, 1 stale; 1 event`, at (32, 516), `estimate(caption, 13) + 16 = 347.05` wide, with the text at (40, 535).

`rendering-monitoring.test.mjs` recomputes the states, the freshness words, the ranges, the positions, the columns, the band, the heads, the rows, the gauge labels, the ticks, the markers, the chips and the caption of this and of every other case from the chapter and compares them with the committed scenes.
