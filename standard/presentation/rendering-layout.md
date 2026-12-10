# Rendering: layout

**Status: part 7 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (`graphLayout` in `graph-layouts.ts`, and the code that calls it in `graph-common.ts` and
`graph-profiles.ts`). It says where the elements of a view are put when the author has not placed them. The size of an
element is decided before layout (the card, shape and table chapters); the connectors are routed after it
(`rendering-planner.md`). The layout needs no font: it uses the element sizes it is given.

`graphLayout(nodes, links, settings)` is a pure, deterministic function. Every loop is bounded by the number of elements or by a
fixed count. Declaration order (the order of `nodes`) breaks every tie.

## 1. Inputs

| Input | Meaning |
| --- | --- |
| node | `id`, `bounds` (its width and height are used; x and y only when pinned), `pinned` (the author gave it a position and did not set `pinned` false), `group` (the region it belongs to, else the value of `layout.group_by`, default its role) |
| link | `from`, `to` (node ids), and for a mind map `side` (`left` or `right`) |
| `algorithm` | `layout.algorithm` (section 2) |
| `gap` | `layout.gap`, default 64, at least 8: the space between elements along the flow |
| `row_gap` | `layout.row_gap`, default 64, at least 8: the space between elements across it |
| `columns` | `layout.columns`, default 3, a whole number of at least 1 |
| `direction` | `layout.direction`: `right` (the view's default), `left`, `down` or `up` |
| `root` | `layout.root`: the element to start from |
| `hubs` | the elements that are centres of a star layout |
| `compound`, `group_gap` | layered layout in bands by group (section 6.3); `group_gap` default 100 |

A link between an element and itself, a repeated link, and a link to an id that is not a node are ignored. The result is a
position (x, y) for every node, with its width and height unchanged.

## 2. Choosing the algorithm

`layout.algorithm` is one of `auto`, `grid`, `manual`, `layered`, `tree`, `mindmap`, `grouped`, `fit_grid`, `circular`, `radial`,
`spanning_tree`, `organic`, `star`, `ladder`. When it is not set, it is `mindmap` for a `mindmap.basic@1` view and `grid` otherwise.
`auto` is `mindmap` for a mind map, otherwise `layered` when the view has connectors and `grid` when it has none. `manual` keeps
the elements where the author put them: an element with an authored position is drawn there, and an element without one is placed
in the grid. It is the way to hand-place some elements and leave the rest to the layout.

## 3. What every algorithm shares

**The cell.** Every element is given the same cell, the size of the widest and of the tallest element: `width` and `height`.
`stepX = width + gap` and `stepY = height + row_gap`.

**The graph.** `outgoing` and `incoming` are made from the links. The **roots** are the elements with no incoming link; the
declared `root` goes first, and when there is no root at all the first element is the root. A breadth-first search from the roots
(then from every element not yet reached, in order) over outgoing links gives each element its **depth** and its **parent**, which
is the element that reached it first.

**The start.** Every element starts at a grid position: column `i mod columns` and row `⌊i / columns⌋` of the cell, that is
`(column × stepX, row × stepY)`. An algorithm replaces these.

**The finish**, in this order:

1. For `tree` and `spanning_tree` with `direction` down or up, the two axes are exchanged: the new x is the old y divided by
   `stepY` times `stepX`, and the new y is the old x divided by `stepX` times `stepY`.
2. For `tree`, `spanning_tree`, `radial` and `circular`, an element is centred in its cell: x grows by `(width − its width) / 2`,
   y by `(height − its height) / 2`. (`layered`, `mindmap`, `star` and `fit_grid` centre the elements themselves.)
3. Direction `left` mirrors x: `x = −x − its width`; `up` mirrors y: `y = −y − its height`. Not for `fit_grid`, and not for a mind
   map of the `mindmap.basic@1` profile (which places its own sides).
4. The layout is moved so that its left edge is at x = 32 and its top at y = 64 (except `fit_grid` with pinned elements, which
   keeps the world's coordinates).
5. A **pinned** element keeps its own bounds. Every other element that then overlaps a pinned one (each grown by half the smaller
   of the two gaps) is moved away: along y by `stepY` (along x by `stepX` for a vertical direction), in the order −1, +1, −2, +2, …,
   at most 2n + 1 tries, taking the first free place; elements placed this way are obstacles to the ones after them.

## 4. The simple algorithms

- **`grid`**: the start positions of section 3.
- **`ladder`**: one column: x = 0, y = `i × stepY`.
- **`circular`**: on a circle of radius `max(stepX, n × stepX / 2π)`; element i is at angle `i / n × 2π − π/2` (the first is at
  the top, the rest follow clockwise).
- **`grouped`**: the groups are taken in order of first appearance (an element with no group is in `ungrouped`). Each group is a
  small grid of `min(columns, its size)` columns, its blocks side by side with a `gap` between them: element j of a group is at
  `(offset + (j mod count) × stepX, ⌊j / count⌋ × stepY)`, and the offset after a group is `count × stepX + gap`.

## 5. Trees

`tree`, `spanning_tree`, `mindmap` and `radial` all use the breadth-first parents of section 3 (so a graph that is not a tree
becomes a spanning tree: each element belongs under the first element that reached it).

**Breadth.** In a postorder walk of each tree (the roots in order, the children in the order they were reached) a leaf takes the
next whole number 0, 1, 2, …, and a parent takes the mean of its first and last child's number. Then x = `depth × stepX` and
y = `breadth × stepY`: a tree that grows to the right, with each parent centred on its children. With direction down or up the
axes are exchanged (section 3).

- **`mindmap`** replaces the above. The first root is in the middle (its x centred in the cell, its y centred on 0). Each of the
  root's children is a **branch**: its side is the authored `side` of the link when the view is a mind map profile, otherwise the
  branches alternate right, left, right, … in order (reversed when the view is a mind map and the direction is `left`). Each
  element's span is the larger of its own height and the height of its children plus `row_gap` between them; the branches of a side
  are stacked, centred on 0, `row_gap` apart; each branch's descendants are placed to the same side, `depth × stepX` from the
  middle, each parent centred on its children. Elements not in the root's tree are stacked below.
- **`radial`**: depth 0 is the centre; depth d is on a circle of radius `max(d × stepX, peers × stepX / 2π)` where peers is the
  number of elements at that depth; element j of them is at angle `j / peers × 2π − π/2`.

## 6. Layered

`layered` puts the flow of the links in ranks: each rank is a column (direction `right` or `left`) or a row (`down`, `up`).

1. **Components.** The graph is condensed into its strongly connected components, so the members of a feedback loop stay
   together in one rank. Components are numbered in the order the depth-first search of the graph (starting from each element in
   order, following outgoing links) finishes them, reversed; members of a component are in declaration order.
2. **Ranks.** The rank of a component is the length of the longest path to it from a component with no incoming links (the
   components with none are rank 0). Within a rank the components are first ordered by their first member's order; rank 0 is
   ordered first by how few components it leads to.
3. **Order within a rank.** Four sweeps, each going down the ranks and then up them: every component takes the mean of the
   current positions of its neighbours in the previous rank (the next rank when going up), the rank is sorted by that mean (a
   component with no neighbours keeps its position), and equal means keep the current order.
4. **Position.** The rank index gives the position along the flow: `rank × stepX` (direction right, left) or `rank × stepY`
   (down, up), centred in the cell. Along the other axis the elements of a rank are put one after the other, `row_gap` apart for a
   flow to the right or left and `gap` apart for a flow down or up; each rank is centred on the longest one.

### 6.1 Loops through groups

When `compound` is set and there is more than one group, feedback is first broken instead of condensed, so that the flow keeps its
direction through every group: repeatedly the elements with no outgoing link left are taken to the end and those with no incoming
link left to the front; when only loops remain, the element with the most outgoing over incoming links left goes next (then the one
reached most by the front, then declaration order). Links that point backwards in that order are not used for ranking.

### 6.2 Bands

With `compound` and more than one group, each group takes a **band** across the flow, in the order the groups first appear. Within a
band the ranks are as in 6, each row centred on the band; bands are `group_gap` apart (at least the spacing between elements).

## 7. Star

For a dimensional star: each **hub** (the elements in `hubs`; otherwise the roots that have an outgoing link; otherwise the first
root) is the centre of its own star, its neighbours on a ring of radius `max(d, k × d / 2π)` (d is the cell's diagonal plus
`gap / 2`, k the number of neighbours not placed yet), the elements beyond them continuing outward along the parent's direction by
`d` for each step. The stars are side by side, left to right, `2d` apart plus their radii. An element next to more than one hub
stands in a column between its hubs, followed by the elements further out from it. Elements not reached are in a grid below.

## 8. Compact grid (`fit_grid`)

Grows a lattice around the most connected element (or around the pinned ones, which stay where they are): the elements, other than
the pinned, are taken in order of their distance from the seeds along links, then by number of links (most first), then by id. Each
takes the free lattice cell (searched ring by ring outward from the anchor) with the lowest cost, which is the distance from the
anchor, plus 0.7 times the distance of the running centre of mass from the anchor, plus 0.12 times the mean distance to the placed
elements it is linked to.

## 9. Organic

Starts on a circle (radius as `circular`, angle `i / n × 2π`), then 48 iterations. In each, every element is pushed away from
each of the next min(128, n − 1) elements (in declaration order, wrapping) by `stepX × stepY / length²` along the line between them,
every link pulls its two ends together by `(length − stepX) × 0.018`, and each unpinned element moves by its total force, held to
a tenth of the cell in each direction. The result depends on the floating-point arithmetic being done in this order.

## 10. Where it is called

The native graph views call it once for the whole view with the settings above. **Profile views** (every graph profile other than the
native ones) call it with the view's **resolved** layout: the standard defaults (`algorithm` `auto`, `direction` `right`, `gap` 64,
`row_gap` 64, `columns` 3), then the defaults of the profile, then the view's own `layout`. The five tree profiles (`org.tree@1`,
`wbs.tree@1`, `family.tree@1`, `fault.tree@1`, `event.tree@1`) set `direction` `down` (owner decision 2026-12-09), and `org.tree@1`
and `wbs.tree@1` set `algorithm` `tree`; other profiles set their own (for example the mind map, the ladder and the star). `auto` is
`tree` for the profiles whose names begin `org.`, `wbs.`, `family.`, `fault.` and `event.`, and `layered` for every other profile. A
profile may replace some of these in code (the Chen views set the two gaps, `rendering-chen.md`). The reference code also holds
fallbacks of its own (`gap` 88, `row_gap` 76), which apply only when no resolved layout is given, and which does not happen for a view
in the reference viewer. Profile views that have regions
(`graph-profiles`) lay each group out on its own and stack the groups along the cross axis, or, with `layered` and more than one
group, lay the whole graph out once with `compound`. The stacking and the order of the groups are not yet specified here.

