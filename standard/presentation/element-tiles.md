# Element tiles

**Status: design for the owner's review. Nothing here is implemented yet.** When it is accepted it becomes part of the
rendering specification, so that two programs with no shared code draw the same picture.

An element is normally drawn as a **full card**: a frame with an icon, the element's name, usually its type, and sometimes
more. A full card is only worth drawing while its text can be read. When it cannot, the element is drawn as a **tile**: its
icon, in the role's own colour, with its name beside or under it. The icon is what says what kind of element it is.

Everything is decided by one question: **would the text be legible?** Legible means at least **6 points** (8 CSS pixels) in
the final output, on a screen or on paper.

## Definitions

- **Smallest text of an element** (`m`): the smallest font size, in logical pixels, among the text its full card would draw
  (name, type label, table or note text). For the standard cards this is the type label: 9 for a core card, 10.5 for a
  native card, and the name's own size (16 by default) when the type label is hidden.
- **Effective scale** (`s`): output pixels (CSS pixels on a screen, 96 per inch on paper) per logical pixel, with the
  page or viewport scale included. A viewer at 50% zoom has `s = 0.5`.
- **Legible**: `m × s ≥ 8`. So the card is legible when `s ≥ 8 / m`.

| Smallest text `m` | Card is a full card from `s` of |
| --- | --- |
| 16 (name only, type label hidden) | 0.500 |
| 13 | 0.615 |
| 10.5 (native card with its type label) | 0.762 |
| 9 (core card with its type label) | 0.889 |

The switch is a plain function of `s`: no memory, no delay. Zooming in past `8 / m` the tile becomes the card at that
step; zooming out past it, the card becomes a tile. Two programs at the same `s` draw the same thing. This applies to every
element of a view independently, so a card with a larger name and no type label stays a card for longer.

## The properties

| Property | Values | Standard default |
| --- | --- | --- |
| `display.detail` | `auto`, `full`, `tile` | `auto` |
| `display.kind` | `shown`, `none` | `shown` |
| `tile.frame` | `on`, `off` | `on` |
| `tile.name` | `below`, `beside`, `none` | `below` |

- `display.detail auto` follows the legibility rule. `full` always draws the card (it is never a tile, however small).
  `tile` always draws the tile, at any zoom: the user asks for minimized tiles, per element or for a whole view.
- `display.kind` shows or hides the type label on a card or tile. It is **shown by default and can be turned off at any
  level.**
- `tile.frame off` draws only the icon, with no rectangle and no fill; the name then follows `tile.name`.
- `tile.name none` draws no name (the icon alone). An element with an empty title draws no name either.

**Where they can be set (every level, the nearest wins):** the element's appearance in a view, then the element, then the
view, then the diagram type, then the standard default. The diagram types carry their own defaults, as they do for group
titles: declaring the type gives its look. For example a type may default `display.kind none` and `tile.frame off`.

```text
view Overview as ddn@1
    with
        display.detail auto
        display.kind none
    use Orders
        with
            display.detail tile
            tile.frame off
```

## The tile

A tile has the **same centre as the full card**, so nothing else in the layout moves, and connectors still meet the same
element.

1. **Icon.** The role's icon (see the role icon table) in the role's stroke colour, 40 logical pixels square, centred on
   the card's centre.
2. **Plate** (when `tile.frame on`). A rounded rectangle 56 by 56 around the icon, corner radius 8, filled with the role's
   **own fill colour** and outlined in its stroke colour, 1.5 wide. With `tile.frame off` there is no plate and the icon is
   drawn alone.
3. **Name.** The element's name in the role's text colour, 13 logical pixels, centred, on one or two lines: words are never
   split (a word wider than the name's room stays whole), the line limit is 2, and a name that does not fit is cut with a
   closing ellipsis. The type label, when shown, is a second text, 9 logical pixels, under the name.

**A tile never becomes unreadable.** The tile is drawn at the effective scale `s` while that keeps its name at 8 pixels
or more (`s ≥ 8 / 13 = 0.615`). Below that it stops shrinking: it is drawn at the scale `0.615`, so a name is always at
least 8 pixels high, however far the view is zoomed out, and its icon is never under 24 pixels. Only the tile's position
follows the zoom: the centre stays at the card's centre mapped by `s`.

## Where the name goes

`tile.name below` is the default. When tiles are close, the name may not fit where it should. The place of each name is
found by this rule, with elements taken in the order they appear in the view and every name placed before the next:

1. Candidate places, in this order: below (centred under the plate, 4 away), right (centred vertically, 6 away), left,
   above.
2. A candidate is **free** when the name's rectangle (its text size and a 2-pixel margin) overlaps no tile plate, no name
   already placed, and no other element's card.
3. The first free candidate is used. `tile.name beside` starts the list at right.
4. When none is free: the name goes on the first free place of a fixed ring, at distances 1.5, 2 and 3 plate widths in the
   eight directions (down, right, up, left, then the four diagonals, in that order), and a **leader** is drawn: a line
   from the nearest edge of the name's rectangle to the plate, 1 wide, in the role's stroke colour, ending in a small
   filled arrowhead at the plate.
5. When even the ring is full the name is drawn at its third ring distance below, with its leader, and may overlap. This
   case is reported to the user as a diagnostic: the diagram is too crowded for its size.

The rule uses only rectangles, so any program can follow it exactly.

## Connectors

The layout is not changed by tiles. A connector keeps its route, and its last segment is **trimmed to the edge of the
tile** (the plate, or the icon when the frame is off) instead of the card's edge. A connector label stays where it is,
on its segment. When an element is a tile only because of `display.detail`, the same applies at every zoom.

## Relation to the other zoom behaviours

- The existing view-level behaviour (small view cards when many views are shown, the `lod` setting `frames` or `full`) is
  not changed. Element tiles act inside one view.
- A diagram that draws no icon for a role (a role with no entry in the icon table, or a non-card contour such as an actor
  figure) is drawn as its full contour scaled down, as now, and gets no tile.
- A group (a pool, a lane, a boundary) is never a tile.

## Checks the verifier makes

- `display.detail`, `display.kind`, `tile.frame` and `tile.name` hold only the values above.
- A `tile.name beside` on an element whose title is empty is accepted and draws nothing.

## Open points for the owner

1. **Tile size.** The icon is 40 and the plate 56 logical pixels. Larger or smaller?
2. **Name width.** Two lines, with no word split. A narrower or wider limit?
3. **Crowded diagrams.** The ring and the leader are exact but untested on a real crowded view: the first build will show
   renders at 25, 50 and 75 percent for the owner to judge.
4. **The standard default for `display.detail`.** The owner decided `auto`. The consequence is that most "Fit all"
   views of ordinary cards (type label shown) become tiles below about 76 to 89 percent zoom. This is the intended
   behaviour; the renders will show it.
