# Rendering: nominal group technique records

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`ngtRecord` in `graph-profiles.ts`, with the lists, the numbers, the sums and the checks in `profiles/src/ngt.ts`) and the conformance cases whose names
begin `ngt-` (cases 1113 to 1134). It applies to the profile `ngt.record@1`, whose rules are in `standard/codex/NGT-RULES.md`. A nominal group technique record is the **result** of a
nominal group session, drawn as a static diagram: the question, then four phases left to right: the private lists, the round-robin list, the clarifications and the ranking table with a
total for each idea. It records what was written; it does not run a session, it never interprets the scale, it never orders or ranks the ideas by total and it never names a winner or
consensus. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a card, a column and the header band grow to hold their text and never hide any.

## 1. The input

In a view of `ngt.record@1`:

- The view options `question`, `ranking_scale` and `participants` (all text, trimmed). `ranking_scale` is the scale **as written**; the drawing does not read it.
- An element with the role `container` is a **private list**. Its title (trimmed) is the participant's name, its **heading**. The ideas listed in its `members` belong to it, in the order of the members. `x_ngt.kind` is read only by the checks.
- An element with the role `object` is an **idea**. Its title (trimmed) is the idea. It may set `x_ngt.by`, `x_ngt.clarification` and `x_ngt.ranks` (all text, trimmed). `x_ngt.kind` is read only by the checks.
- An element with the role `note` is a **note of the drawing** (section 9). There are no relations.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. After the drawing,
the view moves the whole picture right by a transform on each item when something would lie left of its margin of 20; the rule belongs to the view and is not
repeated here (open point 2). The primitives are not moved. A view with no element draws nothing, not even the caption (open point 3).

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a
space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a
word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words is one empty line, which draws nothing.

## 3. The lists and the numbers

1. **The holder.** The holder of an idea is the first private list, in the order written, that lists it in its members. An idea listed by no private list is in the **combined list**.
2. **The private lists**, in the order written, each with the ideas it holds in the order of its members. The same text may be in several private lists.
3. **The combined list**: the ideas no private list holds, **in the order written** (the order of the elements). This is the **round-robin order**. An idea written inside another idea is not allowed (see the rules file) and is simply drawn at its own place in the order written; a private list inside another is drawn as a list of its own at its place in the order written.
4. **The round-robin number** of a combined idea is its position in the combined list, counting from 1. A private idea has no number.
5. **The participants** of the ranking are the names found in the ranks of the combined ideas, in the order of first appearance (ideas in the order written, parts in the order written), two names being the same when they are equal after trimming, ignoring capitals and treating a run of spaces as one space. The first spelling is drawn.

## 4. Ranks, sums and numbers

The `ranks` text of a combined idea is split at the commas. In each part (trimmed) the **name** is what stands before the **last colon** (trimmed) and the **number** what stands after it (trimmed); the number must be written as an optional sign, digits with an optional decimal point and
an optional exponent (`4`, `-1.5`, `.5`, `2.`, `1e2`), and be a finite number (`1e999` is not). A part that is not of that form is **left out** of the table and the sum (the check reports it). A participant named twice in one idea keeps **both numbers**.

- The **cell** of a participant for an idea shows that participant's numbers for the idea joined with ` + `, or `-` when there are none.
- The **total** of an idea is the **plain sum** of all its numbers (all participants, all parts that read), added in the order written, and `-` when the idea has no number. Nothing else is derived: no average, no position, no mark for the highest total.
- A **number is drawn** by rounding it to four decimals, writing it with exactly four decimals, removing the trailing zeros and then a bare decimal point, and writing `-0` as `0`: `2.50` is `2.5`, `3.14159` is `3.1416`, `1e2` is `100` and `0.1 + 0.2` is `0.3`. The same rule is used for a cell and a total.

## 5. The widths of the four regions

Every region has one width for the whole record. A word is never split, so a width is made large enough for the widest word it must hold (an estimate rounded up to a whole number).

- **A private column** `P`: 160, or the largest of: the widest word of a heading (size 13) plus 16; the widest word of an idea (size 13) or of a detail line (size 11) plus 32.
- **The number space** `N`: 34, or the estimate of `#` and the number of combined ideas (size 11), rounded up, plus 10.
- **A combined card** `C`: 240, or the widest word of an idea (size 13) or of a `By:` line (size 11) plus 16 plus `N`.
- **A clarification note** `K`: 200, or the widest word of a clarification (size 11) plus 16. It is only present when an idea has a clarification.
- **A participant column** of the table: 56, or the largest of the widest word of the name (size 11) and the whole estimate of each of its cells (size 13), rounded up, plus 12. The **Total column**: 56, or the largest of the estimate of `Total` (size 11) and of each total (size 13), rounded up, plus 12. The table is only present when there is a participant.

