# Rendering: link charts (Sankey, arc, force and edge bundle)

**Status: data-chart chapter 10 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (`drawLinks`, `forcePositions` and `radialHierarchyPositions` in `data-hierarchy.ts`) and the conformance
cases whose names begin `chart-sankey`, `chart-arc`, `chart-force`, `chart-edgebundle` and `chart-links`. It applies to
`chart.basic@1` and the single-kind profiles with the marks `sankey`, `arc`, `force` and `edgebundle`. The records, the bindings,
the colours and the caption are in `rendering-chart-common.md`.

## 1. What the four share

A link chart draws **weighted links between named nodes**; it has no axes, no scale and no legend.

- **The links.** Each record is one link: its **source** is x (a category, the node name), its **target** is the field named by
  the option `target` (default the key `target`) and its **weight** is y. A node is a name; the **nodes** are the distinct names of
  all the sources and targets, in order of first appearance, **at most 200**, and there are **at most 1,000 links** (500 for the edge bundle):
  `Link projection exceeds 200 nodes or 1000 links.` (`chart-links-many`). There is no `series`; aggregation does not apply.
- **Errors**: a source or target that is empty (a record with no target: `chart-links-notarget`), the same node at both ends
  (`chart-links-self`), or a weight that is not above 0 (`chart-links-zero`) is `Weighted links require distinct nonempty endpoints and positive finite weights.`
- **The area** is `b = (allocated x + 72, allocated y + 32, max(80, allocated width − 144), max(80, allocated height − 100))`: by default
  **(104, 90), 752 by 490**.
- **Weights.** The **weight of a node** is the sum of the weights of the links it is an end of; `maxN` is the largest, at least 1; `maxL` is the
  largest link weight, at least 1. A link item is named `source → target: weight`, its target is its record; a node item is named by the node, its
  target is the first record the node is an end of and its contributors all of them.
- **Order of items:** for the Sankey the ribbons, then the nodes; for the others the links, then the nodes (the arc diagram first draws its axis).
  The caption comes last.
- The options admitted besides the common ones: `target`.

## 2. Sankey

**Columns.** The nodes are given a **depth**: the length of the longest path to them from a node with no incoming link (sources have 0). A cycle is an error
(`Sankey flows must form a directed acyclic graph.`, `chart-sankey-cycle`). With `C` the largest depth, the nodes of depth `c` form column `c`, in
order of first appearance.

**Nodes.** The **height of a node** is the greater of the sum of its outgoing weights and the sum of its incoming ones. In every column the nodes are stacked from `b.y` with a gap
`gap = min(16, b.height / (2 × the most nodes in a column))`, and one scale `factor = min over the columns of (b.height − (nodes − 1) × gap) / (the sum of
the node heights of the column)` turns weights into pixels. A node is the rectangle `x = b.x + c × (b.width − 18) / max(1, C)`, 18 wide, `height × factor` high.

**Ribbons.** For each link in order, with `t = weight × factor`: it leaves its source at the right side, at the offset of what has already left that node
(`y1 = source.y + offset + t / 2`), and enters its target on the left, at the offset of what has already entered it (`y2`), so the ribbons of a node are
stacked in the order of the records. The path is the cubic `M x1,y1 C xm,y1 xm,y2 x2,y2` with `x1` the right side of the source, `x2` the left side of the
target and `xm = (x1 + x2) / 2`, no fill, stroked with colour `k mod 7` (`k` the position of the link) **`t` wide** at the stroke opacity 0.45. Its item's
bounds are those of its two ends **grown by `t / 2` on every side**.

**Nodes drawn.** The rectangle filled `#1E2D43`, no outline, with the text `name: total` (` unit` after it when set), size 11, at `y = middle + 4`: for the **last
column** ending at `x − 8`, for the others starting at `x + 26`. The caption is `Ribbon thickness encodes flow; node totals are the greater of incoming and outgoing flow.`

## 3. Arc diagram

The nodes are **ordered by weight**, the heaviest first (a tie by the name as text), and set on one horizontal line at `x = b.x + (i + ½) × b.width / n`. The line's
height depends on the arcs: `upper` is the largest half-distance `|dx| / 2` of a link whose target is **right** of its source, `lower` that of a link whose target is **left** of it
(0 when there are none); the line is at `y = b.y + upper + 12`, and **`b.height` becomes `upper + lower + 48`** for the rest of the drawing (it is the bounds of the items).

First an item `Arc node axis`: `M b.x,y H b.x + b.width`, `#1E2D43`, 1 wide. Then each link: the half circle `M source A r,r 0 0 1 target`, `r = |dx| / 2`, in the colour `k mod 7`,
**`1 + 5 × weight / maxL` wide**, opacity 0.6 (a target to the right is drawn above the line, to the left below it). Then each node, a circle of radius
`4 + 10 × √(node weight / maxN)` filled `#1E2D43`, outlined white, with the name size 11 centred `r + 16` below the centre. The caption is `N nodes · M links · nodes
ordered by total weight; arc thickness encodes value; arc height encodes distance only.`

## 4. Force layout

A deterministic **force-directed layout** (Fruchterman–Reingold), so that every program places the nodes in the same place.

1. A pseudo-random generator, seeded with `0xB1024`: `seed = (seed + 0x6D2B79F5) | 0; w = imul(seed ^ (seed >>> 15), seed | 1); w ^= w + imul(w ^ (w >>> 7), w | 61);
   result = ((w ^ (w >>> 14)) >>> 0) / 4294967296` (32-bit integer arithmetic, `imul` the 32-bit product). Node `i`, in order, starts at `(2 r₁ − 1, 2 r₂ − 1)` for the next two results.
