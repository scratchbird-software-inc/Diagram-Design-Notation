# Rendering: mind maps

**Status: diagram-family chapter 6 of the rendering specification, written for the owner's review.** It is generated from, and
checked against, the reference code (`mindmap.ts`, and the `mindmap` algorithm of `graph-layouts.ts`) and the conformance cases
whose names begin `mm-`. It applies to the profile `mindmap.basic@1`. A mind map has one central **topic**; the topics it is linked
to grow outward to the right and to the left as **branches**; an element that is not a topic and is linked to one is **context**, and
is joined to it by a curve that goes round the map.

## 1. What is drawn

**Topics.** A topic is an element whose role is `domain`, `entity`, `object` or `term` (an element with no role is an `object`). An
element of another role is not a topic, and neither is a relation. A topic is drawn as a **card** (`rendering-card.md`, the native
card of the profile; a topic with a short title is 248 wide and 100 high), one drawing for each topic, in the order the view selects them.

**Branches.** A relation (role `assoc`) whose two ends are both topics of the view is **internal**; it is a branch from its first end,
the parent, to its second, the child. Any other relation (one topic end, or none) is drawn as an **external** relation (section 4). A relation with
an end that cannot be found is left as it is, with nothing drawn by this profile.

**Context.** The other end of a relation that has one topic end is added to the view even when the view does not select it (unless the view
excludes it) and is drawn as an ordinary element, a card of its own role. It takes no part in the tree.

A branch is a single path with the colour, the width and the dash of its relation (`rendering-relations.md`; the defaults of the
role `assoc` are the colour `#334155`, the width 2 and no dash). It has no arrowhead and **no caption**: a title on a branch is not
drawn. `style.look` `handdrawn` draws it as a sketch. The item of a branch is described as "Mind-map branch".

## 2. Where the topics go

The elements are laid out by the **`mindmap` algorithm** of `rendering-layout.md` (section 5), which is the default of this profile,
with the following settings. The standard defaults are used: `gap` 64 and `row_gap` 64; every card is placed in a cell the size of
the widest and tallest element (so `stepX = width + 64`: with the usual 248-wide cards, 312).

- **The links** of the layout are the internal relations only; context and its relations are not links.
- **The topics come first**, then the other elements, in the order of the view.
- **The root** is the element `layout.root` names; else the first topic that no branch ends at; else (every topic has a parent, as in
  a cycle) the first topic.
- **The sides.** Each branch of the root goes to one side. The authored `route.source_side` of its relation, `west` or `east`, gives
  the side (west is left). Otherwise the branches alternate right, left, right, … in the order of the root's children; with
  `layout.direction` `left` they alternate left, right, left, …. (An authored side does not change the alternation of the others: in
  `mm-side-west`, the first branch is left by authority and the second is left by alternation.) Every other topic goes to the side
  of its branch, `depth × stepX` from the root.
- **The rows.** The span of a topic is the larger of its height and the heights of its children plus `row_gap` between them. The
  branches of one side are stacked, centred on the root; a parent is centred on its children. The whole layout is moved so that the
  leftmost card is at x = 32 and the topmost at y = 64 (`rendering-layout.md`, section 3), and the view's own shift
  (`rendering-sequence.md`, section 1) then applies.
- **Elements outside the root's tree** (context, and topics of another tree) are stacked below, in the order of the view, each one
  `row_gap` under the one before. The first of them is at `bottom + row_gap` where `bottom` is the greatest `y + height` of **every**
  element at that moment, an element not yet placed counting at its place in the plain tree layout (x = `depth × stepX`,
  y = `breadth × stepY`, `rendering-layout.md`, section 5). Their x is the root's x.
- **A pinned topic** (one with an authored `position` and `pinned` not false) keeps its place, and the others avoid it
  (`rendering-layout.md`, section 3, step 5). With a pinned topic a branch can be blocked (section 5).

Any other `layout.algorithm` replaces this one, with the same links. Direction `left` only reverses the alternation above; it does not
mirror the map.

## 3. The branches

A topic's connection points are on its **left and right edges**; a branch never leaves the top or the bottom.

1. **The side of an end.** A topic that has a parent has the **outward side** of its branch. For each root of the tree (a topic
   with no parent) its children get the side given by the authored side of the relation, else the side where the child's card is
   (left of the parent's centre: left; otherwise right); every descendant gets its parent's side. At the **parent** end of a branch
   the side is the topic's outward side; at the **child** end it is the opposite. The root has no outward side: at the root, the
   side of the end is the authored `route.source_side` / `route.target_side` of that relation (`west` or `east`), else the side
   facing the other end (left if the other end's centre is left of the topic's centre, else right). When every topic has a parent
   (a cycle) there is no root, so no outward side exists and every end takes the side facing the other end.
2. **The place on the side.** The ends on one side of one topic share it: they are sorted by the y of the other end's centre (then
   by the order of the relations) and the k-th of n is at the fraction `k / (n + 1)` of the topic's height from its top. A
   single end is therefore in the middle.
3. **The curve.** From the parent's point `a` to the child's point `b`: `reach = max(24, |b.x − a.x| / 2)`, the direction `d` is −1 when `a` is on the left edge of its topic and +1
   otherwise, and the path is the cubic Bézier `M a C (a.x + d × reach, a.y) (b.x − d × reach, b.y) b` (both tangents horizontal).
   The bounds of the item are the bounds of the points of the curve grown by 8.

When every card has the same height and the children are centred, the curve is a straight horizontal line (the two control points
lie on it).

## 4. Context

An external relation, with the topic end on one side and the context element on the other, is drawn like a relation of any other
profile with these changes:

