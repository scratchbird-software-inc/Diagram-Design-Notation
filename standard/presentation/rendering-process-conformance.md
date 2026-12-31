# Rendering: process conformance

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`processConformance` in `process-conformance.ts`, with the model, the replay and the checks in `profiles/src/pconformance.ts` and the reading of the log in `profiles/src/eventlog.ts`) and the conformance cases whose names
begin `pconf-`. It applies to the profile `process.conformance@1`, whose rules are in `standard/codex/PROCESS-CONFORMANCE-RULES.md`. A process conformance picture shows **a model the author wrote** (states and the steps between them), **an event log the author wrote**
(events with a case, an activity and a finish time) and **the result of replaying each case of the log against the model**, from the initial state, one event after the other. The result of a case is `conforms`, `first invalid event` or `incomplete`.
The picture **aligns nothing, repairs nothing, infers no model, scores nothing, ranks nothing and never calls a case compliant or a violation**. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `process.conformance@1` (it has no options of its own):

- The **title of the view** is the heading. It is drawn as `Process: ` and the title, or `Process: not written` when the view has no title.
- An element with the role `object` and `x_pconformance.kind` `state` or `event` is read as that kind, **in the order written**. An element with no kind and an element with another kind are **not read**; they are written under the picture (section 8). A field that the kind does not use is not drawn and is written under the picture.
- A **state** needs a title (its name). A state whose title is the same as an earlier one ignoring capital letters and extra white space, a state with no title, and every state after the sixteenth are **not read**. `x_pconformance.initial` and `x_pconformance.final` are `yes` or not written (any other word is not read as `yes`: the state is not initial, or not final). A state is **initial** when `initial` is `yes`; the model has an initial state when exactly one state is.
- A **step** is an `assoc` connector whose `x_pconformance.kind` is `step` (or not written), that goes **from a state read to a state read** and has `x_pconformance.activity` (text). Any other connector (another kind, an end that is not a state read, no activity), a second step with the same activity from the same state (compared exactly after trimming white space), and every step after the fortieth, is **not read** and is written under the picture. Connectors are taken in the order written.
- An **event** needs `x_pconformance.case`, `x_pconformance.activity` and `x_pconformance.at`, a time `YYYY-MM-DD`, `YYYY-MM-DDTHH:MM` or `YYYY-MM-DDTHH:MM:SS` optionally followed by `Z`, read as UTC (a date that does not exist, such as 2026-02-30, or a clock past 23:59:59 is not read). An optional `x_pconformance.start` is read in the same way and must not be after `at`. An event that does not have these, or whose times cannot be read, is **not read** and is written under the picture; so is an event past the limits of the shared log module (500 events, 60 cases, 30 distinct activities). The title of an event is not used and is written under the picture.
- An element with the role `note` is a **note of the drawing** (section 9).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The replay (the only derived values)

The events read are grouped by `case`; the cases are in the order in which their first event is written. Within a case the events are ordered by finish time (`at`), then by the order written. Each case is replayed:

1. The case is in the initial state. When the model has **no or several** initial states, the case is **not replayed**: its result is `not replayed` and its detail `No states written`, `No initial state` or `More than one initial state`.
2. For each event in order, the case moves along the step **from the state it is in with the same activity** (letters compared exactly, capital letters included, after trimming white space at both ends). When there is no such step the replay **stops**: the result is `first invalid event`, with the **position** of the event in the case (counting from 1), its activity and the title of the state the case was in. The detail reads `Event k (activity) in state S: no step with this activity`.
3. When every event matched: if the state the case ended in is **final** the result is `conforms` (detail `Ended in S`); if it is not, the result is `incomplete` (detail `Ended in S, which is not a final state`).

A case with no event does not exist. **The caption** is `s states, t steps, e events in c cases: conforms a, first invalid event b, incomplete c` (`1 state`, `1 step`, `1 event`, `1 case`), followed by `, not replayed n` when a case was not replayed: the states and the steps read, the events read and the cases, and the number of cases with each result.

## 4. The blocks, from the top

From `y = 64`, one under the other:

