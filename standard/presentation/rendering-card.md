# Rendering: the card

**Status: part 2 of the rendering specification, for the owner's review.** It says exactly how the **card** is drawn: the
frame, icon, type label, name, body, badges and status dot that most elements share. It covers the native cards of the
profiles `ddn@1`, `mindmap.basic@1` and `concept.map@1`. Elements drawn as shapes (actors, flowchart and state symbols,
and so on) are the next part, the role-by-role table (fill and stroke per role) is generated in a later part, and the
hand-drawn look is `rendering-handdrawn.md` (the neo look has no chapter yet). Part 1 (`rendering-foundations.md`) defines coordinates, primitives and text
measurement; `m(text, size, font)` below is that measurement. Every length is in logical pixels.

## 1. Inputs and their standard values

| Name | Property | Standard value |
| --- | --- | --- |
| `S` font size | `style.font_size` | 16 |
| font | `style.font` | `sans` |
| text colour | `text.color` | `#1f2933` |
| position (px, py) | `position` | the layout's (part: layout); relative to the view's origin (vx, vy) |
| declared size | `size.width`, `size.height` | none |
| widest, tallest | `min(text.max_width, max_size.width)` and `min(text.max_height, max_size.height)` | 4000 |
| smallest size | `min_size.width`, `min_size.height` | 0 |
| fit | `text.fit` | `auto` (also `grow`, `shrink`) |
| smallest font when shrinking | `text.min_font` | 8 |
| type label shown | `display.kind` of the view is not `none` | shown |
| outline width | `border.width` if above 0, else `symbol.width`, else the role's width | 1.2 |
| note height limit | `note.height` | 180 |

The card is placed at `x = vx + px`, `y = vy + py`.

## 2. Width

**Text is measured in the weight it is drawn in:** the type label and its code at weight 700, the title at 600 (the
header of a table is drawn at 600; the cells and notes at 400). `m(text, size, font, weight)` below always means this. Let `code` be
the role's type code (section 7). With the type label shown (`display.kind` not `none`):
`roleWidth = min(96, max(30, m(code, 10.5))) + 12`; with it hidden, `roleWidth = 0`.

`width = size.width` when declared. Otherwise
`width = max(248, min(360, W + roleWidth + 48))` where `W` is the width of the widest line of the title (lines are separated
by the U+2028 break), and then these only ever make it larger, never above the widest allowed:

- the longest single word of the title: `width = max(width, L + roleWidth + 48)`, where `L` is the width of the longest word
  (words are split at white space and after a slash), so a word is never broken;
- with `text.fit grow`, `width = max(width, W + roleWidth + 48)` again (the same rule, kept for the property);
- a body that is a table: `width = max(width, Σ (longest word of each column's cells and heading + 16))`;
- `min_size.width` is a floor.

Finally `width = min(widest allowed, width)`, and a declared `size.width` is used as given.

## 3. The two columns of the header

When the type label is shown and the role is not drawn centred (actors, flowchart and state symbols, use cases and process
and store symbols are the next part):

```
available   = max(8, width − 28)
typeWidth   = max( min( max(20, m(code, 10.5)), max(20, min(96, 0.32 × available)) ),
                   min(0.5 × available, L_code) )        L_code = width of the code's longest word
titleOffset = 14 + typeWidth + 12
titleWidth  = max(8, width − 14 − titleOffset)
```

Without the type label (or for a centred role) there is no column: `titleOffset = 14 + roleWidth` and
`titleWidth = max(20, width − roleWidth − 44)`.

## 4. Lines of text

A text is cut into lines by the rule of the text chapter: between words, or after a slash; a word wider than the line stays
whole on its own line, and is cut with a closing ellipsis only when the size is fixed (a declared `size.width`, or the
widest allowed width was reached). The code is cut into `typeLines` with the width `typeWidth`; the title into `titleLines`
with `titleWidth` and at most

