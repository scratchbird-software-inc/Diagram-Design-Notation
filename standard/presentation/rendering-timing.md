# Rendering: timing diagrams

**Status: diagram-family chapter 2 of the rendering specification, written for the owner's review.** It is generated from, and
checked against, the reference code (`timing` in `graph-profiles.ts`) and the conformance cases whose names begin `timing-`
(`standard/conformance`). Like the sequence diagram it is a set of fixed formulas: one **band** for each element, stacked, each a
plot of the element's states against a shared time axis. It applies to `uml.timing@1` and `uml.timing@2`.

## 1. The frame

The layout is computed in the **frame** (x, y, width, height) of the view, (0, 0, 960, 680) unless the view gives one; numbers
below are `frame.x + …`, `frame.y + …`. The view's final shift (`rendering-sequence.md`, section 1) then applies; because the first
band is 65 below the frame's top, the drawing does not move.

## 2. The data and the time axis

An element of the view that is not a relation is a **signal**, in the order of the view. Its **states** are its `x_states`: each
is `{at, state}` (or `{time, value}`), or a pair `[at, state]`, with an optional `duration` and `slew` text. A time is a finite
number.

The **time axis** runs from `min` to `max`: `min` is 0 or, when any time is smaller, that time; `max` is 1 or, when any time is
larger, that time. The times that count are every state's `at`, every number written in a state's `duration` text, and every number
written in a signal's `x_timeconstraint` text (a number is a run of digits with an optional minus sign and decimals). The
**plot** begins at `plotX = frame.x + 170` and is `plotW = max(600, frame.width − 210)` wide; a time t is at
`sx(t) = plotX + (t − min) / (max − min) × plotW`.

## 3. A band

Band number r (from 0) is the box `b = (frame.x + 25, frame.y + 65 + 165 r, plotW + 150, 145)`; it is the bounds of the signal's
item. It draws, in this order:

1. **The title**, the element's title, at (b.x, b.y + 16), size 14.
2. **The axis**, a line from (plotX, b.y + 118) to (plotX + plotW, b.y + 118), colour `#94a3b8`.
3. **The state names** on the left, one for each distinct state in the order they first appear: at `(plotX − 10, sy(state) + 4)`,
   anchor `end`, size 11, where `sy(state) = b.y + 32 + i × 70 / max(1, n − 1)`, i the index of the state in that list and n its
   length (so one state is at `b.y + 32` and the others are spread over 70).
4. **For each state change i**, in order:
   - its `duration` text, when it has one, at `(sx(at) + 10, sy − 23)`, size 11, colour `#475569`;
   - its `slew` text, when it has one, at `(sx(at) + 10, sy + 20)`, size 10, colour `#475569`;
   - the state's name, centred in the stretch it lasts, at `((sx(at) + sx(until)) / 2, sy − 8)`, anchor `middle`, size 11, when
     `until > at` (`until` is the next change's time, or `max` for the last);
   - a **tick** from (sx(at), b.y + 115) to (sx(at), b.y + 122), colour `#64748b`;
   - the **time** `at`, as a plain number, at `(sx(at), b.y + 138)`, anchor `middle`, size 10, colour `#475569`.
5. **The waveform**, one path in the role's stroke colour, width 2, no fill: it starts at `M sx(at₀), sy(state₀)` and for each later
   change goes `H sx(at) V sy(state)`; it ends with `H plotX + plotW`.
6. **The time constraint**, when the signal has one (`x_timeconstraint`: a text, a list of texts joined by `; `, or a record with a
   `text` or `label`): at `(plotX, b.y + 155)`, size 10, colour `#475569`.
7. **Duration spans**, for each entry `{from, to, label}` of `x_duration`: a line at `b.y + 12` from sx(from) to sx(to), a short
   vertical line (4 up and 4 down) at each end, and the label (default `{from..to}`) centred between, at `b.y + 5`, size 11. The
   reference code reads `x_duration`, but it is not a registered property, so no valid DDN can carry it (see the open points).

## 4. Constraints under the plot

A time constraint is only text: it does not change the axis position of any state, and the numbers in it count for the axis
(section 2). A state's `duration` text is drawn above the state's line; its numbers count for the axis too.

## 5. Messages between signals

A relation with a finite `x_message.at` is a vertical line at `x = sx(at)` from the centre line of its source signal to that of its
target, `y = frame.y + 115 + 165 r` for the signal in band r. The line is `M x,y1 L x,y2` (colour and width as a connector), with a
head at the target (`rendering-roles.md`), and its caption (the connector's text, when visible) at `(x + 8, (y1 + y2) / 2)`, size
11. Its bounds are the two points grown by 15, with a width or height of at least 1 before growing (so a vertical line is 31 wide).
The time of a message does not change the axis. A relation without a finite `at`, or with an end that is not a signal, is not drawn.

## 6. A signal that cannot be drawn

When a signal has no states, or a state has no name or a time that is not finite, or the times are not strictly increasing, nothing
of its plot is drawn: only its title at `(b.x, b.y + 20)` and the text `Incomplete timing states` at `(plotX, b.y + 60)`, size 13,
colour `#9f1239`, and the error `timing-states-invalid` is raised. Its band keeps its place.

## 7. Worked examples, recomputed by a test

All come from the conformance cases `timing-*`, tested by `rendering-timing.test.mjs`. The view is the default 960 wide, so
`plotX = 170`, `plotW = 750`, the axis is at `y = 183`.

1. **Two signals** (`timing-two`): the bands are `(25, 65, 900, 145)` and `(25, 230, 900, 145)`. The controller has the states red at
   0, green at 25 and amber at 55: `max = 55`, `sx(25) = 170 + 25/55 × 750 = 510.909`, the three state names are at y = 101, 136 and
   171, and the waveform is `M170,97 H510.909 V132 H920 V167 H920`.
2. **One state** (`timing-one-state`): one name at y = 101 (`b.y + 32`), the waveform is a straight line.
3. **A time before zero** (`timing-negative`): the states are at −10, 0 and 10, so `min = −10`, `max = 10`; the time 0 is at
   `170 + 10/20 × 750 = 545`.
4. **A duration and a slew** (`timing-duration-slew`): the duration `{3..5}` is at `(sx(20) + 10, sy − 23)`, and its numbers 3 and 5
   are inside the axis; the slew `2ns` is at `(sx(60) + 10, sy + 20)`.
5. **A time constraint** (`timing-constraint`): `{0..40}` is at `(170, 220)` (`b.y + 155`).
6. **A message** (`timing-message`): at time 15 between two signals, with `max = 30`, it is the vertical line at
   `x = 170 + 15/30 × 750 = 545` from y = 115 to y = 280; its bounds are `(530, 100, 31, 195)`.
7. **Invalid states** (`timing-invalid`): times 10 then 5 are not increasing, so only the title and the text
   `Incomplete timing states` are drawn.

## Open points for the owner

1. **`x_duration` is read by the code but is not a registered property**, so it cannot be written in valid DDN. Either it should be
   registered (with the `from`, `to` and `label` fields of section 3) or removed from the code.
2. **The band height is fixed** (145 plus 20 between bands) whatever the number of states, and the state names are spread over 70
   pixels, so many distinct states are crowded.
3. **The state name inside a stretch** is not checked against the stretch's width: a short stretch with a long name overlaps its
   neighbours.
4. **Not specified yet:** the interaction overview diagrams.
