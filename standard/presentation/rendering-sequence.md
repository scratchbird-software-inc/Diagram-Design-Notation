# Rendering: sequence diagrams

**Status: the first diagram-family chapter of the rendering specification, written for the owner's review.** It is generated
from, and checked against, the reference code (`sequence` in `graph-profiles.ts`) and the conformance cases whose names begin
`seq-` (`standard/conformance`). A sequence diagram has no search and no layout algorithm: every coordinate is a fixed formula of
the order of the participants and of the messages. It applies to the views of the profiles `uml.sequence@1`, `uml.sequence@2`
and `sysml.sequence@1`.

## 1. The frame and the final shift

The layout is computed in a **frame** (x, y, width, height), the content area of the view, which is (0, 0, 960, 680) unless the
view gives one. All the numbers below are in the frame's coordinates, so a coordinate is `frame.x + …` or `frame.y + …`.

Afterwards the view (every profile, not only this one) moves the whole drawing so that its left edge is at least 20 from the left
edge of the view and its top is at least 64 below its top (32 when only the banner is shown, 16 when neither the title nor the
banner is shown). It moves it only right and down, by `dx = max(0, 20 − left)` and `dy = max(0, 64 − top)`. In a sequence diagram
the top is the top of the participant boxes, 60, so the drawing moves down by 4; a combined fragment reaches 18 from the left, so a
diagram with one moves right by 2. The scenes of the conformance set are the result after this shift.

## 2. Participants and messages

- A **participant** is each element of the view that is not a relation, in the order of the view. A **message** is each relation,
  in the order of the view; its index n (from 0) decides its height.
- The participants of role `msc.hmscref` are not lifelines (section 8). The others are numbered k = 0, 1, 2, … in order.
- **Participant k** has the box `(45 + 245 k, 60, 180, 60)` and its centre line at `x = 45 + 245 k + 90`.
- **Message n** is at the height `y = 170 + 65 n`.
- **The end of the diagram** is `yEnd = 210 + 65 × max(1, number of messages)`.

## 3. A lifeline

A participant is drawn by its role's glyph in its box, with its title (the shape chapters), then:

1. **Created.** When a message of sort `create` ends at the participant, its box moves up so that its middle is at that message's
   height: the box's top is `y − 30`.
2. **Deleted.** When a message of sort `delete` ends at the participant, its line ends at that message's height; otherwise at
   `yEnd`.
3. **Time constraints** (`x_timeconstraint`): each is a line of text at size 10, colour `#475569`, starting at
   `(box.x + 4, box.bottom + 15 + 14 × index)`.
4. **The line**: a dashed line (`6 5`, colour `#64748b`, width 1) from the middle of the bottom of the box to the end.
5. **The deletion mark**: a cross of two lines (colour `#334155`, width 2) through the end of the line, from (x − 9, end − 9) to
   (x + 9, end + 9) and from (x + 9, end − 9) to (x − 9, end + 9).
6. **Activations** (section 4) and **invariants** (section 6).

The bounds of the participant's item are its box with the height `end − top + 10`.

## 4. Activations

An activation is a box 12 wide, centred on the line, filled `#e2e8f0`, outlined `#475569`.

- **Declared** (`x_activation`, a list of `from` and `to` messages): activation i is the box
  `(x − 6 + 3 i, min(y_from, y_to), 12, max(15, |y_to − y_from|))`.
- **Automatic**, when none is declared: for each **call** to the participant (a message that ends at it and whose sort is not
  `reply`, `delete`, `create` or `lost`), the box starts at the call's height. Its **reply** is the first later message that goes
  from this participant back to the caller and has the sort `reply` or `x_return` true. The box ends at the reply's height; with
  no reply it ends at the greater of the call's height plus 32 and the height of the last message the participant sends. The box is
  `(x − 6, start, 12, max(24, end − start))`.

## 5. Messages

A message's **sort** is `x_message.sort`, else `reply` when `x_return` is true, else `synch`. Its end points are the centre lines
of its two participants, x1 (from) and x2 (to), then:

- `create`: x2 is the left edge of the target's box;
- `lost`: x2 = x1 + 110 when the target is to the right (or level), x1 − 110 when it is to the left;
- `found`: x1 = x2 + 110 when the source is to the right of the target, x2 − 110 otherwise.

**The line**: from (x1, y) to (x2, y), colour `#475569`, width 1.5, dashed `6 4` for a reply. The head is at x2: **filled** for
`synch`, otherwise **open**. A message from a participant to itself (not lost or found) is instead the path
`M x1,y H x1+70 V y+25 H x1`, dashed for a reply, with the head at (x1, y + 25) pointing left. A **lost** message has a filled
circle of diameter 10 at x2; a **found** message at x1 (colour `#334155`).

