# Connector routing

This chapter starts the layout specification. It describes how a conforming renderer draws the connectors of a
view whose routing is `orthogonal` (the default). It is written so that another program can reproduce the drawing.
The reference implementation is `project/ddn/packages/presentation/src/connector-router.ts`, with the view-level
steps in `graph-common.ts` (`planRoutes`).

## Which connectors

The router draws, together, every connector in the view whose routing is `orthogonal`. The exceptions are:

- **Author's route:** a connector with an author-drawn route (`route.via`) keeps that route.
- **Self-loops:** a true self-loop (both ends free, or at one point) keeps its loop shape. A connector from a box to
  its own port is routed.
- **Mind maps and trees:** mind maps, and trees (org, WBS, family, fault and event trees), keep their shared bar
  from the parent.
- **Large views:** a view whose routing grid would exceed the budget (40,000 grid points) uses per-connector routing.

## Ends

- **Fixed ends.** An end is fixed when the endpoint rules give a particular point: a port, a symbol terminal, an
  author-chosen side or fraction, or a shaped symbol whose outline is not straight on that side.
- **Free ends.** Otherwise the end is free. It leaves by the side facing the other end, or, for a box-to-own-port
  connector, by the port's side. Its position along that side is chosen later, in step 5.
- **Straight sides.** A side is straight when the shape's outline runs along it for at least 60 % of its length.
  Rectangles qualify, and so do shapes with cut corners.
- **Stub.** Each end has a stub: the attachment point moved outward to just outside the box's margin.

## Procedure

1. **Obstacles.**
   - Each box, grown by the margin (`layout.object_clearance`, default 16), is an obstacle.
   - A box that contains another box (a frame, screen, region, pool or composite) is not an obstacle. Lines may
     cross its border.
2. **Grid.** Grid lines are:
   - every obstacle edge;
   - the centre line of every gap between two neighbouring obstacles;
   - each stub's lines;
   - one line just outside all obstacles on each side.

   Grid points inside an obstacle are dropped. Neighbouring points on a line are joined when the segment between
   them stays outside every obstacle.
3. **Search.** Each connector takes the cheapest path from its source stub to its target stub. Costs:
   - length;
   - 30 for every turn;
   - 400 for every crossing with a connector already routed, counting crossings at grid points;
   - 200 for touching another connector;
   - half the length of any stretch run along another connector;
   - half again the length of any stretch run along an obstacle's margin beside it.

   The path must arrive heading into the target side.
4. **Order.** Connectors are routed shortest first (by the distance between their stubs). Each is then removed
   and routed again, once, with all the others in place. Ties break by declaration order, so the result is the same
   every time.
5. **Spacing.**
   - **Channels.** Segments of different connectors that lie on the same line and overlap form a channel. Their
     order across the channel is the one with the fewest crossings: every order is tried for up to five members,
     and larger channels keep their turn order. They are then spread 16 px apart, centred on the line, within the
     free corridor.
   - **Fixed segments.** A segment ending at a fixed point does not move. The others take the slots beside it, and
     the short stub at a fixed end is kept, so two connectors between the same ports share only their stubs.
   - **Sides.** On each box side, free ends are placed among the fixed ones at slots every 16 px along the side, in
     the order with the fewest crossings.
6. **Safety net.** The view keeps the router's drawing only when it scores no worse than per-connector routing
   (3 × crossings + 5 × lines through boxes they do not join). Otherwise it keeps the per-connector drawing.
7. **Captions.** A connector's caption is placed after all routes are known, clear of boxes, other captions and
   every other connector's line.

## Measured effect

Measured on the gallery's 937 rendered images (2026-12-05):

| | Before | After |
|---|---|---|
| Connector crossings | 358 | 213 |
| Lines through boxes or captions | 51 | 6 |
| Side-by-side lines under 10 px apart | 769 | 587 |
| Long detours | 45 | 28 |

## Port names

A port's name sits outside its box, beside the port: left of a port on the left side, right of one on the right,
above a top port and below a bottom one. It never covers compartment headings or rows.
