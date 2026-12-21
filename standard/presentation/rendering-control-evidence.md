# Rendering: control-to-evidence maps

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`cteMap` in `graph-profiles.ts`, with the cards, the numbers, the counts and the checks in `profiles/src/cte.ts`) and the conformance cases whose names
begin `cte-` (cases 1437 to 1460). It applies to the profile `cte.map@1`, whose rules are in `standard/codex/CTE-RULES.md`. A control-to-evidence map is a record of what the author wrote:
the controls (or claims) an organisation says it meets, the pieces of evidence it holds and which evidence is offered for which control. The picture has a header band, then two columns of
cards, the controls on the left and the evidence on the right, with a numbered straight line for each "is evidenced by" and the list of the mappings under the picture. It never says that a control is met,
never says that evidence is enough, never reads one mapping as proof that two controls or two frameworks are the same, and never judges the evidence. Every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2. **Every authored text is drawn**: a card and the band grow to hold their text and never hide any.

## 1. The input

In a view of `cte.map@1`:

- The view options `cte_map` (the name of the map), `cte_scope` (what the map covers) and `cte_note` (text, trimmed). All three are drawn **as written**; the drawing never reads the scope as a date or a period.
- An element with the role `object` and `x_cte.kind` `control` (a missing kind is accepted as `control`; any other word is an error of the rules file and the element is still drawn as a control) is a **control**. Its title is the
  control or claim statement; it may set `x_cte.id`, `x_cte.version`, `x_cte.scope`, `x_cte.owner`, `x_cte.note` (text, drawn as written and never checked) and `x_cte.review`, one of the four lowercase words `draft`, `in review`, `reviewed`, `rejected`.
- An element with the role `object` and `x_cte.kind` `evidence` is an **evidence item**. Its title is the name of the evidence; it may set `x_cte.id`, `x_cte.version`, `x_cte.date` (never read as a date), `x_cte.source`, `x_cte.owner` and `x_cte.note`.
- A connector with the relation role `sysml.trace` from a control to an evidence item is a **mapping**, read "the control is evidenced by the evidence item". It may set `x_cte.coverage` (text). A connector that does not go from a control to an
  evidence item (from evidence to a control, between two controls, between two evidence items, to a note), a connector from an element to itself and a mapping repeated between the same two elements (the first one written is kept) are
  not drawn and not counted. The mappings are numbered 1, 2, 3 ... in the order written, counting only those drawn.
- An element with the role `note` is a **note** (section 10).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32`, which is more than the margin of 20 the view keeps,
so the view never has to move it. The primitives are not moved.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin), as in `rendering-labels.md`. Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is
never split; a text with no words has no line and draws nothing. The **widest word** of a text at size s is the largest `ceil(estimate)` of one word of it (0 for no word). The **whole width** of a text is `ceil(estimate)` of the whole text.

## 3. A card

A card is made of the following, in this order. The **heading** is the id and the title joined by one space (the id first; only the one that is written; `-` when neither is written), wrapped at size 13, line height 17, weight 700.
The **field lines** are one text for each field that is written, in this fixed order, each as `Label: text` (the label and the text wrapped together): for a control `Version`, `Scope`, `Owner`, `Note`; for an evidence item `Version`, `Date`,
`Source`, `Owner`, `Note`. They are wrapped at size 12, line height 15. A control that has a review word ends with the **review chip** (section 4).

**The card width.** `CARD_W` is **260**, or more when a word needs it: the largest of 260 and, for every card of the picture (controls and evidence alike), the widest word of its heading at size 13, of any field line at size 12 and the width of its chip
(`ceil(estimate of the word at size 11) + 26`), each plus `2 × 10 + 5 = 25`. All cards are the same width. The text limit is `CARD_W − 25` (235 when `CARD_W` is 260).

**The card height.** `max(48, 10 + 17 × heading lines + (4 + 15 × field lines, when there are any) + (6 + 20, when there is a chip) + 10)`.

A card is a rounded rectangle, corner radius 8, filled `#ffffff`, outlined `#64748b`, 1.5 wide. It carries a **stripe** on its left edge, a rectangle `(x + 1, y + 8, 5, height − 16)` with no outline: `#3b82f6` for a control and
`#10b981` for an evidence item (the column heading says the same, so the colour is never the only sign). The text is drawn from the top down, all at `x + 10 + 5`, the cursor `c` starting at `y + 10`: heading line `j` at `c + 13 + 17 j`;
then `c = c + 17 × lines`; field line `j` at `c + 4 + 12 + 15 j`; then `c = c + 4 + 15 × lines`, when there are field lines.