- **The heading**: `Process: ` and the title, wrapped at `wide` (section 6), size 16 bold, 21 between lines; the first baseline is 16 below the top. Its height is 21 per line. It is `x = 32`, `wide` wide.
- **The caption strip**, 8 below the heading: a rounded box (radius 6, outline `#94a3b8`, 1 wide, fill `#f8fafc`), 28 high and `whole(caption, 13) + 16` wide, with the caption (13, semi-bold) at 8 from the left, the baseline 19 below the top.
- **The author's line**, 6 below the strip: `The model and the events are the author's. Each case is replayed from the initial state, one event after the other; nothing is aligned, repaired or scored.` (11, `#64748b`), wrapped at `wide`, 14 between lines, the first baseline 11 below its top.
- **The model**, when a state is read, after a gap of 16: the title `Model` (13 bold, a box 15 high, the baseline 13 below the top), then 6 below it the state diagram (section 5), then 8 below the diagram the legend `A dot and an arrow mark the initial state; a double border marks a final state.` (11, grey, wrapped at `wide`, 14 between lines).
- **The table of cases**, when a case exists, after a gap of 16 (section 6).
- **The lists** `Notes` and `Not drawn` (section 8).

## 5. The model

**A state** is a rounded box (radius 8, fill white, outline `#64748b`, 1.5 wide) of one size for every state: `W = max(96, 16 + the widest line)` wide, the lines being each title wrapped at 132 (size 12, rounded up by `whole`), and `H = max(40, 12 + 15 x the most lines of any state)` high. The title (12, semi-bold) is centred, the baseline of line k of n at `top + H / 2 + 4 + 15 x (k - (n - 1) / 2)`. A **final** state has a second rounded box 3 inside the first (radius 6, no fill, outline `#64748b`, 1 wide). The **initial** state has below it a **dot** (an ellipse 10 across, fill and outline `#64748b`) whose centre is 26 below the bottom of the box and in line with its centre, and a line from the dot up to 10 below the box, ending in an arrow head whose tip is at the bottom edge of the box.

**The rank of a state** is the fewest steps from the initial state, following the steps in the order written (a step from a state to itself is ignored). When there is not exactly one initial state the search starts at every state that no step enters (in the order written; at the first state when there is none). A state that is still not reached starts a new search at rank 0, in the order written. **A column** (one rank) lists its states in the order in which the search reached them: the initial state or the starting states first, then each state when the first step to it is followed. There are `R = highest rank + 1` columns, `colMax` states in the tallest column.

**The arrangement.** The columns stand left to right: column r starts at `x = 32 + r x (W + gap)`. The states of a column stand one under the other, `48` apart, `modelH = colMax x H + (colMax - 1) x 48` high for the tallest column, and every column is **centred** against the tallest: the first state of a column of k states is `(modelH - (k x H + (k - 1) x 48)) / 2` below the top of the diagram. The diagram is `R x (W + gap)` wide (the gap after the last column is kept).

**One arrow for each pair of states.** The steps between the same ordered pair of states are one arrow whose **label** is their activities in the order written, joined by `, `. The label is a rounded box (radius 4, fill white, outline `#cbd5e1`, 1 wide) 16 high and `whole(label, 11)` wide with the text (11, centred) 12 below its top. Arrows are 1.5 wide, `#64748b`, with a filled head 10 long and 8 wide. There are four kinds, by the ranks of the two states:

| Kind | When | Route | Label |
|---|---|---|---|
| **forward** | the rank grows by one | a straight line from the **middle of the right edge** of the first state to the **middle of the left edge** of the second, the head at the end | a box centred on the point at `t` of the way along the line, `t` taken in the order 0.5, 0.35, 0.65, 0.2, 0.8, the first that keeps the box between 4 inside the right edge of the first state and 4 inside the left edge of the second and 2 or more from every label placed before it; if none does, 0.5 |
| **self** | the same state | a loop above the state: from the top edge at 12 left of its middle up 14, across to 12 right of its middle and down to the top edge, the head at the end | a box centred over the middle of the state, its top 33 above the top edge |
| **same** | the same rank, two states | in the gap to the **right** of the column: from 10 below the middle of the right edge of the first state out to a track, down or up the track to 10 below the middle of the right edge of the second state, and in, the head at the end | a box with its left edge 6 right of the track, centred on the point half way between the two states, 10 below the middle |
| **lane** | a step back (the rank falls) or a step forward past the next rank (an unreached state) | out of the first state from 10 below the middle of its **left** edge (**right** edge when the rank grows) to a track in the gap beside it, up the track to a **lane** above the states, along the lane to a track in the gap beside the second state, down to 10 below the middle of the second state's **right** edge (**left** edge when the rank grows) and in, the head at the end | a box centred on the lane between the two tracks, its bottom 3 above the lane |

