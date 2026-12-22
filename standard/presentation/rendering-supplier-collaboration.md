# Rendering: supplier collaboration

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`supRecord` in `graph-profiles.ts`, with the numbers, the matches, the ticks, the caption and the checks in `profiles/src/sup.ts`) and the conformance cases whose names
begin `sup-` (cases 1624 to 1652). It applies to the profile `sup.record@1`, whose rules are in `standard/codex/SUP-RULES.md`. A supplier collaboration record lists the commitments a buyer and a supplier made, the issues raised
against them, the handoffs between the two and which side has confirmed each entry, **as the two sides wrote them**. The picture never executes or interprets a contract, never handles payments, never qualifies, scores or ranks a supplier,
never does arithmetic on a date and never says that anything is late: a tick is only a written record that a side said it agrees. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: rows grow, nothing is cut.

## 1. The input

In a view of `sup.record@1`:

- The view options `sup_record`, `sup_buyer`, `sup_supplier` and `sup_note` (text, trimmed): section 5.
- An element with the role `object` is an **entry**, and its `x_sup.kind` says which: `commitment`, `issue` or `handoff`. The three kinds are drawn in three sections; inside a section the entries stand in the order written. An element with no kind or another kind is listed under a last heading (section 10); an unknown kind is an error and a missing kind is a warning while drafting and an error in a review. Its title is the commitment, the issue or what was handed over. The other fields are text, trimmed: `id`, `party`, `due`, `status`, `evidence`, `agreed`, `note` on a commitment; `id`, `raised`, `commitment`, `status`, `evidence`, `agreed`, `note` on an issue; `id`, `from`, `to`, `time`, `commitment`, `evidence`, `agreed`, `note` on a handoff.
- An element with the role `note` is a **note of the drawing** (section 11). The profile has no relation; other connects are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text, rounded up to a whole number.

## 3. Numbers, matches, ticks and the caption

- The **numbers** are the places of the entries within their kind in the order written, from 1: `C1`, `C2`, ... for commitments, `I1`, ... for issues, `H1`, ... for handoffs.
- A text is **the same** as another when the two are equal **ignoring capital letters and spaces at both ends**. A `party`, `raised`, `from` or `to` text is drawn as written whether or not it is the same as `sup_buyer` or `sup_supplier` (a text that is the same as neither is a warning).
- The **Concerns** text of an issue or a handoff: when its `commitment` text is the same as the `id` of a commitment, the text is `C` and the place of the **first** such commitment, a space and the `id` of that commitment as written (`C2 K2`); when it matches no commitment, the text as written; when it is not written, nothing.
- The **status** of a commitment is one of `open`, `delivered`, `accepted`, `disputed` and the status of an issue one of `open`, `resolved`, `withdrawn` (the **known** words, lowercase). Any other word (including `Open`) is an error; it is drawn as written in a grey chip and not counted. A missing status draws no chip. A handoff has no status.
- The **ticks** of an entry: the first box is ticked when `agreed` is `both` or `buyer`, the second when it is `both` or `supplier`. With `none`, a missing word or any other word (an error) neither box is ticked.
- The **caption** is `c commitments, i issues, h handoffs: ` followed by the status counts and `k confirmed by both`. The three counts are always written (`1 commitment`, `1 issue`, `1 handoff`; `0 handoffs`). The status counts are one for each commitment status in the order `open`, `delivered`, `accepted`, `disputed`, then one for each issue status in the order `issue open`, `issue resolved`, `issue withdrawn`, each written as the name, a space and the count (`open 2`, `issue open 1`), zero counts left out, separated by `, ` and followed by `; `. `k` is the number of entries of any kind whose `agreed` is `both`, and is always written (`0 confirmed by both`).

## 4. The columns and the width of every section

Each section is a table; its columns, left to right, with the least width of each:

| Section | Columns (least width) |
|---|---|
| Commitments | No. 44, Commitment 220, Party 110, Due 90, Status 112, Evidence 180, Confirmed 100 |
| Issues | No. 44, Issue 220, Raised by 110, Concerns 110, Status 112, Evidence 180, Confirmed 100 |
| Handoffs | No. 44, Handoff 220, From 100, To 100, Time 90, Concerns 110, Evidence 180, Confirmed 100 |

A column is also at least `widest(heading, 11) + 12`, and at least `widest(...) + 12` of every **part** its cells hold (section 7): the width of a text part is `widest(text, size)`, of a chip `whole(word, 11) + 26` (section 8), of a Confirmed part `max(CONF_W, widest(agreed, 12))` (section 9). The No. column is also at least `whole(prefix + count of entries, 13) + 12`. A section with no entry draws no table, but its least widths still count in `tableW` (so `wide` is never below 944, the least width of the Handoffs table, even when that section is empty).

