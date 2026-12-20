# Rendering: house of quality

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`qfdHouse` in `graph-profiles.ts`, with the links, the importance and the checks in `profiles/src/qfd.ts`) and the conformance cases whose names
begin `qfd-` (cases 1221 to 1245). It applies to the profile `qfd.house@1`, whose rules are in `standard/codex/QFD-RULES.md`. A house of quality is one matrix: the **needs** are the rows (each with a weight),
the **characteristics** are the columns (each with an optional unit and direction), the cell where they meet shows the **strength** the author wrote, the **roof** above the columns shows the pairs of characteristics the
author correlated, and the bottom row gives the **importance** of each characteristic. It records what was written: it never decides which trade-off is valid, never proposes a target, never ranks the characteristics and is one house only.
Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the house is written under it.

## 1. The input

In a view of `qfd.house@1`:

- The view option `qfd_strengths` (text, trimmed), drawn as written in the key and never read.
- An element with the role `object` is a **need** when its `x_qfd.kind` is `need` and a **characteristic** when it is `characteristic`. Its title is trimmed. A need may set `x_qfd.weight`, `x_qfd.note` and `x_qfd.links`; a characteristic `x_qfd.unit`, `x_qfd.direction` and `x_qfd.note`. Rows and columns are taken in the order written. An object of any other kind, or with no kind, is **not in the house** (section 8).
- A connect with the relation role `assoc` between two characteristics, with `x_qfd.correlation` `positive` or `negative`, is a **roof mark** (section 5).
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
is one empty line, which draws nothing. `widest(text, s)` is the estimate of the widest word.

## 3. The links, the cells and the importance

- **The links.** The `links` text of a need is split at the commas; an empty part is ignored. In each part (trimmed) the **title** is what stands before the **last colon** (trimmed) and the **number** what stands after it (trimmed). The number is written as an optional sign, digits with an optional decimal point and an optional exponent, and must be finite and not negative. A part with no colon, no title or a number that does not read is **not read**.
- The title is matched to the title of a characteristic ignoring capitals and the spaces at the ends (the first characteristic with that title when two have it). A part whose title matches none is **off the house**. A characteristic named a second time in the same need is **repeated**: the first number is used. Parts not read, off the house and repeated are left out of every sum and drawn under the house (section 8).
- The **cell** of a need for a characteristic is the number of its part, or **nothing** when the need has no part for it.
- The **weight** of a need is valid when it is a number that is finite and not negative. A weight that is missing or not valid makes the need add nothing; a weight that is present but not valid is drawn as written in the weight column.
- The **importance** of the characteristic `k` is `sum over the needs in the order written of (weight x cell)`, taking only valid weights and cells that are not nothing, then rounded to 12 significant digits. A characteristic nobody links has importance 0.
- **A number as drawn** is rounded to at most 4 decimals with trailing zeros removed, and `-0` is `0` (so `0.00004` is `0` and `1.23456` is `1.2346`). The rounding is for display only; the sums use the written numbers.
- **The ring style** of a cell number is by its value: `1` an open circle, `3` a double ring, `9` a filled circle (section 6); any other number (including `0`, `5` and a decimal) has none.

## 4. The widths and heights

A word is never split, so a width is made large enough for the widest word it must hold (an estimate rounded up to a whole number). Let **content(v)** be the width of what a cell holds: 0 for nothing; for 1, 3 and 9, `18 + 6 + ceil(estimate(number, 11))`; for any other number, `ceil(estimate(number, 13))`.

