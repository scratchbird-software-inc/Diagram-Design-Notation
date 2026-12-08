# Rendering: tables, notes and the body of a card

**Status: part 4 of the rendering specification, for the owner's review.** It says how the body of a card is laid out and
drawn: the table of an element's data or members, and note text. Part 1 defines text measurement `m(text, size, font)`; part
2 the card around the body. All lengths are logical pixels.

## 1. From data to a table

The body of a card is a table when the element has `data` (columns and rows, directly or through a data source) or members.

- **Columns** come from `data.columns` (each has an `id` and optionally `label`, `percentage`, `min_chars`, `max_chars`,
  `max_lines`, `alignment`). A column the view hides (`column_visibility` of that id `hidden`) is dropped; a column marked
  `shown` is kept; the others follow the role's default. The element's `columns` list fixes an order; columns not in it
  follow in their own order.
- **A cell** is the data value as text: a number or string as written, `null` as empty, an object as its JSON. A `domain`
  column shows the domain's name instead of its reference.
- **The header row** shows each column's `label`, or its `id`; it is drawn unless `table.header` is `false`.
- A `field` column of a native card also shows depth and marks: two spaces per level of nesting and `↳ ` for a nested field,
  `⚿ ` for a key, ` []`, ` {}` or ` <variant>` after an array, object or variant, and ` ?` or ` !` for a nullable or required one.

## 2. Column widths

The table is as wide as the card (part 2 gives the card's width, which already allows for the longest word of each column).
Each column has a share of 100 percent:

1. A column with no `percentage` is **automatic**; one with a `percentage` takes it.
2. If the percentages add up to more than 100, the largest are reduced together (ties together) until the sum is 100: the
   greatest value is lowered to the next greatest, and so on, always sharing the excess equally among the columns at the
   greatest value.
3. The automatic columns share what remains (100 less the sum), equally. If there are no automatic columns and the sum is
   below 100, the **last column takes the rest**.

The width of column `i` is `width × share / 100`.

**No word is broken.** Unless the table has a fixed size, each column is then widened to at least its **need**: the width of
the longest word in any of its cells (and its heading) plus 16. The missing width is taken from the columns that have more
than they need, in proportion to their surplus, repeated at most once per column; if no column has a surplus nothing is
taken. A word is a run of characters between white space, or ending at a slash.

## 3. Whether the table fits

Let `z = m("0", size)`, the width of the digit zero. The table **fits** when every column is at least
`z × max(1, min_chars) + 16` wide (`min_chars` of the column, else `table.min_chars`, else 1). When it does not fit, the body
is a single grey square (a rectangle 24 by 24 at (x+12, y+headerHeight+8), fill `#9ca3af`, stroke `#4b5563`) and
`bodyHeight = 40`.

## 4. Cells, lines and rows

A cell's text is cut into lines as in part 2 (between words, or after a slash; a word wider than the cell stays whole, and
is cut with an ellipsis only in a fixed-size table or a column with `max_chars`), in the width

```
cellWidth = column width − 16, and at most z × max_chars when the column has max_chars
```