The regions stand left to right, 16 apart, starting at x = 32: the private columns (when there is a private list: each `P` wide, 8 apart), then the combined cards, then the clarification notes (when present), then the table (when present).
The **content width** is from x = 32 to the right edge of the last region present.

## 6. The header band

The band is a rounded rectangle at `(32, 64)`, as wide as the content width but not less than **360**, corner radius 8, 1.5 wide, fill `#eff6ff`, outline `#1d4ed8`. It is drawn when the question, the scale or the participants text is written, and holds, from the top down, with
the cursor `c` starting at `64 + 8`:

- the question, when written: the word `Question` at `(44, c + 11)` (size 11, weight 600, opacity 0.75); then `c = c + 16`; the question wrapped at size 16 with the limit `band width − 24`, line `j` at `(44, c + 16 + 20 × j)`, weight 700; then `c = c + 20 × lines`;
- `Scale: ` and the scale, when written: wrapped at size 13 with the same limit, line `j` at `(44, c + 4 + 13 + 17 × j)`; then `c = c + 4 + 17 × lines`;
- `Participants: ` and the participants text, when written: the same way.

Its height is `8 + (16 + 20 × question lines) + (4 + 17 × scale lines) + (4 + 17 × participants lines) + 8`, counting only the parts written. Below it, 16 further down, the phase headings begin; with no band they begin at `y = 64`.

## 7. Headings, columns, cards, notes and rows

**The phase headings.** One for each phase present, at the left edge of its region, as wide as the region: `1. Private idea capture` (when there is a private list), `2. Round-robin recording`, `3. Clarification` (when a note is present) and `4. Individual ranking` (when the table is present).
Each is wrapped at size 12 with the region's width as the limit, line `j` at `(left edge, y + 12 + 16 × j)`, weight 700. The headings are as high as the tallest of them, `16 × lines + 6`. The regions begin below them, at `y₀`.

**The private columns.** The column of a list is a rounded rectangle at `(its x, y₀)`, `P` wide, corner radius 8, 1 wide, fill `#f8fafc`, outline `#cbd5e1`, **as high as the tallest column**. The heading (the participant) is wrapped at size 13 with the limit `P − 16`, line `j` at `(x + 8, y₀ + 8 + 13 + 17 × j)`, weight 600;
then the count line `n ideas` (`1 idea`; `0 ideas`) at `(x + 8, y₀ + 8 + 17 × heading lines + 2 + 11)`, size 11, opacity 0.75. The cards start at `y₀ + 8 + 17 × heading lines + 2 + 14 + 8`, at `x + 8`, `P − 16` wide, **stacked, 8 apart**. A column is as high as its cards' start, plus the heights of the cards and 8 between two, plus 8.
A private **card** is a rounded rectangle, corner radius 6, 1 wide, fill `#ffffff`, outline `#94a3b8`. Its text is wrapped with the limit `P − 16 − 16`: the idea (size 13, line 17, `t` lines) at `(x + 8, y + 8 + 13 + 17 × j)`, then the **detail lines** that are written, in this order and each at size 11, line 14, opacity 0.7:
`By: ` and the text, `Clarified: ` and the text, `Ranks: ` and the text (as written; they are in no table and no sum), the first at `(x + 8, y + 8 + 17 × t + 2 + 11)`. The card is `max(32, 16 + 17 × t + (2 + 14 × detail lines when there are some))` high.

**The table header.** When the table is present, the header row is at `y₀`, as high as `max(30, 12 + 14 × the most lines of a participant name)`: for each participant a rounded rectangle (corner radius 4, 1 wide, fill `#f1f5f9`, outline `#cbd5e1`) of that column's width, with the name wrapped at size 11 with the limit `width − 12`, centred (text-anchor middle) at `x + width / 2`, line `j` at `y₀ + 6 + 11 + 14 × j`, weight 700;
then the Total cell the same way (fill `#e2e8f0`) with the word `Total`. The rows start **8** below the header, or at `y₀` when there is no table.

**The rows.** One row for each combined idea, in order, stacked **8** apart. A row has a height `h`: the largest of **40**, the height of its card and the height of its note.

