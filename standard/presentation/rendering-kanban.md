# Rendering: Kanban boards

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`kanban` in `graph-profiles.ts`) and the conformance cases whose names begin `kanban-` (cases 631 to 638). It applies to the
profile `kanban.board@1`, whose rules are in `standard/codex/KANBAN-RULES.md`. A board is a row of columns with cards stacked in
them; there is no search, and every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `kanban.board@1`:

- An element with the role `container` is a **column**. Columns are drawn from left to right in the order of the view. A column
  may set `x_kanban.kind` (`start`, `active` or `done`, default `active`) and `x_kanban.wip` (a whole number, at least 1).
- An element with the role `object` that is a member of a column (written indented under it) is a **card** in that column. A
  card may set `x_kanban.owner` (text), `x_kanban.size` (text) and `x_kanban.blocked` (true or false). The cards of a column are
  in the order of its `members` list. A card that is a member of two columns belongs to the first of them.
- An element with the role `object` that is a member of no column is a **loose card** (section 5).
- An element with the role `note` is a **note** (section 5).
- Relations are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The view's title band
keeps the content at least 64 below the top of the view, so the board starts at `frame.y + 64`. Every other number below is
added to that start.

## 2. Counting text

Text is never measured with the font. A string at size s is `estimate = (sum of a factor per character) × s + 8`, the label
estimate of `rendering-labels.md`, section 2 (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for
`M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). **Wrapping** breaks a text into lines at white space: words are
added to the line while the estimate of the line, with a single space before each added word, is no more than the limit; a word that
would make it longer starts a new line. A word is never split, so a word wider than the limit stands alone on its line and is wider
than the limit. A text with no words is one empty line, which draws nothing.

## 3. The column

The constants are: column width **W = 220**, gap between columns **16**, padding **10**, card width **CW = W − 2 × 10 = 200**, gap
between cards **8**, line height of a card **17**, minimum column height **160**.

- Column i has `x = frame.x + 20 + i × (220 + 16)`, `y = top`, with `top = frame.y + 64`, and the width 220.
- Its **header** has the lines of its title wrapped at size 14 to the limit `220 − 24 − 64 = 132` (112 for a `done` column, which
  keeps 20 for its check mark). Its height is `22 + 18 × lines`: 40 for one line.
- The **count** is the number of cards, written `n`; when the column has a `wip` it is written `n / wip`, whatever n is. Its width
  is the estimate at size 13. The count is **over** when n is greater than `wip`.
- The **height of every column** is the same: the greatest, over the columns, of `header + 10 + stack + 10` where `stack` is the
  sum of the heights of the column's cards plus 8 between each two (0 for no cards), and at least 160.

A column is drawn in this order (all lines 1 wide):

1. a rectangle `(x, top, 220, height)` filled `#f1f5f9`, outlined `#cbd5e1`;
2. a line from `(x, top + header)` to `(x + 220, top + header)`, colour `#cbd5e1`;
3. for a `done` column, a **check mark**: the path `M x+12,top+21 L x+16,top+25 L x+23,top+15`, no fill, stroke `#16a34a`, width 2;
4. each line of the title, at `(x + 12, top + 25 + 18 × k)` for line k from 0 (the x is `x + 32` for a `done` column), size 14,
   weight 600;
5. the count. Not over: the text at `(x + 220 − 12, top + 25)`, size 13, anchored at its end. Over: first a **warning pill**, a path of
   the rounded rectangle `(x + 220 − 12 − w, top + 9, w, 22)` (w the width of the count, corner radius 11, as the path
   `M l+11,t H r−11 Q r,t r,t+11 V b−11 Q r,b r−11,b H l+11 Q l,b l,b−11 V t+11 Q l,t l+11,t Z` for left l, right r, top t and bottom b)
   with the fill `#b91c1c` at `fill-opacity` 0.15, the stroke `#b91c1c`, width 1.5, and then the count at `(x + 220 − 12 − w / 2, top + 25)`,
   size 13, weight 700, anchored at its middle.

The **text colour** of every text on a board is the view's text colour (default `#1f2933`; a theme changes it). Colour that
carries meaning is therefore on shapes: the pill, the stripe and the check mark.

## 4. The card

A card in a column has the width 200 and, in the column, `x = column.x + 10`. Its title is wrapped at size 13 to the limit
`200 − 24 = 176`; it has **lines** L of them. It has a **meta line** when it has an owner, a size or `blocked: true`.

- The **height** is `10 + 17 × L + (22 if there is a meta line) + 10`: 37 for one line, 59 with a meta line.
- The first card of a column has `y = top + header + 10`; each next card is `height + 8` below the one before.

A card is drawn in this order:

1. a rectangle `(x, y, 200, height)` filled `#ffffff`, outlined `#94a3b8`, width 1;
2. when blocked, the **stripe**: a rectangle `(x, y, 4, height)` filled `#dc2626`, no outline (stroke `none`, width 0);
3. each line of the title at `(x + 12, y + 23 + 17 × k)`, size 13;
4. the meta line, whose baseline is `y + 26 + 17 × L`, size 11: the owner at `x + 12`; the size anchored at its end at `x + 200 − 12`;
   and, for a blocked card, the word `blocked`, weight 700, anchored at its end at `x + 200 − 12`, moved left by the estimate of the size
   at size 11 plus 6 when there is a size.

A card with no title text draws no title text but keeps one line of height.

## 5. Loose cards and notes

- A **loose card** is listed under the board. With `bottom = top + column height` (`top` when there are no columns), loose card j (from 0)
  has the baseline `y = bottom + 28 + 22 × j`; it draws a square `(frame.x + 20, y − 10, 10, 10)` with no fill, outlined `#94a3b8`, width
  1.2, and the text `title (no column)` at `(frame.x + 20 + 16, y)`, size 13. Its bounds are `(frame.x + 20, y − 14, w + 22, 18)`, w the estimate of that
  text at size 13.
- A **note** stands to the right: `x = frame.x + 20 + (number of columns) × 236 + 24`, the first at `y = top`, each 220 wide and as high as the
  element's own height (80 when it has none), 20 apart. It is drawn as its own glyph when it has one, otherwise as a box filled
  `#fff7d6` outlined `#d4b84a`, width 1.

The scene lists the columns (in view order), then the cards (column by column), then the loose cards, then the notes.

## 6. Worked examples, recomputed by a test

All come from the conformance cases `kanban-*`, tested by `rendering-kanban.test.mjs`, which recomputes every number below from this
chapter, not from the code.

1. **A board** (`kanban-board`: To do, a start column with one card; Doing, a column with a limit of 3 and two cards; Done, a done column
   with one card). Every card has a meta line, so each is 59 high. Doing has `40 + 10 + (59 + 8 + 59) + 10 = 186`, which is more than
   160, so every column is 186 high. The columns are at x = 20, 256 and 492, y = 64. The first card of each column is at y = 64 + 40 + 10 = 114,
   at x = 30, 266 and 502; the second card of Doing is at y = 114 + 59 + 8 = 181. Doing has two cards and a limit of 3, so its count reads
   `2 / 3`, not over, anchored at x = 256 + 220 − 12 = 464, y = 89. The card `Fix the login page` has its title at (278, 137), its
   owner `AB` at (278, 157) and its size `S` ending at x = 266 + 200 − 12 = 454. The check mark of Done is
   `M504,85L508,89L515,79` and its title is at x = 492 + 32 = 524.
2. **A column over its limit** (`kanban-over-limit`: a limit of 2 and three cards). The count is `3 / 2`; its estimate at size 13 is
   `(0.65 + 0.4 + 0.65 + 0.4 + 0.65) × 13 + 8 = 43.75`, so the pill is `(184.25, 73, 43.75, 22)` (x = 20 + 220 − 12 − 43.75) and the count is centred at x = 206.125.
   With no meta line each card is 37 high: `40 + 10 + (37 × 3 + 8 × 2) + 10 = 187`.
3. **A column at its limit** (`kanban-at-limit`): the count `2 / 2` is drawn plain, with no pill.
4. **A blocked card** (`kanban-blocked`): the card `Waiting for a reply`, blocked with no owner and no size, has a meta line with only the word
   `blocked`, ending at x = column.x + 10 + 200 − 12. The card `Refund backlog` has both a size `L` and the word, which ends 6 plus the
   estimate of `L` (`0.65 × 11 + 8 = 15.15`) to the left of the size's end. The stripe is 4 wide and as high as the card.
5. **A card in no column** (`kanban-no-column`): the two loose cards are at y = 64 + 160 + 28 = 252 and 274 (the column holds one card, so it is 160 high).
6. **A done column with a long title** (`kanban-done`): `Waiting for the customer to answer` at size 14 and the limit 132 breaks into the
   lines `Waiting for`, `the customer` and `to answer` (`Waiting for the` already estimates over 132), so the header is
   `22 + 18 × 3 = 76` and the lines are at y = 89, 107 and 125. The title of the done column `Done and released` has the limit 112 and breaks into `Done and` and `released`, so its header is 58.
7. **Empty columns** (`kanban-empty`): with no cards the stack is 0, so each column is `40 + 10 + 0 + 10 = 60`, raised to the minimum 160.
8. **A note** (`kanban-note`): with three columns the note is at x = 20 + 3 × 236 + 24 = 752, y = 64, 220 × 80.

## Open points for the owner

1. **Colour of text.** All text takes the view's text colour, which is why the warning and the blocked marker are drawn with shapes. A
   board in a theme with a text colour that does not contrast with the column fill is repaired by the same rules as any other view.
2. **A board wider than the frame.** The columns are not wrapped to a second row; a board of many columns is as wide as it needs.
3. **The count of a column with a limit** always shows the limit (`2 / 3`), so a reader sees the room left. Say if a plain count under the
   limit is wanted.
4. **A `start` column** is drawn like an `active` one; only `done` has a marker. The kind is kept so that a later version, or another
   program, can use it.
5. **Not in this version:** transition history, swim lanes and card dependencies (no relation is drawn between cards).
