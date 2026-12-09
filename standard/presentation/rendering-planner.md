# Rendering: the connector planner

**Status: part 6b-3 of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (`connector-router.ts` and `planRoutes` in `graph-common.ts`). It says which connectors are
planned together, how the ends of a connector are made ready, how the router finds the lines, and how lines that share a
corridor are spread apart. The geometry it builds on is in `rendering-route-geometry.md` (rounded corners, crossings) and
`rendering-attachment.md` (where a connector meets an element). Labels are the next part (6c).

A **plan** is a map from a connector to its route, a list of points. A connector that is not in the plan is drawn by the
per-connector routing of `rendering-route-geometry.md`. The plan never replaces a drawing that scores worse (section 6).

## 1. Which connectors are planned

All the connectors of a view that use the orthogonal routing are routed **together**, so that they avoid crossing each other
and keep apart. There is no plan (every connector uses the per-connector routing) when the profile is `mindmap.basic@1` or
starts with `org.`, `wbs.`, `family.`, `fault.` or `event.` (these keep a shared bar or their own geometry).

A connector is left out of the plan, and drawn by the per-connector routing, when:

- it has an author-drawn route (`route.via`);
- its routing is not `orthogonal` (`route.routing`, else the view's `layout.routing`, else `orthogonal`);
- either end is not an element drawn in the view, or is a **frame**: the roles `uml.subject` and `network.rack` are not
  boxes of the plan;
- it runs from an element to itself and both ends are free, or both ends are fixed to the same point (a true self-loop keeps
  its loop shape). A connector from an element to its own port is planned.

The boxes of the plan are the port boxes of the view's elements (the box of the element, section 1 of
`rendering-attachment.md`), in the order of the view.

## 2. The ends of a connector

Each end is **free** or **fixed**.

- A **fixed** end has a point and a side. The side is the direction the connector leaves by (`portDirection`): the authored
  side, the direction of a symbol terminal, or otherwise the side of the box the point lies nearest to.
- A **free** end has only a box: the router picks the side that faces the other end and the point along it.

An end is **free** only when all of these hold: no side or fraction is authored for it (`route.source_side`, `route.target_side`,
`route.source_fraction`, `route.target_fraction`); it does not name a port; the endpoint rule of `rendering-attachment.md`
gave the automatic point, which is the middle of the side that faces the other element; and that side is **straight**.
Everything else is fixed: ports, authored ends, symbol terminals and shaped elements keep the point the endpoint rules give.

**A straight side** is one where the element's outline runs straight along at least 60 % of the side. A plain box always
qualifies. For any other element the outline is read from its drawn closed paths made of straight segments and rounded
corners: a rounded corner (`Q`) counts as a cut corner, so a rounded box qualifies; a diamond's or hexagon's point, an
ellipse and any side that is curved (`C`, `A`, `S`, `T`) do not.

### 2.1 Connectors that meet the same side of a diamond

A decision, gateway, merge, choice or sentry (the roles `flow.decision`, `flow.gateway`, `flow.merge`, `state.choice`,
`cmmn.sentry`) and a Chen association (`chen.association`) draw a diamond. A diamond is not a straight side, so its ends are
fixed, and every connector to one side would meet the one automatic point. The plan therefore spreads them
(owner decision 2026-12-09):

1. Collect the automatic ends on the diamond (no authored side or fraction, no port or member, no symbol terminal) and
   group them by the diamond and the side that faces the other element.
2. A group of one is unchanged. In a group of n, order the connectors by where the other element's centre lies along the
   side (its x for `north` and `south`, its y for `east` and `west`), ties by the order of the view.
3. The connector of rank r (from 0) meets the side at the fraction `(r + 1) / (n + 1)`, held to 0.15 to 0.85. The point is the
   side point of that fraction (section 3 of `rendering-attachment.md`: where the line through the box at the fraction meets
   the outline). The end is fixed at that point and leaves by that side.

Other shaped elements (circles, bars, small symbols) are **not** spread: spreading them made several gallery views worse
(lines through boxes rose from 64 to 66 over the 494 gallery views), because a small shape has little outline to spread
along. They keep the one point.

## 3. The router

`routeConnectors(boxes, connectors, options)` is pure geometry. Its constants are the **margin** (the view's
`layout.object_clearance`, default 16), the **spacing** 16, the **bend cost** 30, the **crossing cost** 400 and the **grid
budget** 40 000 points. A box that contains another box is a container (a frame, screen, region, composite): it is not an
obstacle, lines may cross its border, and its sides still serve as attachment points.

**Obstacles** are the boxes that are not containers, grown by the margin on every side.

**Stubs.** Each end has an attachment point and a **stub**: the point reached by leaving the attachment point by its side
as far as the grown box's edge, but at least half the margin. A free end's attachment point is the middle of its side.

**The grid.** The lines of the grid are: the four edges of every grown obstacle; the middle of every gap between two
neighbouring obstacles (on each axis); the x and y of every stub; and a line one spacing outside the whole drawing on each
axis. Values are rounded to 0.01 and repeated values dropped. If the grid has more points than the budget the router returns
nothing and there is no plan (section 6). Grid points inside an obstacle are dropped, and two neighbouring points on a line
are joined when the segment between them stays outside every obstacle.

**The search.** Each connector is found by a cheapest-path search over (grid point, heading), from its source stub, leaving
in the direction of its source side, to its target stub, arriving against its target side. A step costs:

| Part | Cost |
| --- | --- |
| its length | 1 per unit |
| a turn | 30 |
| running along an obstacle's margin (beside it) | 0.5 per unit of length, extra |
| crossing a connector already routed | 400 |
| running along a line another routed connector uses | 0.5 per unit shared |
| arriving on, or at the end of, another routed connector's line | 200 |

A step may not turn back on itself. At the target stub a turn in place to face the target costs a bend. Ties between equal
costs go to the lower state in grid order (row by row, then column, then heading), so the result is deterministic.

**The order.** Connectors are routed shortest first (the sum of the horizontal and vertical distance between the two stubs),
ties by the order of the view. Then each connector in the same order is routed once more with all the others in place; the
new route replaces the old when one is found.

**The line.** The full line of a connector is its source attachment point, the route, and its target attachment point, with
repeated points dropped and straight runs merged. At a fixed end the short stub is kept as its own segment, with its point
written twice, so that when the rest of the line is moved the zero-length piece between the two copies becomes a square jog.
A connector the search cannot route (no path) gets the straight line between its stubs and is not planned.

## 4. Spreading lines that share a corridor

After routing, **nudging** separates lines that run on top of each other. For each axis, segments of different connectors
that lie on the same line (the same x for vertical ones, the same y for horizontal ones) and overlap form a **channel**:

1. The members of a channel are ordered by where each goes next: a segment that turns toward lower coordinates goes first;
   ties by the order of the view. When the channel has at most five members every order is tried and the one with the fewest
   crossings among all lines is kept (the first one tried wins a tie); larger channels keep the turn order.
2. The members are spread **spacing** apart (16), centred on the line. A pinned segment, the first or last of a fixed end,
   does not move; the others use the slots beside it, alternating sides outward. The gap shrinks, to at least 4, when an
   obstacle beside the channel leaves less room than `(n - 1) × spacing / 2 + spacing`.
3. Moving the first or last segment of a free end moves that end along its box side. Ends that share a side are therefore
   spread too.

Then **side ordering** places the free ends of each box side among its fixed ends (ports) in the order that gives the fewest
crossings. Candidate positions are every spacing along the side, kept spacing from every fixed end and from each other (at
most 12, thinned evenly), at least half a spacing inside the side's ends. It applies to at most four free ends on a side.
A free end moves with its first segment, so the rest of its route keeps its shape.

## 5. From the plan to the drawing

A planned connector is drawn along its planned route: the route's first and last points replace the connector's end points,
and the label and the marks are placed on it. A connector that is not in the plan keeps its per-connector route.

## 6. The safety net

The plan is used for a view only when the view drawn with it scores **no worse** than the view drawn without it. The score is
`3 × crossings + 5 × (lines passing through an element they do not join)`, over the drawn connectors; the elements that
contain other elements, and lines whose ends lie within 14 of an element, are not counted for that element. So no view gets
worse than before.

## 7. Worked examples, recomputed by a test

Boxes are 100 × 50 unless stated; a box is written (x, y). Margin 16, spacing 16. All values come from
`project/tests/ddn/verification/rendering-planner.test.mjs`, which runs the reference code.

1. **Straight.** A (0, 0) and B (300, 0), one connector A to B, both ends free. A faces east and B faces west; the
   attachment points are the side middles (100, 25) and (300, 25). The route is the straight line `(100,25) (300,25)`.
2. **Offset.** B at (300, 150). The sides are the same; the route has two turns, in the gap between the boxes:
   `(100,25) (200,25) (200,175) (300,175)`.
3. **An obstacle in the way.** A (0, 0), B (300, 0) and a 60 × 70 box at (150, −10) between them. The route leaves A by its
   stub (125, 25), goes up and over the grown obstacle at y = −40 and comes down at x = 255:
   `(100,25) (125,25) (125,−40) (255,−40) (255,25) (300,25)`.
4. **A pair between the same two boxes.** A to B and B to A. Both would use y = 25; the nudge spreads them 16 apart, centred:
   A to B at y = 17 and B to A at y = 33.
5. **Three connectors.** A to B three times: y = 9, 25 and 41.
6. **A fixed end.** The source is fixed at (100, 10) on the east side. The stub is kept as its own segment, doubled, and the
   free target end stays at the middle of B's west side:
   `(100,10) (114,10) (114,10) (200,10) (200,25) (300,25)`.
7. **Over the budget.** With a grid budget of 4 points the router returns nothing and there is no plan.
8. **A diamond.** A choice 88 × 80 at (200, 100), a box above it and a box below it at (200, 300). Two connectors, choice to
   below and below to choice, both meet the diamond's south side. Their groups have n = 2, so the fractions are 1/3 and 2/3 of
   the width: x = 200 + 88/3 = 229.33 and 200 + 176/3 = 258.67; the points are on the diamond's lower edges, at
   (229.33, 166.67) and (258.67, 166.67). The other box's centre is at the same x for both, so the order of the view decides:
   the first connector takes the left point.

## Open points for the owner

1. **Small shapes share a point.** Circles, bars and other small shapes still meet at one point per side (section 2.1). A
   rule that spreads them only when that does not make other views worse, and a test with the gallery metrics, is possible.
2. **The router is a procedure, not a formula.** Two programs get the same lines only by following sections 3 and 4 exactly,
   including the costs and the tie rules. The conformance set will carry the lines for a list of small views.
3. **The safety net compares drawings** (section 6), so a program that does not implement the per-connector routing cannot
   reproduce which of the two drawings is kept. The per-connector routing is in `rendering-route-geometry.md`.
