# Rendering: connector labels

**Status: part 6c of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference code (`decorateEdge`, `placeGraphLabel`, `graphLabelBounds` and `edgeLabel` in `graph-common.ts`, and
`relation-presentation.ts`). It says what text a connector carries, how wide the reference counts that text, how long
labels are broken into lines, and where the label is put. The route the label belongs to is built by
`rendering-planner.md` and `rendering-route-geometry.md`.

## 1. What a connector says

A connector has up to three labels: its **caption** (about the whole connector) and an optional **end label** at each end.

**The caption** is empty when the connector's label is not visible. It is visible when the connector is allowed a label,
and then `label.visible` (if the view, the appearance or the element sets it) decides; otherwise it is visible unless the
connector is a wire that carries no label of its own or the profile is `fishbone.basic@1`. When visible, the caption is, by the
**label mode** (`label.mode`, `numbers` or `text`, else the view's `legend.mode`):

| Mode | Caption |
| --- | --- |
| `text` | `route.callout` when set, otherwise the connector's text (below) |
| `numbers` | the connector's legend number (assigned in order of the view, or by `legend.keys`) |
| `tokens` | the connector's role (only the native `ddn@1`, `mindmap.basic@1` and `concept.map@1` views) |

**The connector's text** starts from its `title`, or its `name`, and is then changed by its role, in this order:

1. `state.transition`: `event [guard] / effect`, each part only when present; the title when all are empty. A guard written
   as text is shown as it is. A guard written as a condition is `field op value`, with `eq ne gt gte lt lte in` as
   `= ≠ > ≥ < ≤ in` (another operator is written as it is). A group `all` or `any` joins its conditions with ` and ` or
   ` or `; a record of fields is `field = value` (or `field op value` when the value has an operator), joined with ` and `.
2. `navigation`: the title, the trigger, the action and the URL, joined by ` · `.
3. `uml.message`: a `create` or `delete` message gets `«create»` or `«delete»` in front; then `seq: ` in front, ` {time}` and
   ` {duration}` after.
4. A stereotype role gets `«name»` in front of the title, and the title only follows when it is not that name again
   (compared ignoring `«»`, spaces, `_`, `-` and case). The names are `uml.include` include, `uml.extend` extend, `uml.import`
   import, `uml.access` access, `uml.merge` merge, `uml.deploy` deploy, `uml.manifest` manifest, `uml.application` apply,
   `sysml.derive` deriveReqt, `sysml.satisfy` satisfy, `sysml.verify` verify, `sysml.refine` refine, `sysml.trace` trace,
   `sysml.copy` copy, `sysml.master` master, `sysml.allocate` allocate, `req.satisfies` satisfies, `req.verifies` verifies. A
   `uaf.` role uses the rest of the role as the stereotype.
5. Then, in order, added to the end: ` {rate=…}`, ` {probability=…}`, ` {continuous=…}` (from `x_flow`); ` [condition]`
   (`x_usecase`); the signals of an SDL connector as ` [a, b]` unless the text already is that; ` NODELAY`; ` {mode}`
   (`x_compatibility`); ` [key]` (`x_continuation`); ` [result]` (`x_evidence`); and the weight of a Petri arc when it is not 1.

**An end label** is, for each end, the words of `x_endlabels.source` or `x_endlabels.target`: the role, the multiplicity and
the qualifier as `[qualifier]`, joined by spaces; none when all are empty.

## 2. How wide a label is counted

The layout does not measure label text with the font. It counts a **fixed estimate**, so that every program gets the same
boxes. For a string at size s, the width is the sum over its characters of a factor times s, plus 8:

| Character | Factor |
| --- | --- |
| a character above U+024F (outside Latin) | 1.0 |
| `M`, `W`, `@`, `#`, `%` | 0.9 |
| space, `i`, `l`, `.`, `,`, `'`, `:`, `;` | 0.4 |
| any other | 0.65 |

The box of a label drawn with its baseline start at (x, y) is: left x − 4 (for the anchor `middle` the left is x − width/2 − 4,
for `end` x − width − 4), top y − s − 3, width the above, height s + 8. A label of several lines is as wide as its widest line
and as high as one line plus 1.25 s for each further line.

## 3. Breaking a label into lines

The caption has the size 12 times the connector's text scale (the `style.font_size` of the connector divided by 16); an end
label has the size 11 times it. Words are separated by white space and a word is never broken. A line is as long as is allowed:
the allowed width is **180** when the horizontal distance between the first and the last point of the route is under 48, and
otherwise that distance minus 16, held to 48 to 180. Words are added to the line while its estimated width (section 2) stays
within the allowed width; a word that does not fit starts a new line (and may be wider than the limit by itself). An end
label's route is one point, so its limit is 180.

## 4. Where a label goes

The label is placed against its connector's drawn route by `placeGraphLabel`. It never moves the route.

**What it must keep clear of** (the occupied places): the **obstacles**, which are (in the native graph views) the view's title
band (the top 45 of the frame), every element's box, and, with a connector plan, the segments of every other connector (each grown by 3); and the
labels already placed in this view, in the order the connectors are drawn (a caption, then its end labels). A candidate box
collides with a place when the two boxes, each grown by 4, overlap.

**Anchors.** The places on the route a label may belong to, each with a cost:

1. the points at 0.5, 0.4, 0.6, 0.25 and 0.75 of the route's whole length, cost 20 × |f − 0.5|;
2. the middle, the quarter and the three-quarter point of each of the 16 longest segments (the longest first, ties by order
   along the route), cost 3 + 3 × rank + 0.1 × |f − 0.5| × the segment's length.

A route with several segments that starts at an element with more than one connector leaving it (or ends at one with more
than one arriving) has a **trunk**: an anchor on the first segment of such a start, or the last of such an end, costs 60 more,
so a label does not read as belonging to every connector that shares it. An anchor within 3 of another connector's line
costs 40 more.

**Candidates.** For every anchor, in order: the box is moved away from the anchor, first across the line (above or below for
a horizontal segment, left or right for a vertical one), then along the other axis (cost 4 more), by a gap of 8, 24, 40, 64, 88,
120 and 160, on the lower side then the higher side. The box is centred on the anchor across the direction it moved. The cost is
the gap, plus the anchor's cost, plus 4 for the other axis. Candidates are tried in order of cost, ties in the order made.

**The choice.** The first candidate that is below the title band, collides with no occupied place, and (when the connector is
routed to its end points) does not touch the connector's own route grown by 5, is chosen.

**On the line.** When no candidate was chosen, or the chosen one costs 40 or more (it is far from its connector), the label
may be centred on a stretch of its own route instead: for each segment, longest first, if the segment is at least the label's
width plus 24 (horizontal) or its height plus 24 (vertical), the label box is centred on the middle of the segment; the first
one that collides with no occupied place is used. The box is drawn in the page colour, so the line is interrupted behind
the text.

**If still nothing fits** the label is put below everything: its box is centred on the first point of the route, 16 below the
lowest occupied place (and, when routed to its ends, below the route).

**The leader.** When the nearest point of the final box is more than 18 from the anchor it belongs to, a dotted line
(`#94a3b8`, 0.7 wide, dashes 2 2) joins them.

## 5. How it is drawn

The label's box is filled with the page colour (the view's `background.color`, else `#fff`) and has no outline. Each line is
text at x = left + 4, baseline y = top + s + 3 + 1.25 s × the line's index, colour `#334155`. In `numbers` mode the label is
instead a circle of diameter 22 at the centre of its box, filled with the page colour and outlined `#64748b` 0.8 wide, with the
number centred in it at size 11 and the baseline 4 below the centre. The placed box is reserved, so later labels avoid it, and
it is added to the bounds of the connector's item.