```
maxTitleLines = max(1, min(64, floor( (min(tallest, declared height or tallest) − (type shown ? 38 : 22)) / (S × 1.25) )))
```

lines. With `text.fit shrink`, while the title is truncated and `S` is above `text.min_font`, `S` is reduced by 1 and the title
is cut again.

```
headerHeight = max( typeColumn ? 48 + 13 × |typeLines| : (type shown ? 60 : 40),   18 + |titleLines| × S × 1.25 )
```

## 5. Body and height

The body is below the header. It is one of:

- **columns**, when the element has data or members: a table (the table chapter fixes its columns and rows), height
  `bodyHeight = table height`;
- **notes**, when it has a description: the text at size `max(12, 0.82 S)` in line steps of 1.4 times that, from
  `x + 14`, in the width `width − 28`, at most `floor(note.height / (size × 1.4))` lines, height `lines height + 20`;
- **draft**, a monospace note of size 13.333;
- or **title only**, `bodyHeight = 0`.

A `sample` role adds a caption line of size 10 at `x + 12`, `y + headerHeight + bodyHeight + 16`, and 24 to `bodyHeight`.

```
naturalHeight = max( 100,  headerHeight + bodyHeight + (badges ? 28 : 8) )         (60 instead of 100 for a non-native card)
height        = min(tallest, declared height or max(naturalHeight, min_size.height))
```

An actor-like card is at least 145 tall, and a card with a background image at least 220.

## 6. Painting: the primitives, in order

For a card at (x, y), width w, height h, with `border` colour, `fill`, `symbolColor` (section 8):

| # | Primitive | Exact |
| --- | --- | --- |
| 1 | Outline | A rounded rectangle path with corner radius `min(5, w/2, h/2)`: `M x+r,y H x+w−r Q x+w,y x+w,y+r V y+h−r Q x+w,y+h x+w−r,y+h H x+r Q x,y+h x,y+h−r V y+r Q x,y x+r,y Z`, fill `fill`, stroke `border`, width = outline width. Role shapes `activity` use radius 12; `note` is a rectangle with its top-right corner cut by 16; other shapes radius 0. A `border.style` of `dashed` adds `stroke-dasharray 6 4`, `dotted` adds `2 3`. |
| 2 | Image | When `background.image` names an asset: the image in (x+12, y+headerHeight+6, w−24, max(24, h−headerHeight−16)). |
| 3 | Body | The table, note or sample caption (sections 5; the table chapter fixes the table). It is painted **before** the icon, label, title and dot, so those are drawn over it. |
| 4 | Icon | The role's icon (part 1 of the icon table) in the box (x+14, y+16, 20, 20), stroke `symbolColor`. |
| 5 | Type label | Each line `i` of `typeLines`: text at (x+14, y+48+13 i), size 10.5, weight 700, fill `symbolColor`. |
| 6 | Title | Each line `i`: text at (x + titleOffset, y + 18 + 0.8 S + 1.25 S i), size `S`, weight 600, fill the text colour. A centred role instead centres the lines on x + w/2. |
| 7 | Status dot | An ellipse in (x+w−17, y+9, 7, 7), stroke `#ffffff` 1 wide, fill by the design state: `accepted` `#15803d`, `in-review` `#7c3aed`, `in-progress` `#2563eb`, any other `#d97706`. |
| 8 | Divider | When the body is not empty: a line from (x, y+headerHeight) to (x+w, y+headerHeight), stroke `border`, 0.8 wide. |
| 9 | Badges | See section 9. |
| 10 | Text style | Any of `text.weight`, `text.italic`, `text.variant`, `text.decoration` that the author set is added to the style of every text of the card. |
| 11 | Overflow mark | When the title was cut or the content is taller than `height`: a rectangle (x+w−26, y+h−20, 24, 18) in the fill colour with no stroke, then the text `…` at (x+w−23, y+h−7), size 14; and the card's clip is its own bounds. A diagnostic `text-overflow` is raised. |

