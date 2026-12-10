# Rendering: hierarchy charts (treemap, trees, sunburst, circle packing, packed bubbles)

**Status: data-chart chapter 9 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (`data-hierarchy.ts`) and the conformance cases whose names begin `chart-treemap`, `chart-hierarchy`,
`chart-tidytree`, `chart-radialtree`, `chart-sunburst`, `chart-circlepack` and `chart-packedbubble`. It applies to `chart.basic@1`
and the single-kind profiles with the marks `treemap`, `tidytree`, `radialtree`, `sunburst`, `circlepack` and `packedbubble`. The
records, the bindings, the colours and the caption are in `rendering-chart-common.md`.

## 1. What the six share

A hierarchy chart draws **a tree of weights**; it has **no axes, no scale and no legend**.

- **The records.** Each record is one **leaf**: its x is a **dotted path** (`A.x.p`, at most **three** levels, no empty part) and
  its y the **weight**, a finite number not below 0. x must be a category and there is no `series`. Aggregation does not apply.
- **The tree.** A path adds its nodes under the root (the root itself has no name and is never drawn). The leaves keep the order
  of their records; every parent has the **sum** of its children's weights and all their records. A leaf cannot also be a parent
  (`A declared hierarchy leaf cannot also be a parent.`; two records of one path are `Hierarchy paths must identify unique leaves.`).
  The errors, each shown as the text of the view: `Hierarchy needs nonempty dotted paths and nonnegative finite leaf weights.`
  (`chart-hierarchy-negative`), `Hierarchy depth exceeds three levels.` (`chart-hierarchy-deep`), `The hierarchy needs a positive total
  weight.` (`chart-hierarchy-total`).
- **Depth.** `depth` (0 to 3, default 3, an integer: `Hierarchy display depth must be an integer in 0..3.`, `chart-hierarchy-depth`) cuts
  the tree: a node at the depth `depth` is drawn as a leaf with the sum of what it holds, keeping all its records as contributors. At
  **depth 0** one item `Hierarchy summary: total` is drawn, the whole allocated rectangle, filled `#eff6ff`, stroked `#cbd5e1` 1 wide,
  with the text `Total T` size 18 centred in it (`chart-hierarchy-summary`), and nothing else, not even a caption. (`iso` set to
  `true` forces depth 3.)
- **The area** the chart uses is `bounds = (allocated x + 24, allocated y + 24, max(80, allocated width − 48), max(80, allocated height −
  88))`: by default **(56, 82), 848 by 502**.
- **Colour.** A **leaf** takes colour `k mod 7` of the palette, `k` being its position among the leaves in order; a **parent**, the
  colour of its position among the root's children. The weight is written `v` (five significant digits) and ` unit` after it
  when `unit` is set.
- Every item is named `path: value`, its target is the first record under it and its contributors are all the records under it.

## 2. Treemap

The tree is cut into rectangles by **slice and dice**: the children of the root are placed **side by side** (a node whose depth is even
splits **horizontally**, the next level **vertically**, and so on), each with the share of the width (or height) equal to `child
weight / parent weight`. A child of weight 0 gets no rectangle. For a parent below the root, a **header** is first taken from the top
of its rectangle: `min(height, max(24, 14 × (the lines of its title) + 10))`, the title being `name: value` wrapped to `width − 10`;
its children share what is left.

Each node's item is its rectangle with a **stroke `#fff` 2 wide**: a parent filled `#edf2f8`, a leaf in its colour at the fill opacity 0.8,
and the title `name: value`, size 11, in lines of 14 starting at `(x + 5, y + 15)`, as many as fit in `floor((height − 5) / 14)`, none if the
width is below 18, in `#243449` for a parent and white for a leaf. The caption is `Rectangle area encodes weight; header strips identify parent groups.`

## 3. Trees: tidy and radial

The leaves are numbered `0, 1, 2, …` in order and a parent has the **mean of its first and last child's number** as its `slot`; `L`
is the number of leaves and `D` the depth of the drawn tree.

- **Tidy:** a node of depth `d` is at `(bounds.x + (slot + ½) × bounds.width / L, y)` with
  `y = bounds.y + 12 + (d − 1) × (bounds.height − 50) / (D − 1)`, or the middle of the bounds when `D` is 1.
- **Radial:** the centre is the middle of the bounds, `R = 0.42 × min(bounds.width, bounds.height)` and the node is at the angle
  `(slot + ½) / L × 360° − 90°` and the distance `d / D × R`.

For every node below the root in a **depth-first** order, first one **edge** item for each child, named `parent → child`: a straight line
`M parent L child`, in the colour of the child, 1.5 wide; then the **node** item, named by its path: a circle (radius 6 and `#1E2D43` for a
parent, radius 4 and its colour for a leaf, outlined white) and its `name`, size 11, centred at 20 below the centre. The root and the
edges to the first-level nodes are **not drawn**: the first-level nodes are separate roots. The caption is `Tidy hierarchy; named
roots remain separate; position encodes hierarchy, not weight.` (`Radial hierarchy; …` for the radial tree).

## 4. Sunburst

`ring = min(bounds.width, bounds.height) / (2 × max(1, D))`, the centre the middle of the bounds. The angle is shared **clockwise from the
top** (−90°): a node takes the share `weight / parent weight` of its parent's angle, a node of weight 0 none. The node of depth `d` is the
sector from the radius `(d − 1) × ring` to `d × ring` (a pie slice for `d = 1`) with `arcPath` as for the pie (a sector of a whole circle, a single group, is two half arcs, `chart-sunburst-single`), filled in its colour at the
opacity `0.45 + 0.5 × d / D`, stroked `#fff` 1.5 wide; its `name` is size 11, centred at the middle angle at the distance `(d − ½) × ring`, 4 below. The
item has the bounds of the whole chart. The caption is `Sector angle encodes weight; concentric rings encode hierarchy depth.`