## 6. Worked examples, recomputed by a test

All values come from `project/tests/ddn/verification/rendering-labels.test.mjs`, which runs the reference code. A route is
written by its points; the view's title band is far away unless stated.

1. **Width.** At size 12, `Order` is 5 × 0.65 × 12 + 8 = 47 wide: left −4, top −15, height 20. `日本` is 2 × 12 + 8 = 32. For
   the anchor `middle`, `M. W` (0.9 + 0.4 + 0.4 + 0.9 = 2.6 × 12 + 8 = 39.2) starts at −23.6.
2. **Free.** A horizontal route (0,100) to (200,100): the label goes at the middle, above, 8 away: box (76.5, 72), 47 × 20.
3. **Above blocked.** An element above the route: the label goes below it, box (76.5, 108).
4. **A vertical route.** (100,0) to (100,200): the label goes to the left, 8 away, box (45, 90).
5. **A trunk.** A route (0,0), (0,100), (200,100) whose start is a trunk: the label goes on the second segment, box (26.5, 72).
6. **A reserved label.** Another label already holds the box above the middle: the label goes below, box (76.5, 108).
7. **On the line.** Elements above and below the route leave only the route's own height free: the label sits on the line,
   box (76.5, 90), with no leader.
8. **Too short for the line.** The same, with a route only 40 long: the label cannot sit on the line, goes outside and gets a
   leader.
9. **The text.** `state.transition` with event `play`, guard `ready` and effect `go` reads `play [ready] / go`; `uml.include`
   titled `Includes evidence` reads `«include» Includes evidence`; a `uml.message` titled `ping` with seq 2 and time `1s`
   reads `2: ping {1s}`; a Petri arc titled `Arc` of weight 2 reads `Arc 2`.

The breaking of a label into lines (section 3) and the drawing (section 5) are written from the code and are not yet covered by
a test.

## Open points for the owner

1. **The width is an estimate**, not the Inter measurement, so a label's box can be a little wider or narrower than its text.
   Using the measured width would make labels fit exactly but would make the layout depend on the font measurement.
2. **Labels do not break inside a word**, and a word wider than the limit makes a line wider than 180. It could be shortened with
   an ellipsis like the card text.
3. **A leader is the last resort** after the on-line placement. A label with no clear stretch of its own line (for example in a
   crowded corridor) still sits away with a leader.
4. **Test coverage** for sections 3 and 5 (line breaking and drawing) still has to be added.
