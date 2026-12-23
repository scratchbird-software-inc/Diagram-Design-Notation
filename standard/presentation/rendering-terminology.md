# Rendering: linked glossary

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`termGlossary` in `graph-profiles.ts`, with the matches, the numbers, the outline, the caption and the checks in `profiles/src/term.ts`) and the conformance cases whose names
begin `term-` (cases 1776 to 1802). It applies to the profile `term.glossary@1`, whose rules are in `standard/codex/TERM-RULES.md` (catalogue entry C094). A linked glossary lists the terms an author chose, each with its preferred label, aliases,
definition, scope and status, and the links between terms (broader, narrower, related, replaced by), **as the author wrote them**. The picture never decides what a word means, never judges a definition, never merges or equates two terms, never translates and
is not a terminology authority: a status word is only a written record. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: columns and rows grow, nothing is cut.

## 1. The input

In a view of `term.glossary@1`:

- The view options `term_record`, `term_scope` and `term_note` (text, trimmed): section 5.
- An element with the role `object` and `x_term.kind` `term` is a **term** (a row of the table, section 7). The terms stand in the order written. An element with no kind or another kind is listed under a last heading (section 9); an unknown kind is an error and a missing kind is a warning while drafting and an error in a review. Its title is the preferred label. The other fields are text, trimmed: `id`, `definition`, `scope`, `source`, `note`, `status`, `replaced_by`, and the lists `aliases`, `broader`, `narrower`, `related` (section 3).
- An element with the role `note` is a **note of the drawing** (section 10). The profile has no relation; other connects are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text, rounded up to a whole number.

## 3. Lists, matches, links, the numbers and the caption

- A **list** is the text split at every semicolon, each item trimmed, empty items dropped. Two texts are **the same** when they are equal ignoring capital letters and spaces at both ends (inner spaces count).
- The **number** of a term is `T` and its place in the order written among the terms, from 1.
- A **link** is each item of `broader`, `narrower` and `related` (in that order, each in the order written) and then the `replaced_by` text when it is written (one text, not a list). A link **matches** the first term (in the order written) whose preferred label is the same as the link, or whose `id` (when it has one) is the same. A link may match the term it stands on (a warning); it is then drawn like any other matched link. A link that matches no term is **unmatched**.
- The **text of a link** is, when it matches, the group word (`broader`, `narrower`, `related` or `replaced by`), a colon, a space, `T` and the number of the matched term, a space and its preferred label (the space and the label are left out when the label is empty); when it is unmatched, the group word, a colon, a space and the text as written.
- The **status** is one of the fixed lowercase words `draft`, `approved`, `deprecated`. Any other word (including `Approved`) is an error; it is drawn as written in a grey chip and not counted. A missing status draws no chip.
- The **caption** is `t terms`, then (when at least one term has one of the three words) a colon, a space and one part for each status in the order `draft`, `approved`, `deprecated`, written as the word, a space and the count, joined with `, `, a status with the count 0 left out; then a semicolon, a space, `l links`, a comma, a space and `u unmatched`. `l` is the number of links of all terms and `u` the number of those that are unmatched; both are always written. `1 term` and `1 link` stand for one; `0 terms`, `0 links` and `0 unmatched` for none. Elements with no kind or another kind are not counted.

## 4. The columns

The table has seven columns, left to right, with the least width of each: **No.** 44, **Term** 150, **Aliases** 110, **Definition** 260, **Scope** 110, **Status** 104, **Links** 230 (the sum is 1008). A column is also at least `widest(heading, 11) + 12`, and at least `widest(...) + 12` of every **part** its cells hold (section 7): the width of a text part is `widest(text, size)`, of a chip `whole(word, 11) + 26` (section 8), of a matched link `widest(text of the link, 12)`, of an unmatched link `widest(text of the link, 12) + 8`. The No. column is also at least `whole("T" and the count of terms, 13) + 12`. `tableW` is the sum of the columns. The **width of the band, the outline and the table** is

`wide = max(tableW, 360, widest(record, 16) + 24, widest("Scope: " and scope, 13) + 24, widest(note, 13) + 24, outlineW + 24)`, with `outlineW` the largest, over the lines of the outline (section 8), of `20 x depth + numW + widest(label and, for a repeat, " (repeats)", 12)` and `numW = whole("T" and the count of terms, 13) + 6`.