- **The need column** `N`: 180, or the largest of: the widest word of each need title (size 13) plus 12; the widest word of each need note (size 11) plus 12.
- **The weight column** `W`: 64, or the largest of: the estimate of `Weight` (size 11) plus 12; the estimate of each weight text (size 13, the number as drawn, or the text as written when it is not valid) rounded up plus 12.
- **A characteristic column**: the **same width `C` for every column**, so that the roof cells are squares turned on a corner. `C` is 72, or the largest of: the widest word of each characteristic title, unit and note (size 11) plus 12; the estimate of each importance (size 13) rounded up plus 12; content(cell) plus 12 for every cell.
- **The house** is `N + W + c x C` wide (`c` characteristics), at `x = 32`. `x0 = 32 + N + W` is the left end of the characteristic columns.
- **The heading row** is `H = 6 + 22 + 14 x L + 6` high, where `L` is the most lines (at least 1) any characteristic needs: its title, unit and note wrapped at size 11 with the limit `C - 12`, added up.
- **A need row** is `max(40, 12 + 17 x (lines of the title) + 14 x (lines of the note))` high, the title wrapped at size 13 and the note at size 11, both with the limit `N - 12`.
- **The roof** is `R = c x C / 2` high when at least one correlation is drawn, otherwise 0. The heading row stands at `y_h = 64 + R`.

## 5. The roof

Drawn only when `R > 0`. Let `base = 64 + R` and `cx(i) = x0 + (i + 0.5) x C` (the centre of column `i`, counting from 0).