## 4. The review chip

A control with a review word ends with a chip at `(x + 15, c + 6)`, `chipW` wide and 20 high (`c` is the cursor after the field lines, or after the heading when there are none): a rounded rectangle, corner radius 10, filled `#ffffff`, outlined in the colour of the word, 1.5 wide; a dot,
an ellipse `(chip x + 6, chip y + 6, 8, 8)` with fill and outline of the same colour, 1 wide; and the word at `(chip x + 18, chip y + 14)`, size 11, weight 700. The colours are `draft` `#64748b`, `in review` `#d97706`, `reviewed` `#16a34a`, `rejected` `#dc2626`; any
other word is drawn as written in a chip of `#94a3b8`. A control with no review word has no chip. The chip is white with a mid-tone outline and dot **because a pale fill with light text would vanish on a dark theme**: the night theme turns the white into its surface and the word takes the ink of the theme.

## 5. The header band

When a map name, a scope or a note is written, the band is a rounded rectangle at `(32, 64)`, as wide as `bandW = max(totalW, widest word of the name at size 16 + 20, widest word of "Scope: " and the scope at size 13 + 20, widest word of the note at size 11 + 20)`
(`totalW` is section 6), corner radius 8, 1.5 wide, filled `#eff6ff`, outlined `#1d4ed8`. The text limit is `bandW − 20`. Inside, the cursor starts at `64 + 8`:

- the name (when written), wrapped at size 16, line `j` at `(42, cursor + 16 + 20 j)`, weight 700; the cursor moves `20 × lines + 4`;
- the scope (when written) as `Scope: ` and the text as written, wrapped at size 13, line `j` at `(42, cursor + 13 + 17 j)`; the cursor moves `17 × lines + 4`;
- the note (when written), wrapped at size 11, line `j` at `(42, cursor + 11 + 14 j)`, opacity 0.75.

The height is `8 +` the heights of the parts that are written (`20 × lines`, `17 × lines`, `14 × lines`) `+ 4` between two parts `+ 8`. With nothing written there is no band and `colsTop = 64`; otherwise `colsTop = 64 + height + 16`.

## 6. The columns

There are two columns, **controls on the left, evidence on the right**, whatever order the elements were written in (each column keeps the order written). The left column is at `x = 32` and the right column at `x = 32 + CARD_W + 150`: the two columns are `150` apart, and
`totalW = 2 × CARD_W + 150` (670 when `CARD_W` is 260). Each column has a **heading**, the fixed words `Controls` and `Evidence`, at `(column x, colsTop + 16)`, size 13, weight 700. The first card of a column is at `colsTop + 24` and each next card is **16** below the one
before. A column has no frame; it is as high as its cards. `colsBottom` is the larger of the bottoms of the last cards of the two columns (`colsTop + 24` when both are empty).

## 7. The mappings

Each mapping is drawn once, in the order written, as a straight line from the **right edge of its control card** to the **left edge of its evidence card**: from `p0 = (control x + CARD_W, y0)` to `p1 = (evidence x, y1)`, `M p0 L p1`, 1.5 wide, `#64748b`, no fill.
The ends are spread along the edges: if a card has `n` mappings, its `i`-th mapping (counting from 0 in the order written) ends at `y = card centre y + (i − (n − 1) / 2) × step`, with `step = min(8, floor((height − 16) / (n − 1)))` (0 when `n` is 1), rounded to two decimals.
The **arrowhead** is at the evidence end: a filled triangle (fill and outline `#64748b`, 1 wide) with the tip at `p1`, `b = p1 − 10 d` (`d` is the unit direction of the line) and the two corners `b ± 4 × (−dy, dx)`, in the order tip, `(bx − 4 dy, by + 4 dx)`, `(bx + 4 dy, by − 4 dx)`, each
rounded to two decimals.

The mappings are not routed: lines may cross each other. The numbered list (section 9) always says which control is evidenced by which evidence item.

## 8. The badges

Each mapping has a **badge** that carries its number, drawn after all the cards and lines. It is a circle of radius **9** (an ellipse, bounds `(cx − 9, cy − 9, 18, 18)`), filled `#ffffff`, outlined `#1e293b`, 1.5 wide, with the number centred in it: the text at `(cx, cy + 4)`,
size 11, weight 600, `text-anchor` middle. The centre is on the line, at the distance `d0 = min(24, length / 2)` from `p0` (`length = |p1 − p0|`), rounded to two decimals.

