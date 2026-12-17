# Rendering: scenario boards

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`scenBoard` in `graph-profiles.ts`, with the rows, the differences and the checks in `profiles/src/scen.ts`) and the conformance cases whose names begin
`scen-` (cases 971 to 988). It applies to the profile `scen.board@1`, whose rules are in `standard/codex/SCEN-RULES.md`. A scenario board puts a baseline and several
named scenarios side by side as columns; the rows are the assumptions, the supplied measures and the narratives. The only values worked out are the plain differences of
each scenario's measures from the baseline's, and a caption. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `scen.board@1`:

- An element with the role `container` is a **column**. `x_scen.kind` is `baseline` or `scenario`; `x_scen.owner` and `x_scen.note` (text) are optional. Its members (written indented under it) are
  its **entries**, in the order written. A kind that is missing, unknown or an entry kind gives a column with no tag (and no differences).
- An element with the role `object` is an **entry**. `x_scen.kind` is `assumption`, `measure` or `narrative`; any other kind (or none) puts it in the group **Other entries**. Optional `x_scen.owner` and `x_scen.note`.
  An **assumption** has `x_scen.label` (the element's title when absent) and `x_scen.value` (text, or a number written as it is). A **measure** has `x_scen.label`, `x_scen.value` (a number) and an optional `x_scen.unit`.
  A **narrative** has `x_scen.text` (the element's title when absent). An entry that no column holds is **loose**: all loose entries stand in one more column after the others, titled `No column`, drawn with a dashed outline and no tag.
- The **baseline** is the first column of kind `baseline`. A column inside another column is drawn as a column, after those written before it.
- An element with the role `note` is a **note** (section 9).

The **rows**. In each group the rows are the labels in the order of first appearance when the columns are read left to right and each column top to bottom. The same label written twice in one column and group makes a second row of
that label: the n-th occurrence in a column stands on the n-th row of that label. All narratives of a column stand in one cell of the single row `Narrative`, in the order written. Groups are drawn in the order
Assumptions, Measures, Narratives, Other entries, and a group with no row is not drawn at all.

The **frame** is the view's content area, with its top left at (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32`.

## 2. Counting text

As in `rendering-strategy-map.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`,
and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words is one empty line, which draws nothing.
**No text is ever left out for lack of room**: a cell wraps its text and its row grows.

## 3. Columns

The row-label column is **156** wide, at `x = 32`. Each board column is **216** wide with **8** between neighbours and between the label column and the first: board column `i` (from 0) is at `x = 32 + 156 + 8 + 224 i = 196 + 224 i`.
The whole table is `tableW = 156 + 224 n` wide for `n` columns (the loose column counts). The padding inside every box is **8**, so the limit for text in a board cell is `216 − 16 = 200`, and in the label column `156 − 16 = 140`.

## 4. The headers

All headers are at `y = 64` and all take the same height. The text of a header is the title wrapped at size 14 (line height 18, weight 600) into `t` lines, drawn at `(x + 8, 64 + 8 + 14 + 18 j)`; then the small lines,
wrapped at size 11 (line height 14, opacity 0.7): the tag (`Baseline` or `Scenario`, none for any other column), `Owner: ` and the owner, and the note, together `k` lines, drawn at `(x + 8, 64 + 8 + 18 t + 4 + 11 + 14 j)`.
The height of one header is `8 + 18 t + (4 + 14 k when k > 0) + 8`; every header is as high as the highest, at least **48**: `headH = max(48, the heights)`.
A header is a rounded rectangle (radius 6) at `(x, 64, 216, headH)`: the baseline's is filled `#eff6ff`, outlined `#64748b`, 1.5 wide; a scenario or any other column is filled `#f1f5f9`, outlined `#94a3b8`, 1 wide; the loose column is filled `#ffffff` and dashed (`6 4`).

## 5. Group bars, rows and cells

The first group bar is at `y = 64 + headH + 8`. A **group bar** is a rounded rectangle (radius 4) `(32, y, tableW, 26)`, filled `#e2e8f0`, outlined `#94a3b8`, 1 wide, with the group's name at `(40, y + 18)`, size 13, weight 600.
The first row of the group is **4** below the bar (`y + 26 + 4`). A row has a label cell and one cell per column; its height is
`max(32, 8 + 16 u + 8, the height of every cell)` where `u` is the lines of the label.

- The **label cell** is a rounded rectangle (radius 4) `(32, y, 156, height)`, filled `#f8fafc`, outlined `#cbd5e1`, 1 wide. The label is wrapped at size 12 (line height 16) with the limit 140 and drawn at `(40, y + 8 + 12 + 16 j)`, weight 600.
  The row of narratives is labelled `Narrative`.
- A **board cell** is a rounded rectangle (radius 4) `(x, y, 216, height)`, filled `#ffffff`, outlined `#cbd5e1`, 1 wide. Its content is a list of **blocks**, one for each entry in it (several only on the row of narratives), with **6** between blocks;
  a cell with no entry has the one text `-` at `(x + 8, y + 8 + 12)`, size 12, opacity 0.7. The height of a cell is `8 + the heights of the blocks + 6 × (blocks − 1) + 8`.
- A **block** is drawn from a cursor `c` that starts at `y + 8`. Its main text is wrapped at size 12 (limit 200, line height 16), line `j` at `(x + 8, c + 12 + 16 j)`. The main text is the value as written (a measure also has a space and its unit after the value; a narrative is its text); with
  no text it is `-`. Then `c = c + 16 × lines`. In the cell of a **scenario** column on a **measure** row, the **difference** is the next line, `(x + 8, c + 12)`, size 12, weight 600, and `c = c + 16`. Then the small lines, wrapped at size 11 (limit 200, line height 14, opacity 0.7): `Owner: ` and the
  entry's owner, and its note, line `j` at `(x + 8, c + 4 + 11 + 14 j)`; they add `4 + 14 k` to the block when `k > 0`.

Rows are stacked top to bottom **4** apart; after the last row of a group the next group bar comes **12** below the row (that is, 8 more than the usual 4). `bottom` is the bottom of the last row.

## 6. The difference

For a measure row and a scenario column, with `s` the scenario's number and `b` the baseline's number on the same row (the baseline's cell of the same occurrence of the label): `d = s − b` rounded to **4** decimals (`toFixed(4)`, then read back as a number, so trailing zeros and a `-0` disappear).
The text is `0` when `d` is zero; otherwise `+` or `-` (a hyphen) followed by the size of `d` in the shortest decimal form (`+16500`, `-4200`, `+1.75`). It is `-` when either side is absent, when there is no baseline, or when a value is not a finite number.
When the unit of the scenario's measure is not equal to the unit of the baseline's (compared as written, an absent unit being the empty text) a space and `?` follow the number (`+16500 ?`); the `-` alone never has a mark. The baseline column and every column that is not of kind `scenario` show no difference line.
Nothing else is computed from the numbers: no percentage, no sum, no ranking, no best or worst.

## 7. The caption

A rounded rectangle `(32, bottom + 24, estimate + 16, 28)`, radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, with the text at `(40, bottom + 24 + 19)`, size 13, weight 600, where `estimate` is the estimate of the text at size 13. The text is
`n scenarios, a assumptions, m measures` (`1 scenario`, `1 assumption`, `1 measure` when the number is 1): `n` counts the columns of kind `scenario`, `a` the assumption rows and `m` the measure rows. With no row at all `bottom` is the bottom of the headers.

## 8. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change. No colour says anything about a scenario, a difference or a measure:
a positive, a negative and a zero difference are drawn alike.

## 9. Notes

A note stands at `x = 32 + tableW + 24`, `y = 64`, 220 wide and as high as the note (its own height); the next note is 20 below.

## 10. What the drawing does not say

The board does not say that a scenario is likely, true, good or bad. It has no probability, no forecast and no model: a measure is a number the author wrote. The warnings and errors of the rules file are diagnostics; the picture is the same with or without them.

## 11. Worked examples, recomputed by a test

All come from the conformance cases `scen-*`, tested by `rendering-scenario.test.mjs`, which recomputes every position and text below from this chapter, not from the code.

1. **A baseline and three scenarios** (`scen-full`). Every title is one line and every header has a tag, so each header is `8 + 18 + 4 + 14 + 8 = 52` high and `headH = 52`; the four columns are at `x = 196, 420, 644, 868` and `tableW = 156 + 4 × 224 = 1052`.
   The first group bar is at `y = 64 + 52 + 8 = 124`. Its first row, `Rent`, is at `y = 154`: `Two shops, the new one by the station` wraps to two lines in the second column, so the row is `8 + 32 + 8 = 48` high and the next row, `Staff` (all one line, `8 + 16 + 8 = 32`),
   is at `154 + 48 + 4 = 206`; `Delivery` is at `242`, 48 high (a scenario wrote it, the baseline cell is `-`). The next group bar is at `242 + 48 + 12 = 302`: `Measures`, whose rows are 48 high because a scenario cell is the value and the difference (`58500 euros` and `+16500`:
   `58500 − 42000 = 16500`), at `332`, `384` and `436`. `Bread thrown away` gives `8.25 − 6.5 = 1.75`, so `+1.75`, and `6.5 − 6.5` gives `0`; `Orders a month` gives `1190 − 1200 = -10`. The quiet year has no waste or orders measure, so those cells are `-`. The `Narratives` bar is at `496` and its row at `526`, 64 high
   (`Orders are placed the night before, so we bake only what is ordered.` takes three lines: `8 + 48 + 8`), so `bottom = 590` and the caption box is at `(32, 614, 315.85, 28)` with the text `3 scenarios, 3 assumptions, 3 measures` at `(40, 633)`.
2. **The smallest board** (`scen-baseline-only`): a baseline and one assumption; no scenario, so the caption is `0 scenarios, 1 assumption, 0 measures`, and nothing is wrong.
3. **Differences** (`scen-differences`): `0.3 − 0.1` is `0.19999999999999998` and is drawn `+0.2`; `10.00004 − 10` is too small to show and is `0`; `2.5 − 1.23456` is `+1.2654`; `2.25 − 5` is `-2.75`; `1000000.5 − 1000000` is `+0.5`; `7 − 7` is `0`; `-9.5 − (-4)` is `-5.5`.
4. **Different units** (`scen-unit-differs`): the difference of `58` and `42000` is `-41942`, drawn as `-41942 ?` because `thousand euros` is not `euros`; the people row, with the same unit, is not marked.
5. **Not a number** (`scen-not-number`): the value `about 50000` is drawn as written, its difference is `-`.
6. **No baseline** (`scen-no-baseline`) and **two baselines** (`scen-two-baselines`): with no baseline every difference is `-`; with two the differences are taken from the first and the second shows none.
7. **Loose and nested** (`scen-outside`, `scen-nested`): a loose entry stands in the dashed column `No column` after the others; a column inside another is drawn after it.
8. **Kinds** (`scen-unknown-kind`, `scen-no-kind`): a column with an unknown or missing kind has no tag; an entry of such a kind stands under `Other entries`.
9. **The same label twice** (`scen-duplicate`): the second `Staff` is on its own row, the baseline cell of which is `-`.
10. **Long text** (`scen-long-text`): the baseline header holds a two-line title, a tag, a two-line owner and a one-line note, so it is higher than 52 and all headers are as high; every row is as high as its tallest cell and the cell's owner and note stand under its text.
11. **A note** (`scen-note`) stands at `x = 32 + tableW + 24`; **the night theme** (`scen-dark`) draws the same places.

## Open points for the owner

1. **Words in other languages.** The group names, `Baseline`, `Scenario`, `Narrative`, `Other entries`, `No column`, `Owner:` and the words of the caption are fixed English words in the drawing. A reader's language is not
   yet applied to them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier types).
2. **The difference of units.** A different unit is only marked with `?`; no conversion is attempted.
3. **Not in this version:** probabilities, probabilistic forecasts, models that compute a measure, percentages, ranking, charts, scenario trees, time axes, links between scenarios.
