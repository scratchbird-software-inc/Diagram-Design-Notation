# Rendering: process discovery from events

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`processDiscovery` in `process-discovery.ts`, with the counts, the layout rule and the checks in `profiles/src/pdiscovery.ts` and the reading of the log in `profiles/src/eventlog.ts`) and the conformance cases whose names
begin `pdiscovery-`. It applies to the profile `process.discovery@1`, whose rules are in `standard/codex/PROCESS-DISCOVERY-RULES.md`. The picture shows **what an event log contains**: a **directly-follows graph** (a box for each activity, an arrow with a count for each pair
of activities that stood directly one after the other in a case), three **tables** (the activities with the cases that began and ended at each, the observed variants, the cases) and two lists. It builds **no process model, no BPMN and no cause**, judges nothing, and says so:
**"Observed in this log; not a model of the process"**. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `process.discovery@1` (it has no options of its own), taken **in the order written**:

- An element with the role `object` and `x_pdiscovery.kind` `event` is an **event**: `case` and `activity` (text or number, white space trimmed, compared exactly), `at` (its finish time) and optionally `start` and `note`. Its title is **not read**.
  A **time** is `YYYY-MM-DD`, `YYYY-MM-DDTHH:MM` or `YYYY-MM-DDTHH:MM:SS`, optionally followed by `Z`, read as UTC; the date must exist (29 February only in a leap year) and the clock must not pass 23:59:59; a zone offset is not a time.
- An event is **not read** (and is written under the picture, section 9) when it has no case, no activity or no `at`; when its `at` or its `start` is not a time; when its `start` is after its `at`; or when it is past a limit. The **limits** are applied in the order written, to the events that have a case, an activity and an `at`: the 501st and the later ones are not read; then an event whose time or start is not read is dropped; then an event whose case would be the 61st, or whose activity would be the 31st, is dropped. **At most 500 events, 60 cases and 30 activities are read.**
- An object with no kind or another kind, a container and a relation are **not read**; they are written under the picture.
- An element with the role `note` is a **note of the drawing** (section 10).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. What is counted

- **Cases.** The events with one case form a case, in the order of their first event written. Within a case the events are ordered by `at`, then by the order written. The **trace** is the list of its activities in that order.
- **Activities.** One for each distinct activity, in the order of its first appearance among the events read. For each: **Events** (events with it), **Starts** (cases whose trace begins with it) and **Ends** (cases whose trace ends with it).
- **Shares.** `n` of `d` cases is written `n (p%)` where `p = floor((200 n + d) / (2 d))`: a half rounded up (3 of 8 is 38%). With no case the share is 0%.
- **Arrows.** For every ordered pair (a, b) of activities that stood directly one after the other in a case (b is the activity after a), the number of times over all cases. A pair is one arrow, kept in the order it was first seen. A pair with a = b is a **self arrow**.
- **Variants.** A distinct trace. Listed by the number of cases, most first, then by the order of the first case written; named V1, V2, and so on. Share as above.
- **The caption** is `c cases, e events, a activities, v variants` (`1 case`, `1 event`, `1 activity`, `1 variant`), counting what was read.

## 4. The rows of the graph

The activities are walked **depth first**: the walk starts at each activity that begins a case, in the order of the activities, then at every activity not yet reached, in that order. From an activity the arrows are taken in the order of the activity they lead to (the order of the arrows when two lead to the same one). An arrow that leads to an activity **still being walked** (above it on the current path, or itself) is a **back arrow**; every other arrow is **forward**.
The **row** of an activity is 0 when no forward arrow leads to it, otherwise 1 more than the largest row among the activities a forward arrow leads from. The rows run **from top to bottom**; within a row the activities stand in the order of the activities. This is a fixed rule of this profile and is **not** the general `layered` layout of the graph engine; nothing is minimised, so the same log always gives the same picture.
A back arrow goes to the same activity or to a row above (never down), and a forward arrow goes to a lower row. A forward arrow to the next row is **straight**; a forward arrow that skips a row is a **skip**; a back arrow that is not a self arrow is a **back**.

## 5. The top of the picture and the boxes

