# Rendering: request management

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`reqBoard` in `graph-profiles.ts`, with the stages, the rows, the matches, the tallies, the caption and the checks in `profiles/src/req.ts`) and the conformance cases whose names
begin `req-` (cases 1514 to 1538). It applies to the profile `req.board@1`, whose rules are in `standard/codex/REQ-RULES.md`. A request record lists service requests and, for each,
who asked, who owns it, the information that is required and the information that has been provided, the stage it has reached and the evidence, **as the author wrote them**. The picture never provisions or fulfils anything,
never defines a service catalogue, never decides that a request is complete and never measures a service level. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**:
columns and rows grow, nothing is cut.

## 1. The input

In a view of `req.board@1`:

- The view options `req_board`, `req_stages` and `req_note` (text, trimmed): sections 3 and 5.
- An element with the role `object` is a **request**, in the order written (an `x_req.kind` other than `request` is an error but the element is still a request; a missing kind is accepted). Its title is the request as written. `x_req.id`, `requester`, `owner`, `needs`, `provided`, `stage`, `evidence` and `note` are text, trimmed.
- An element with the role `note` is a **note of the drawing** (section 8). The profile has no relation; other connects are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text, rounded up to a whole number.

## 3. Stages, items, the tally, the numbers and the caption

- The **stages** are `req_stages` split at every semicolon, each name trimmed, empty names dropped; `n` is how many. Two texts are **the same** when they are equal ignoring capital letters and spaces at both ends.
- A request's `stage` is **at position k** (from 0) when it is the same as the k-th stage name, the first one when a name repeats. Otherwise (missing, not a stage, or no stages at all) it has **no position**. The name shown in the Progress cell is the stage name as written in `req_stages` when the stage has a position, otherwise the text as written (nothing when it is missing).
- The **needs items** are `needs` split at every semicolon, each item trimmed, empty items dropped; the **provided items** are `provided` split the same way. A needs item is **provided** when a provided item is the same as it. A provided item that is the same as no needs item is **not in needs**.
- The **tally** of a request is `p of n`, where `n` is the number of its needs items and `p` the number of them that are provided. A request with no needs items has no tally. A provided item that is not in needs is not counted.
- The **number** of a request is its place in the order written, from 1.
- The **caption** is `n requests: ` followed by one `name count` for each stage in the order of `req_stages`, separated by `, `, where `n` counts the requests, `name` is the stage name as written and `count` the requests whose stage has that position. A stage with a count of zero is left out, `1 request` stands for one request, a request with no position counts only in `n`, and the colon and the list are left out when no request has a position (`0 requests`, `1 request: received 1`).

## 4. The columns

Seven columns, left to right: **No.**, **Request**, **Requester**, **Owner**, **Information**, **Progress**, **Evidence**, at least `44, 220, 120, 110, 230, 150, 180` wide. Each is also at least `widest(heading, 11) + 12`, and the **strip** is `stripW = 12 n - 2` wide when `n > 0` (`n` boxes 10 wide, 2 apart), 0 otherwise.

- No.: `whole(count of requests, 13) + 12`.
- Request: `widest(x, size) + 12` for the identifier (13), the request (12) and the note (11).
- Requester, Owner, Evidence: `widest(word, 12) + 12` for every word the column holds.
- Information: `16 + widest(word, 12) + 12` for every word of every information line (16 is the room of the box and the gap; the line of a provided item that is not in needs is the item followed by `(not in needs)`, so its words include `(not`, `in` and `needs)`), and `whole(tally, 11) + 12` for every tally.
- Progress: `stripW + 12` and `widest(name, 12) + 12` for every stage name shown in the column.

`tableW` is the sum. The columns stand side by side from `left`.

## 5. The band

The band is drawn when `req_board`, a stage, or `req_note` is written. Its width is `bandW = max(tableW, 360, widest(board, 16) + 24, widest(note, 13) + 24, chipW + 24)` for every chip (below). Its text area is `bandW - 24` wide, starting 12 from `left`.