2. `k = √(4 / n)`. For `iteration = 0 … 299`: every **pair** of nodes repels with the force `k² / d` along the line between them (`d` the distance, at least 10⁻⁶); every **link** pulls its two ends
   together with the force `d² / k`; then each node moves by its displacement vector, **limited to the length `T = 0.1 × (1 − iteration / 300)`** (a displacement shorter than `T` is the whole displacement).
3. The positions are **scaled** so that the lowest x is at `padX = min(70, 0.15 × b.width)` and the highest at `b.width − padX` (and y with `padY = min(35, 0.15 × b.height)`), then placed at `(b.x, b.y)`.

Each link is the straight line between the nodes, **`#CBD7E6`**, `1 + 4 × weight / maxL` wide, opacity 1. Each node is a circle of radius `5 + 12 × √(node weight / maxN)` filled with colour `i mod 7`
(`i` the node's position), outlined white, with its name `r + 16` below. The caption is `Deterministic force layout (seed 0xB1024); node size and link width encode weight; position has no quantitative meaning.`

## 5. Edge bundle

The node names are **dotted paths** of at most three parts (`Edge bundles are bounded to three hierarchy levels.`, `chart-edgebundle-deep`). The tree of all prefixes is placed radially as
in the radial tree (`rendering-chart-hierarchy.md`, section 3): the leaves are numbered in order, a parent has the mean of its first and last child's number as its `slot`, `L` is the
number of leaves, and `D` the greatest depth; the centre is that of `b`, `R = 0.4 × min(b.width, b.height)`, and the node of depth `d` is at the angle `(slot + ½) / L × 360° − 90°` and the distance `d / D × R`
(the root, depth 0, is the centre).

A link follows the tree: let `common` be the number of leading parts the two names share. The route is the positions of the **source's prefixes from its full name up to the prefix of length `common`**
(length 0 is the centre), then those of the **target's prefixes from length `common + 1` up to its full name**. The path is `M route₀` then, for each inner point, `Q point, midpoint(point, next)`,
and finally `L last`; colour `k mod 7`, **`1 + 2.5 × weight / maxL` wide**, opacity 0.6. A node is a circle of radius 3.5, filled `#1E2D43`, outlined white, with the **last part** of its name at
`(x + 12 cos a, y + 12 sin a + 4)` where `a` is the angle of the node seen from the centre of `b`, size 11, ending there when `cos a < 0` and starting there otherwise. The caption is `Links follow smooth
paths through their lowest common ancestor; thickness encodes weight.`

## 6. Worked examples

All come from the conformance cases named above, tested by `rendering-chart-links.test.mjs`. The links are A→B 5, A→C 3, B→D 4, C→D 2 unless said.

1. **A Sankey** (`chart-sankey`): the columns are A / B, C / D; the weights A 8, B 5, C 3, D 6 (the greater of in and out); `factor = min(490 / 8, (490 − 16) / 8, 490 / 6) = 59.25`;
   A is the rectangle `(104, 90)` 18 by 474; the nodes of the second column are at x = 471 and the last at 838; the ribbon A→B is `M122,238.125 C296.5,238.125 296.5,238.125 471,238.125`, 296.25 wide.
   With `unit` GB the texts are `A: 8 GB` and so on (`chart-sankey-unit`); the label of D ends at 830.
2. **One flow** (`chart-sankey-one`): the ribbon is 490 wide (the whole height), so its bounds, grown by `t / 2` on every side, are 1,206 wide, far wider than the view.
3. **An arc diagram** (`chart-arc`): the order is B (9), A (8), D (6), C (5) at x = 198, 386, 574, 762; `upper = 188`, `lower = 94`, the line at y = 290 and `b.height` = 330; A→C is above
   (`M386,290 A188,188 0 0 1 762,290`, 4 wide), A→B below (`M386,290 A94,94 0 0 1 198,290`, 6 wide).
4. **A force layout** (`chart-force`): the nodes end at A (429.47, 125), B (786, 300.26), C (174, 369.74), D (530.49, 545); the first link is `M429.466,125 L786,300.257`, 5 wide.
5. **An edge bundle** (`chart-edgebundle`): five leaves, R = 196; the link `g1.a → g1.b` is `M595.206,176.433 Q573.204,304.716 619.805,350.142 L666.407,395.567`.
6. **Errors**: `chart-sankey-cycle`, `chart-edgebundle-deep`, `chart-links-self`, `-zero`, `-notarget`, `-many` show their message at (40, 82).

## Open points for the owner

1. **A wide ribbon's bounds go outside the view** (`chart-sankey-one`: 1,206 wide in a 960 view), because the bounds are grown by half the stroke width on every side, also along the flow.
2. **The Sankey's column of a node is its longest path**, so a node with a short path to the end sits in a middle column and its ribbons are long; the last column's labels are at the left of the node and the others' at the right.
3. **The force layout is a small simulation** (300 steps of a fixed schedule) that must be repeated exactly: any change in the order of the nodes changes every position. An independent program has to reproduce the generator and the arithmetic bit for bit.
4. **Every item of the arc diagram has the bounds of the whole diagram** (`b`, with its height replaced by `upper + lower + 48`), not those of its arc, so selecting or hit-testing a link finds the whole area, not the arc.
5. **The edge bundle has no arrowhead and no weight label**, and a link between two nodes of the same parent is a bent line through the parent, not a curve.
6. **A node of the arc diagram is placed by its weight**, not by any order in the data: two diagrams of the same links in a different order are the same, but adding a link can move every node.
7. **The `target` option is a field name, not a node**: the same word is used by the gauge for a number (`rendering-chart-pie.md`), so the option means two different things for different marks.