The table starts at `left` and is as wide as its columns (it may be narrower than `wide`).

## 5. The band

The band is drawn when `term_record`, `term_scope` or `term_note` is written. It is a rounded rectangle at (left, top), `wide` wide (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) holding, in this order, a block being left out when its text is empty: the **record** (wrapped at `wide - 24`, size 16, bold 700, 20 per line), the **scope line** (the words `Scope: ` and the scope, wrapped at `wide - 24`, 13, 17 per line) and the **note** (13, 17 per line). Text starts 12 from `left`; the first baseline of a block of size s is `s` below its start; blocks are 4 apart; the band starts its first block 8 below its top and ends 8 below its last. `y` then stands at the bottom of the band (at `top` when there is no band).

## 6. The headings

A **heading** (`Terms`, `Broader and narrower`, `Kind missing or unknown`) begins 16 below the end of what comes before, the text (15, bold 700) at `left` with its baseline 15 below the start. The heading takes `15 + 9 = 24`. When there is no term, `Terms` and `Broader and narrower` have the words `none written` (12, opacity 0.75) at `left + 12`, baseline `15 + 9 + 14` below the start of the heading, and each heading takes `22` more.

## 7. The table

- **The head** is one row of cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide), `max(28, 12 + 14 x lines)` high, `lines` being the largest number of lines of the headings wrapped at the column width minus 12; the heading (11, bold 700, 14 per line) is 6 from the left of its cell, the first baseline `6 + 11` below its top.
- **A row** starts where the head (or the previous row) ended. Its cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for the first two columns, `#ffffff` for the others) as wide as their columns. Each cell holds a list of **parts** stacked one under the other from 6 below the top of the cell and 6 from its left; a text part is wrapped at the column width minus 12 and takes `step x lines`, where the first baseline is `size` below the start of the part and `step` is 17 for size 13, 15 for 12 and 14 for 11.
- The parts of the cells: **No.**: the number (`T1`, 13, bold 700). **Term**: the preferred label (13, bold 700) and the `id` (11, opacity 0.75), each left out when empty. **Aliases**: one text part (12) for each alias of the list. **Definition**: the definition (12), then `Source: ` and the source (11, opacity 0.75), then `Note: ` and the note (11, opacity 0.75), each left out when empty. **Scope**: the scope (12). **Status**: a chip (section 8), none when no status is written. **Links**: one link part for each link, in the order of section 3 (the groups `broader`, `narrower`, `related`, `replaced by`).
- A **matched link part** is the text of the link (12) wrapped at the column width minus 12; it takes `15 x lines`, the first baseline 12 below its start. An **unmatched link part** is a dashed box and takes `8 + 15 x lines + 14 + 2`: the box is a rounded rectangle at the top left of the part and as wide as the cell's text area (column width minus 12), `8 + 15 x lines + 14` high (radius 4, fill `#ffffff`, outline `#7b8aa0` 1.5 wide, dash `4 3`); the text of the link (12) is wrapped at the column width minus 20 and starts 4 from the left of the box, the first baseline `4 + 12` below its top; under it, on the baseline `4 + 15 x lines + 11` below the top of the box, the words `not in this glossary` (11, opacity 0.75).
- **The row height** is `max(28, 12 + the sum of the heights of the parts of the tallest cell)`.

## 8. The status chip, and the outline