**The caption** is the connector label of `rendering-labels.md` with the text `n+1: ` (the message's number, from 1) in front,
unless the message has its own sequence number (`x_message.seq`, which the text then carries). It is centred at
`((x1 + x2) / 2, y − 8)` (35 further right for a self message), at size 12, colour `#334155`. It is not placed by the label
algorithm.

**The bounds** of a message are its points (x1, y) and (x2 + 70 for a self message, y + 25) grown by 12.

A message whose end is not a lifeline (a reference box) is not drawn; the diagnostic `sequence-participant-required` is raised.

## 6. State invariants

For each `x_invariant` of a participant (`after` a message, a `label`, and an optional `role`): the hexagon is at the height
`yy = (the height of the message it follows, else the bottom of the participant's box) + 20`, with the corners
(x − 70, yy), (x + 70, yy), (x + 80, yy + 12), (x + 70, yy + 24), (x − 70, yy + 24), (x − 80, yy + 12), filled white. The label is
centred at (x, yy + 16) at size 11, colour `#334155`; the role, when there is one, is at (x − 70, yy − 3) at size 9, colour
`#64748b`.

## 7. Combined fragments

A message that carries `x_fragment` (an `operator` and `operands`) draws a frame for it, after the message. At nesting level L
(0 for the first, and one more for each fragment inside an operand):

- the heights of an operand are those of the messages it names; a fragment with none draws nothing;
- the frame is `(18 + 8 L, min(y) − 27, max(260, 245 × participants − 8 − 16 L), max(y) − min(y) + 65)` over the heights of all its
  operands' messages;
- the **operator tab** is the five-sided shape (x, y), (x + 70, y), (x + 70, y + 14), (x + 60, y + 24), (x, y + 24) filled
  `#f8fafc`, outlined `#64748b`, holding the operator at (x + 6, y + 16) at size 11;
- each operand after the first has a **separator**, a dashed line (`5 4`, colour `#64748b`) across the frame at
  `yy = min(y of its messages) − 24`;
- a **guard** is written `[guard]` at (x + 80, yy + 16) at size 11, with `yy` as for the separator;
- a fragment inside an operand is drawn the same way at level L + 1.

Beyond twelve levels the fragment is not drawn and the warning `sequence-fragment-depth` is raised.

## 8. References to other diagrams

A participant of role `msc.hmscref` is a box `(45 + 380 j, yEnd + 30, 350, 95)`, j counting these elements, filled white and outlined
`#475569`, with a tab at its top left, `ref` at size 11, its title at size 14 and its declared parameters in brackets at size 12.

## 9. Worked examples, recomputed by a test

All come from the conformance cases (`standard/conformance/scenes/1NN-seq-*.scene.json`), tested by `rendering-sequence.test.mjs`.
Numbers are in the frame's coordinates, before the shift of section 1.

1. **Two lifelines, one message** (`seq-two`): the boxes are (45, 60) and (290, 60) and are 180 × 60; the message is at y = 170 and
   the end is `yEnd = 210 + 65 = 275`, so each participant's item is 225 high (275 − 60 + 10). The message runs from x = 135 to
   x = 380, its bounds are `(123, 158, 269, 49)`.
2. **A call and its reply** (`seq-call-reply`): two messages, at 170 and 235; `yEnd = 340`; the items are 290 high. The activation of
   the second participant runs from 170 (the call) to 235 (the reply).
3. **Created and deleted** (`seq-create-delete`): the second participant's box top is `170 − 30 = 140`, its line ends at 300 (the
   `delete` message), so its item is `300 − 140 + 10 = 170` high; the `create` message ends at its left edge, x = 290, so its bounds
   are 179 wide (155 + 24).
4. **A message to itself** (`seq-self`): the bounds are 94 wide (70 + 24) and start 12 left of the line.
5. **Lost and found** (`seq-lost-found`): the lost message goes 110 to the right of its source, its bounds are 134 wide; the found
   message starts 110 to the left of its target, at x = 270.
6. **A fragment** (`seq-fragment-alt`): its three messages are at 170, 235, 300; the frame is `(18, 143, 727, 195)` (727 = 3 × 245 − 8
   and 195 = 130 + 65).
7. **A nested fragment** (`seq-fragment-nested`): the outer frame is `(18, 143, 482, 130)`, the inner `(26, 208, 466, 65)`.
8. **The shift**: the drawings with a fragment are 2 further right than the others, because the frame is 18 from the left (section 1).

## Open points for the owner

1. **The captions are not placed by the label algorithm** (`rendering-labels.md`): they sit at a fixed place above the line, so a
   long caption can run into the lifeline of the next participant or into another caption.
2. **Participants and messages are spaced by constants** (245 and 65), whatever the size of the participant's box or the length of
   a caption.
3. **Not specified yet:** the timing diagrams (the other half of the `sequence` family, `uml.timing@1`, `uml.timing@2`) and the
   interaction overview.
4. **The participant glyph** depends on the role of the element (the role chapters); a role with no glyph is a card.