- The **card**: `C` wide, `h` high, a rounded rectangle, corner radius 6, **1.5** wide, fill `#fffbeb`, outline `#b45309`. The number `#n` at `(x + 8, y + 8 + 11)` (size 11, weight 700, opacity 0.75); the idea wrapped at size 13 with the limit `C − 16 − N`, line `j` at `(x + 8 + N, y + 8 + 13 + 17 × j)`; then, when `by` is written, `By: ` and the text wrapped at size 11 with the same limit, line `j` at `(x + 8 + N, y + 8 + 17 × t + 2 + 11 + 14 × j)`, opacity 0.7.
  The card's own height is `16 + 17 × t + (2 + 14 × by lines, when written)`.
- The **note** (when the idea has a clarification): `K` wide, `h` high, corner radius 6, 1 wide, fill `#ecfdf5`, outline `#047857`; the clarification wrapped at size 11 with the limit `K − 16`, line `j` at `(x + 8, y + 8 + 11 + 14 × j)`. Its own height is `16 + 14 × lines`. An idea with no clarification has no note.
- The **table row** (when the table is present): one rounded rectangle (corner radius 4, 1 wide, fill `#ffffff`, outline `#cbd5e1`) for each participant column and one for Total (fill `#f1f5f9`), each `h` high. The text of a cell is centred at `x + width / 2`, with the baseline at `y + h / 2 + 13 / 3`, size 13; a `-` has opacity 0.7; the total has weight 700.

So an idea reads straight across the picture: its card, its note and its numbers share one top and one height. The rows' bottom is the last row's bottom, or the private columns' bottom if that is lower.
**The drawing order** is the band, the phase headings, the private columns, the private cards, the combined cards, the table header, then for each row its note and its table row, then the caption, then the notes of the drawing.

## 8. The caption

The **caption** is a rounded rectangle `(32, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, fill `#f8fafc`, outline `#94a3b8`, where `bottom` is the bottom of section 7 and `estimate` that of the text at size 13.
The text is `p participants, i ideas, r ranked` at `(40, bottom + 24 + 19)`, size 13, weight 600: `p` counts the distinct names (compared as in section 3) of the private lists and of the participants of the ranking, `i` the combined ideas and `r` the combined ideas with at least one number. The words are `participant` and `idea` when the number is 1; `ranked` never changes.

## 9. Notes and themes

A note of the drawing stands at `x = (content width's right edge) + 24` (the right edge of the band when that is wider), `y = frame.y + 64`, 220 wide and as high as the note; the next note is 20 below. The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change.

## 10. What the drawing does not say

The drawing shows what the author wrote. It does not say which idea won, it does not order the ideas by total, it gives no average and no position, it does not read the scale (it cannot tell whether a high or a low number is better), it does not say that the group agreed and it does not promise that a participant was anonymous.
The warnings of the rules file are diagnostics; the picture is the same with or without them.

## 11. Worked examples, recomputed by a test

All come from the conformance cases `ngt-*`, tested by `rendering-nominal-group.test.mjs`, which recomputes every number below, and every item of the other cases, from this chapter, not from the code.

1. **The smallest record** (`ngt-small`): a question and two combined ideas, no private list, no ranks. Only phase 2 is present, so the content width is the 240 of a card and the band is the minimum **360** wide; the question wraps into two lines, so the band is `8 + 16 + 40 + 8 = 72` high
   at `(32, 64)`. The heading `2. Round-robin recording` is at `y = 64 + 72 + 16 = 152`, `16 + 6 = 22` high, so the cards start at `y = 174`: each is `16 + 17 = 33`, raised to the minimum row height **40**, at `y = 174` and `222` (`174 + 40 + 8`). The bottom is `262`, so the caption is at `y = 286`: `0 participants, 2 ideas, 0 ranked`.
