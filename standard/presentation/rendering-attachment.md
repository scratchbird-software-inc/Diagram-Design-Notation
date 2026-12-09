# Rendering: where a connector meets an element

**Status: part 6b-2 of the rendering specification, for the owner's review.** Every connector end has an **attachment
point** on its element. This part fixes how that point is chosen. The route between the two points is part 6b-1 (the
geometry) and 6b-3 (the planner); the point is the input to both. A point is `(x, y)`, lengths are logical pixels.

## 1. The box of an element

The attachment uses the element's **port box**: the box of the element's own body, not the whole scene item (an item may
include a badge or a caption outside the body). For a plain card this is the card's bounds. For an element whose shape is
drawn by the shape function (a *shaped* element, part 3) and for a standalone symbol it is the **hit box of the element's
own target**, when the item has one, otherwise the item's bounds. Let the box be `(x, y, w, h)` with centre `(cx, cy)`.

## 2. Choosing the end point

For the end of a connector at an element `E` whose other end is at an element `O`, the point is found by the first of
these rules that applies:

1. **A standalone symbol's terminal** (an electrical symbol, for example): a terminal declared in the icon pack's data, chosen as
   `symbol-terminals.md` says (the nearest, limited by an authored side).
2. **An authored side.** The connector's appearance names the side with `route.source_side` (first end) or
   `route.target_side` (second end), one of `north`, `south`, `west`, `east`, and optionally a fraction with
   `route.source_fraction` or `route.target_fraction` (standard 0.5). The point is the **side point** (section 3) of that
   side and fraction.
3. **A region of a wireframe** (`ui.region` member with a `bounds` in its `x_ui` metadata): the region's rectangle is
   `(x + a·w, y + b·h, c·w, d·h)` for the fractions `(a, b, c, d)`; the point is on its right edge, `(rx + rw, ry + rh/2)`,
   when the centre of `O` is at or to the right of the region's centre, otherwise on its left edge, at its vertical
   middle.
4. **A member or port of the element.** The side comes from the member's `x_icom.type` (IDEF0) or its `content.direction`:
   `north`, `top` or `control` is the top edge; `south`, `bottom` or `mechanism` the bottom edge; `west`, `left` or `input` the left
   edge; `east`, `right` or `output` the right edge. When the member is one of the element's ports (members of role
   `core::Port`, in their order), its fraction along the edge is `(i + 1) / (n + 1)` for the `i`th of `n` (counted from 0);
   any other member uses 0.5.
5. **Automatic.** Let `(dx, dy)` be the vector from the centre of `E`'s box to the centre of `O`'s box. If
   `|dx| / w ≥ |dy| / h` the side is `east` when `dx ≥ 0`, else `west`; otherwise it is `south` when `dy ≥ 0`, else `north`.
   The fraction is 0.5 for an element that is not shaped; for a shaped element it is the transverse offset
   `0.5 + dy / (2h)` (for east and west) or `0.5 + dx / (2w)` (for north and south), held to the range 0.25 to 0.75. The point is the side
   point of that side and fraction (section 3).

## 2. Several connectors on one side

The rules above give one point per connector end from that connector's own settings. Whether and how the view-wide planner
(`rendering-planner.md`) moves the points of several connectors that meet the same side is stated there: free ends are spread
by the router, and the ends on a diamond are spread by fractions.

## 3. The side point

`side(E, side, f, shaped, automatic)` takes the box `(x, y, w, h)`; `f` is held to the range 0 to 1:

- An element is an **ellipse** when it is shaped and one of its drawn primitives is an `ellipse` with exactly the box's
  position and size (within 0.01, after the item's own offset); the head of an actor, a status dot or a port is not.
- An element that is shaped and **not** an ellipse **follows its outline** (owner decision 2026-12-08): the outline is every
  filled path (written with the absolute commands `M L H V Q C Z`; each sub-path, which begins at an `M`, is a separate outline, so a note's fold is not joined to its body; curves sampled at 8 points per quadratic and 16 per cubic) and
  rectangle the element draws that is at least half the box's width and height (an ellipse has its own rule; a small or displaced
  ellipse is decoration). The line through the box at the fraction `f`
  (the horizontal `y = y₀ + h·f` for east and west, the vertical `x = x₀ + w·f` for north and south) is cut with every edge of
  every outline; the point is the **outermost** cut (the largest x for east, the smallest for west, the largest y for south, the
  smallest for north). An **automatic** point uses `f = 0.5`: the middle of the side, on the outline (so a diamond or a plain
  rectangle keeps its middle anchor, and a slanted shape's anchor moves onto its edge). If the line meets no outline, or the
  element draws none, the box's side point is used, with `f = 0.5` when the point is automatic.
- For the remaining cases let `t = 2 (f − 0.5)` and `k = √(1 − t²)` for an ellipse, `k = 1` otherwise.
- `east`: `(cx + w/2 · k, y + h·f)`; `west`: `(cx − w/2 · k, y + h·f)`;
  `south`: `(x + w·f, cy + h/2 · k)`; `north`: `(x + w·f, cy − h/2 · k)`.

So for a box (0, 0, 100, 50), the east side at `f = 0.75` is `(100, 37.5)`, and on an ellipse of that size it is
`(50 + 50 · √0.75, 37.5) = (93.30, 37.5)`: the point stays on the curve.

## 4. Worked examples, recomputed by a test

`rendering-attachment.test.mjs` calls the reference function with boxes and checks (box A is (0, 0, 100, 50)):

| Case | Point |
| --- | --- |
| other element at (300, 0, 100, 50), automatic | `(100, 25)` east |
| other at (0, 200, 100, 50), automatic | `(50, 50)` south |
| other at (−300, 20, 100, 50), automatic | `(0, 25)` west |
| `source_side north`, `source_fraction 0.25` | `(25, 0)` |
| `source_side east`, `source_fraction 1.4` | `(100, 50)` (the fraction is held to 1) |
| ellipse, `source_side east`, fraction 0.75 | `(93.30, 37.5)` |
| ellipse, automatic, other at (300, 100, 100, 50) | `(93.30, 37.5)` (the fraction 1.5 is held to 0.75) |
| a diamond, `source_side east`, fraction 0.75 | `(75, 37.5)`: on the diamond's edge, not the box's |
| a diamond, `source_side east`, fraction 0.5 | `(100, 25)` (its vertex) |
| a diamond, automatic, the same other element | `(100, 25)` (the middle of the side, on the outline) |
| a diamond, `source_side north`, fraction 0.25 | `(25, 12.5)` |
| a shaped element with no outline, automatic | `(100, 25)` (the centre of the box side) |

## Open points for the owner

1. *Decided (owner, 2026-12-08):* a shaped element follows its outline (section 3).
2. *Decided (owner, 2026-12-08):* standalone symbol terminals are data of the icon pack; see `symbol-terminals.md`.