**The gap** between columns is `max(88, 24 + whole(label, 11) for a forward arrow, 44 + whole(label, 11) for a same arrow)`, so a label always fits.
**The tracks.** The vertical runs of the same and the lane arrows stand in the gaps. The gap that holds the start of a step is the gap right of the column of the first state when the rank grows or is the same, and the gap left of it when the rank falls; the end is in the gap left of the second state when the rank grows, and right of it otherwise. In a gap the ends are listed in the order of the arrows written, the start of an arrow before its end; the track of the j-th is at `12 + j x step` right of the column that stands to the left of the gap, `step = min(8, (gap - 24) / max(1, count - 1))`.
**The lanes.** The lane arrows are sorted by the distance in ranks, nearest first, then by the order written; the k-th (from 0) runs at `top of the states - 36 (when there is a loop) - 12 - 24 x k`. The band above the states is `31 + 24 x (lanes - 1)` high when there are lanes, plus `36` when there is a loop, so the lanes and the loops have room above the first row.

**The order of the labels.** The labels of the arrows that are not forward are placed first, in the order written, each at its fixed place; then each forward label, in the order written, moves along its arrow as the table says (the boxes already placed count). 
The diagram is drawn in this order: the states (one item each), the lines of the arrows (one item each, in the order written), the labels (one item each, in the order written, so that no line crosses a label), then the initial dot. A program may not move a state or choose another route: the ranks, the columns and the routes are the whole layout.

## 6. The table of cases

The table has a **title** `Cases replayed against the model` (13 bold, a box 15 high, the baseline 13 below the top) and, 6 below it, a **heading row** and one row for each case, in the order of the cases. Columns (minimum widths): `Case` 120, `Events` 70 (centred), `Trace` 300, `Result` 150, `Detail` 280.

- **The width of a column** is its minimum, or `12 + widest` of what it holds if that is more (the heading at size 11, every text of every row at size 12), the same in every row. `tw` is the sum of the widths and `wide = max(760, tw, whole(caption, 13) + 16, R x (W + gap))`.
- **A row**: the case (semi-bold); the number of its events read; the **trace**, the activities in order joined by ` > `; the result in words (`conforms`, `first invalid event`, `incomplete`, `not replayed`); the detail of section 3.
- **The heading row** is `max(24, 12 + 14 x (the most lines of a heading wrapped at width - 12, size 11))` high; the headings are bold (11), the first column's at 6 from the left, the `Events` heading centred, the baselines `6 + 11` below the top and 14 apart. Cells have the fill `#f1f5f9`, the outline `#cbd5e1`, radius 4, 1 wide.
- **A row** is `max(28, 12 + 15 x (the most lines of its cells))` high; each text is wrapped at the width of its column minus 12 (size 12, 15 between lines). A text in a left-aligned column stands at 6 from the left, the first baseline `6 + 12` below the top; the text of `Events` is centred, the baseline of line k of n at `height / 2 + 4 + 15 x (k - (n - 1) / 2)`. Cells have the fill `#ffffff`, the outline `#cbd5e1`, radius 4, 1 wide.
- **The result cell** has the colours of the result (fill, outline, 1.5 wide): `conforms` `#dcfce7`, `#16a34a`; `first invalid event` `#fee2e2`, `#dc2626`; `incomplete` `#fef3c7`, `#d97706`; `not replayed` `#e2e8f0`, `#94a3b8` with the outline dashed (`4 3`). **The result is always also written as text**, so no meaning rests on a colour. **Under a theme marked dark** the theme repairs white, the two palest greys and the ink; the fills no theme repairs take their deep form: `conforms` `#1a3d2b`, `first invalid event` `#5b1f1f`, `incomplete` `#4a3410`, `not replayed` `#16233a` (outlines unchanged).
- **After the last row**, 8 below it: `An activity must match a step from the state the case is in, letter for letter. The result says what the replay found, nothing more.` (11, `#64748b`, wrapped at `wide`, 14 between lines).

## 7. The items

The heading, the caption strip, the author's line, the title `Model`, each state, the line of each arrow, the label of each arrow, the initial dot, the legend, the title of the table, its heading row, each row and the line under it, then the notes and the list of what is not drawn, are separate items, in this order, so a program can find each by its bounds.

## 8. The notes and what is not drawn

- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold, then one line, wrapped at `wide - 24`, size 11, for each, 2 between lines), in this order: the note of each state read (`State title: note`), then of each step read (`Step activity from state to state: note`), then of each event read (`Event case / activity at time: note`).
- **Not drawn** (a list in the same form, the heading `Not drawn`): the lines the rules name, in the order they are found: an element with no kind (`No kind written: title (fields)`) or another kind (`title (kind written: x, fields)`); a field the kind does not use (`title: field value (not used by a kind)`); a state with no title or left out (`A state with no title (fields)`, `State left out (same title as another): title`, `State not read (more than 16 states): title`); a step that is not read (`Step not read: from to to (activity x): note`); an event that is not read (`Event not read (something is not written): case / activity at time` and `Event not read: case / activity at time: the reason of the shared log module`); the title of an event (`Event title not drawn: title (event case / activity)`).
  `wide` is as in section 6.

## 9. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 10. The worked example

Case `pconf-worked` (title `The worked example: three states, a step back, and four cases with the three results`): states `Received` (initial), `Paid` and `Shipped` (final); steps `Pay` from Received to Paid, `Ship` from Paid to Shipped, `Return` from Shipped to Paid; cases C1 (Pay, Ship), C2 (Pay, Return), C3 (Pay) and C4 (Ship).
**The replay** (section 3): C1 is in Received, `Pay` leads to Paid, `Ship` to Shipped, which is final: **conforms**, `Ended in Shipped`. C2: `Pay` leads to Paid; `Return` has no step from Paid: **first invalid event**, position **2**, `Event 2 (Return) in state Paid: no step with this activity`. C3: `Pay` leads to Paid, which is not final: **incomplete**, `Ended in Paid, which is not a final state`. C4: `Ship` has no step from Received: **first invalid event**, position **1**. The caption is `3 states, 3 steps, 6 events in 4 cases: conforms 1, first invalid event 2, incomplete 1`, `whole(caption, 13) + 16 = 669` wide.
**The model** (section 5): the ranks are 0, 1 and 2 (Pay and Ship grow the rank by one; Return falls, so it is a lane). `W = 96` (`Received` is 68 wide, plus 16, is below the minimum) and `H = 40`; the labels `Pay` (30), `Ship` (34) need a gap of 54 and 58, so `gap = 88`; the diagram is `3 x (96 + 88) = 552` wide and the table is 920 wide, so `wide = 920`. The states stand at `x = 32`, `216` and `400`; with one lane the band above them is 31 high, so they stand at `y = 223`: the title `Model` at `171` (the heading is 1 line, 21 high; the strip at `64 + 21 + 8 = 93`; the author's line at `93 + 28 + 6 = 127`, 2 lines of 14, ends at 155; `155 + 16 = 171`; `171 + 15 + 6 = 192`; `192 + 31 = 223`).
**The arrows**: `Pay` runs from `(128, 243)` to the head at `(206 + 10, 243)`, its label `x = 157`, `y = 235`; `Ship` from `(312, 243)`, its label `x = 339`; `Return` leaves Shipped at `(400, 253)`, runs left to the track at `324`, up to the lane at `y = 211` (`223 - 12`), right to the track at `332`, down to `253` and left to the head at Paid's right edge `(312, 253)`; its label `Return` (51 wide) is centred at `x = 328` on the lane, `y = 192`. The dot is at `y = 223 + 40 + 26 = 289`, in line with the middle of Received (`x = 80`); the diagram ends at `223 + 40 + 39 = 302` (the dot reaches 294), so the legend is at `302 + 8 = 310` and the title of the table at `310 + 14 + 16 = 340`.
**The table**: the heading row at `340 + 15 + 6 = 361`, 26 high (`12 + 14`), the rows at 387 (C1, 28 high), 415 (C2, 42: the detail wraps to two lines), 457 (C3, 42) and 499 (C4, 42), ending at 541; the line under the table at `541 + 8 = 549`, ending at 563.
The test `project/tests/sbn/verification/rendering-pconformance.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.

## 11. What the picture does not do

It does not align a trace with the model, repair a trace, suggest which event is wrong when two could be, score or rank a case, count how often a step is used, show times or durations, compare two models, call a result compliant or a violation, or draw concurrency: a model is a deterministic set of states and steps, and a trace either follows it or does not. A state that no step reaches is drawn at its own rank and is not reported.
