# Rendering: threat model

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code (`tmModel` in `graph-profiles.ts`, with the reading, the nesting, the crossings and the badges in
`profiles/src/tm.ts`) and the conformance cases whose names begin `tm-` (cases 1352 to 1383). It applies to the profile `tm.model@1`, whose rules are in `standard/codex/TM-RULES.md`. A threat model shows the
**assets**, the **data flows**, the **trust boundaries**, the **threats** the author found under a checklist the author named, and the status, mitigations and evidence **as the author wrote them**. The picture never
finds a threat, never says that a system is secure, never scores a risk and never says that a checklist is covered. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored
text is drawn**: boxes grow, lines wrap, nothing is cut, and what has no place in the picture stands as written under the table.

## 1. The input

In a view of `tm.model@1`:

- The view options `tm_checklist`, `tm_scope` and `tm_review` (text, trimmed): section 4.
- An element with the role `object` and `x_tm.kind asset` (or no kind) is an **asset**; its title is its name and `x_tm.type` (text) is drawn under it. `x_tm.note` is text for under the table.
- An element with the role `object` and `x_tm.kind threat` is a **threat**: `category`, `target`, `status`, `mitigations`, `evidence`, `note` (all text, trimmed). Any other kind is **not read** (section 9).
- An element with the role `container` and `x_tm.kind boundary` (or no kind) is a **boundary**. The elements written inside it (assets, and boundaries) are its **members**; the first container that lists an item holds it.
- A connect with the relation role `assoc` and `x_tm.kind flow` (or no kind) from one asset to another **different** asset is a **flow**, with `name`, `data` and `protocol` (text). Any other connect is not read.
- An element with the role `note` is a **note of the drawing** (section 9). A view with no element draws nothing.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The view's title is drawn by the viewer above the frame, as for every profile. The picture starts at
`x = 32` (`left`) and `y = 64` (`top`).

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words has no line.
`widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text, rounded up.

## 3. What is read: nesting, targets, badges, numbers and the caption

- The **chain** of an asset is the list of boundaries that hold it, innermost first (a boundary inside a boundary holds the asset at two levels).
- A flow **crosses** a boundary when exactly one of its two assets is inside it, at any depth. The crossings are listed from the first asset outward, then from the second asset inward.
- A threat is **numbered** from 1 in the order written, whether or not its target matches.
- The **target** of a threat matches every asset, boundary and flow whose title (a flow: its `name`) equals it after trimming and lower-casing; inner spaces are **not** collapsed. A threat has **one badge for each match**, so a
  target that matches two things gives two badges; no match gives none (and a diagnostic). The badges of a target are listed in threat order.
- The **caption** is `a assets, f flows, b boundaries, t threats` (each count is left out when zero, `1 asset`, `1 flow`, `1 boundary`, `1 threat` in the singular) and, when a status occurs, `: ` and the counts in the order
  `open`, `mitigated`, `accepted`, `transferred` as `count word` separated by `, `. A threat with another or no status is in the threat count only. With nothing at all the caption is `0 assets`. Only drawn flows are counted.

## 4. The band

The band is drawn when any of the three options is written: the lines `Checklist: STRIDE`, `Scope: ...`, `Review: ...` (those written, in this order, **as written**). Its width is the text width `textW` of section 9 and
each line is wrapped at `textW - 24` (13). Its height is `16 + 18 x lines`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top); the baseline of line j is 8 + 14 + 18 x j below its
top; the checklist line is bold. The picture starts 16 under the band (at `top` when there is no band).

## 5. The places

- **An asset** has the position `position.x`, `position.y` (the top left, both needed) and size `size.width`, `size.height` (140 by 56 when not written). Its drawn width is `w = max(width, max(widest(name, 12), widest(type, 11)) + 16)`;
  the name is wrapped at `w - 16` (12, bold, 15 per line), the type at `w - 16` (11, 14 per line). Its height is `h = max(height, 14 + 15 x nameLines + (typeLines > 0 ? 2 + 14 x typeLines : 0) + 8)`. The box keeps the
  **centre** of the written box. It is a rounded rectangle (radius 8, fill `#f8fafc`, outline `#64748b` 1.5). The first name baseline is 14 + 12 - 2 below the top, the type baseline 14 + 15 x nameLines + 2 + 11 - 2 below the top.
- **A boundary** has no position of its own. Its region is the union of the boxes (and regions) of its members **that have a place**, grown by 20 to the left, right and bottom; the title is wrapped at `regionWidth - 16`
  (13, bold, 16 per line), `titleH = 12 + 16 x lines`, and the region is also `titleH + 14` taller at the top. The width is at least `widest(title, 13) + 16`. It is a dashed rounded rectangle (radius 12, outline `#64748b`
  1.5, dash `6 4`, no fill), drawn **outer boundary first**. Boundaries inside boundaries are computed inside first.
