# Rendering: the geometry of a route

**Status: part 6b-1 of the rendering specification, for the owner's review.** A connector's route is a list of points. This
part fixes the **pure geometry** that turns points into a line and cleans, avoids and crosses them: the functions that take
points and boxes and give points or a path. Which points a connector starts from (its attachment sides), how the view-wide
router plans many connectors together, and labels are the next parts. All lengths are logical pixels; a point is `(x, y)`.

## 1. Cleaning a route

`clean(points)` keeps the first point and then, for each further point `p`: skips it when it equals the last kept point; and
while at least two points are kept, removes the last kept point `b` (with the one before it `a`) when `a, b, p` are
**collinear and not folding back**, that is `|(b−a) × (p−b)| ≤ 0.001` and `(b−a) · (p−b) ≥ 0`; then appends `p`. A route
that doubles back along itself keeps its turning point.

## 2. The orthogonal route between two points

`orthogonal(a, b, obstacles)` chooses a route of horizontal and vertical segments from `a` to `b` that avoids the boxes. Let
`c = 18` (the clearance). The **candidates**, in this order, are:

1. `a, (b.x, a.y), b` (horizontal first);
2. `a, (a.x, b.y), b` (vertical first);
3. `a, (m, a.y), (m, b.y), b` with `m = (a.x + b.x) / 2`;
4. the lanes **above** and **below** everything: with `top = min(a.y, b.y, every obstacle's y) − c` and
   `bottom = max(a.y, b.y, every obstacle's y + height) + c`, for `y` in `top, bottom`: `a, (a.x, y), (b.x, y), b`;
5. the lanes **left** and **right** of everything: with `left` and `right` found the same way from the x values, for `x` in
   `left, right`: `a, (x, a.y), (x, b.y), b`;
6. a lane beside each **nearby** obstacle: take, in order, up to 12 obstacles whose box meets the box of `a` and `b` widened
   by `c` on every side (`o.x < max(a.x, b.x) + c`, `o.x + o.width > min(a.x, b.x) − c`, and the same for y); for each, for `y`
   in `o.y − c, o.y + o.height + c`: `a, (a.x, y), (b.x, y), b`.

Each candidate has repeated consecutive points removed. A candidate is **scored** by `(blocked, length)`: `blocked` is the
number of its segments that are blocked by an obstacle, counting each (segment, obstacle) pair, and `length` the sum of
`|Δx| + |Δy|` over its segments. A segment `p→q` is blocked by an obstacle `r` when it is vertical (`p.x = q.x`) and
`r.x − 3 < p.x < r.x + r.width + 3` and `max(p.y, q.y) > r.y − 3` and `min(p.y, q.y) < r.y + r.height + 3`; or horizontal
(`p.y = q.y`) and the same with x and y exchanged; a segment that is neither is never blocked. The candidates are sorted by
`blocked`, then by `length`, with equal scores **keeping the order above**; the first is the route.

## 3. Rounded corners

`rounded(points, radius)` is the path that starts `M p0`, and for each interior point `b` (with `a` before it and `c` after),
`before = |b − a|`, `after = |c − b|`, `r = min(radius, before/2, after/2)`:

- if `before` or `after` is 0: `L b`;
- otherwise `L s Q b e`, where `s = b − (b − a)/before × r` and `e = b + (c − b)/after × r`;

and ends with `L` the last point. A route of fewer than two points gives the empty path.

**Sample points** of a rounded route (used for labels and for crossings), `roundedPoints(points, radius)`: the first point; for
each interior point with `before` and `after` not 0, the point `s` and then the eight points of the quadratic curve
`s, b, e` at `t = 1/8 … 8/8` (`(1−t)² s + 2(1−t)t b + t² e`); then the last point. A cubic curve `a, c1, c2, b` is sampled at
33 points, `t = i/32` for `i = 0 … 32`.

## 4. Does a route meet a box

`routeIntersects(points, box)` is true when any segment of the route meets the box (the closed rectangle). A segment from
`p` to `q` meets it when the clipped parameter range of the segment, against the four sides, is not empty (Liang–Barsky).

## 5. Crossings

When a route crosses a route drawn before it, a gap or a bridge marks the crossing. `crossing(points, prior, mode)` returns
the path of the route with the crossings marked:

1. Find the **arc length** of every point along the route.
2. For each segment of the route and each segment of each prior route, find the crossing (they are not parallel: the
   determinant is not below 0.001 in size, and the crossing lies inside both segments). Its arc length is `at`.
3. A crossing **counts** when `7 < at < total − 7` (not near an end), it is not within 14 of a crossing already found, and the
   two segments are not parts of one straight line (a crossing where the routes run together is a junction, not a crossing).