A badge is **clear** when its centre is at least `2 × 9 + 2 = 20` from the centre of every earlier badge, at least `9 + 2 = 11` from every card (the distance from the centre to the card's rectangle) and at least `9 + 2 = 11` from the line of every *other* mapping (the distance from the centre to the line segment `p0 p1`, so that a badge never sits on a line that is not its own). The candidate distances along the line are, in this order, `d0`, `length − d0`,
`d0 + 20`, `length − d0 − 20`, `d0 + 40`, `length − d0 − 40` and so on, as long as `d0 + 20 k` is no more than `length − d0 − 20 k`. The first clear candidate is taken; if none is clear, the badge stays at `d0`. The badges are placed in the order of the mappings.

## 9. The caption and the numbered list

The **caption** is a rounded rectangle `(32, colsBottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, where `estimate` is that of the text at size 13. The text is `c controls, e evidence items, m mappings`
(`1 control`, `1 evidence item`, `1 mapping` for one), followed, when at least one control has one of the four review words, by `; ` and `r reviewed, i in review, d draft, x rejected` in this order, leaving out the words with a count of zero. It is drawn at
`(32 + 8, colsBottom + 24 + 19)`, size 13, weight 600. `c` is the number of controls, `e` of evidence items and `m` of mappings drawn; a review word that is not one of the four is not counted. Nothing else is worked out: no score, no percentage, no coverage and no "complete".

The **numbered list** starts at `y = colsBottom + 24 + 28 + 20`. There is one entry for each mapping drawn, in the order of the mappings. An entry has the number and a full stop, `n.`, at `(32, y + 13)`, size 13, weight 600; and the text
`name of the control evidenced by name of the evidence item`, followed by ` (coverage)` when a coverage text is written, wrapped at size 13 with the limit `listW − 28`, line `j` at `(32 + 28, y + 13 + 17 j)`, size 13. The **name** of a card is its id when one is written, else its title. `listW` is `totalW`, or more
when a word needs it (the widest word of an entry at size 13 plus 28). The entry is `17 × (lines)` high and the next one starts **6** below it. The list has no height limit: every mapping is listed in full.

## 10. Notes

A note stands at `x = 32 + max(totalW, bandW) + 24`, `y = colsTop`, 220 wide and as high as the note (its own height); the next note is 20 below.

## 11. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change. The stripes, the dots and the outlines of the chips are mid-tone colours that stay readable on both a light and a dark surface.
The review word is always written in the chip, so the colour is never the only sign.

## 12. What the drawing does not say

The drawing records what the author wrote. It does not say that a control is met, that evidence is enough or current, or that a review was done; the review word is the author's. A mapping is one control to one evidence item in one record: it is never read as a mapping between two frameworks and
never as proof that two controls are equivalent. The warnings and errors of the rules file (a control with no evidence, a reviewed control with no evidence, evidence that no control uses, a mapping the wrong way round) are diagnostics; the picture is the same with or without them, and a mapping the wrong way round is
the only thing left out of it.

## 13. Worked examples, recomputed by a test

All come from the conformance cases `cte-*`, tested by `rendering-control-evidence.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **The worked map** (`cte-worked`): the name `Demo` (one line) and the scope `Scope: Web shop` (one line) make the band `8 + 20 + 4 + 17 + 8 = 57` high and `670` wide at `(32, 64)`, so `colsTop = 64 + 57 + 16 = 137`; the headings `Controls` and `Evidence` are drawn at `(32, 153)` and `(442, 153)`,
   and the first cards at `y = 137 + 24 = 161`. `CARD_W` is 260, so the right column is at `x = 32 + 260 + 150 = 442` and `totalW = 670`. The control `AC-1 Sign-in is protected` has one heading line and four field lines (`Version: 2`, `Scope: Web`, `Owner: IT`, `Note: Draft`) and the chip `draft`:
   `10 + 17 + (4 + 60) + (6 + 20) + 10 = 127`, so it is `(32, 161, 260, 127)` and the chip is at `(47, 258, 70, 20)` (`chipW = ceil(estimate of draft) + 26`). `BK-1 Backups are tested` has only a heading, `10 + 17 + 10 = 37`, which is raised to the least height, 48, so it is at `(32, 304, 260, 48)`
   (`161 + 127 + 16 = 304`). The evidence `EV-1 Policy` has four field lines and no chip: `10 + 17 + 64 + 10 = 101`, at `(442, 161, 260, 101)`; `EV-2 Restore log` is `(442, 278, 260, 48)` (`161 + 101 + 16 = 278`). `colsBottom = 352`.
   The control AC-1 has two mappings and its centre is at `161 + 63.5 = 224.5`; with `step = min(8, floor(111 / 1)) = 8` its ends are `220.5` (mapping 1, to EV-1) and `228.5` (mapping 3, to EV-2). EV-1 has one mapping, at its centre `161 + 50.5 = 211.5`; EV-2 has two (mappings 2 and 3, in this order) at its
   centre `278 + 24 = 302` minus and plus 4, `298` and `306`. Mapping 1 is `M292,220.5 L442,211.5`, `length = 150.27`, so its badge is at `d0 = 24` from the start, centred at `(315.96, 219.06)`; mapping 2 runs from `(292, 328)` (the centre of BK-1) to `(442, 298)` with its badge at `(315.53, 323.29)`; mapping 3 is
   `M292,228.5 L442,306` and its badge at 24 would be 20.6 from badge 1, so it is clear and stays at `(313.32, 239.52)`. The caption is `2 controls, 2 evidence items, 3 mappings; 1 draft` in the box `(32, 376, 389.3, 28)`. The list starts at `y = 352 + 24 + 28 + 20 = 424`; the entries are `AC-1 evidenced by EV-1`,
   `BK-1 evidenced by EV-2 (monthly)` and `AC-1 evidenced by EV-2`, 23 apart (`17 + 6`).
2. **The full map** (`cte-full`): six controls and seven evidence items in `CARD_W = 260`, the four review words and a control with none (no chip), nine mappings of which three end at EV-02 and two start at AC-2, and the caption `6 controls, 7 evidence items, 9 mappings; 2 reviewed, 1 in review, 1 draft, 1 rejected`.
3. **No id, only a title** (`cte-no-id`, `cte-title-only`): a control with no id has the title alone as its heading and is named in the list by its title; an evidence item with no id is named by its title, one with an id and no title by the id; both cards are the least height, 48, when nothing else is written.
4. **Warnings and review words** (`cte-unmapped`, `cte-unused`, `cte-reviewed-bare`, `cte-review-unknown`, `cte-review-missing`): a control with no evidence and evidence that no control uses are drawn like any other card and simply have no line; a review word that is not one of the four (`Reviewed`, `approved`) is
   drawn as written in a grey chip and is not counted in the caption; with no review word on any control the caption has no review part.
5. **Mappings that are not drawn** (`cte-link-reverse`, `cte-link-controls`, `cte-link-evidence`, `cte-link-self`, `cte-duplicate-link`): a mapping written from evidence to a control, between two controls, between two evidence items or from a control to itself is not drawn, not numbered and not counted; a repeated mapping is drawn once.
6. **Band parts and empty columns** (`cte-no-map`, `cte-no-controls`): with no map name the band holds the scope and the note only; with no control the left column has only its heading and the caption is `0 controls, 2 evidence items, 0 mappings`.
7. **Fan-out and fan-in** (`cte-fan`): the control `CH-1` has five mappings, so its line ends are 8 apart around the middle of its right edge (`step = min(8, floor((card height − 16) / 4))`), the evidence `EV-12` has four mappings, and the badges that would touch an earlier badge move 20 at a time along their lines.
8. **Long text and a long word, many cards, the night theme** (`cte-long-text`, `cte-long-word`, `cte-many`, `cte-dark`): every field wraps at the card width and the card grows; a word wider than the space is never split, so `CARD_W` becomes `ceil(estimate) + 25` for the widest word and every card and both columns are that wide; the long coverage text wraps in the list;
   ten controls and twelve evidence items stack 16 apart with seventeen crossing lines, each with its own badge; the night theme draws the same places.

## Open points for the owner

1. **Words in other languages.** The words drawn inside the picture (`Controls`, `Evidence`, `Scope:`, the labels `Version`, `Scope`, `Date`, `Source`, `Owner` and `Note`, the words `evidenced by`, and the words of the caption) are fixed English words in the drawing. A reader's language is not yet applied to them; DDN has
   no general way to translate words drawn inside a picture (the same open point as for the earlier types). The review words themselves are the fixed words of the notation.
2. **No routing.** Straight lines may cross each other. The numbered list therefore always names every mapping.
3. **A badge in a very crowded picture** may still touch another badge, a card or another line when every candidate place was taken (section 8).
4. **Not in this version:** certification, legal sufficiency, a mapping between frameworks, evidence storage or hashing, collection, freshness or expiry, scoring, approvals as authority.