2. **The full record** (`ngt-full`): three private lists, four combined ideas, three participants. Private columns are `160` wide, so the first region is `3 × 160 + 2 × 8 = 496` wide and the other regions start at `x = 32 + 496 + 16 = 544` (cards, 240 wide), `800` (notes, 200 wide) and `1016` (the table: three columns of 56 and the Total of 56, `224` wide), so the content width is `1240 − 32 = 1208` and the band is 1208 wide
   and `8 + 36 + 21 + 21 + 8 = 94` high. The headings are at `y = 64 + 94 + 16 = 174`, `22` high, and `y₀ = 196`. The table header is `max(30, 12 + 14) = 30` high, so the rows start at `196 + 30 + 8 = 234`. Row 1: the card `16 + 34 + 2 + 14 = 66` high (two lines and a `By:` line), the note `16 + 28 = 44`: the row is **66** high;
   row 2 is at `234 + 66 + 8 = 308`, 66 high; row 3 (`Phone every patient`, one line, a note of two lines) is `16 + 17 + 2 + 14 = 49` high at `382`; row 4 is at `382 + 49 + 8 = 439`, 66 high, and ends at **505**. The private columns are `49 + 50 + 8 + 67 + 8 = 182` high (the card of two lines is `16 + 34 = 50`, of three lines `67`), ending at `196 + 182 = 378`, above 505.
   The caption is at `y = 505 + 24 = 529`: `3 participants, 4 ideas, 4 ranked`. The totals are `5 + 4 + 3 = 12`, `2 + 3 + 4 = 9`, `1 + 2 + 1 = 4` and `3 + 1 + 2.5 = 6.5`: the ideas stay in the order written and the idea with the highest total is not marked. The number text of row 1 is at `y = 234 + 33 + 13 / 3 = 271.33`.
3. **Numbers** (`ngt-decimals`, `ngt-missing-cells`): `2.50 + 0.1` is `2.6`; `3.14159 + 1e2` is `103.14159`, drawn `103.1416`, its cells `3.1416` and `100`; `0.2 + -1.5` is `-1.3`. In `ngt-missing-cells` Ana left the second idea out, so her cell there is `-`; the third idea has no number, so every cell and its total are `-` (and the caption counts two ranked ideas of three).
4. **The same participant twice** (`ngt-ranks-twice`): `Ana:3, Ben:2, ana:4` gives the cell `3 + 4` for Ana (the first spelling is drawn, the two names are the same) and the total `3 + 4 + 2 = 9`.
5. **Ranks that do not read** (`ngt-ranks-unparsable`, `ngt-ranks-nonfinite`): the parts `Ben 3`, `:2`, `Sam:high` and `Ben:1e999` are left out, and the cells and the sum use only the parts that read; with only `Ana:4` left, the Ben cell is `-`.
6. **A phase left out** (`ngt-no-privates`, `ngt-privates-only`, `ngt-small`): with no private list the first region is absent and the headings begin at `2.`; with no clarification there is no note column; with no ranks there is no table. The phases that remain keep their numbers.
7. **Long text** (`ngt-long-text`, `ngt-long-word`): a long idea, `By:` line, clarification, scale and question wrap at spaces; the row is as tall as the tallest of its card, note and table row; a word wider than the space makes its region wider (in `ngt-long-word` the private column, the card and the note all grow) and the band is at least as wide as the content.
8. **Twelve ideas** (`ngt-many-ideas`): twelve combined ideas `#1` to `#12` and four participants stand in twelve rows, 8 apart; the table has four participant columns and the Total.
9. **Wrong shapes drawn as written** (`ngt-unknown-kind`, `ngt-list-in-list`, `ngt-idea-in-idea`, `ngt-private-details`): an unknown kind is drawn as written; a list inside a list is a column of its own; an idea inside an idea is drawn at its place in the order written; a private idea's `By:`, `Clarified:` and `Ranks:` lines are drawn as written and are added to nothing.
10. **The night theme** (`ngt-dark`): the colours change and nothing else.

## Open points for the owner

1. **Words in other languages.** The words `Question`, `Scale:`, `Participants:`, `By:`, `Clarified:`, `Ranks:`, `Total`, the four phase headings, `ideas` and the caption words are fixed English words in the drawing, and `#n` too. A reader's language is not yet applied to
   them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier process types). The question, the scale, the participants, the names, the ideas and the clarifications are the author's and are drawn as written.
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **A view with no element draws nothing.** The caption needs at least one element (a list, an idea or a note of the drawing) to be drawn.
4. **The text of a note of the drawing** can land away from the note's own bounds in the conformance scenes (a known fault of the generic note code, not of this profile); no case of this chapter uses one.
5. **The option is called `ranking_scale`**, not `scale` as the brief for this type said, because `scale` is already the registered option of the gantt chart (the choices `auto` and `week`). The owner may prefer another name.
6. **Not in this version:** running a session, timers, anonymity guarantees, interpreting the scale, ordering or ranking ideas by total, a winner, ties, weights, several questions on one page.
