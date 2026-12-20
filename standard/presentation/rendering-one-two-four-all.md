# Rendering: 1-2-4-All records

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`oooRecord` in `graph-profiles.ts`, with the stages, the numbers, the counts and the checks in `profiles/src/ooo.ts`) and the conformance cases whose names
begin `ooo-` (cases 1159 to 1179). It applies to the profile `ooo.record@1`, whose rules are in `standard/codex/OOO-RULES.md`. A 1-2-4-All record is the **result** of one
session, drawn as a static picture: a header band with the prompt and the minutes, then four stage columns left to right (Solo, Pairs, Fours, All) holding the entries as cards,
with a numbered straight link for each "this fed that" and the list of the links under the picture. It records what was written. It does not run a session, it never ranks an idea, it never
measures participation or equality and it never says that a stage was completed. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a card, a column and the band grow to hold their text and never hide any.

## 1. The input

In a view of `ooo.record@1`:

- The view options `prompt` and `minutes` (text, trimmed). Both are drawn **as written**; the drawing never reads the minutes as numbers.
- An element with the role `container` is a **stage**. It sets `x_ooo.kind` to `stage` (a missing kind is accepted) and `x_ooo.stage` to one of the words `solo`, `pairs`, `fours`, `all`,
  and may set `x_ooo.note` (text). Its members (the elements written indented under it) are the entries it holds, in the order written. An entry that two stages hold belongs to the first.
- An element with the role `object` is an **entry**. Its title is the text of the entry; it may set `x_ooo.who` and `x_ooo.note` (text, drawn as written and never parsed). An entry that no stage holds is **loose** (section 3).
- A connector with the relation role `sysml.trace` between two entries is a **link**, written from the entry of the earlier stage to the entry it fed. A link from an entry to itself, a link to
  something that is not an entry, and a link repeated between the same two entries in the same direction (the first one written is kept) are not drawn and not counted.
  The links are numbered 1, 2, 3 ... in the order written, counting only those drawn. A link that goes to the same stage or back to an earlier one is an **error** of the rules file but is drawn like any other.
- An element with the role `note` is a **note** (section 10).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at
`x = 32`, which is more than the margin of 20 the view keeps, so the view never has to move it (open point 2). The primitives are not moved.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin), as in `rendering-labels.md`. Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is
never split; a text with no words is one empty line, which draws nothing. The **widest word** of a text at size s is the largest `ceil(estimate)` of one word of it (0 for no word).

## 3. The columns

There is one column for each of the four stage words, **always in the order solo, pairs, fours, all**, whatever order they are written in. If a stage word is written once, its container is that column.
If a stage word is not written, its column is still there, empty. These are the **four fixed columns**, at positions 0 to 3. Then come the **extra columns**, in the order written: a container whose
`x_ooo.stage` is not one of the four words (or is missing), and a container whose stage word was already written (the second and later ones), each holding its own entries; and, last, one column for the
**loose** entries (in the order written) if there are any. So there are `n = 4 + (extra columns)` columns. The entries of an extra column are drawn there but have a rank only when the stage written twice has a word
(its stripe and its place in the caption follow the word); an unknown word, no word and the loose column have none (a grey stripe, no place in the caption).

**The card width.** `CARD_W` is **184**, or more when a word needs it: the largest of 184, of the widest word of a title at size 13 plus `2 × 10 + 5 = 25`, of the widest word of a who text or a note at size 11 plus 25, and of the
widest word of a column head (section 5; size 14 for the name, size 11 for the note). Every column is `COL_W = CARD_W + 24` wide, **16** apart, starting at `x = 32`: column `i` is at `x = 32 + (COL_W + 16) i`.
The whole picture is `totalW = n COL_W + 16 (n − 1)` wide; four columns of 208 are `4 × 208 + 3 × 16 = 880`. All columns are the same height `colH` (section 5). A column is a rounded rectangle
`(x, colsTop, COL_W, colH)`, corner radius 6, filled `#f1f5f9`, outlined `#94a3b8`, 1 wide. A **written** fixed column has a solid outline; **every other** column (a stage not written, and every extra column) has a dashed
outline (`6 4`).

## 4. The header band

When a prompt or minutes is written, the band is a rounded rectangle at `(32, 64)`, as wide as `bandW = max(totalW, widest word of the prompt at size 16 + 20, widest word of "Minutes: " and the minutes at size 13 + 20)`, corner
radius 8, 1.5 wide, filled `#eff6ff`, outlined `#1d4ed8`. The text limit is `bandW − 20`. Inside, the cursor starts at `64 + 8`:

