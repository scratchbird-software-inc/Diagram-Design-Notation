# Rendering: Double Diamond

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`ddDiamond` in `graph-profiles.ts`, with the counts and the checks in `profiles/src/dd.ts`) and the conformance cases whose names begin
`dd-` (cases 989 to 1010). It applies to the profile `dd.diamond@1`, whose rules are in `standard/codex/DD-RULES.md`. A Double Diamond record
is four phase columns, left to right, under two diamonds, holding the author's records as cards, with a numbered arrow for each "this led to that"
and the reasons listed under the picture. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `dd.diamond@1`:

- An element with the role `container` is a **phase**. It sets `x_dd.kind` to `phase` and `x_dd.phase` to one of the words `discover`, `define`, `develop`, `deliver`,
  and may set `x_dd.note` (text). Its members (the elements written indented under it) are the records it holds, in the order written. A record that two phases hold belongs to the first.
- An element with the role `object` is a **record**. It sets `x_dd.kind` to `research`, `problem`, `concept` or `evidence`, and may set `x_dd.round`, `x_dd.source` and `x_dd.note`
  (text, drawn as written and never parsed). A record that no phase holds is **loose** (section 4).
- A connector with the relation role `sysml.trace` between two records is an **arrow**. It is written from the earlier record to the record it led to, and may set `x_dd.why`
  (the reason in words). An arrow from a record to itself, an arrow to something that is not a record, and an arrow repeated between the same two records in the same direction
  (the first one written is kept) are not drawn and not counted. The arrows are numbered 1, 2, 3 ... in the order written, counting only those drawn.
- An element with the role `note` is a **note** (section 10).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at
`x = 32`, which is more than the margin of 20 the view keeps, so the view never has to move it (open point 2). The primitives are not moved.

## 2. Counting text

As in `rendering-interrelationship.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a space, `i`,
`l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a word is added to the line
while the estimate of the line is no more than the limit; a word is never split; a text with no words is one empty line, which draws nothing.

## 3. The columns

There is one column for each of the four phases, **always in the order discover, define, develop, deliver**, whatever order they are written in. If a phase word is written once, its container is
that column. If a phase word is not written, its column is still there, empty. These are the **four fixed columns**, at positions 0 to 3. Then come the **extra columns**, in the order
written: a container whose `x_dd.phase` is not one of the four words (or is missing), and a container whose phase word was already written (the second and later ones), each holding its own records; and, last,
one column for the **loose** records (the records no phase holds, in the order written) if there are any. So there are `n = 4 + (extra columns)` columns.

Every column is **208** wide, **16** apart, starting at `x = 32`: column `i` is at `x = 32 + 224 i`. The whole picture is `totalW = 208 n + 16 (n − 1)` wide; four columns are `4 × 208 + 3 × 16 = 880`.
All columns are the same height `colH` (below). A column is a rounded rectangle `(x, colsTop, 208, colH)`, corner radius 6, filled `#f1f5f9`, outlined `#94a3b8`, 1 wide. A **written** fixed column has a solid
outline; **every other** column (a phase not written, and every extra column) has a dashed outline (`6 4`).

## 4. The strip

The strip is at the top of the picture, `stripTop = 64`. It has the two diamonds on top, **36** high, and under them the four phase names. Its height is `stripH = 36 + 8 + 17 × u + 6`, where `u` is the largest number of lines of any of the four
phase names, each name wrapped at size 14 with the limit `208 − 32 = 176` (so `stripH = 67` when every name is one line). The name of a fixed column is the **title** of its container when one was written (and not empty), otherwise the phase word with a
capital letter (`Discover`, `Define`, `Develop`, `Deliver`). The extra columns have no name in the strip (they carry their own title inside, section 5). The names stand under the diamonds, not inside them, so that no text ever touches an outline.

