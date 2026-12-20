# Rendering: multivoting records

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`mvoteRecord` in `graph-profiles.ts`, with the rounds, the numbers, the sums and the checks in `profiles/src/mvote.ts`) and the conformance cases whose names
begin `mvote-` (cases 1135 to 1158). It applies to the profile `mvote.record@1`, whose rules are in `standard/codex/MVOTE-RULES.md`. A multivoting record is the **result** of a
multivote, drawn as a static diagram: the question and the allowance, then for each round a table of the eligible items (rows), the ballots (columns), a total for each item and the votes
used by each voter. It records what was written; it does not run a vote, it never reads a pin as a vote, it never picks the items of a runoff, it never orders the items by total and it
never names a winner, a tie, a consensus or a decision. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a column,
a row and the header band grow to hold their text and never hide any.

## 1. The input

In a view of `mvote.record@1`:

- The view options `question` and `allowance` (text, trimmed). The allowance is drawn **as written**; the drawing does not read it.
- An element with the role `container` is a **round**. Its title (trimmed) is its **heading** (it may be empty). The elements listed in its `members` belong to it, in the order of the members.
- An element with the role `object` is an **item** or a **ballot**. Its title is trimmed. With `x_mvote.kind` `ballot` it is a ballot; with `item` it is an item; with no kind (or a kind that is neither) it is a ballot when `x_mvote.voter` or `x_mvote.votes` is written (not empty after trimming) and an item otherwise. A ballot reads `x_mvote.voter` and `x_mvote.votes` (text, trimmed).
- An element with the role `note` is a **note of the drawing** (section 9). There are no relations.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. After the drawing,
the view moves the whole picture right by a transform on each item when something would lie left of its margin of 20; the rule belongs to the view and is not
repeated here (open point 2). The primitives are not moved. A view with no element draws nothing, not even the caption (open point 3).

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a
space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a
word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words is one empty line, which draws nothing.

## 3. The rounds

1. **The holder.** The holder of an object is the first round, in the order written, that lists it in its members.
2. **An object inside an object.** An object listed by another object, and by no round, stays with the round of that other object and is placed right after it (and, in turn, its own inner objects after it).
3. **The rounds**, in the order written, each with its objects in the order of its members (with the inner objects after their holders). A round inside another round is not special: it is a round of its own at its place in the order written.
4. **The unnamed round.** The objects held by no round and by no object form one more round with an empty heading, in the order written; when it has any object it is the **first** round.
5. In a round, the **items** are the objects that are not ballots and the **ballots** are the others (section 1), each in the order written.

## 4. Votes, sums and numbers

The `votes` text of a ballot is split at the commas. In each part (trimmed) the **title** is what stands before the **last colon** (trimmed) and the **number** what stands after it (trimmed); the number must be written as an optional
sign, digits with an optional decimal point and an optional exponent (`4`, `.5`, `2.`, `1e2`), be a finite number (`1e999` is not) and not be negative. A part that is not of that form is **not read**: it is left out of every sum and drawn
as written under the table (section 7).

- The title is compared with the item titles **of the same round**, ignoring capitals, the spaces at the ends and runs of spaces. The first item with that title takes the vote. A title that matches no item makes an **extra row**: one for each distinct title (compared the same way), in the order of first appearance, after the items of the round, with the first spelling drawn.
- The **cell** of a ballot for an item (or an extra row) shows the numbers that ballot put on it, in the order written, joined with ` + `, or `-` when there are none.
- The **total** of an item (or an extra row) is the **plain sum** of all the numbers in its row, `-` when the row has no number. The **votes used** of a ballot is the **plain sum** of all its numbers that were read, including those of extra rows, `-` when it has none. Nothing else is derived: no average, no percentage, no position, no mark for the highest total, no check of the votes used against anything in the drawing (the warning about the allowance is a diagnostic, not a colour).
- A **number is drawn** by rounding it to four decimals, writing it with exactly four decimals, removing the trailing zeros and then a bare decimal point, and writing `-0` as `0`: `2.50` is `2.5`, `3.14159` is `3.1416`, `1e2` is `100` and `0.1 + 0.2` is `0.3`. The same rule is used for a cell, a total and a votes used.