## 7. The type code

The code is the role's entry in this table, or, if none, the last part of the role name (after the last dot) in capitals with
`_` turned into a space. The table is generated from the code: see the generated table `standard/codex/role-icons.json`
beside the icon, and the role contracts. Examples: `table` TBL, `queue` QUE, `database` DB, `service` SRV,
`external_actor` ACTOR, `uml.class` CLASS.

## 8. Colours

- `symbolColor` is the author's `symbol.color` when set (or when a strict theme is on), otherwise the role's own colour
  (from its contract), otherwise `#64748b`.
- `fill` is the author's `background.color` when set (or when a strict theme is on), otherwise the role's own fill, otherwise
  `#ffffff`.
- `border` is `border.color` (default `symbolColor`) when `border.width` is above 0, otherwise `symbolColor`.
- The role colours are generated in the role table (a later part).

## 9. Badges

A badge row sits at the card's foot. The labels, in order, are the element's facet values (with the names `AUTH` to
`AUTHORITATIVE`, `DER` `DERIVED`, `BT` `BITEMPORAL`, `EVH` `EVENT HISTORY`, `VT` `VALID TIME`, `RT` `RECORDED TIME`, `CACHE`,
`PITR`, others as written), the appearance's marks, and the upper-case distribution; duplicates removed. A view with
`display.badges none` hides all but the marks. For each label, left to right starting at x + 12, a rounded rectangle at
(bx, y+h−22), width `0.6 × 9 × length + 10`, height 16, radius 3, fill `fill`, stroke `symbolColor` 0.7 wide, with the label
as text at (bx+5, y+h−10), size 9, weight 600; then `bx += width + 6`.

## 10. Worked example, recomputed by a test

A table role named "Orders", with no declared size, at position (0, 0) in a view at (20, 64), with the measurement
`m(t, size) = 0.58 × size × length(t)` (used only for this example):

1. `code = TBL`, `m = 0.58 × 10.5 × 3 = 18.27`; `roleWidth = min(96, max(30, 18.27)) + 12 = 42`.
2. Title width `0.58 × 16 × 6 = 55.68`; `width = max(248, min(360, 55.68 + 42 + 48)) = 248`.
3. `available = 248 − 28 = 220`; `typeWidth = max(min(max(20, 18.27), max(20, min(96, 70.4))), min(110, 18.27)) = max(20, 18.27) = 20`;
   `titleOffset = 14 + 20 + 12 = 46`; `titleWidth = 248 − 14 − 46 = 188`.
4. `typeLines = [TBL]`, `titleLines = [Orders]`; `headerHeight = max(48 + 13, 18 + 20) = 61`; `bodyHeight = 0`;
   `naturalHeight = max(100, 61 + 8) = 100`; `height = 100`.
5. The card is at x = 20, y = 64. Its primitives: the outline `M25,64H263Q268,64 268,69V159Q268,164 263,164H25Q20,164 20,159V69Q20,64 25,64Z`
   (the test uses the view origin 0 and so sees `M5,0H243Q248,0 248,5V95…`), the icon in (34, 80, 20, 20), the text `TBL` at
   (34, 112), the text `Orders` at (66, 94.8), and the status dot in (251, 73, 7, 7).

The test `project/tests/ddn/verification/rendering-card.test.mjs` projects this element with the reference code and compares.

## Open points for the owner

1. **Section 2 sums several rules** (the longest-word, grow, table and floor rules) that grew over time; they are stated as
   they are. Should `text.fit grow` and the longest-word rule be one rule?
2. **The non-native card** (other profiles) uses a different role width (the role name in monospace, 9 pixels) and a minimum
   height of 60; it is stated above in one place only and should have its own section when the graph profiles are written.
3. *Resolved:* the type codes and role colours are printed in full in the role table (`rendering-roles.md`, `reference/roles.md`).