- **The record name** is wrapped at the text area (16, bold 700, 20 per line); the first baseline is 8 + 16 below the top of the band.
- **The ladder of names** follows the name, 4 below it. Each stage name is a **chip**: a rounded rectangle (radius 6, fill `#ffffff`, outline `#cbd5e1` 1 wide) with the name wrapped at 184 (12, 15 per line), `width = widest line (rounded up) + 16`, `height = max(24, 10 + 15 x lines)`. Chips stand left to right in the order of the stages from the left of the text area; between two neighbours on a line there are 18, holding an **arrow**: the path `M x-15,cy H x-3` (no fill, outline in the box ink of section 9, 1.5 wide) and a filled triangle `M x-2,cy L x-7,cy-3 L x-7,cy+3 Z`, where `x` is the left of the later chip and `cy` the middle of its line. A chip that would pass the right edge of the text area (`x + 18 + width > text area`) starts a new line of chips, 6 below the tallest chip of the line before, with no arrow. A line of chips is as high as its tallest chip. The lines of a name are 8 from the left of the chip, the first baseline `5 + 12` below its top, then 15 per line.
- **The note** follows, 4 below the ladder, wrapped at the text area (13, 17 per line), the first baseline 13 below its start.

The height is `8 + (the heights of the blocks present: 20 x name lines, the height of the ladder, 17 x note lines) + 4 per gap between blocks + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top). The head starts 16 under the band (at `top` when there is no band).

## 6. The head and the rows

- **The head** is one row of seven cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide) at the column positions, `max(28, 12 + 14 x lines)` high, where `lines` is the most lines a heading takes when wrapped at its column width minus 12 (11, bold 700, 14 per line); a line is 6 from the left of its cell, the first baseline `6 + 11` below its top.
- **A request row** starts where the head (or the previous row) ended. Its seven cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for No. and Request, `#ffffff` for the others) as wide as their columns. Every text is wrapped at the column width minus 12 and starts 6 from the left of its cell:
  - No.: the number (13, bold 700), the first baseline `6 + 13` below the top.
  - Request: the identifier (13, bold 700, 17 per line), then the request (12, 15 per line), then the note (11, opacity 0.75, 14 per line); the first baseline is `6 + 13` below the top.
  - Requester, Owner, Evidence: the text (12, 15 per line; first baseline `6 + 12`).
  - Information: the information lines and the tally (section 7).
  - Progress: the stage name (12, 15 per line; first baseline `6 + 12`), then the strip (section 7).
- **The row height** is the largest of 28, `12 + 17 x idLines + 15 x requestLines + 14 x noteLines`, `12 + 15 x (all information lines) + (4 + 14 when there is a tally)`, `12 + 15 x lines + (4 when lines > 0) + 10` for the Progress cell (`12 + 15 x lines` when `n = 0`) and `12 + 15 x lines` for each of the text cells; `lines` is the number of lines the cell's text takes (0 for no text).

## 7. The information boxes, the ticks and the strip

The Information cell holds one **information line** for each needs item in the order written, then one for each provided item that is not in needs, in the order written (its text is the item, a space and `(not in needs)`). A line is wrapped at the column width minus 12 minus 16 (12, 15 per line) and starts a line after the last line of the one before. The **box** stands on the first line of the item: a rounded rectangle 10 by 10 (radius 1, outline 1 wide in the box ink of section 9) at `x = cell left + 6`, `y = (top of the line) + 3`, where the top of the line is `row top + 6 + 15 x (the lines before it)`. It is **filled** with the box ink and holds a **tick** when the item is provided (and always for a line that is not in needs), and **empty** (no fill) otherwise. The tick is a **filled shape with no outline**: the closed path through the six points `(bx+1.2, by+5.2)`, `(bx+2.4, by+4)`, `(bx+4.2, by+5.8)`, `(bx+7.6, by+1.8)`, `(bx+8.8, by+3)`, `(bx+4.2, by+8.2)` (`M` the first point, `L` each next point, `Z`), filled in white (under a dark theme in the surface colour of the theme, section 9), where `(bx, by)` is the top left of the box. The text starts 16 from the left of the box (`cell left + 22`), the first baseline 12 below the top of the line, and further lines of the same item start at the same x. The **tally** `p of n` (11, opacity 0.75) stands 4 below the last line, its left 6 from the left of the cell, the first baseline `11` below that point; it is drawn only when the request has needs items.