- **The caption strip** is a rounded box (radius 6, outline `#94a3b8`, 1 wide, fill `#f8fafc`) at `(32, 64)`, `whole(caption, 13) + 16` wide and 28 high; the caption (13, semi-bold) at `x + 8`, baseline `y + 19`.
- **The sentence** (12, semi-bold) at `x = 32`, baseline 112 (its box starts at `y = 100`, is `whole(sentence, 12)` wide and 15 high).
- **The heading** `Directly-follows graph` (13, bold) at `x = 32`, baseline `yG + 13`, `yG = 131`; under it, from `yR = yG + 21 = 152`, **the reading line** `An arrow joins an activity to the one that came directly after it in a case; its number is how many times, a thicker line is more times, and a dashed line goes back to the activity itself or to one above it.` wrapped at 696 (size 11), baselines `yR + 11 + 14 k`. `gTop = yR + 14 x (its lines) + 12`.
- **A box** has the activity name wrapped at `nodeW - 24` (13, bold, first baseline 19 below the top, 17 between lines) and, under it, up to three small lines (11, 14 apart): `Events n`, then `Starts n` when n is not 0, then `Ends n` when n is not 0. **One size for every box**: `nodeW = max(130, need)`, `need` being, over all activities, `24 + widest(name, 13)` and `24 + whole(each small line, 11)`; `nodeH = 12 + 17 x (the most name lines) + 2 + 14 x (the most small lines)`. The box is rounded (radius 8, outline `#94a3b8`, 1.5 wide, fill `#e2e8f0`), text at `x + 12`, the first small baseline `6 + 17 x (name lines) + 2 + 11` below the top.
- **Space.** With B back arrows that are not self arrows: `padY = 48` (above the first row and below the last; 0 when B is 0) and `laneL = 40 + 14 B` (0 when B is 0). With S skips: the right side reserves `60 + 14 S`; with any self arrow it reserves 56 (the larger of the two when both). Boxes in a row are 72 apart. `rowsW` is the width of the widest row, `n x nodeW + (n - 1) x 72`. `areaLeft = 32 + laneL`; each row is centred in `rowsW`; `areaRight = areaLeft + rowsW`. Row r has its top at `gTop + padY + r x (nodeH + 64)`. The graph ends at `graphBottom = gTop + 2 padY + R x nodeH + (R - 1) x 64` (R rows).
- **Ports.** An arrow leaves its activity at the **bottom** and enters at the **top**. The ports of the arrows leaving an activity are spread evenly along its bottom edge, in the order of the row of the activity they lead to, then of that activity, then of the arrow (the j-th of m at `x + nodeW (j + 1) / (m + 1)`); the arrows entering an activity likewise along its top edge, in the order of the row, the activity and the arrow they come from. A self arrow has no port.

## 6. The arrows

Every arrow is drawn in `#64748b` (`#93a8c1` under a dark theme), **`1 + 3 x count / largest count` wide, rounded to two decimals**, with a filled head (10 long, 8 wide) whose tip is on the port at the top of the activity it enters; the line stops 10 short of the tip. A **back arrow and a self arrow are dashed** (`6 3`). The **count** is written in a small label: a rounded box (radius 4, outline `#cbd5e1`, fill `#ffffff`) `whole(count, 12)` wide and 18 high, centred on the label point, with the count (12, bold, centred, baseline 4 below the centre).

- **Straight.** A line from the leaving port to the entering port; the head points along the line. The label point is the point `t` of the way along it, with `t = (1 + j mod 3) / 4`, j counting the straight arrows that leave activities of the same row, in the order of the arrows.
- **Skip and back.** An orthogonal path: down from the leaving port to `c1 = bottom of the activity + 10 + 4 (k mod 8)`, across to the lane, along the lane to `c2 = top of the target - 10 - 4 (k mod 8)`, across to the entering port and down to 10 above the top of the target (`M sx,sy V c1 H laneX V c2 H tx V ty-10`); the head points down. k numbers the arrows of the same kind from 0 in order of their **span** (the number of rows between the two activities), the shortest first, equal spans in the order of the arrows. A skip runs on the right, `laneX = areaRight + 48 + 14 k`; a back runs on the left, `laneX = areaLeft - 20 - 14 k`. The label stands on the lane at `y = c1 + (c2 - c1) (k + 1) / (n + 1)`, n being the number of arrows of that kind.
- **Self.** A loop on the right of the box: `M xr,yA C xr+34,yA xr+34,yB xr+10,yB`, with `xr` the right edge of the box, `yA = top + 0.3 nodeH` and `yB = top + 0.7 nodeH`; the head at `(xr, yB)` points left. The label is `whole(count, 12)` wide, its left edge at `xr + 30`, centred at `(yA + yB) / 2`.
Arrows are drawn after the boxes. An arrow may cross another or pass over a label; nothing is routed around anything. Two labels of lanes that are 14 apart may touch.

## 7. The tables

Each table stands 24 below what is above it (the first below `graphBottom`), with its heading (13, bold, baseline 13 below its top, 15 high), then 6 below it the table.
**Columns.** The cells are rounded boxes (radius 4, 1 wide, outline `#cbd5e1`; heading fill `#f1f5f9`, other fill `#ffffff`). The width of a column is `max(minimum, 12 + max(widest(heading, 11), the cells))`, where a cell is `whole(text, 12)` in a **number column** and `widest(text, 12)` in a **text column**; the Sequence column of Variants is then widened to fill what is left of `wide` (section 8), never narrower than that.

