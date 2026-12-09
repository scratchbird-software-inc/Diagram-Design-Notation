# Rendering: fishbone (cause and effect) diagrams

**Status: diagram-family chapter 5 of the rendering specification, written for the owner's review.** It is generated from, and
checked against, the reference code (`fishbone` in `graph-profiles.ts`) and the conformance cases whose names begin `fish-`. It
applies to the profile `fishbone.basic@1`. A spine runs to the **effect**; **category** bones slope onto it, alternately from above
and below; each category carries its **causes**, which may carry sub-causes. Every position is a fixed formula of the number of rows
and the widths of the labels.

## 1. The frame, and the shift

Coordinates are in the frame (x, y, width, height) of the view, (0, 0, 960, 680) unless the view gives one. The coordinates of the
primitives are the ones below; the view's final shift (`rendering-sequence.md`, section 1) then moves the whole drawing right and
down, through each item's transform, when its top or left edge is too near the view's edge (the category label above the spine
reaches 12 too high, so a diagram with a category above the spine moves down by 12).

## 2. What is drawn

The **effect** is the element with the role `quality.effect` (the first, when there are several). Without one nothing is drawn by this
layout, the error `fishbone-effect-missing` is raised and the elements are laid out as an ordinary graph. A relation is a **bone**:
its first end is the cause and its second end the thing it explains, so a category is a relation from the category to the effect, and
a cause is a relation from the cause to its category or to another cause. Relations are labelled only when `label.visible` is true
(the profile hides their captions otherwise).

**The tree.** The categories are the causes of the effect, in the order of the relations. The causes of an element are the elements
with a relation to it, in the order of the relations, to the depth of **four** levels below a category (levels 0 to 4, the category
being level 0), and at most **250** elements in all. An element that is its own ancestor, or beyond those limits, is not drawn, and
the error `fishbone-bounded-traversal` is raised. A branch has `rows = 1 + the rows of its children`; a leaf has 1.

## 3. The numbers

The **font scale** of an element is its `style.font_size` divided by 16, at least 0.25. The **text width** of a branch is the label
estimate (`rendering-labels.md`, section 2) of its title at size 17 for a category and 14 for any other level, times the font scale.

| Quantity | Formula |
| --- | --- |
| `maxRows` | the greatest `rows − 1` over the categories, at least 1 |
| `rowHeight` | 44, or 30 × the font scale of the largest element if more |
| `halfHeight` | `max(260, (maxRows + 1) × rowHeight)` |
| `top` | `frame.y + max(100, 17 × (font scale) + 76 over the categories)` |
| `spineY` | `top + halfHeight` |
| `slope` | 0.5 (the bones lean `halfHeight × 0.5` horizontally) |
| `indent` | 28 |

**Rows.** Category k is **above** the spine when k is even (counting from 0) and **below** when odd. It has `step = halfHeight /
max(2, its rows)`; its rows begin at `first`, which is `top` above and `spineY` below. The rows of the tree are numbered from 1 in a
depth-first walk of the category's children; above the spine a parent takes its row before its children, and below it after them,
with the children walked in reverse order. A branch's height is `y = first + row × step`.

**Widths.** The width of a branch is the larger of its text width plus 12 and, when it has children, `indent + (the widest child's
width) + (the greatest vertical distance to a child) × slope + 16`. The width of a category is the largest of 220, half its text
width plus 24, and each child's width plus 32.

**Columns.** Two categories (one above, one below) share a column. The column's margin is the larger of 44 and, for each of its
categories, `text width / 2 + 24 − halfHeight × slope`; its width is the wider of the two categories plus `halfHeight × slope` plus
the margin. The **effect** box is `(frame.x + 40 + the sum of the column widths + 48, spineY − 50, 240, 100)`, drawn in the glyph of
the role `quality.effect`.

## 4. Drawing

1. **The effect**, then the **spine**: a line from `(frame.x + 40, spineY)` to the left edge of the effect box, in the colour of the
   first category's bone and width 2.4 (the colour of a bone is the `stroke.color` of its relation, else the colour of the role
   `quality.cause`, `#334155`, else `#2563eb`), with a filled arrowhead at the effect's end.
2. **Each category k**, with `columnLeft` the left of its column (`frame.x + 40` for the first, then the previous column's width
   added after every second category): `joint = (columnLeft + column width − margin, spineY)` and
   `tip = (joint.x − halfHeight × slope, top)` above or `(…, spineY + halfHeight)` below.
   - its **title**, centred at `(tip.x, tip.y − 28)` above or `(tip.x, tip.y + 34)` below, size 17, bold;
   - its **bone**, the line from the tip to the joint, width 1.8.
3. **Each cause**, drawn at `left` with its row height `y`, and an end point on its parent's bone:
   - its **title** at `(left, y − 8)`, size 14, starting there;
   - its **bone**, width 1.2, dashed when its relation has a dash: for a cause of a category (level 1) a straight line from
     `(left, y)` to the end point; for a deeper one a line from `(left, y)` to the **elbow** `(left + span, y)` and then to the end
     point, where `span` is the branch's width (the widest sibling's width for a sub-cause);
   - its own causes at `left + indent`, with the end point `(child left + the widest child's width + |child y − y| × slope, y)`;
   - a category's cause has the end point on the category's bone at the same fraction down it as its row: `(tip.x + (joint.x − tip.x) ×
     (y − tip.y) / (joint.y − tip.y), y)`.
4. **A caption**, when the relation has one that is visible: at `((first x + last x) / 2, (first y + last y) / 2 + 17)`, centred, size
   11, on a box of its size filled with the page colour.

The note under the view (`Possible causes, not proven causality · …`) is the view's own footnote.

## 5. Worked examples, recomputed by a test

All come from the conformance cases `fish-*`, tested by `rendering-fishbone.test.mjs`, before the shift of section 1.

1. **One category, two causes** (`fish-one-category`): the category has 3 rows, so `maxRows = 2` and `halfHeight = 260`; `top = 100`,
   the spine is at y = 360; `step = 260 / 3 = 86.667`, so the causes are at y = 186.667 and 273.333. The column is
   `220 + 130 + 44 = 394` wide, so the joint is at x = 390, the tip at 260 and the effect at `40 + 394 + 48 = 482`. The first cause's
   bone ends at `260 + 130 × (86.667 / 260) = 303.333`.
2. **Two categories** (`fish-two-categories`): the second is below the spine: its tip is at y = 620 and its title at 654.
3. **A cause with causes** (`fish-nested`): 4 rows, step 65, so the rows are at y = 165, 230 and 295. The sub-causes (131.3 and 98.4
   wide) give the first cause the width `28 + 131.3 + 130 × 0.5 + 16 = 240.3`, the category 272.3 and the column 446.3. The first
   sub-cause's bone is `M68,230 L199.3,230 L231.8,165`.
4. **No categories** (`fish-no-category`): the spine is 48 long from x = 40 to the effect at 88.
5. **No effect** (`fish-no-effect`): the effect is missing, the elements are an ordinary graph.

## Open points for the owner

1. **Captions are hidden by default** in this profile (section 2) although the relations are the bones.
2. **The depth limit** is four levels and 250 elements; a diagram beyond it is drawn truncated, with an error.
3. **Labels are not checked against each other**: the titles of neighbouring causes at the same height can overlap when a column is
   narrower than a title (the widths are the estimate, section 3).
4. **More than two categories use columns** that each take the width of their widest category, so one wide category leaves a gap
   under its neighbour.