- the prompt (when written): the small word `Prompt` at `(42, cursor + 11)`, size 11, weight 600, opacity 0.75; the cursor moves 16; the prompt wrapped at size 16, line `j` at `(42, cursor + 16 + 20 j)`, weight 700; the cursor moves `20 × lines`;
- the minutes (when written): `Minutes: ` and the text as written, wrapped at size 13, line `j` at `(42, cursor + 4 + 13 + 17 j)`.

The height is `8 + (16 + 20 × lines of the prompt) + (4 + 17 × lines of the minutes) + 8`, leaving out a part that is not written. With no prompt and no minutes there is no band, and `colsTop = 64`; otherwise
`colsTop = 64 + height + 16`.

## 5. Inside a column

From the top of the column, the cursor is at `y = colsTop + 12`. First comes the **head**: the **name** at size 14, weight 600, wrapped at `CARD_W`, line height 17 — the container's title when one was written (and is not empty),
otherwise the stage word with a capital letter (`Solo`, `Pairs`, `Fours`, `All`; this is also the label of a stage that was not written), `-` for an extra column with neither, and the fixed text `No stage` for the loose column;
then the **note** (when written), wrapped at size 11 at `CARD_W`, italic, line height 14. Head line `j` is drawn at `(x + 12, y + size)`; after each line the cursor moves down by its line height. After the head the cursor moves down 8 more.
The cards follow, the first at the cursor, each next one **40** below the one before. A card's x is `column x + 12`.

The column's **content height** is `12 + head height + 8 + the card heights + 40 × (cards − 1) + 12`, and `colH = max(120, the largest content height of any column)`.

## 6. A card

Every card is `CARD_W` wide. The text limit is `CARD_W − 25` (159 when `CARD_W` is 184). The card has, from the top:

- the **who** text (when written), wrapped at size 11, line height 14, weight 600, opacity 0.75, with 2 more below it;
- the **title**, wrapped at size 13, line height 17, weight 600;
- the **note** (when written), wrapped at size 11, line height 14, opacity 0.7, with 4 above it.

The height is `max(56, 10 + (14 × who lines + 2 when there is a who text) + 17 × title lines + (4 + 14 × note lines when there is a note) + 10)`. A card is a rounded rectangle, corner radius 8, filled `#ffffff`,
outlined `#64748b`, 1.5 wide. It carries a **stripe** on its left edge, a rectangle `(x + 1, y + 8, 5, height − 16)` with no outline, whose fill says the stage: solo `#3b82f6`, pairs `#f59e0b`, fours `#8b5cf6`, all `#10b981`;
an entry with no rank is `#94a3b8`. The stage name is always written at the top of the column, so the colour is never the only sign. The text is drawn from the top down, the cursor `c` starting at `y + 10`, all at `x + 10 + 5`:
who line `j` at `c + 11 + 14 j`, then `c = c + 14 × lines + 2`; title line `j` at `c + 13 + 17 j`; then `c = c + 17 t`; note line `j` at `c + 4 + 11 + 14 j`.

## 7. The links

Each link is drawn once, in the order written, **behind** the cards. Let `A` be the card of the earlier entry and `Z` the card of the entry it fed, with centres `ca` and `cz`.
An **edge point** of a card toward a point `t` is where the line from the card's centre to `t` leaves the card: with `(dx, dy) = t − centre`, `s = min((CARD_W / 2) / |dx|, (height / 2) / |dy|)` (an infinite term when the
denominator is 0) and the point is `centre + s × (dx, dy)`, rounded to two decimals.

- The link runs from the edge point of `A` toward `cz` to the edge point of `Z` toward `ca`: `M p0 L p1`, 1.5 wide, `#64748b`, no fill. The unit direction is `d = (p1 − p0) / |p1 − p0|`.
- When `Z` also has a link to `A` (one each way), both are moved **6 to the right of the way they go**: `u` is the unit vector from `ca` to `cz` and both `p0` and `p1` are moved by `6 × (−uy, ux)` (rounded again to two decimals).
- The **arrowhead** is at the end of the entry that was fed only: a filled triangle (fill and outline `#64748b`, 1 wide) with the tip at `p1`, `b = p1 − 10 d` and the two corners `b ± 4 × (−dy, dx)`, in the order tip,
  `(bx − 4 dy, by + 4 dx)`, `(bx + 4 dy, by − 4 dx)`, each rounded to two decimals.