In the Progress cell the strip stands 4 below the last line of the name (at `top + 6` when there is none), its left 6 from the left of the cell. Box k (from 0) is a rounded rectangle 10 by 10 (radius 1, outline 1 wide in the box ink) at `x = cell left + 6 + 12 k`. It is **filled** with the box ink when the stage has a position and `k` is not above it, and **empty** (no fill) otherwise: a stage with no position gives `n` empty boxes.

## 8. The caption and the notes

- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the table, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the wider of band and table, from `y = 64`, 220 wide, 20 apart.

## 9. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. A box filled with the theme's own ink would be mapped to the surface and vanish, so under a theme marked dark the filled boxes and the chip arrows are drawn with the **accent** of the theme (a mid-tone the mapping leaves alone), the tick with the **surface** colour of the theme, and under any other theme the boxes and arrows with the ink `#1e293b` and the tick in white. The tick is a filled shape with no outline and not a line, because the dark-surface and the high-contrast mappings recolour lines (any line below 7:1 against the surface takes the rule colour) and a tick drawn as a line would take the colour of its box in the high-contrast themes. `req-dark` is a request record under the night theme and has the same geometry as the light picture of the same content.

## 10. A worked example: `req-worked`

The record `Demo`, the stages `new; working; done` (`n = 3`: `stripW = 34`) and three requests: `R-1` (`Change the door code`, needs `Old code; New code`, provided `old code`, stage `working`); `R-2` (`Order paper`, no needs, stage `new`); `R-3` (`Fix the tap`, needs `Room`, provided `Room`, stage `done`, evidence `Photo`). Every column stays at its minimum, so the columns are `44, 220, 120, 110, 230, 150, 180` and `tableW = 1054`.

The chips are `new` (`ceil(3 x 0.65 x 12 + 8) = 32`, so `32 + 16 = 48` wide), `working` (`ceil(6 x 0.65 x 12 + 0.4 x 12 + 8) = 60`, so 76) and `done` (`ceil(4 x 0.65 x 12 + 8) = 40`, so 56), each 25 high (`max(24, 10 + 15)`), at x = 44, 110 and 204 (the left of the one before, plus its width, plus 18), with an arrow before the second and the third chip at `y = 108.5`. The band is `8 + 20 + 4 + 25 + 8 = 65` high and `1054` wide (at (32, 64)); the head starts at `64 + 65 + 16 = 145` and is 28 high.

Row 1 starts at 173. Its Information cell has two lines: `Old code` (provided, because `old code` is the same ignoring capitals) and `New code` (not provided). The first box is at (532, 182), filled, with the tick `M533.2,187.2 L534.4,186 L536.2,187.8 L539.6,183.8 L540.8,185 L536.2,190.2 Z`; the first text is at (548, 191). The second box is at (532, 197), empty, and its text at (548, 206). The tally `1 of 2` is at (532, 224): `173 + 6 + 15 x 2 + 4 + 11`. The row is `12 + 15 x 2 + 4 + 14 = 60` high (the Request cell needs `12 + 17 + 15 = 44`). The Progress cell (left 756) holds `working` at (762, 191) and the strip at y = 198: three boxes at x = 762, 774 and 786, the first two filled (the stage is at position 1) and the third empty. Row 2 (starts 233, 44 high) has no needs: the Information cell is empty and no tally is drawn; its strip has one filled box (position 0). Row 3 (starts 277, 45 high: `12 + 15 + 4 + 14`) has the box at (532, 286) filled with a tick, the tally `1 of 1` and a strip of three filled boxes, and the table ends at 322. The caption is `3 requests: new 1, working 1, done 1`, at (32, 346), `estimate(caption, 13) + 16 = 292.45` wide. `rendering-request-management.test.mjs` recomputes the columns, band, chips, head, rows, information boxes, ticks, strips and caption of this and of every other case from the chapter and compares them with the committed scenes.