**The chip** is a rounded rectangle at the top left of its part, `whole(word, 11) + 26` wide and 20 high (radius 10, fill `#ffffff`, outline 1.5 wide), with a dot (an ellipse 8 by 8 at 6 right and 6 below the chip's top left, filled and outlined in the same colour) and the word (11, bold 700) 18 from the chip's left and 14 below its top. The colour is `#d97706` for `draft`, `#16a34a` for `approved`, `#dc2626` for `deprecated` and `#94a3b8` for any other word. The chip is white because a pale fill with light text would vanish under a dark theme.

**The outline** follows the table under the heading `Broader and narrower`. The **parents** of a term are the terms its `broader` links match and the terms whose `narrower` links match it; a link that matches the term itself or no term names no parent. The **roots** are the terms that have no parent. The **lines** are made by going through the roots in the order written; for each term reached, one line is made, then the **children** of the term (the terms that have it as a parent) are visited in the order written, one level further in, each at depth one more than its parent. A child that is already one of the terms on the way from the root to its parent (a cycle) makes one line with the words ` (repeats)` after its label and is **not** visited further. A term with several parents is reached once from each of them. When every root has been visited, each term that has not been reached (it lies on a cycle with no root above it) is taken, in the order written, as a further root and visited in the same way (terms that it reaches are then reached). With no term the outline has no lines.

A line is `4 + 15 x max(1, lines)` high, where `lines` are the lines of the label (with ` (repeats)` for a repeat) wrapped at `wide - 20 x depth - numW` (12). The number (`T3`, 13, bold 700) is at `left + 20 x depth` with its baseline `2 + 13` below the top of the line; the label (12) is at `left + 20 x depth + numW`, its first baseline `2 + 12` below the top of the line, 15 per line. No line is drawn between terms: the indent shows the level.

## 9. The last heading

When an element has no kind or an unknown kind, the heading `Kind missing or unknown` follows the outline (16 below it, taking 24). Each such element is one block of text (12, 15 per line, wrapped at `wide - 24`, from `left + 12`, first baseline `2 + 12` below its start): its title and `(kind written: the word)`, or `(no kind written)`. A block is `4 + 15 x lines` high. They are not counted in the caption.

## 10. The caption and the notes

- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the last block, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the picture (`left + wide + 24`), from `y = 64`, 220 wide, 20 apart.

## 11. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. The chips are white with a coloured outline and dot, and the dashed boxes of the unmatched links are white with a mid-tone outline (`#7b8aa0`, lighter than the outline of the light picture needs, so that it can be seen on the night surface), so they stay readable in every theme. `term-dark` has the same geometry as the same terms under the default theme.

## 12. A worked example: `term-worked`

The record `Demo` with the scope `Weather`; three terms: `Water` (id `w`, `What we drink.`, approved, narrower `Rain`), `Rain` (id `r`, alias `Rainfall`, `Water that falls.`, draft, related `WATER ` with a capital letters and a space at the end) and `Snow` (`Frozen rain.`, broader `rain`).

The columns are the least widths, `44, 150, 110, 260, 110, 104, 230` (`tableW = 1008`; the chip `approved` is `whole("approved", 11) + 26 = 92` wide, below `104 - 12`), so `wide = 1008`. The band holds the record (20) and the scope line (17): `8 + 20 + 17 + 4 + 8 = 57` high at (32, 64), and ends at 121.

The `Terms` heading starts at `121 + 16 = 137` (baseline 152) and the head at 161 (28 high). Row T1 starts at 189 and is `12 + 17 + 14 = 43` high (the label and the id; the other cells are shorter); its chip is at (712, 195) with its dot at (718, 201); its Links cell is `narrower: T2 Rain` (the link matches the term `Rain`). Row T2 starts at 232 and is 43 high; its chip at (712, 238); its Links cell is `related: T1 Water` (the text `WATER ` is the same as the label `Water`). Row T3 starts at 275 and is `12 + 17 = 29` high; it has no id, no chip, and its Links cell is `broader: T2 Rain`. The table ends at 304.

The outline: the heading `Broader and narrower` starts at `304 + 16 = 320` (baseline 335) and takes 24, so the first line starts at 344. The roots: only `Water` has no parent (`Rain` has the parent `Water` through the narrower link; `Snow` has the parent `Rain` through its broader link). Lines: `T1 Water` at depth 0 (the number at x = 32, the label at x = `32 + whole("T3", 13) + 6 = 63`), `T2 Rain` at depth 1 (x = 52 and 83) and `T3 Snow` at depth 2 (x = 72 and 103); each line is `4 + 15 = 19` high, so the outline ends at 401. The caption is `3 terms: draft 1, approved 1; 3 links, 0 unmatched`, at (32, 425), `estimate(caption, 13) + 16` wide. `rendering-terminology.test.mjs` recomputes the columns, the band, the headings, the rows, the chips, the links, the dashed boxes, the outline and the caption from this chapter alone and finds every one of them in the committed scene of `term-worked`, and does the same for every other `term-` case.