`tableW` is the largest of the widths of the tables (the sum of the columns). The **width of every section** and of the band is

`wide = max(tableW, 360, widest(record, 16) + 24, widest(note, 13) + 24, 2 x partyW + 12 + 24)`, with `partyW = max(widest(buyer, 13), widest(supplier, 13), widest("Supplier", 11)) + 16`.

Every table starts at `left` and is as wide as its own columns (it may be narrower than `wide`).

## 5. The band

The band is always drawn: a rounded rectangle at (left, top), `wide` wide (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) holding, in this order, a block being left out when its text is empty (the party boxes never): the **record** (wrapped at `wide - 24`, size 16, bold 700, 20 per line), the **party boxes** and the **note** (13, 17 per line). Text starts 12 from `left`; the first baseline of a block of size s is `s` below its start; blocks are 4 apart; the band starts its first block 8 below its top and ends 8 below its last.

The **party boxes** are two rounded rectangles side by side (radius 6, fill `#ffffff`, outline `#cbd5e1` 1 wide), each `boxW = floor((wide - 24 - 12) / 2)` wide and `boxH = 8 + 14 + 17 x max(1, lines) + 8` high, where `lines` is the larger of the numbers of lines of the two names wrapped at `boxW - 16` (13). The first (Buyer) starts at `left + 12` and the second (Supplier) at `left + 12 + boxW + 12`. In each box the label (`Buyer` or `Supplier`, 11, bold 700, opacity 0.75) is 8 from the left and its baseline `8 + 11` below the top; the name (13, 17 per line) is 8 from the left and its first baseline `8 + 14 + 13` below the top. A name that is not written leaves its box with the label only.

`y` then stands at the bottom of the band.

## 6. The headings

Every section begins with a **heading**: 16 below the end of what comes before (the band, or the section before), the text (`Commitments`, `Issues`, `Handoffs`; 15, bold 700) at `left` with its baseline 15 below the start. The heading takes `15 + 9 = 24`. A section with no entries has the words `none written` (12, opacity 0.75) at `left + 12`, baseline `15 + 9 + 14` below the start of the heading, and the heading takes `22` more.

## 7. The tables

- **The head** is one row of cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide), `max(28, 12 + 14 x lines)` high, `lines` being the largest number of lines of the headings wrapped at the column width minus 12; the heading (11, bold 700, 14 per line) is 6 from the left of its cell, the first baseline `6 + 11` below its top.
- **A row** starts where the head (or the previous row) ended. Its cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for the first two columns, `#ffffff` for the others) as wide as their columns. Each cell holds a list of **parts** stacked one under the other from 6 below the top of the cell and 6 from its left; a text part is wrapped at the column width minus 12 and takes `step x lines`, where the first baseline is `size` below the start of the part and `step` is 17 for size 13, 15 for 12 and 14 for 11.
- The parts of the cells: **No.**: the number (`C1`, 13, bold 700). **Commitment, Issue or Handoff**: the `id` (13, bold 700), the title (12) and the note (11, opacity 0.75), each left out when empty. **Party, Raised by, From, To, Due, Time, Evidence**: the text (12). **Concerns**: the text of section 3 (12). **Status**: a chip (section 8). **Confirmed**: section 9.
- **The row height** is `max(28, 12 + the sum of the heights of the parts of the tallest cell)`.

## 8. The status chip

