# Compound layout (grouped layered views)

This chapter describes how a conforming renderer places the elements of a view whose layout is `layered` (the
default for most flow and structure profiles) when the view's elements fall into more than one group. Groups are
the view's `regions`, swimlanes and partitions, use-case subjects, and an "outside" group for elements in none of
them. The reference implementation is `graphLayout` in `project/ddn/packages/presentation/src/graph-layouts.ts`
(setting `compound`), called once for the whole view from `layoutGraph` in `graph-profiles.ts`.

A view with a single group, or with another layout algorithm, is placed as before.

## Procedure

1. **Groups and their order.** Each element belongs to its smallest region (by member count), else its
   subject, else its partition lane, else "outside". Groups are ordered by their place in the region tree, then by
   declaration order.
2. **Break loops.** Loops are broken so that the flow has one direction. Elements are ordered greedily (the method
   of Eades, Lin and Smyth):
   - Repeatedly move every element with no remaining outgoing link to the end, and every element with no
     remaining incoming link to the front.
   - When only loops remain, move to the front the element with the most remaining outgoing links over incoming
     ones. Ties go to the element that the elements already placed link to most, then to declaration order.
   - A link pointing backwards in this order is set aside for ranking only. It is still drawn.
3. **Ranks.** Each element's rank is the length of the longest chain of links leading to it, counted over the
   whole view. Ranks therefore run in the view's direction (`right` by default) through every group.
4. **Order within a rank.** Elements in each rank are ordered by four sweeps of the barycentre method (each
   element moves toward the average position of its linked neighbours), breaking ties by declaration order.
5. **Bands.** Each group takes its own band across the flow (a horizontal band when the flow runs right or left,
   a vertical band when it runs down or up), in group order. A band's width across the flow is the largest total
   size of its members in any one rank, plus the spacing between them (`row_gap`, or `gap` for a vertical flow).
   Bands are separated by `group_gap` (default 100). Within its band, each rank's members are centred, in the order
   from step 4.
6. **Along the flow.** An element's position along the flow is its rank times the rank step (the largest element
   size plus `gap`), centred in that step.
7. **Pins.** Pinned elements keep their authored position. Other elements that would overlap them move to the
   nearest free rank step, as in every layout.
8. **Frames and connectors.** Region frames are then drawn around their members, and connectors are routed as
   described in [Connector routing](connector-routing.md).

## Measured effect

On the gallery's 937 rendered images (2026-12-05), measured against the connector router: crossings fall from
213 to 196, and side-by-side lines under 10 px apart from 587 to 579. Swimlane activity diagrams, BPMN processes
and EPCs now read in one direction across their lanes.
