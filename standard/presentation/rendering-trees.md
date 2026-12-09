# Rendering: tree profiles and event modeling

**Status: diagram-family chapter 6 of the rendering specification, written for the owner's review.** Part A covers the five tree
profiles, which are drawn by the general graph code with the tree layout; part B covers the event model, which has a layout of its own.
It is checked against the reference code (`layoutGraph`, `portRoute` and `eventModel`) and the conformance cases whose names begin
`tree-` and `em-`.

## Part A. The tree profiles

`org.tree@1` (organisation charts), `wbs.tree@1` (work breakdown structures), `family.tree@1` (family trees), `fault.tree@1` (fault
trees) and `event.tree@1` (event trees) draw their elements as ordinary elements and their relations as ordinary connectors, with
three differences, stated in sections 1 to 3.

### 1. The layout

A view of these profiles is laid out as `rendering-layout.md` says (section 10), with these results:

| Profile | `algorithm` | `direction` |
| --- | --- | --- |
| `org.tree@1`, `wbs.tree@1` | `tree` (the profile's own default) | `down` (the profile's own default) |
| `family.tree@1`, `fault.tree@1`, `event.tree@1` | `auto`, which is `tree` | `down` (the profile's own default) |

and `gap` and `row_gap` 64, `columns` 3, unless the view says otherwise. (Until 2026-12-09 only the WBS defaulted to `down`;
the others grew to the right. The owner decided that all five are drawn from the top.) Relations run from the parent to the child: the first end of
a relation is the parent. The tree algorithm (`rendering-layout.md`, section 5) puts each parent beside (for `right`) or above (for
`down`) the middle of its children; an element that two parents reach is placed under the first that reached it. Two element sizes are
fixed by their roles: `tree.event` is 140 × 140 and `family.union` is 110 × 110; every other element has the card size.

### 2. The connectors

The connectors of these profiles are **not** planned together (`rendering-planner.md`, section 1): each is routed by itself, by the
port route of `rendering-route-geometry.md`, section 6. A parent leaves by the side that faces its child and a child is entered
by the side that faces its parent, so with the direction `down` the connectors leave the bottom of the parent and enter the top of
each child, and the horizontal runs of all the children of one parent are in one line, `layout.port_clearance` (28) below the parent:
the shared bar of an organisation chart or a work breakdown. With the direction `right` they leave the right of the parent and the
vertical runs form the bar.

### 3. What the roles add

- **`family.person`**: an element with `x_birth` or `x_death` has a compartment `dates` with the text `birth – death`, `?` standing for
  a missing birth and nothing for a missing death.
- **`tree.gate`**: the gate's `x_gate.type` (`or`, `and`, …) chooses the glyph (`rendering-shapes.md`).
- **`family.union`**: the marriage or partnership: partners are joined to it by `family.partner_of` and its children by
  `family.parent_of`.

### 4. Worked examples, part A

From the conformance cases `tree-*`, tested by `rendering-trees.test.mjs`. Cards are 248 × 72.

1. **An organisation chart** (`tree-org`): the three reports are in a row at y = 200 (= 64 + 72 + 64) and x = 32, 344 and 656
   (312 = 248 + 64 apart); the director is above the middle one, at (344, 64).
2. **Three levels** (`tree-org-deep`): the director at (422, 64); the second level at y = 200 and the third at y = 336; the first
   report, at x = 188, is centred on its two reports at x = 32 and 344.
3. **A work breakdown** (`tree-wbs`): the same shape as the first example.
4. **The direction right** (`tree-org-right`, `direction right` written in the view): the director at (32, 132) and its two reports
   at x = 344, y = 64 and 200.
5. **A family tree** (`tree-family`): the person's dates `1948 – 2019` are a compartment of the person's element.
6. **The route** (`tree-org`): the connector from the director to the first report is `M468,136 L468,164 L156,164 L156,200`: down to
   the bar 28 below the parent, across, and down into the child, as in section 6 of the route chapter.

## Part B. The event model

`event.model@1` shows a system as bands, from the top: interaction lanes (screens and automations), one lane for commands and read
models, and lanes of events. Time runs left to right in the order of the view; each step that follows another stands in the same column
when its lane is free there, so that a screen, its command and its event form one vertical slice. The elements are those whose role
begins `em.` (`em.screen`, `em.automation`, `em.command`, `em.view`, `em.event`); any other element is a **note**. A relation (`em.flow`)
joins an element to the next.

### 5. Lanes and columns

- **The lane name** of an element is its `x_em.lane` when that is text; otherwise `User` for a screen, `Automation` for an automation,
  `Events` for an event and `Commands and read models` for the others.
- **The band** of an element is 0 for a screen or an automation, 2 for an event, and 1 for the others.
- **The lanes**, from the top: the distinct names of the band 0 elements in order of first appearance, then `Commands and read models`
  when any element is in band 1, then the distinct names of band 2. The lane of a band 1 element is always the commands lane.
- **The predecessor** of an element is the first element that a relation (in the order of the view) leads to it from.
- **The columns.** The elements are taken in the order of the view. An element takes the column of its predecessor when no earlier
  element of its lane is in that column; otherwise it takes a new column, the next one after all those used so far.

### 6. Sizes and places

| Quantity | Value |
| --- | --- |
| element width | `max(130, label estimate of the title at size 13 + 30)`, plus 36 for an automation |
| element height | 70 for a screen, 52 for the others |
| `gap` between columns | 64 |
| `laneGap` between lanes | 34 |
| `labelWidth` | `max(90, the widest lane name at size 12 + 16)` |
| column width | `max(130, the widest element in it)` |
| lane height | `max(52, the tallest element in it)` |
| `left` | `frame.x + 20 + labelWidth` |
| `channel` | `frame.y + 70` |
| `top` | `channel + 30` |

Column c begins at `colX[c]` (`left + 20` for the first, then the previous column's end plus 64); lane l begins at `laneY[l]` (`top`
for the first, then the previous lane's end plus 34); `right` is the end of the last column plus 20. An element is centred in its
column and in its lane. A **screen** has a line across it at 14 below its top (`#94a3b8`); an **automation** has the mark `⚙` at
`(x + 8, y + 19)`, size 13, colour `#4b5563`, and its extra width keeps its title clear of it. **Notes** stand to the right of
`right`, at `x = right + 30`, from `top`, 220 wide and as high as the element's own height (80 when it has none), 20 apart.

Behind everything, each lane has a band: the box `(left, laneY − 15, right − left, laneHeight + 30)` filled `#f8fafc` for the
interaction lanes, `#eff6ff` for the commands lane and `#fff7ed` for the event lanes, outlined `#e2e8f0`, with its name at
`(left − 10, laneY + laneHeight / 2 + 4)`, right-aligned, size 12, weight 600, colour `#334155`.

### 7. Connectors

The relations are routed one by one, first those with no title and then those with one, so that a caption finds room. The two ends of
a relation lie on these sides:

| Case | Source side | Target side |
| --- | --- | --- |
| same column, target lower | south | north |
| same column, target higher | north | south |
| target in a later column | east | west |
| target in an earlier column | east | east |

Where several relations meet one side of one element, their points are spread evenly along it, the i-th of n at the fraction
`i / (n + 1)`, in the order of the view. The route is given as waypoints (`rendering-route-geometry.md`):

- **in one column**: the waypoints are at the height half-way between the two points: a straight vertical line;
- **forward**: a vertical track in the gap before the target's column, at `x = (end of column ct − 1) + 14 + 8 k`, k counting the earlier
  uses of that gap; when the target is in the next column, or the horizontal line at the source's height is not blocked by another
  element between the source column and that track, the waypoints are `(x, source.y)` and `(x, target.y)`; otherwise the connector
  goes over the **channel** above the bands: up a track in the gap after the source's column (`(end of column cs) + 14 + 8 k`) to the
  height `channel − 8 j` (j counting earlier uses of the channel), across, and down the first track to the target;
- **backward**: a vertical track to the right of the source's column, at `x = (end of column cs) + 14 + 8 k`.

The relation is then drawn as any connector with those waypoints and the end points given (`rendering-labels.md` for its caption). The
items are returned in the order: the lane bands, the relations, then the elements.

### 8. Worked examples, part B

From the conformance cases `em-*`.

1. **A slice** (`em-slice`): the lanes are Customer, Commands and read models, Account; the screen, the command and the event are in
   column 0 and the view, whose lane is taken, in column 1. With `top = 100` the screen is at y = 100, the command at 204 (= 100 + 70 +
   34) and the event at 290 (= 204 + 52 + 34); the two connectors in the column are vertical lines, and the one to the view is
   `M431.25,316 L445.25,316 L445.25,230 L495.25,230`.
2. **A forward arrow over a blocked row** (`em-skip`): the screen in column 0 leads to a screen in column 2, with another screen in
   the same lane in column 1, so it goes over the channel (y = 70): `M369.2,135 L383.2,135 L383.2,70 L577.2,70 L577.2,135 L627.2,135`.
3. **A backward arrow** (`em-backward`): from the retry command in column 1 to the screen in column 0, in a track right of its column.
4. **An automation** (`em-automation`) is 168.9 wide (132.9 + 36).
5. **A note** (`em-note`) stands at `x = right + 30`, 220 × 60.

## Open points for the owner

1. **The connectors of a tree are routed one by one**, not by the planner, so they can cross each other where a tree is wide.
2. **The event model has no limit** on the number of columns or lanes; a large model is a very wide drawing.
3. **The channel above the bands is used by every blocked forward arrow**, 8 apart upward, so many of them run out of the room above
   the first band.