| Table | Columns (minimum width; N number, T text; alignment) |
|---|---|
| Activities | Activity (120, T, left), Events (72, N, centre), Starts (72, N, centre), Ends (72, N, centre); a last row `All activities` with the total of the events and `c (100%)` in both of the others, c being the cases |
| Variants | Variant (72, N, centre), Sequence (240, T, left; the trace joined with ` > `), Cases (72, N, centre), Share (72, N, centre) |
| Cases | Case (120, T, left), Variant (72, N, centre), Events (72, N, centre), First event (72, N, centre), Last event (72, N, centre); the first and the last finish time as written |

In Activities the Starts and Ends cells read `n (p%)`. The heading row is `max(24, 12 + 14 x (the most lines of a heading wrapped at width - 12, size 11))` high (headings 11, bold, centred or at 6 from the left); a row is `max(28, 12 + 15 x (the most lines of a cell wrapped at width - 12, size 12))` high, the text (12; the first column semi-bold, bold in the last row of Activities) with its first baseline `6 + 12` below the top, 15 between lines. The last row of Activities has the fill `#e2e8f0` and the outline `#94a3b8`, 1.5 wide. When there is no event, no table and no graph is drawn.

## 8. The items and the width

The caption, the sentence, the heading, the reading line, each box, each arrow (line, head and label), then for each table its heading, its heading row and each row, then the lists, are separate items in this order. `wide = max(720, whole(caption, 13) + 16, the width of the graph (laneL + rowsW + the reserve on the right), the widths of the tables)`.

## 9. The lists

After a gap of 16 each, the lists **Notes** and **Not drawn** (the heading 15 bold; then one line for each, wrapped at `wide - 24`, size 11, 2 between lines), only when they have lines.
- **Notes**, in the order written: `Case c, activity: note` for each event read that has a note.
- **Not drawn**, in the order found: `Not read (a container): title` and `Not read (a relation): title` (`no title` when it has none); then for each object in the order written `Not read (no kind written): ...` or `Not read (kind written: step): ...`; `Event not read (no case written, no activity written, no finish time written): ...` (the reasons that apply, joined by commas); `Event not read (finish time not read)`, `(start time not read)`, `(start time after the finish time)`, `(over the limit of 500 events)`, `(over the limit of 60 cases)`, `(over the limit of 30 activities)`. After the colon: what the element carries, in this order and only what is written: `title t`, `case c`, `activity a`, `at time`, `start time`, joined with commas (`nothing else written` when none), then `: note` when it has one. Last: `Event titles are not drawn (n events read have one); an event is read from its case, activity and times` and `Start times are not used in this view (n events read carry one)`, only when n is not 0.

## 10. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 11. The worked example

Case `pdiscovery-worked`: cases C1 and C2 (Register, Check, Approve) and C3 (Register, Check, Reject), nine events. The caption is `3 cases, 9 events, 4 activities, 2 variants` (the strip is `whole(caption, 13) + 16 = 342` wide).
**Counts** (section 3): Register 3 events, 3 starts (100%), 0 ends; Check 3, 0, 0; Approve 2, 0, 2 (67%); Reject 1, 0, 1 (33%). Arrows: Register to Check 3, Check to Approve 2, Check to Reject 1. Variants: V1 Register > Check > Approve, 2 cases, 67%; V2 Register > Check > Reject, 1 case, 33% (`floor((200 x 2 + 3) / 6) = 67`, `floor((200 + 3) / 6) = 33`).
**Rows** (section 4): the walk starts at Register (the only start); Register 0, Check 1, Approve and Reject 2; no back arrow. `padY = 0`, `laneL = 0`.
**Boxes**: the longest need is under 130, so `nodeW = 130`; Register has `Events 3` and `Starts 3`, Approve `Events 2` and `Ends 2`; `nodeH = 12 + 17 + 2 + 14 x 2 = 59`. `reading` is two lines, so `gTop = 152 + 28 + 12 = 192`. `rowsW = 2 x 130 + 72 = 332`; Register and Check, alone in their rows, stand at `x = 32 + (332 - 130) / 2 = 133`, Approve at 32 and Reject at 234; the row tops are 192, 315 and 438; `graphBottom = 192 + 3 x 59 + 2 x 64 = 497`.
**Arrows**: the largest count is 3, so the widths are `1 + 3 x 3 / 3 = 4`, `1 + 3 x 2 / 3 = 3` and `1 + 3 x 1 / 3 = 2`. Register to Check leaves and enters at `x = 198`: from `(198, 251)` to `(198, 315)`, the line stopping at `y = 305`, label centre `(198, 251 + 64 / 4) = (198, 267)`. Check has two arrows out, ports `133 + 130 / 3 = 176.33` and `133 + 260 / 3 = 219.67`; Approve is entered at `32 + 65 = 97` and Reject at `234 + 65 = 299`.
**Tables**: the heading Activities is at `y = 497 + 24 = 521`, the heading row at 542 (26 high), the rows at 568, 596, 624, 652 and 680 (28 high each), the table 358 wide (columns 120, 72, 83 and 83, the last two from `whole('3 (100%)', 12) + 12`).
The test `project/tests/sbn/verification/rendering-process-discovery.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