Two **diamonds** are drawn, both filled `#f8fafc`, outlined `#64748b`, 1.5 wide. With `mid = stripTop + 18` and `bottom = stripTop + 36`, diamond `k` (0 for the first, 2 for the second) has the corners, in this order,
`(x0, mid)`, `(xm, stripTop)`, `(x1, mid)`, `(xm, bottom)`, where `x0 = 32 + 224 k` (the left edge of column `k`), `x1 = 32 + 224 (k + 1) + 208` (the right edge of column `k + 1`) and `xm = (x0 + x1) / 2`, which is the
middle of the gap between the two columns. The first diamond is therefore over Discover and Define, and the second over Develop and Deliver; each is widest at the line between its two columns. The names are drawn
after the diamonds, size 14, weight 600, centred (`text-anchor` middle) at the middle of their column, `x = 32 + 224 i + 104`, line `j` of a name at `y = stripTop + 36 + 8 + 14 + 17 j`.

The columns start under the strip: `colsTop = stripTop + stripH + 12`.

## 5. Inside a column

From the top of the column, the cursor is at `y = colsTop + 12`. First comes the **header**, which depends on the column:

- a **written fixed column** with a note: the note, wrapped at size 11 with the limit **184**, italic, line height 14;
- a fixed column that was **not written**: its phase word as written in lowercase (`define`), size 14, weight 600, line height 17;
- an **extra column**: its title (the container's title, or `-` when it has none; the loose column's title is the fixed text `No phase`), size 14, weight 600, wrapped at 184, line height 17; then the note, if any, as above.

Header line `j` is drawn at `(x + 12, y + size)`, where `y` is the cursor before the line and size is the line's size (14 or 11); after each line the cursor moves down by its line height (17 or 14). If there was any header, the cursor moves down 8 more.
The cards follow, the first at the cursor, each next one **40** (`GAP_Y`) below the one before. A card's x is `column x + 12`.

The column's **content height** is `12 + (header height + 8 when there is a header) + the card heights + 40 × (cards − 1) + 12`, and `colH = max(120, the largest content height of any column)`.

## 6. A card

Every card is **184** wide. The text limit is `184 − 2 × 10 − 5 = 159`: the padding is `10` and the stripe takes `5`. The card has, from the top:

- a **kind line** when the kind is written: the kind word with a capital letter (`Research`), size 11, weight 600, opacity 0.75, line height 14 plus 2 below it (so it takes 16);
- the **title**, wrapped at size 13 with the limit 159, line height 17, weight 600;
- the **details** (`k` lines in all), each wrapped at size 11 with the limit 159, line height 14, opacity 0.7, in this order: `Round: ` and the round (when written), `Source: ` and the source (when written), the note (when written).

The height is `max(56, 10 + (16 when there is a kind line) + 17 × t + (4 + 14 × k when k > 0) + 10)`. A card is a rounded rectangle, corner radius 8, filled `#ffffff`, outlined `#64748b`, 1.5 wide.
It carries a **stripe** on its left edge, a rectangle `(x + 1, y + 8, 5, height − 16)` with no outline, whose fill says the kind: research `#3b82f6`, problem `#f59e0b`, concept `#8b5cf6`, evidence `#10b981`; any other kind, and no
kind, `#94a3b8`. The word is always written too, so the colour is never the only sign. The text is drawn from the top down, the cursor `c` starting at `y + 10`, all at `x + 10 + 5`: the kind line at `c + 11`, then `c = c + 16`;
title line `j` at `c + 13 + 17 j`; then `c = c + 17 t`; detail line `j` at `c + 4 + 11 + 14 j`. A kind that is not one of the four is drawn as written (with a capital letter), and the card is the same otherwise.

## 7. The arrows

Each arrow is drawn once, in the order written, **behind** the cards. Let `A` be the card of the earlier record and `Z` the card of the record it led to, with centres `ca` and `cz`.
An **edge point** of a card toward a point `t` is where the line from the card's centre to `t` leaves the card: with `(dx, dy) = t − centre`, `s = min(92 / |dx|, (height / 2) / |dy|)` (an infinite term
when the denominator is 0) and the point is `centre + s × (dx, dy)`, rounded to two decimals.