- its route is **curved** (`route.routing` `curved`), whatever the relation says; it keeps its caption, a title on a box that
  reserves its place (`rendering-labels.md`; `mm-context-label`);
- the **topic end** takes a place on the topic's side by the rules of section 3 (so context is counted with the branches when
  sharing a side); the end on the context element is chosen by the router (`rendering-attachment.md`);
- when the topic is the **only root** and the context element is the target, an authored `route.target_side` of `north` or `south`
  puts the end on the top or the bottom of the root (the only vertical end in a mind map; `mm-context-north`). Elsewhere an
  authored `north` or `south` is ignored with a warning;
- the external relations are drawn after the branches, in the order of the view, and each is tried in this order, the first that
  is **clear** being taken: the route as the planner makes it (`rendering-planner.md`), then six routes (only when
  the relation has no waypoints of its own) that go through the **stubs**, the points 20 beyond each end, outward from its edge:
  `start` is the stub of the first end and `end` that of the second. The six are `start`, `(start.x, end.y)`, `end`; then
  `start`, `(end.x, start.y)`, `end`; then over the top, `start`, `(start.x, top)`, `(end.x, top)`, `end`; then under the bottom with
  `bottom`; then round the left, `start`, `(left, start.y)`, `(left, end.y)`, `end`; then round the right with `right`. Here
  `top` is the highest y of every card in the view less `margin`, `bottom` the lowest bottom plus `margin`, `left` the leftmost x
  less `margin` and `right` the rightmost right edge plus `margin`, where `margin = 36 + 14 × n` for the n-th external relation
  (n from 1). A route is **clear** when it does not cross the interior of any topic or context card other than its
  own two ends, and does not cross any route already drawn (a touch at an end is not a crossing);
- when none is clear the first (the planner's) is kept and the warning `mindmap-route-conflict` is raised.

## 5. Diagnostics

All are warnings; the drawing is still made.

| Code | When |
| --- | --- |
| `mindmap-horizontal-attachment` | a relation names a `north` or `south` end where only left and right exist (section 3); it is ignored |
| `mindmap-attachment-conflict` | an authored `west` on an end that the tree puts on the right, or `east` on one that it puts on the left; the tree wins |
| `mindmap-route-conflict` | a branch cannot be drawn clear: it is blocked by, or crosses, a branch or a topic (only when a topic is pinned), or it would run backwards (the child is not on the outward side of the parent); or an external relation has no clear route |

## 6. Worked examples

All come from the conformance cases `mm-*`, tested by `rendering-mindmap.test.mjs`, in the final coordinates of the scene.

1. **One branch** (`mm-one-branch`): `stepX = 312`, so the root is at x = 32 and its child at 344, both at y = 64. The branch leaves
   the root's right edge at `(280, 114)` and arrives at the child's left edge `(344, 114)`: `reach = 32`,
   `M280,114C312,114 312,114 344,114`.
2. **Two branches** (`mm-two-branches`): the first goes right and the second left: the root is at x = 344, the right child at 656
   and the left child at 32. The right branch is `M592,114C624,114 624,114 656,114`, the left `M344,114C312,114 312,114 280,114`.
3. **Four branches** (`mm-four-branches`): two on each side, 164 apart, so the root is at y = 146 (between 64 and 228). The root's
   right edge has two places, at 1/3 and 2/3 of 100: y = 179.333 and 212.667; the first branch is
   `M592,179.333C624,179.333 624,114 656,114`.
4. **Sub-topics** (`mm-deep`): `a` is to the right, with `a1` and `a2` at x = 1280 and y = 64 and 228 (its own children, centred on
   it at y = 146); `b` to the left with `b1` at x = 32.
5. **The side by authority** (`mm-side-west`): the first branch is west, so both branches are on the left: the cards are at
   (32, 64) and (32, 228) and the root at (344, 146).
6. **Direction left** (`mm-left`): the first branch is on the left and the second on the right.
7. **Three sub-topics on a side** (`mm-three-right`): the right edge of `a` has three places, 1/4, 2/4 and 3/4 of 100 below its top
   (y = 253, 278, 303).
8. **Own style** (`mm-style`): the branch is `#b91c1c`, 4 wide, dash `6 4`.
9. **A title is not drawn** (`mm-title`): the item has the path only.
10. **Context** (`mm-context`): `Billing` is not a topic; it is stacked below the map at x = 32, y = 442
    (`bottom = 164 + 100 + 64 = 328`, because in the plain tree layout it would be at y = 164, then the shift of 114), and the
    relation to it is a curve that ends at its top.
11. **A cycle** (`mm-cycle`): every topic has a parent, so no side is inherited and each end faces the other: the relation back to the
    root leaves the left edge of the last topic and arrives at the right edge of the root, which then has two places (1/3 and 2/3 of
    its height: y = 97.333 and 130.667).
12. **A pinned topic** (`mm-pinned`): `Scope` keeps its pinned place (600, 300) and the branch to it ends on its left edge.

## Open points for the owner

1. **Titles of branches are never drawn**, although the profile accepts them on any relation. Either a branch could show its title
   (as a context relation does) or the profile should say that it ignores it.
2. **The sides come from two places.** The layout alternates the root's branches by order; the drawing then takes the side from where
   the child's card is. They agree except when a topic is pinned on the other side; the edge is then drawn backwards with a warning.
3. **Context goes to the bottom, far from what it is linked to.** A context element is placed under the whole map; its curve then
   crosses it. A place next to its topic would be shorter, but would change every map that has context.
4. **A second tree** (a topic with no parent that is not the root) is laid out below the map, all to the right, and not given
   a side of its own.