## 5. Circle packing and packed bubbles

A leaf is a circle of **radius `√(weight / π)`** (so the area is the weight). A parent packs its children on **one ring**:

- the children are sorted by radius, the largest first (a tie by the path as text);
- **one child** sits at the centre and the parent's radius is `1.08 ×` its radius;
- otherwise with `m` the largest radius and `n` the number of children, `ring = max(1.05 × m / sin(180° / n), (Σ (2 r + 0.1 m)) / 2π)`; starting at
  the angle 0, each child takes `half = asin(min(1, (r + 0.05 m) / ring))`, advances by `half`, is placed at `(ring cos a, ring sin a)` and advances by `half` again;
  the parent's radius is `(ring + m) × 1.06`.

The top-level groups are laid **side by side** with a gap of 24: `factor = min((bounds.width − 24 × (g − 1)) / Σ (2 R), (bounds.height − 40) / (2 × the largest R))`
for `g` groups of radius `R`, the row centred horizontally in the bounds and its centres at the vertical middle; every radius is multiplied by `factor`.

- **Circle packing** draws every node: a leaf in its colour at the fill opacity 0.78, outlined `#ffffff`, with its `name` size 10 centred 4 below its centre; a parent as a
  circle with no fill (opacity 0) outlined `#C6D5E6`. The description of a parent is `Padded approximate container; area is not the sum of child areas.`,
  of a leaf `Leaf area encodes weight.`
- **Packed bubbles** draw only the leaves, the `name` 3 above the centre and the `value` 13 below it, both size 10. When any label contains a `.`, the records are **grouped by
  the first part of the path** (with two levels below it, the name being the last part), whatever their depth.
- A group that has children also has a **total** item, named `name total`, with the text `name: value`, size 12, centred 10 above its circle's top, after the group's circles.
- The caption is `Leaf circle area encodes weight; parent outlines group leaves and include packing space.`

## 6. Worked examples

All come from the conformance cases named above, tested by `rendering-chart-hierarchy.test.mjs`. The bounds are (56, 82), 848 by 502.

1. **A treemap** (`chart-treemap`; A.x 30, A.y 10, B.z 20, B.w 40): A is 40 % of 848 = 339.2 wide, B 508.8; A's header is 24 high; `x` is `(56, 106)` 339.2 by 358.5
   (30 / 40 of 478), `y` is `(56, 464.5)` 339.2 by 119.5; `z` is 159.33 high and `w` 318.67.
2. **Three levels** (`chart-treemap-three`): A is cut again, side by side: `p` 226.13 and `q` 113.07 wide under `x`'s header.
3. **Depth 1** (`chart-treemap-depth`): A and B are leaves, blue and green. **Flat** (`chart-treemap-flat`): widths 424, 141.33, 282.67. **Small** (`chart-treemap-small`): the
   1 gets a 1.63-wide rectangle and no text, the 20 a text wrapped to `C:` and `20`. **Zero** (`chart-treemap-zero`): no item for B.
4. **A tidy tree** (`chart-tidytree`): L = 4, so the leaves are at x = 162, 374, 586, 798, y = 546, and A at (268, 94); an edge `M268,94 L162,546`.
5. **A radial tree**: R = 210.84, the centre (480, 333); A is at (585.42, 333) and `x` at (629.09, 183.91).
6. **A sunburst** (`chart-sunburst`): `ring` 125.5; A is `M480,207.5 A125.5,125.5 0 0 1 553.767,434.532 L480,333 Z` at the opacity 0.7, `x` the 0.95-opacity ring sector from 125.5 to 251.
7. **Circle packing** (`chart-circlepack`): the A circle is 382.42 across and B 441.58; the leaf `x` is 175.99 across; the A total text is at (247.21, 131.79). **Flat**
   (`chart-circlepack-flat`; 30, 10, 20): circles 334.19, 192.95 and 272.87 across, 24 apart.
8. **Packed bubbles** (`chart-packedbubble`): the same circles with `A` at y = 330 and `30` at y = 346; grouped (`-grouped`) as circle packing of the leaves.
9. **Errors**: `chart-hierarchy-parent`, `-deep`, `-total`, `-negative`, `-depth` show their message at (40, 82).

## Open points for the owner

1. **A parent's colour is that of its position among the root's children**, which can equal a leaf's colour: in the sunburst the group `B` is the same green as the leaf in
   second place.
2. **Depth 0 has no caption**, unlike every other state of the chart.
3. **The treemap's rectangles alternate direction by depth only**, with no aspect-ratio balancing, so a thin slice can be 1.6 wide (`chart-treemap-small`) and lose its text.
4. **Circle packing is not a tight packing**: one ring per parent, with a 6 % margin, so the parent circles are much larger than their children need, and the groups are scaled to fit
   side by side (the pictures are small with many groups).
5. **A packed-bubble chart groups only by the first part of the path** and has no outline for the group; the group is named only by its total text.
6. **A leaf of weight 0** has no treemap rectangle or sunburst sector, but is a circle of radius 0 in the packings (an item that cannot be seen).
7. **The tree charts do not draw the first-level edges or the root**, so a chart with several first-level nodes is a set of separate trees (the caption says so).
8. **`iso` forces depth 3**, so `depth` is ignored for extruded charts; extrusion itself is not specified here.