- **What has no place** is drawn in a row: the assets with no position, left to right in the order written from the left edge of everything placed, 40 below its lowest edge, 24 apart; then every boundary with nothing placed inside it
  as an empty region (width `max(140, widest(title, 13) + 16)`, height `max(56, titleH + 20)`). A line under the table (section 9) names them, and for an asset which boundary it was written inside.
- The **diagram box** is the union of every box, region, label rectangle, badge, bar and line end. The picture is moved so that the top left of this box is at (32, y), y the end of the band plus 16.

## 6. The flows

- A flow runs between the centres of the two boxes. Flows between the same two assets, in **either** direction, are drawn side by side in the order written, `gap` apart: `gap = 20`, and for three or more `max(20, tallest label + 20)`.
  Flow k of m is moved by `(k - (m - 1) / 2) x gap` along the normal of the line from the **earlier written asset** to the later one (the normal is (-dy, dx) of that direction).
- The line starts where it leaves the first box and ends where it enters the second; a line that misses a box (an outer flow of a group) uses the box grown by its offset; a line shorter than 20 starts and ends at the centres.
  It is 2 wide, `#64748b`, and stops 10 before the tip, where the head is a filled triangle of base 8 (half 4) and length 10.
- **The label** is wrapped at 150: the name (12, bold, 14 per line) then `data | protocol` (data first; the bar only when both are written; 11, 13 per line). The rectangle is `max(width) + 8` wide and `lines + 4` tall, all text centred.
  It stands **beside** the line: the unit normal is chosen to point up (to the right for a vertical line); a single flow takes that side, the flows of a group take the side their offset has; the centre is the middle of the line moved along
  the normal by `|nx| x w / 2 + |ny| x h / 2 + 10`. The first baseline is 2 + 12 - 1 below the top of the rectangle, each next one the height of the line before it further down.
- **Crossing marks:** one bar for each boundary crossed, 16 long and 3 wide, `#d97706`, across the line, where the line meets the border of that boundary (nearest the end that is inside it), and when it does not meet
  the border at 70% of the line from its start, 14 apart. A mark claims nothing: it is not a verdict.
- A flow between two boxes at the same centre is not drawn; a line under the table says so.

## 7. The badges

A badge is an 18 by 18 circle (radius 9, fill `#ffffff`, outline `#dc2626` 1.5) with the number (10, bold, centred, 3.5 below the centre). On an **asset** the first badge's centre is 13 from the left edge and on the top edge; the
next ones 22 apart to the right; a row holds `floor((width - 4) / 22)` badges (at least 1) and the next row stands 22 higher. On a **boundary** the same, counted **from the right edge** towards the left. On a **flow** the badges are
on the line, the first 20 from its start, then 22 apart. There is one mark per badge; the number is the threat number.

## 8. The table

The columns are **No., Threat, Category, Target, Status, Mitigations, Evidence**, one row for each threat in the order written. A column is `max(wMin, min(wFull, cap))` wide (No.: at least 40) where `wMin` is the widest word
of the header (11) and of every cell (12) and `wFull` the whole text, plus the indent (Status 14 for the dot, Mitigations 10 for the bullet) plus 12; the caps are 220, 110, 130, none, 200, 200 for Threat, Category, Target,
Status, Mitigations, Evidence (none for No. and Status). Every cell is wrapped at `column - 12 - indent` (12, 15 per line); the mitigations are one paragraph each. A row is `max(28, 15 x lines + 13)` tall, the header 28.
The status word has a dot (8 wide: open `#dc2626`, mitigated `#16a34a`, accepted `#d97706`, transferred `#2563eb`, an unknown word `#94a3b8`); a mitigation has a bullet (5 wide, `#94a3b8`). Header cells are `#f1f5f9`, row cells white,
both with a `#cbd5e1` outline. `tableW` is the sum of the columns.

## 9. Stacking, the text under the table, the caption and the notes

`textW = max(width of the diagram box, tableW, 360)`. From the top: band, diagram (a message `No asset is written` 34 high when there is no asset), the table 16 under it, then the **text as written** (11, 14 per line, wrapped at
`textW`, 16 under the table or the diagram): the asset notes `Asset name: note`, the threat notes `Threat n: note`, one line for everything **not read** (`Not read (reason): title`), for every flow that is not drawn, and for the
unplaced assets and boundaries of section 5. The **caption** (13, bold) is in a rounded strip (radius 6, `#f8fafc`, outline `#94a3b8`), `whole(caption, 13) + 16` wide and 28 tall, 24 under the last block, text 8 from
the left and 19 below the top. **Notes** stand to the right of the picture, 24 from `textW`, from `top`, 220 wide, 20 apart.