- The arrow runs from the edge point of `A` toward `cz` to the edge point of `Z` toward `ca`: `M p0 L p1`, 1.5 wide, `#64748b`, no fill. The unit direction is `d = (p1 − p0) / |p1 − p0|`.
- When `Z` also has an arrow to `A` (one each way), both are moved **6 to the right of the way they go**: `u` is the unit vector from `ca` to `cz` and both `p0` and `p1` are moved by `6 × (−uy, ux)`
  (rounded again to two decimals). The two run side by side, 12 apart.
- The **arrowhead** is at the end of the record that was led to only: a filled triangle (fill and outline `#64748b`, 1 wide) with the tip at `p1`, `b = p1 − 10 d` and the two corners `b ± 4 × (−dy, dx)`, in the order tip,
  `(bx − 4 dy, by + 4 dx)`, `(bx + 4 dy, by − 4 dx)`, each rounded to two decimals.

The arrows are not routed: an arrow may pass behind a card that lies between its ends and may cross other arrows. An arrow may go forward, skip a phase, go back to an earlier phase (iteration) or stay in its column; the
drawing treats all alike, and a backward arrow is not marked or coloured.

## 8. The badges

Each arrow has a **badge** that carries its number, drawn after all the cards (so no card hides it). It is a circle of radius **9** (an ellipse, bounds `(cx − 9, cy − 9, 18, 18)`), filled `#ffffff`, outlined `#1e293b`, 1.5 wide, with the
number centred in it: the text at `(cx, cy + 4)`, size 11, weight 600, `text-anchor` middle, `#1e293b`. The centre is on the arrow, at the distance `d0 = min(24, length / 2)` from `p0` (`length = |p1 − p0|`), rounded to two decimals; a short arrow
(shorter than 48) has its badge in the middle. When the arrow has an arrow the other way, its badge is moved a further **6** to the right of the way it goes (the same vector `6 × (−uy, ux)` as the arrow), so that the two badges of a pair stand 24 apart.
The cards are 40 apart in a column and the columns 40 apart, so a badge 24 along an arrow usually stands in the gap and not on a text.