4. Walking the route, each counted crossing at `at` is replaced by the span from `at − 6` to `at + 6`, drawn as:
   - **`gap`** (also `none`): the line ends at `at − 6` and starts again at `at + 6` (`M`);
   - **`bridge`**: a quadratic curve from `at − 6` to `at + 6` whose control point is the span's middle moved 9 to the **right**
     of the direction of travel (`(−Δy, Δx)` normalised, times 9: below a line that runs rightwards on the screen);
   - **`square_bridge`**: lines from `at − 6` to that point moved 9, across, and back to `at + 6`.

   The standard mode of a view is `gap`; a view that sets `layout.crossings none` does not call this function at all.


## 6. The route of one connector (the port route)

A connector that is not in the view-wide plan (`rendering-planner.md`: the tree profiles, a connector with its own route, and every
connector of a view the planner leaves to this) is routed by itself, between its two attachment points a and b, with the direction
each leaves its element (the **port direction**: the authored side, the direction of an icon terminal, otherwise the side of the
element's box the point is nearest to, judged by the offset from the centre divided by the box's width and height; a tie goes to the
horizontal side).

1. **Escape points.** Each end leaves its element a distance, in its direction `n`: `reach = max(clearance + radius, face +
   objectClearance + radius + 0.01)`, where `face` is the distance from the point to the element's face in that direction (0 when the
   point is on it), `clearance` is the view's `layout.port_clearance` (default 28), `objectClearance` its `layout.object_clearance`
   (default 16) and `radius` the corner radius of the route (0 for a straight-cornered one). The escape points are s and t.
2. **The candidates.** The route between s and t is one of: the orthogonal route of section 2 around the elements (each grown by the
   object clearance); for each x in a list, `s → (x, s.y) → (x, t.y) → t`; and for each y in a list, `s → (s.x, y) → (t.x, y) → t`.
   The x list is the middle `(s.x + t.x) / 2`, then a lane left of everything and a lane right of everything
   (`lane = max(clearance, objectClearance, 12) + radius` beyond the outermost grown element or end), and, for the second and later
   connector between the same two points, first `middle ± 48 × n` (n the number of earlier connectors between them). The y list is the
   same on the other axis.
3. **The choice.** Each candidate, with a and b added at its ends and straight runs merged, is scored by, in this order of
   importance (lower wins): the number of elements it passes through; the number of ends that it first leaves backward; the number of
   grown elements it touches; the length it shares with earlier connectors between the same points (only when there are some); its
   length. The first candidate in the order above wins a tie.

The route of a connector between two plain boxes in line is straight; one box lower, it turns in the gap next to the target's escape
point. A tree's parent leaves by its bottom edge and each child is entered by its top edge, so every child's horizontal run is at
the same height, `clearance` below the parent: the **shared bar** of the tree profiles.

## 7. Worked examples, recomputed by a test

All from the reference code, in `rendering-route-geometry.test.mjs`:

| Call | Result |
| --- | --- |
| `orthogonal((0,0), (100,60), [])` | `(0,0), (100,0), (100,60)` (the first candidate) |
| `orthogonal((0,0), (100,0), [box (40,−10) 20×20])` | `(0,0), (0,−28), (100,−28), (100,0)`: the first two candidates are blocked, so the lane above wins by its place in the order (`top = −10 − 18`) |
| `rounded((0,0),(100,0),(100,100)), 10` | `M0,0L90,0Q100,0 100,10L100,100` |
| the same with the last leg 8 long | the radius becomes `min(10, 100/2, 8/2) = 4`: `M0,0L96,0Q100,0 100,4L100,8` |
| `clean((0,0),(0,0),(50,0),(100,0),(100,50),(100,50))` | `(0,0), (100,0), (100,50)` |
| `crossing((0,0)-(100,0), prior (50,−20)-(50,20), gap)` | `M0,0L44,0M56,0L100,0` |
| the same, `bridge` | `M0,0L44,0Q50,9 56,0L100,0` |
| the same, `square_bridge` | `M0,0L44,0L44,9L56,9L56,0L100,0` |
| a prior route crossing at 5 from the start | not counted: `M0,0L100,0` |
| the port route (boxes 100 × 50 at (0,0) and (300,0); points (100,25) leaving east and (300,25) entering west) | the straight line `(100,25), (300,25)` |
| the same with the second box at (300,150), the end at (300,175) | `(100,25), (272,25), (272,175), (300,175)` |
| the same with a box 60 × 70 at (150,−10) between them | `(100,25), (128,25), (128,−34), (272,−34), (272,25), (300,25)` |
| a parent (150,0) leaving south at (200,50), a child (0,150) entered north at (50,150) | `(200,50), (200,78), (50,78), (50,150)`: the bar is at 50 + 28 |
| the same child at (300,150), entered at (350,150) | `(200,50), (200,78), (350,78), (350,150)` |
| a second connector between the first two boxes (one earlier, straight) | `(100,25), (128,25), (128,73), (272,73), (272,25), (300,25)` |

## Open points for the owner

1. **The mode name `none`** gives gaps if the function is called with it; only the caller avoids it. Specify as is, or
   make the function return the plain line for `none`?
2. **A bridge bows to one side only** (the right of the direction of travel), so the side depends on which way a route runs.
   Keep, or always bow upward?