## 10. A worked example

`tm-worked`: three assets, `Browser` at (20, 100), `Server` at (380, 100), `Database` at (380, 260), all 140 by 56; the boundary `Data centre` holds `Server` and `Database`; the flows `login` (Browser to Server, `password`,
`HTTPS`) and `query` (Server to Database, `rows`, `SQL`); the threats 1 `Passwords are guessed` on `login`, 2 `The building loses power` on `Data centre`, 3 `A user denies an action` on `Server`; the options
`STRIDE`, `Checkout, payment and order storage` and `Priya Nair, 2026-11-20`.

- **Boundary.** The members span x 380 to 520 and y 100 to 316; the title `Data centre` has one line, `titleH = 28`. The region is x 360, y 100 - 28 - 14 = 58, width 140 + 40 = 180, height 216 + 28 + 14 + 20 = 278: (360, 58, 180, 278).
- **Flow login.** Centres (90, 128) and (450, 128), no offset. The line leaves Browser at x 160 and enters Server at x 380: from (160, 128) to the tip (380, 128), the line ending at the base (370, 128). The label is
  `login` then `password | HTTPS`: width `max(estimate) + 8` = 125, height 14 + 13 + 4 = 31; the normal points up, so the centre is (270, 128 - 15.5 - 10) and the rectangle is (207.5, 87, 125, 31). The line crosses `Data centre`
  (Server is inside, Browser is not): one bar at x 360, where the line meets the border, the end inside is the second, so the point nearest that end.
- **Flow query.** Centres (450, 128) and (450, 288); from (450, 156) to the tip (450, 260). The label is 123 by 31; the normal points right, so its centre is (450 + 61.5 + 10, 208): (460, 192.5, 123, 31). Both assets are inside, no bar.
- **Badges.** Threat 1 on `login`: on the line, 20 from its start, centre (180, 128). Threat 2 on `Data centre`: from the right edge, centre (360 + 180 - 13, 58) = (527, 58). Threat 3 on `Server`: centre (380 + 13, 100) = (393, 100).
- **Diagram box.** x 20 to 583 (the label of `query` ends at 583), y 49 (the top of the badge on the boundary) to 336: (20, 49, 563, 287). The band is 16 + 3 x 18 = 70 tall, so the picture starts at y = 64 + 70 + 16 = 150
  and is moved by (12, 101).
- **Table.** Columns 40, 187, 110, 103, 99, 121, 125, `tableW = 785`, so `textW = 785` and the band is 785 wide. The rows are 28, 43 (the mitigations wrap) and 28 tall; the table is 28 + 99 = 127 tall and starts at 16 under the
  diagram: y 453. The caption is `3 assets, 2 flows, 1 boundary, 3 threats: 1 open, 1 mitigated, 1 accepted`, in a strip at y 604.

## 11. The cases

`tm-full` is the gallery example reduced (nine threats of all four statuses). `tm-nested` a boundary inside a boundary. `tm-badge-pile` and `tm-badge-row-two` the badges on one asset, one row and two rows. `tm-crossings`,
`tm-flows-side-by-side`, `tm-flow-badges`, `tm-unplaced`, `tm-target-*` (flow, capital letters, no match, inner spaces, two matches, missing), `tm-status-*`, `tm-no-*`, `tm-flow-to-boundary`, `tm-flow-self`, `tm-boundary-three`,
`tm-threat-in-container`, `tm-duplicates`, `tm-kind-unknown`, `tm-long-text`, `tm-many`, `tm-note-element`, `tm-dark` the other rules. A case holds the source and the committed scene; `rendering-threat-model.test.mjs`
recomputes the boxes, regions, lines, labels, bars, badges and table sizes of this chapter from the source and compares them with the scenes.

## 12. The night theme

White and pale fills become the surface colour of the theme and every text takes the theme's ink, so the badges are white circles with a red outline, the boundary and flow lines keep their slate strokes, the crossing bars
keep their amber and the status dots keep their colours. `tm-dark` is `tm-full` under the night theme and has the same geometry.

## 13. What is not specified

Drawn labels (names, status words, the fixed headers of the table and the caption) are English text and cannot yet be translated; this is the open point recorded for every profile. No threat is ever drawn in the body: the table is
the only place for the threat text. A flow can only be written at file or view scope in the notation, so a flow inside a container arises only from a program that builds the model in memory.