## 11. Worked examples, recomputed by a test

All elements are 100 × 50; links A→B, A→C, B→D, C→D; default gaps (64). Positions are the top-left (x, y) of A, B, C, D.

| Algorithm | A | B | C | D |
| --- | --- | --- | --- | --- |
| `grid` (3 columns) | 32, 64 | 196, 64 | 360, 64 | 32, 178 |
| `grid`, 2 columns, gap 20, row gap 30 | 32, 64 | 152, 64 | 32, 144 | 152, 144 |
| `ladder` | 32, 64 | 32, 178 | 32, 292 | 32, 406 |
| `circular` | 196, 64 | 360, 228 | 196, 392 | 32, 228 |
| `layered` (right) | 32, 121 | 196, 64 | 196, 178 | 360, 121 |
| `layered`, down | 114, 64 | 32, 178 | 196, 178 | 114, 292 |
| `layered`, left | 360, 121 | 196, 64 | 196, 178 | 32, 121 |
| `layered`, A pinned at (10, 10) | 10, 10 | 196, 64 | 196, 178 | 360, 121 |
| `layered` with the loop D→A added | 32, 64 | 32, 178 | 32, 292 | 32, 406 |
| `layered`, compound (groups A,C and B,D) | 32, 64 | 196, 214 | 196, 64 | 360, 214 |
| `tree`, down | 114, 64 | 32, 178 | 196, 178 | 32, 292 |
| `spanning_tree` (right) | 32, 121 | 196, 64 | 196, 178 | 360, 64 |
| `mindmap` | 196, 64 | 360, 64 | 32, 64 | 524, 64 |
| `grouped` (A, B, C in one group, D in another; 2 columns) | 32, 64 | 196, 64 | 32, 178 | 424, 64 |
| `fit_grid` | 196, 178 | 196, 64 | 196, 292 | 32, 178 |

In `tree` D is under B because B reached it first; in the loop example the four elements are one component, so they share one
rank, written as a column.

## Open points for the owner

1. **`manual` (decided 2026-12-09).** The owner chose to keep it as an algorithm and document it as in section 2: authored
   positions are kept and any element without one is placed in the grid. No change to the layout is needed.
2. **Small rings are straight lines.** `radial` and `star` put the elements of a ring with one or two members on one line (for
   the example above, all four elements have the same x). A small ring could start at a different angle.
3. **Cells are all the same size.** One very large element makes every cell large. A layout by the real size of each rank would
   be tighter but would change every diagram.
4. **The organic layout depends on floating-point order** (section 9), so two programs agree only to rounding.
5. **Not yet specified:** the stacking of groups in the profile views (section 10), the `star` details beyond the
   summary here (the profile `mindmap.basic@1` has its own chapter, `rendering-mindmap.md`), and a test for each (the examples above cover the other algorithms).