The chip is a rounded rectangle at the top left of its part, `whole(word, 11) + 26` wide and 20 high (radius 10, fill `#ffffff`, outline 1.5 wide), with a dot (an ellipse 8 by 8 at 6 right and 6 below the chip's top left, filled and outlined in the same colour) and the word (11, bold 700) 18 from the chip's left and 14 below its top. The colour is `#2563eb` for `open`, `#d97706` for `delivered`, `#16a34a` for `accepted` and for `resolved`, `#dc2626` for `disputed`, `#64748b` for `withdrawn` and `#94a3b8` for any other word (a word that is not known for the kind of the entry, such as `resolved` on a commitment). The chip is white because a pale fill with light text would vanish under a dark theme.

## 9. The Confirmed cell

The part is `16 + 15 x lines` high, `lines` being the lines of the `agreed` word as written, wrapped at the column width minus 12 (12). It holds two small boxes, each followed by its letter. A box is a rounded rectangle 10 by 10 (radius 1, outline 1 wide in the box ink; filled with the box ink when ticked, no fill when not). The first box (`B`, buyer) is at the left of the part and the second (`S`, supplier) at `S_X = 10 + 3 + whole("B", 11) + 8` from it, both 3 below the top of the part; the letter (11, ink) is 13 right of the box and its baseline 12 below the top of the part. `CONF_W = S_X + 10 + 3 + whole("S", 11)` is the width of the two boxes and letters. The **tick** of a ticked box is a filled polygon with no outline (a shape, not a line, because the dark-surface and high-contrast mappings recolour lines) through the six points `(1.2, 5.2) (2.4, 4) (4.2, 5.8) (7.6, 1.8) (8.8, 3) (4.2, 8.2)` relative to the top left of the box, filled with white. The word `agreed` as written (12) stands under the boxes, its first baseline `16 + 12` below the top of the part, wrapped as above; nothing is drawn when the word is missing.

## 10. The last heading

When an element has no kind or an unknown kind, the heading `Kind missing or unknown` follows the last section (16 below it, taking 24). Each such element is one block of text (12, 15 per line, wrapped at `wide - 24`, from `left + 12`, first baseline `2 + 12` below its start): its title and `(kind written: the word)`, or `(no kind written)`. A block is `4 + 15 x lines` high. They are not counted in the caption (neither in a count nor in `k`).

## 11. The caption and the notes

- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the last block, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the sections (`left + wide + 24`), from `y = 64`, 220 wide, 20 apart.

## 12. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. A box filled with the theme's own ink would be mapped to the surface and vanish, so under a theme marked dark the **filled boxes** (and the outlines of the empty ones) are drawn with the **accent** of the theme and the **tick** with the **surface** colour of the theme; under any other theme the box ink is `#1e293b` and the tick `#ffffff`. The chips are white with a coloured outline and dot, so they stay readable in every theme. `sup-dark` is `sup-full` under the night theme and has the same geometry.

## 13. A worked example: `sup-worked`

The record `Demo`, the buyer `Buyer Co` and the supplier `Supplier Ltd`; two commitments (`K1` `Deliver the cartons`, accepted, confirmed by `both`; `K2` `Hold the price`, open, `supplier`), one issue (`Q1` `Crushed cartons`, open, `buyer`, concerning `K1`) and one handoff (`H1` `Cartons at the dock`, from `Supplier Ltd` to `Buyer Co`, concerning `K2`, `none`).

The columns are the least widths, except that no chip is wide enough to change them (`accepted` makes a chip `whole("accepted", 11) + 26 = 92` wide, below `112 - 12`): `44, 220, 110, 90, 112, 180, 100` (`tableW = 856`), `44, 220, 110, 110, 112, 180, 100` (876) and `44, 220, 100, 100, 90, 110, 180, 100` (944), so `wide = 944`. The band holds the record (20) and the party boxes (`boxW = floor((944 - 36) / 2) = 454`, `boxH = 8 + 14 + 17 + 8 = 47`): `8 + 20 + 47 + 4 + 8 = 87` high at (32, 64), and ends at 151.

The `Commitments` heading starts at `151 + 16 = 167` (baseline 182) and the head at 191 (28 high). Row C1 is `12 + 17 + 15 = 44` high (the id and the title; the Confirmed part is `16 + 15 = 31`), starts at 219 and has its chip at (502, 225) with its dot at (508, 231); its two boxes are at (794, 228) and (831, 228) (`S_X = 10 + 3 + 16 + 8 = 37`), both ticked; `both` is at (794, 253). Row C2 starts at 263 and ends at 307; only its second box is ticked. The `Issues` heading starts at 323, the head at 347 and row I1 at 375 (ends 419); its Concerns cell is `C1 K1` and its first box is ticked. The `Handoffs` heading starts at 435, the head at 459 and row H1 at 487: `Supplier Ltd` wraps to two lines in the From column (inner width 88), so the cell takes `12 + 30 = 42` and the row stays 44 high (the entry cell); its Concerns cell is `C2 K2` and neither box is ticked. The table ends at 531. The caption is `2 commitments, 1 issue, 1 handoff: open 1, accepted 1, issue open 1; 1 confirmed by both`, at (32, 555), `estimate(caption, 13) + 16` wide. `rendering-supplier-collaboration.test.mjs` recomputes the columns, the band, the party boxes, the headings, the rows, the chips, the boxes, the ticks and the caption from this chapter alone and finds every one of them in the committed scene of `sup-worked`, and does the same for every other `sup-` case.