## 5. The widths of a round

Each round has its own widths. A word is never split, so a width is made large enough for the widest word it must hold (an estimate rounded up to a whole number). Let the **rows** be the items followed by the extra rows.

- **The item column** `I`: 200, or the largest of: the estimate of `Votes used` (size 13) plus 12; the estimate of `Item` (size 11) plus 12; the widest word of each row's text (size 13) plus 12; for an extra row, the widest word of `not in this round` (size 11) plus 12.
- **A ballot column**: 56, or the largest of the widest word of its header texts (size 11), the whole estimate of each of its cells (size 13) and of its votes used (size 13), rounded up, plus 12. The **header** of a ballot is its voter when one is written, then its title in a second part when that differs from the voter (compared as in section 4); with no voter the header is the title, and with neither it is `-`.
- **The Total column** `T`: 56, or the largest of the estimate of `Total` (size 11) and of each total (size 13), rounded up, plus 12.
- **The table** is `I` plus the ballot columns plus `T` wide. **The block** of the round (its panel) is the table width plus 16.

## 6. The header band

The band is a rounded rectangle at `(32, 64)`, as wide as the widest block but not less than **360**, corner radius 8, 1.5 wide, fill `#eff6ff`, outline `#1d4ed8`. It is drawn when the question or the allowance is written, and holds, from the top down, with
the cursor `c` starting at `64 + 8`:

- the question, when written: the word `Question` at `(44, c + 11)` (size 11, weight 600, opacity 0.75); then `c = c + 16`; the question wrapped at size 16 with the limit `band width − 24`, line `j` at `(44, c + 16 + 20 × j)`, weight 700; then `c = c + 20 × lines`;
- `Allowance: ` and the allowance, when written: wrapped at size 13 with the same limit, line `j` at `(44, c + 4 + 13 + 17 × j)`.

Its height is `8 + (16 + 20 × question lines) + (4 + 17 × allowance lines) + 8`, counting only the parts written. Below it, 16 further down, the first block begins; with no band it begins at `y = 64`.

## 7. The block of a round

The blocks stand one under the other, **16 apart**, at x = 32. A block starts at `y`:

- **The panel** is a rounded rectangle at `(32, y)`, corner radius 8, 1 wide, fill `#f8fafc`, outline `#cbd5e1`. **The heading**, when it is not empty, is wrapped at size 13 with the limit `table width`, line `j` at `(40, y + 8 + 13 + 17 × j)`, weight 700. The table starts at `x = 40`, at `y_t = y + 8` (with a heading: `y + 8 + 17 × lines + 8`).
- **The header row** is `h = max(30, 12 + 14 × the most lines of a header)` high, at `y_t`. Its cells, left to right, are rounded rectangles (corner radius 4, 1 wide, fill `#f1f5f9`, outline `#cbd5e1`): `Item` (`I` wide; the word at `(46, y_t + 6 + 11)`, size 11, weight 700, left), then a cell for each ballot, then `Total` (`T` wide, the word centred, same size and weight). In a ballot cell the voter (or title) is wrapped at size 11 with the limit `width − 12`, centred (text-anchor middle) at `x + width / 2`, line `j` at `y_t + 6 + 11 + 14 × j`, weight 700; the second part (a title that differs from the voter), wrapped the same way, follows in the next lines with weight 400 and opacity 0.7.
- **A row** is `max(32, 12 + 17 × lines (+ 14 for an extra row))` high, where `lines` is the number of lines of its text wrapped at size 13 with the limit `I − 12`. The rows start at `y_t + h` and are **stacked with no gap**. The item cell (fill `#ffffff`) holds the lines at `(46, y + 6 + 13 + 17 × j)`; an extra row adds `not in this round` at `(46, y + 6 + 17 × lines + 11)` (size 11, opacity 0.7). Each ballot cell (fill `#ffffff`) and the Total cell (fill `#f1f5f9`) are rounded rectangles of the row's height; their text is centred at `x + width / 2` with the baseline at `y + height / 2 + 13 / 3`, size 13; a `-` has opacity 0.7; the total has weight 700.
- **The footer row** is **32** high, right after the last row: the cell `Votes used` (fill `#f1f5f9`, the word at `(46, y + 16 + 13 / 3)`, size 13, weight 600), a cell for each ballot (fill `#f1f5f9`, its votes used centred, weight 700, a `-` with opacity 0.7), and an empty cell under Total (fill `#f1f5f9`).
- **The parts not read.** For each ballot with parts that were not read, in order, the text `Not read, ` and the voter (or the title, or `-`), a colon, a space and the parts joined with `; `, all wrapped at size 11 with the limit `table width`; the lines are at `(40, y_b + 8 + 11 + 14 × j)` (opacity 0.8), where `y_b` is the bottom of the footer row.
- The block is as high as from `y` to the bottom of the footer row, plus `8 + 14 × lines` when there are lines of parts not read, plus 8.