and at most `max_lines` lines (the column's, else `table.max_lines`, else 6); a cell with more lines ends its last line with
`…`. A line break U+2028 starts a new line; any other newline is a space.

```
lineHeight = 1.3 × size              (size is the card's font size)
row height = (most lines in any cell of the row, at least 1) × lineHeight + 8
bodyHeight = sum of the row heights  (the header row included)
```

## 5. Painting a table

For each row, top to bottom, starting at `y + headerHeight`, and each cell, left to right, starting at `x`:

1. **Cell rectangle** (the cell's width, the row's height): fill `#eef2f6` for the header row (`#334155` in a dark theme),
   `transparent` for the others; stroke `#d4dbe3`, 0.6 wide.
2. **Text**, each line `k` (from 0), `size`, fill the text colour, header cells weight 600:
   - the **horizontal anchor** is the first letter of the column's `alignment`: `r` right (x = cell right − 8, anchor `end`),
     `c` centre (x = cell centre, anchor `middle`), otherwise left (x = cell left + 8, anchor `start`);
   - the **vertical offset** `v` is the second letter: `b` bottom, `v = rowHeight − lines × lineHeight`; `m` middle,
     `v = (rowHeight − lines × lineHeight) / 2`; otherwise `v = 4`;
   - the baseline is `y_row + v + size + k × lineHeight`.

The standard alignment is `lt` (left, top).

## 6. Notes

A card with a description (and no table) shows it as a note, below the header.

- **Size and place:** text size `max(12, 0.82 × size)` (a `draft` body uses 13.333, monospace); starting at x + 14, in the
  width `card width − 28`, the first baseline `headerHeight + bodyHeight + noteSize + 10` below the card's top; at most
  `floor(note.height / (noteSize × 1.4))` lines (`note.height` standard 180).
- **Blocks:** the text is read as Markdown (unless `content.format` is `plain`): paragraphs, headings (levels 1 to 6),
  bulleted lists (each item starts `• `), quotes (each starts `› `) and code. Blocks are laid out one after the other.
- **Font of a block:** a heading's size is `noteSize × (1.55 − 0.08 × level)` and its weight 700; other blocks use `noteSize`.
- **Lines:** a block is cut into lines as a one-column table without header, using the block's font size and a line height of
  1.3 × that size (the lines of text use the same cutting rule as a cell).
- **Painting:** each line is one text with its runs: bold runs weight 700, italic runs italic, code runs in the monospace
  font; runs follow one another along the line. The baseline of line `j` is `y_note + (font − noteSize) + offset`, and `offset`
  grows by `1.4 × font` after each line.
- **Height:** the note's height is the final `offset`, plus 20 when there is text.
- When the lines run out of room (more than the maximum), the last line is a single `…` and the note ends.

## 7. A sample's caption

An element of role `sample` adds a caption under its table: `Sample data`, or `Synthetic · illustrative · not a constraint`
when its mode is synthetic, size 10, at (x + 12, y + headerHeight + bodyHeight + 16); the body is 24 taller.

## 8. Worked example, recomputed by a test

A table element "Orders" with the columns `id`, `name`, `status`, the rows (1, Ann, open) and (2, Bo, closed), a declared width
300, at position (0, 0) in a view at (20, 64); measurement `m(t, size) = 0.58 × size × length(t)` (used only here):

1. The card is 300 wide (declared). The header is 61 high (part 2).
2. Three automatic columns: 100 each. The needs are `m("status") + 16 = 55.68 + 16 = 71.68` at most: all below 100, so nothing moves.
3. `z = m("0", 16) = 9.28`; `9.28 + 16 = 25.28 ≤ 100`: the table fits.
4. Every cell is one line: `lineHeight = 1.3 × 16 = 20.8`; every row is `20.8 + 8 = 28.8`; three rows give `bodyHeight = 86.4`.
5. `naturalHeight = max(100, 61 + 86.4 + 8) = 155.4`; the card is 300 by 155.4.
6. The header cells are at y = 61, 28.8 high, x = 0, 100, 200, filled `#eef2f6`; their texts at x = 8, 108, 208, y = 61 + 4 + 16 = 81.
   The first row is at y = 89.8 (texts at y 109.8) and the second at y = 118.6 (texts at y 138.6).

The test `rendering-tables.test.mjs` projects this element with the reference code and compares.

## Open points for the owner

1. **Section 2 step 2** (water-filling the largest percentages) is exactly what the code does; it is unusual. Keep it, or
   make an over-full table scale all columns proportionally?
2. **A card has two heights of text** (the font size for cells, 0.82 of it for notes); a table cell cannot have its own size.
3. **Markdown in notes** (section 6) is described by its effect; the exact inline syntax (emphasis, code, links) belongs to a
   chapter on text and is still to be written.