- **The triangle**: a closed path through `(x0 + c x C / 2, 64)`, `(x0, base)` and `(x0 + c x C, base)`, fill `#f8fafc`, outline `#cbd5e1` 1 wide. Its item is `(x0, 64, c x C, R)`.
- **The lattice**: for `k` = 1 to `c - 1`, with `t = (c - k) x C / 2` and `u = k x C / 2`: the segments `(x0 + k x C, base)` to `(x0 + k x C + t, base - t)` and `(x0 + k x C, base)` to `(x0 + k x C - u, base - u)`. They are one path in this order, no fill, outline `#cbd5e1` 1 wide. They cut the triangle into diamonds of half-diagonal `C / 2`.
- **A mark** for the pair of columns `i` before `j` (counting from the order written, whichever way round the connect was written): the centre of the diamond is `mx = (cx(i) + cx(j)) / 2` and `my = base - (j - i) x C / 2`. A **plus** is the path `M mx-6,my L mx+6,my M mx,my-6 L mx,my+6`, a **minus** `M mx-6,my L mx+6,my`; no fill, 2.5 wide, in `#1e293b` (under a dark theme the theme's ink). Its item is the square `(mx - C / 2, my - C / 2, C, C)`.
- **A pair is drawn once**: when the same two characteristics are correlated twice, in either direction, the first written is kept. A correlation with an unknown word, no word, a need at an end, or the same characteristic at both ends is **not drawn** (section 8).

## 6. The headings and the cells

All cells are rounded rectangles of corner radius 4, 1 wide, outline `#cbd5e1`; the cells are **stacked with no gap**.

- **The heading row** is `H` high, at `y_h`. The first item holds two cells (fill `#f1f5f9`): `Need`, `N` wide, with the word at `(38, y_h + 6 + 22 + 11)`, size 11, weight 700; and `Weight`, `W` wide, with the word centred at `32 + N + W / 2`, same baseline and style. Then one item for each characteristic, `C` wide at `x0 + k x C` (fill `#f1f5f9`): the **direction glyph** centred at `mx = x + C / 2`, `gy = y_h + 6 + 11` (a line 2 wide in `#1e293b`; under a dark theme the theme's ink): **up** the path `M mx,gy+7 L mx,gy-7 M mx-4,gy-3 L mx,gy-7 L mx+4,gy-3`, **down** `M mx,gy-7 L mx,gy+7 M mx-4,gy+3 L mx,gy+7 L mx+4,gy+3`, **target** a ring (an ellipse with no fill, 12 by 12, at `(mx - 6, gy - 6)`); then the lines of the title (weight 700), the unit (opacity 0.75) and the note (opacity 0.75), one after the other, centred at `mx`, line `j` at `y_h + 6 + 22 + 11 + 14 x j`, size 11.
- **A need row** at `y`, `h` high, is one item `(32, y, house width, h)`. The need cell (fill `#ffffff`, `N` wide) holds the title lines at `(38, y + 6 + 13 + 17 x j)` and the note lines (opacity 0.75) at `(38, y + 6 + 17 x (title lines) + 11 + 14 x j)`. The weight cell (fill `#f1f5f9`, `W` wide) holds the weight centred at `32 + N + W / 2`, baseline `y + h / 2 + 13 / 3`, size 13, weight 700. Then a cell (fill `#ffffff`) for each characteristic:
  - nothing written: empty;
  - 1, 3 or 9: the **symbol** and the number. With `x = column x`, `s = x + (C - content) / 2`, `cy = y + h / 2`, `scx = s + 9` and `r = 8`: **1** an open circle, an ellipse with no fill, 1.5 wide, bounds `(scx - 8, cy - 8, 16, 16)`; **3** the same open circle and a second ring with bounds `(scx - 4, cy - 4, 8, 8)`; **9** a ring of radius 4 drawn 8 wide, so that it looks like a filled disc of radius 8: an ellipse with no fill, 8 wide, bounds `(scx - 4, cy - 4, 8, 8)` (a stroke is used because the night theme turns a fill into the surface colour). The strokes are `#1e293b` (the theme's ink under a dark theme). The number is at `(s + 18 + 6, cy + 11 / 3)`, size 11, left-aligned;
  - any other number: the digits centred at `(x + C / 2, cy + 13 / 3)`, size 13.
- **The Importance row** is **36** high, right after the last need row (or the heading row). Its item is the whole house width. The first cell (fill `#f1f5f9`, `N + W` wide) holds `Importance` at `(38, y + 18 + 13 / 3)`, size 13, weight 600; then a cell (fill `#f1f5f9`) for each characteristic with the importance as drawn, centred, baseline `y + 18 + 13 / 3`, size 13, weight 700.

**The drawing order** (the order of the scene items after the frame) is the roof, the marks, the heading row, the characteristic headings, the need rows, the Importance row, the key, the lines under the house, the caption, then the notes.

## 7. The importance, worked

Take the full house of the conformance case `qfd-full`. The weights are 5, 5, 4, 3, 2 and the six columns are Wall thickness, Seal force, Base diameter, Opening width, Empty mass, Parts that come apart. The importance of Wall thickness is `5 x 9 + 2 x 3 = 51`; of Seal force `5 x 3 + 5 x 9 + 3 x 1 = 63`; of Base diameter `4 x 9 = 36`; of Opening width `5 x 1 + 3 x 9 = 32`; of Empty mass `4 x 1 + 2 x 9 = 22`; of Parts that come apart `5 x 3 + 3 x 9 = 42`. Nothing is ranked: 63 is not marked.

## 8. Under the house, the caption and the notes

- **The key.** At `y = bottom of the Importance row + 12`, one item `limit` wide and `14 x lines` high with `limit = max(house width, 360)`: first, when `qfd_strengths` is written, `Strengths: ` and the text; then `Rings: 1 open circle, 3 double ring, 9 filled circle; any other number is shown as the number alone.`; then `Importance = the sum over the needs of (weight x the number in the cell).` Each is wrapped at size 11 with the limit `limit`; the lines are at `(32, y + 11 + 14 x j)` (opacity 0.8).
- **Lines under the house.** At `y = bottom of the key + 12`, in this order, each wrapped like the key, drawn only when there is one: for each object that is not in the house `Not in the house, ` title (or `-`) `: kind ` the kind as written (`missing` when none); then for each need in order, when it has parts not read `Not read, ` title `: ` the parts joined with `; `, then off the house `No such characteristic, ` title `: ` parts, then repeated `Named twice, ` title `: ` parts; then for each characteristic with a direction that is not read `Direction not read, ` title `: ` the word; then for each correlation not drawn, in the order written, `Correlation not drawn, ` the two titles joined with ` and ` `: ` the word as written (`no word` when none).
- **The caption** is a rounded rectangle (radius 6, 1 wide, fill `#f8fafc`, outline `#94a3b8`) at `(32, bottom + 24)`, `estimate(text, 13) + 16` wide and 28 high, with the text at `(40, bottom + 24 + 19)`, size 13, weight 600: `n needs, c characteristics` (`1 need`, `1 characteristic` for one).
- **Notes** stand to the right at `x = 32 + limit + 24`, from `y = 64` down, 220 wide, each as high as its own height (80 when it has none) and 20 apart. A note's own drawing is moved with it (text, rectangles and ellipses).

## 9. Worked examples, recomputed by a test

All come from the conformance cases `qfd-*`, tested by `rendering-qfd.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **The full house** (`qfd-full`): `N = 180` and `W = 64`. `C = 82`: the widest word is `thickness` (`estimate = 8 x 0.65 x 11 + 0.4 x 11 + 8 = 69.6`, rounded up `70`, plus 12); the cells need only `18 + 6 + 16 + 12 = 52`. The house is `180 + 64 + 6 x 82 = 736` wide, `x0 = 276`. Four correlations are drawn, so `R = 6 x 82 / 2 = 246` and the heading row is at `y_h = 310`; its height is `6 + 22 + 14 x 3 + 6 = 76` (`Parts that come apart` is three lines, `Wall thickness` and the unit make three too). The rows are `40, 40, 43, 40, 40` high (`Fits a cup holder` has a note line, `12 + 17 + 14 = 43`) at `y = 386, 426, 466, 509, 549`; the Importance row is at `589`; the key at `637`; the caption at `703`. The mark of Wall thickness (column 0) and Empty mass (column 4) is a minus at `mx = (317 + 645) / 2 = 481`, `my = 310 - 4 x 41 = 146`. The importances are `51, 63, 36, 32, 22, 42`.
2. **No roof** (`qfd-no-roof`): no correlation, so `R = 0` and the headings start at `y = 64`. **Correlations that are not drawn** (`qfd-correlation-unknown`, `-need`, `-self`, `-none`): the roof is not drawn unless another correlation is drawn; each is written under the house. **A pair twice** (`qfd-duplicate`): one mark.
3. **Links** (`qfd-no-links`, `qfd-unlinked-char`, `qfd-link-missing`, `qfd-links-unparsable`, `qfd-links-negative`, `qfd-colon-title`): a need with no links is a blank row; a characteristic nobody links is `0`; parts that do not fit are written under the house and add nothing; the number is after the last colon.
4. **Strengths** (`qfd-other-strength`): 1, 3 and 9 have their ring style; 5, 0.5, 2 and 0 are the number alone.
5. **Weights** (`qfd-no-weight`, `qfd-weight-wrong`, `qfd-decimals`): a need with no weight or a wrong weight adds nothing (a wrong weight is written in the weight column); `0.5 x 0.5 + 1.25 x 3 = 4`, `0.1 x 3 + 0.2 x 3 = 0.9` and `0.1 x 12.3456 + 0.00004 x 1 = 1.2346` after rounding.
6. **Words that are not read** (`qfd-direction-unknown`, `qfd-kind`): written under the house; no glyph is drawn for an unknown direction.
7. **Long text, many columns, notes** (`qfd-long-titles`, `qfd-many`, `qfd-notes`, `qfd-empty`): a word wider than the space widens every characteristic column; twelve columns make a roof `12 x C / 2` high; with no need and no characteristic the heading row has only `Need` and `Weight`, the Importance row is its word only and the caption says `0 needs, 0 characteristics`. The night theme (`qfd-dark`) draws the same scene.

## Open points for the owner

1. **Words in other languages.** The words drawn inside the picture (`Need`, `Weight`, `Importance`, `Strengths`, `Rings`, `Not in the house`, `Not read`, `No such characteristic`, `Named twice`, `Direction not read`, `Correlation not drawn`, `no word`, `missing`, `-` and the words of the caption) are fixed English words in the drawing. A reader's language is not yet applied to them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier types).
2. **A view with no element draws nothing.** A house with no element at all (not even a note) has nothing to draw, so a legend written in the view is not drawn then.
3. **A tall roof.** The roof is as high as half the width of the columns, so twelve columns make a tall picture; the diamonds keep one size.
4. **A title with a comma** cannot be linked, because the links text is split at commas.
5. **Not in this version:** the four-phase QFD cascade, competitive benchmarking columns, target values and technical difficulty rows, automatic trade-off detection from the roof, normalising weights.