**The drawing order** is the band, the panels (with their headings and the lines not read), then for each round the header row (the `Item` and `Total` cells, then each ballot cell), the rows, the footer row; then the caption, then the notes of the drawing.

## 8. The caption

The **caption** is a rounded rectangle `(32, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, fill `#f8fafc`, outline `#94a3b8`, where `bottom` is the bottom of the last block and `estimate` that of the text at size 13.
The text is `r rounds, i items, v voters` at `(40, bottom + 24 + 19)`, size 13, weight 600: `r` counts the rounds drawn, `i` the distinct item titles of all the rounds (compared as in section 4) and `v` the distinct voter names of all the ballots (compared as in section 4; a ballot with no voter is not counted). The words are `round`, `item` and `voter` when the number is 1.

## 9. Notes and themes

A note of the drawing stands at `x = (the band's right edge) + 24`, `y = frame.y + 64`, 220 wide and as high as the note; the next note is 20 below. The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change.

## 10. What the drawing does not say

The drawing shows what the author wrote. It does not say which item won, it does not order the items by total, it gives no average, no percentage and no position, it does not read the allowance (a voter who used more than the number in it is a warning of the rules file,
not a colour), it does not choose the items of a runoff, it does not say that anyone agreed or decided, and it does not promise that a voter was anonymous.
The warnings of the rules file are diagnostics; the picture is the same with or without them.

## 11. Worked examples, recomputed by a test

All come from the conformance cases `mvote-*`, tested by `rendering-multivote.test.mjs`, which recomputes every number below, and every item of the other cases, from this chapter, not from the code.

1. **The full record** (`mvote-full`): one round `Round 1` of six items and four ballots (Ana, Ben, Sam, Lee). The item column is the minimum `200`, each ballot column is `56`, Total is `56`, so the table is `200 + 4 × 56 + 56 = 480` wide and the block `496`; the band is `496` wide (the question wraps into two lines) and
   `8 + (16 + 40) + (4 + 17) + 8 = 93` high at `(32, 64)`. The block starts at `y = 64 + 93 + 16 = 173`; the heading takes `17 + 8`, so the table starts at `y_t = 173 + 8 + 25 = 206`; the header row is `max(30, 12 + 14) = 30` high, so the rows start at `236`, each `32` high (`236, 268, 300, 332, 364, 396`),
   ending at `428`; the footer row is at `428`, 32 high, ending at `460`; the block is `460 − 173 + 8 = 295` high, ending at `468`. The caption is at `y = 468 + 24 = 492`: `1 round, 6 items, 4 voters`. The totals are `2 + 3 + 4 = 9`, `2 + 1 = 3`, `2 + 1 = 3`, `1 + 1 = 2`, `1` and `1 + 1 = 2`: the items stay in the order written and the item with the highest total is not marked. The votes used are `5`, `5`, `5` and `5`.
   The number text of row 1 is at `y = 236 + 16 + 13 / 3 = 256.33`.