A badge is **clear** when its centre is at least `2 × 9 + 2 = 20` from the centre of every earlier badge, and at least `9 + 2 = 11` from every card (the distance from the centre to the card's rectangle). The candidate distances along the arrow are, in this
order, `d0`, `length − d0`, `d0 + 20`, `length − d0 − 20`, `d0 + 40`, `length − d0 − 40`, `d0 + 60`, `length − d0 − 60` (the same sideways move applied to each; a distance that is not between 0 and `length` is left out). The first clear candidate is taken; if none is clear,
the badge stays at `d0`. The badges are placed in the order of the arrows.

## 9. The caption and the numbered list

The **caption** is a rounded rectangle `(32, colsBottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, where `colsBottom = colsTop + colH` and `estimate` is that of the text at size 13.
The text is `r records, a arrows, k rounds` (`1 record`, `1 arrow`, `1 round` when the number is 1) at `(32 + 8, colsBottom + 24 + 19)`, size 13, weight 600. `r` counts all the records (also the loose ones),
`a` the different arrows drawn, and `k` the number of different non-empty round texts, compared exactly as written (`1` and `1 ` are the same after trimming; `1` and `round 1` are two). Nothing else is worked out:
no readiness, no completeness and no percentage of a phase.

The **numbered list** starts at `y = colsBottom + 24 + 28 + 20`. There is one entry for each drawn arrow **that has a reason** (an arrow with none has its badge and no entry), in the order of the arrows. An entry has the number and a full stop, `n.`,
at `(32, y + 13)`, size 13, weight 600; and the reason wrapped at size 13 with the limit `totalW − 28`, line `j` at `(32 + 28, y + 13 + 17 j)`, size 13. The entry is `17 × (lines)` high and the next one starts **6** below it.
The list has no height limit: every reason is drawn in full, however many lines it needs.

## 10. Notes

A note stands at `x = 32 + totalW + 24`, `y = colsTop`, 220 wide and as high as the note (its own height); the next note is 20 below.

## 11. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change. The stripes are the only colour that says anything, and the word on the card says the same.

## 12. What the drawing does not say

The drawing records what the author wrote. It does not say that a phase is ready or finished, it does not require the phases to be worked in order, and an arrow that goes back or skips a phase is drawn like any other.
A phase that was not written is shown as empty, not as late. The warnings and errors of the rules file are diagnostics; the picture is the same with or without them. A record in no phase, a phase with an unknown word and
a phase written twice are errors, and are drawn in the extra columns so that nothing the author wrote is left out.

## 13. Worked examples, recomputed by a test

All come from the conformance cases `dd-*`, tested by `rendering-double-diamond.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **Four phases** (`dd-full`): there is no phase name longer than one line, so `stripH = 36 + 8 + 17 + 6 = 67` and `colsTop = 64 + 67 + 12 = 143`. The cards: `Customers say they forget their cards` is two title lines and `Source: Ten street interviews`
   wraps to two lines, so its height is `10 + 16 + 34 + (4 + 28) + 10 = 102`; `Half the stamps are never used` is also 102; `Regulars want a reward that needs no card` (three lines, one detail line, `Round: 1`) is `10 + 16 + 51 + (4 + 14) + 10 = 105`;
   `The reward must be easy to explain at the till` (three lines; `Round: 2` and a note of two lines) is `10 + 16 + 51 + (4 + 42) + 10 = 133`; `Phone number as the card` and `Every tenth coffee is free` (two lines, `Round`) are `10 + 16 + 34 + 18 + 10 = 88`; the evidence card (three lines,
   `Round: 2` and a note of two lines) is 133. The content heights of the four columns are `12 + 102 + 40 + 102 + 12 = 268`, `12 + 105 + 40 + 133 + 12 = 302`, `12 + 88 + 40 + 88 + 12 = 240` and `12 + 133 + 12 = 157`, so `colH = 302` and the columns
   are `(32, 143, 208, 302)`, `(256, 143, ...)`, `(480, 143, ...)`, `(704, 143, ...)`; `colsBottom = 445`. The first cards are at `(44, 155)` and `(44, 297)` (`155 + 102 + 40`) in the first column and `(268, 155)` in the second.
   Arrow 1 runs from the first card (centre `(136, 206)`) to the third (centre `(360, 207.5)`): the edge point of the first card is `(228, 206.62)` (`s = min(92 / 224, 51 / 1.5) = 0.4107`) and the second is `(268, 206.88)`, so the path is `M228,206.62 L268,206.88` and the head is
   `M268,206.88 L257.97,210.81 L258.03,202.82 Z`. Its length is 40, so `d0 = 20` and the badge is centred at `(248, 206.75)`, bounds `(239, 197.75, 18, 18)`, with the text `1` at `(248, 210.75)`. Arrow 2 (the second card to the third) is `M217.31,297 L276.3,260`, 69.64 long,
   so `d0 = 24` and its badge is centred at `(237.64, 284.25)`. Arrow 4, from the fifth card back to the fourth (the second column), is an iteration: it is drawn like the others. The caption box is `(32, 469, 246.3, 28)` (`445 + 24`) with the text `7 records, 6 arrows, 2 rounds`
   at `(40, 488)`. The list starts at `y = 469 + 28 + 20 = 517`: entry 1 at `y = 517`, entry 2 at `517 + 17 + 6 = 540`, and so on, 23 apart.
2. **The smallest record** (`dd-small`): one phase, one record; the other three columns are dashed (`(256, 143, 208, 120)`, ...) and each holds only its phase word, `define`, `develop`, `deliver`, at `(x + 12, 143 + 12 + 14)`, that is `y = 169`. `colH` is the least, 120.
   The caption is `1 record, 0 arrows, 0 rounds`. Nothing is warned about.
3. **Going back and skipping** (`dd-iteration`, `dd-skip`): the arrow from a concept back to the problem, and the arrow from research straight to a concept, are drawn like the others and are not warnings.
4. **A phase not written, and written out of order** (`dd-missing-phase`, `dd-out-of-order`): Develop is not written, so its column (position 2) is the dashed empty column labelled `develop`; the arrow from Define to Deliver passes behind it. When the phases are written
   Deliver, Discover, Develop, Define, the columns still stand Discover, Define, Develop, Deliver, and the arrows are numbered in the order written (1 is the arrow written first, from a concept in Develop to the evidence in Deliver).
5. **Extra columns** (`dd-phase-twice`, `dd-unknown-phase`, `dd-outside`): the second `discover` phase, `More discovery`, is the fifth column, at `x = 32 + 4 × 224 = 928`, dashed, with its title in bold at the top and its record below; a phase with the word `explore` stands there the same way, and the four
   fixed columns are then all empty and dashed. A record held by no phase stands in a fifth column headed `No phase`; its arrow, from `Customers forget their cards` in the first column, is `M228,192.57 L940,212.43` and its badge is at `(251.99, 193.24)`, bounds `(242.99, 184.24, 18, 18)`.
   The list entry is as wide as the whole picture, `5 × 208 + 4 × 16 = 1104`.
6. **Rounds** (`dd-rounds`): the texts `1`, `1`, `round 2` and none are drawn as `Round: 1`, `Round: 1`, `Round: round 2` and no round line; the caption counts 2 rounds.
7. **Side by side** (`dd-opposite`): the two arrows are 12 apart (`y = 196` and `y = 184`) and their badges stand 24 apart at `y = 202` and `y = 178` (centres), because each badge is moved a further 6 to the right of the way its arrow goes.
8. **Crowded badges** (`dd-crowded`): four arrows leave the same card. The first badge stands at `d0` on its arrow; a later badge that would touch an earlier one or a card takes the first clear place in the order of section 8, which for arrow 4 is the place `length − d0` from the start (24 before the head);
   the test checks every badge against all earlier badges and all cards.
9. **The warnings and errors** (`dd-no-why`, `dd-self`, `dd-duplicate`, `dd-no-evidence`, `dd-orphan`, `dd-unknown-kind`, `dd-no-kind`): drawn as written. An arrow with no reason has its badge and no list entry; the self arrow is not drawn, not numbered and not counted; the repeated arrow is drawn once; a record with no kind has no kind line
   (its card is 16 lower than with one) and a grey stripe; an unknown kind is drawn as written with a grey stripe.
10. **Long text** (`dd-long-text`), **a note** (`dd-note`) and **the night theme** (`dd-dark`): the first phase title wraps to three lines (`Discover and listen / to everyone in the / northern region`), so `stripH = 36 + 8 + 51 + 6 = 101` and `colsTop = 177`; its note wraps in the header; the first card is 282 high, and
    `colH = 438`. The reason of arrow 1 wraps to three lines in the list (51 high, the next entry starts 6 below). The note stands at `x = 32 + 880 + 24 = 936`, `y = 143`. The night theme draws the same places.

## Open points for the owner

1. **Words in other languages.** The kind words, `Round:`, `Source:`, `No phase`, the lowercase phase words in an empty column, `-` and the words of the caption (`record(s)`, `arrow(s)`, `round(s)`) are fixed English words in the drawing. A reader's language is not
   yet applied to them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier types).
2. **The picture is moved right when something lies left of the margin.** The picture starts at `x = 32`, so nothing is moved, but the rule for the amount belongs to the view and is not written here.
3. **No routing.** Straight arrows may pass behind a card or cross each other. The reasons are therefore always in the numbered list, never on the arrows.
4. **A badge in a very crowded picture** may still touch another badge or a card when every candidate place was taken (section 8); this has not been seen in the cases.
5. **Not in this version:** a forced linear flow, automatic readiness or gates, dates, owners, several projects on one page, other frameworks' phase names.