The links are not routed: a link may pass behind a card that lies between its ends (it goes across any column in between, also an empty dashed one) and may cross other links. A link may skip a stage; the drawing treats all
links alike, and a link that goes back is not marked or coloured. The numbered list (section 9) always says which entry fed which.

## 8. The badges

Each link has a **badge** that carries its number, drawn after all the cards (so no card hides it). It is a circle of radius **9** (an ellipse, bounds `(cx − 9, cy − 9, 18, 18)`), filled `#ffffff`, outlined `#1e293b`, 1.5 wide,
with the number centred in it: the text at `(cx, cy + 4)`, size 11, weight 600, `text-anchor` middle, `#1e293b`. The centre is on the link, at the distance `d0 = min(24, length / 2)` from `p0`
(`length = |p1 − p0|`), rounded to two decimals; a short link (shorter than 48) has its badge in the middle. When the link has a link the other way, its badge is moved a further **6** to the right of the way it goes (the same vector as the link).

A badge is **clear** when its centre is at least `2 × 9 + 2 = 20` from the centre of every earlier badge, and at least `9 + 2 = 11` from every card (the distance from the centre to the card's rectangle). The candidate distances along the
link are, in this order, `d0`, `length − d0`, `d0 + 20`, `length − d0 − 20`, `d0 + 40`, `length − d0 − 40`, `d0 + 60`, `length − d0 − 60` (the same sideways move applied to each; a distance that is not between 0 and `length` is left out).
The first clear candidate is taken; if none is clear, the badge stays at `d0`. The badges are placed in the order of the links.

## 9. The caption and the numbered list

The **caption** is a rounded rectangle `(32, colsBottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, where `colsBottom = colsTop + colH` and `estimate` is that of the text at size 13.
The text is `s solo notes, p pairs, f fours, a shared (k links)` (`1 link` when k is 1) at `(32 + 8, colsBottom + 24 + 19)`, size 13, weight 600. `s`, `p`, `f` and `a` are the numbers of entries held by the stage with that
word (also by a second stage with the same word); entries of an unknown or missing stage word and loose entries are not counted. `k` is the number of different links drawn. Nothing else is worked out: no participation, no completeness, no ranking.

The **numbered list** starts at `y = colsBottom + 24 + 28 + 20`. There is one entry for each drawn link, in the order of the links. An entry has the number and a full stop, `n.`, at `(32, y + 13)`, size 13, weight 600; and
the text `title of the earlier entry to title of the later entry` (the titles as written) wrapped at size 13 with the limit `listW − 28`, line `j` at `(32 + 28, y + 13 + 17 j)`, size 13. `listW` is `totalW`, or more when a word of a title
needs it (the widest word at size 13 plus 28). The entry is `17 × (lines)` high and the next one starts **6** below it. The list has no height limit: every link is listed in full.

## 10. Notes

A note stands at `x = max(32 + totalW, 32 + bandW) + 24`, `y = colsTop`, 220 wide and as high as the note (its own height); the next note is 20 below.

## 11. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change. The stripes are the only colour that says anything, and the column name says the same.

## 12. What the drawing does not say

The drawing records what the author wrote. It does not say that a stage was held or completed, it does not require entries in every stage, it does not measure who took part, and it does not rank or mark any idea.
A stage that was not written is shown as empty, not as skipped. The warnings and errors of the rules file are diagnostics; the picture is the same with or without them. An entry in no stage, a stage with an unknown or
missing word and a stage written twice are drawn in the extra columns so that nothing the author wrote is left out.

## 13. Worked examples, recomputed by a test

All come from the conformance cases `ooo-*`, tested by `rendering-one-two-four-all.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **The full record** (`ooo-full`): the prompt is one line (`What would make our waiting room less stressful for patients?`) and the minutes one line, so the band is `8 + (16 + 20) + (4 + 17) + 8 = 73` high and `colsTop = 64 + 73 + 16 = 153`.
   The cards: `Calmer music and softer light` (who `Ana`, two title lines) is `10 + 16 + 34 + 10 = 70`; `A clear sign that shows how long the wait is` (three lines) is `10 + 16 + 51 + 10 = 87`; `Tell people their place in the queue by text` (three title lines and a note of two lines) is
   `10 + 16 + 51 + (4 + 28) + 10 = 119`. The first column has the head `Solo` and the note `Each person alone` (`17 + 14 = 31`), so its content height is `12 + 31 + 8 + (70 + 87 + 87 + 119) + 3 × 40 + 12 = 546`; the others are 277, 216 and 278, so `colH = 546` and the columns are
   `(32, 153, 208, 546)`, `(256, 153, ...)`, `(480, 153, ...)`, `(704, 153, ...)`; `colsBottom = 699`. The first cards are at `(44, 204)`, `(44, 314)` (`204 + 70 + 40`) and `(44, 441)`. Link 1 runs from the first card (centre `(136, 239)`) to `Make the chairs and the corner more comfortable` in the second column:
   its path is `M193.86,274 L288.09,331`, 110.1 long, so `d0 = 24` and its badge is centred at `(214.4, 286.42)`, bounds `(205.4, 277.42, 18, 18)`. The caption box is `(32, 723, 391.25, 28)` with the text `4 solo notes, 2 pairs, 1 fours, 2 shared (9 links)` at `(40, 742)`.
   The list starts at `y = 723 + 28 + 20 = 771`; entries of one line are 23 apart (`17 + 6`), and an entry of two lines is 40 high with its gap.
2. **A link that skips stages** (`ooo-skip`): Solo and All are written, so Pairs and Fours are dashed empty columns with the head `Pairs` and `Fours` at `(x + 12, 153 + 12 + 14)`; link 1 runs straight across them, `M228,218 L716,218`, and is not a diagnostic.
3. **A stage not written, and written out of order** (`ooo-missing-stage`, `ooo-out-of-order`): Fours is not written, so its column (position 2) is the dashed empty column headed `Fours`. When the stages are written All, Fours, Pairs, Solo, the columns still stand Solo, Pairs, Fours, All, and the links are numbered in the order written.
4. **Extra columns** (`ooo-stage-twice`, `ooo-unknown-stage`, `ooo-outside`, `ooo-no-stage-word`): the second `solo` stage, `More solo notes`, is the fifth column, at `x = 32 + 4 × 224 = 928`, dashed, with its title in bold at the top; its entries keep the blue stripe of Solo and are counted as solo notes.
   A stage with the word `quartets` stands there the same way, with a grey stripe and no count; an entry held by no stage stands in a fifth column headed `No stage`.
5. **Links that go the wrong way** (`ooo-backward-link`, `ooo-same-stage-link`, `ooo-self-link`, `ooo-duplicate-link`): the link from Pairs back to Solo and the link inside one column are errors of the rules file but are drawn and numbered like any other; the self link is not drawn, not numbered and not counted; the repeated link is drawn once.
6. **Band parts** (`ooo-no-prompt`, `ooo-prompt-only`) **and empty records** (`ooo-empty`, `ooo-orphan`): with no prompt the band holds the minutes only (`8 + (4 + 17) + 8 = 37`); with no minutes it holds the prompt only (`8 + 36 + 8 = 52`). With no entry the columns are the least height, 120, and the caption is
   `0 solo notes, 0 pairs, 0 fours, 0 shared (0 links)`. An entry with no incoming link is drawn like any other.
7. **Long text and a long word** (`ooo-long-text`, `ooo-long-word`): the prompt and the minutes wrap in the band; cards wrap who, title and note and grow; the list lines wrap at `listW − 28`. A word wider than the space is never split: with the title
   `Anticonstitutionnellement-comprehensive-registration` the card width becomes `ceil(estimate) + 25 = 447`, the columns `471` wide (`32` and `519` are their x), and every other card in the picture is as wide.
8. **Many entries and the night theme** (`ooo-many`, `ooo-dark`): ten entries in Solo stack 40 apart and make the column tall; the other columns stay short; ten straight links cross, each with its own badge and list line. The night theme draws the same places.

## Open points for the owner

1. **Words in other languages.** The words drawn inside the picture (`Prompt`, `Minutes:`, `Solo`, `Pairs`, `Fours`, `All`, `No stage`, `-`, `to` in the list and the words of the caption) are fixed English words in the drawing. A reader's language is not
   yet applied to them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier types).
2. **The picture is moved right when something lies left of the margin.** The picture starts at `x = 32`, so nothing is moved, but the rule for the amount belongs to the view and is not written here.
3. **No routing.** Straight links may pass behind a card or an empty column and cross each other. The numbered list therefore always names every link.
4. **A badge in a very crowded picture** may still touch another badge or a card when every candidate place was taken (section 8).
5. **The minutes** are one text for the whole record, drawn once in the band, as the owner's scope said "text as written"; a text for each stage is not in this version.
6. **Not in this version:** running a session, timers, any participation or equality claim, ranking, voting, several prompts on one page.