2. **Two rounds** (`mvote-two-rounds`): the runoff is a second block `16` below the first, with its own widths and its own heading `Runoff`; its three items and four ballots are summed in the same way (`10`, `5`, `5`); the caption counts `2 rounds, 6 items, 4 voters` (the runoff repeats items, which count once, and the same four voters count once).
3. **Numbers** (`mvote-decimals`): `2.50` is drawn `2.5`, `3.14159` is drawn `3.1416`, `1e2` is `100` and `3.14159 + 1e2` is `103.14159`, drawn `103.1416`; the same item twice in one ballot (`Phone them:0.1, phone them:0.2`) is drawn `0.1 + 0.2` and its sum `0.3`.
4. **A vote for an item that is not in the round** (`mvote-unknown-item`): `Fridge magnet:2` is drawn as an extra row after the items, marked `not in this round`, `max(32, 12 + 17 + 14) = 43` high; its sum and the votes used count it.
5. **Parts not read** (`mvote-votes-unparsable`, `mvote-nonfinite`, `mvote-negative`): the parts `Card on the desk 2`, `:1`, `Card on the desk:1e999` and `Card on the desk:-2` are left out of every sum and drawn under the table as `Not read, Ana: ...`.
6. **No round** (`mvote-no-round`): objects outside every container form one round with no heading; the table starts at `y + 8`.
7. **No voter** (`mvote-no-voter`): the header of a ballot with no voter is its title; a title that differs from the voter is drawn under it in small type; the caption counts only the voters written (`Ana` and `anonymous`).
8. **No ballot, no item** (`mvote-no-ballots`, `mvote-no-items`): with no ballot the table has only `Item` and `Total` and every total is `-`; with no item there is no row and the footer row follows the header row.
9. **Long text** (`mvote-long-text`, `mvote-long-word`): a long item, voter, heading, allowance and question wrap at spaces and the rows, the header and the band grow; a word wider than the space makes its column wider.
10. **Twelve items, eight voters** (`mvote-many`): twelve rows and eight ballot columns; the table is `I + 8 × 56 + T` wide at least.
11. **Wrong shapes drawn as written** (`mvote-unknown-kind`, `mvote-round-in-round`, `mvote-object-in-object`, `mvote-voter-twice`, `mvote-item-twice`): an unknown kind is drawn as written; a round inside a round is a block of its own; an object inside an object is drawn right after its holder; two ballots of one voter are two columns; two items with one title are two rows and the votes go to the first.
12. **The night theme** (`mvote-dark`): the colours change and nothing else.

## Open points for the owner

1. **Words in other languages.** The words `Question`, `Allowance:`, `Item`, `Total`, `Votes used`, `not in this round`, `Not read,` and the caption words are fixed English words in the drawing. A reader's language is not yet applied to
   them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier process types). The question, the allowance, the headings, the items and the voters are the author's and are drawn as written.
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **A view with no element draws nothing.** The caption needs at least one element (a round, an object or a note of the drawing) to be drawn.
4. **The text of a note of the drawing** can land away from the note's own bounds in the conformance scenes (a known fault of the generic note code, not of this profile); no case of this chapter uses one.
5. **The count of voters** counts distinct voter names, so several ballots signed `anonymous` count as one voter, and a ballot with no voter text counts as none. The owner may prefer another count.
6. **Repeated `anonymous`** triggers the repeated-voter warning like any other name, because the profile never reads a voter text as more than text.
7. **Extra rows and parts not read** are drawn although they are errors, so that no authored text is lost; this goes a little beyond the brief, which only asks for the diagnostics.
8. **Item titles with a comma** cannot be matched (the votes text is split at commas).
9. **Not in this version:** running a vote, anonymity guarantees, pins as votes, picking runoff items, ties, winners, weights, percentages.
