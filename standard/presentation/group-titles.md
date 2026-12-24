# Group titles

A group (a region of a view: a frame that holds elements, such as a pool, a lane, a swimlane, a boundary or a package) has a
frame and a **title**. This chapter says exactly where the title goes and how it is drawn, so every program draws the same picture.

## The two properties

| Property | Values | Standard default |
| --- | --- | --- |
| `title.side` | `top`, `left`, `right`, `bottom` | `top` |
| `title.align` | `start`, `center`, `end` | `start` |

Both can be written on a group (an item of a view's `regions` list), and as view-wide defaults as `region.title.side` and
`region.title.align`. A group's own value wins; otherwise the view's value; otherwise the diagram type's default (below);
otherwise the standard default. A group with no name, or an empty one, draws no title and no band line: its identifier is never drawn as a title.

```text
view Process as bpmn.process@1
    with
        regions
            item
                id Buyer
                name "Buyer"
                title
                    side left
                    align center
```

## Diagram types carry their own defaults

A diagram type can set the view-wide defaults, so declaring the type is enough to get its look. The BPMN diagram types
(`bpmn.basic@1`, `bpmn.process@1`, `bpmn.choreography@1`) set `region.title.side` to `left`: a BPMN pool or lane has its name in a
rotated band down its left edge. Other diagram types keep `top`. A file can always override either, per group or for the whole view.

## The header band

The title sits in a **band** 28 logical pixels thick along the chosen side of the frame. Write the frame as x, y, w, h.

| Side | Band | Baseline of the title text | Text direction |
| --- | --- | --- | --- |
| `top` | x, y to x+w, y+28 | y + 20 | left to right |
| `bottom` | x, y+h-28 to x+w, y+h | y + h - 8 | left to right |
| `left` | x, y to x+28, y+h | x + 20 | rotated -90 degrees, reads from the bottom up |
| `right` | x+w-28, y to x+w, y+h | x + w - 20 | rotated +90 degrees, reads from the top down |

- **Along the band** the text starts 9 from the band's start edge (`start`), is centred on the band (`center`), or ends 9 from the
  band's end edge (`end`). For `top` and `bottom` the start edge is the left edge; for `left` it is the bottom edge (the text
  reads upward); for `right` it is the top edge. The text anchor is `start`, `middle` or `end` to match.
- **Rotation** is about the text's own anchor point: the point (x, y) of the first baseline (in SVG, `transform="rotate(-90 x y)"` on the text). A rotated title is drawn exactly as
  the same text would be drawn at the top, turned about that point.
- **Size and paint:** 13 pixels, weight 600, colour `#334155`; the frame outline is `#64748b`, 1.2 wide (dashed 7 5 for the
  `region`, `interruptible` and `parallel` roles).
- **The band line.** A group with the role `pool`, `lane` or `partition`, or with a side other than `top`, has a line across the
  inside edge of its band, colour `#94a3b8`, width 1: for `top` from (x+25, y+28) to (x+w, y+28); for `bottom` from (x, y+h-28) to
  (x+w, y+h-28); for `left` from (x+28, y) to (x+28, y+h); for `right` from (x+w-28, y) to (x+w-28, y+h). A plain group with its
  title on top has none.
- **A long title** is never wrapped. On the **top** or **bottom** it is drawn in full. On the **left** or **right** it runs along the
  frame, so it is cut to fit: its room is the frame's height less 18 (the 9 margin at each end), its width is the fixed estimate of
  `rendering-labels.md`, section 2, at size 13 without the 8 added for a box, and a title wider than the room keeps as many whole
  characters as fit together with a final `…` (at least one), trailing spaces dropped; a title that fits is unchanged (owner decision
  2026-12-09).

## Groups inside groups

A group with explicit `bounds` is drawn exactly there. A group without bounds is drawn around its contents with a margin of 30
on every side and 40 at the top (the existing rule), which always leaves room for a band of 28 on any side, so the title of a
group never runs under the title of the group inside it. A parent that has a title on the left, and children whose frames start
30 or more to the right of its left edge, draws as a classic swimlane.

**Room for the band (owner decision 2026-12-24).** A top-level group without bounds whose title is on the left (or right) is drawn with
its band *outside* the margin: the group's edge on that side is 28 (the band) plus 30 beyond the outermost element **or event label**
of every such group in the view, so the elements never touch the band and all lanes share one edge. The label of a start, intermediate
or end event sits under the event, centred; it is broken into lines at word boundaries so that no line is wider than 96 at size 13
(by the text estimate; one word longer than that stays whole), lines 16 apart. Only what still reaches past the element after that
wrapping moves the group's edge outwards. Margins at the top and bottom are unchanged.

## Worked example

A pool, 600 x 360 at (-100, -40), named "Order process", `title.side left`, `title.align center`:

1. The band is the strip x = -100 to -72, y = -40 to 320, and the band line is drawn at x = -72 from y = -40 to 320.
2. The baseline is x = -100 + 20 = -80. The text is centred along the band, so its anchor is at y = -40 + 360/2 = 140, and it
   is rotated -90 degrees about the point (-80, 140), anchor `middle`.
3. Its lanes start at x = -70 (30 to the right of the pool's edge): they sit beside the band and their own top-left titles no
   longer meet the pool's title.
