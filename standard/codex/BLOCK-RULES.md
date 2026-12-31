# Block diagram (`block.grid@1`)

Owner direction, 4 December 2026 (Phase 1, item 1.12). `block.grid@1` draws a block diagram on a
column grid: blocks fill the columns in source order and wrap to new rows, a block may span several
columns, a group block holds its own grid of blocks, and arrows join blocks. It is display only.

## Elements and connectors

| Item | Drawn as |
|---|---|
| `object` | A block: a box with its title |
| `container` | A group block: a titled frame holding its member blocks on its own grid |
| `note` | A note beside the grid |
| `assoc` | An arrow between two blocks (an open arrowhead at the target), routed around other blocks. The only connector type, so `as` may be omitted on `connect`. |

## Nesting

Owner choice: an element indented under a group block in a `block.grid@1` view is a member of that
group. A member written without `as` is a block (`object`). The decoded model records an ordinary
`members` list, so a `members` list written by hand means the same. At the top level `as` stays
required, because the profile has two element types. A block can be in only one group block
(error `SBN-GRID-PARENT`).

```
view "overview" as "block.grid@1"
    with
        layout
            columns 3
    element "Services" as container
        with
            metadata
                x_grid
                    span 2
        element "Orders"
        element "Payments"
    element "Message bus" as object
    connect "Orders" to "Message bus"
```

This nesting is a property of the profile contract (`nested_children`: `container` → `object`), so
other profiles can adopt it without a parser change.

## Grid (`layout.columns` and `metadata.x_grid`)

| Setting | Meaning |
|---|---|
| view `layout.columns` | Columns at the top level, default 3 |
| `x_grid.span` | Columns a block or group block spans, default 1 |
| `x_grid.columns` | On a group block: columns of its own grid, default its number of members, at most 3 |

Blocks fill each grid row by row in source order; a block that does not fit the rest of a row starts
the next one. Each row is as tall as its tallest block. A span wider than its grid is drawn full
width and gives the warning `SBN-GRID-SPAN`.

## Not included

Explicit cell positions, empty cells, and block shapes other than boxes.

Gallery example: `website/examples/basics/122-block-grid.sbnd`.
