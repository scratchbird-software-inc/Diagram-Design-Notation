# Rendering: architecture decision log

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`adrLog` in `graph-profiles.ts`, with the records, the links and the checks in `profiles/src/adr.ts`) and the conformance cases whose names
begin `adr-` (cases 1327 to 1351). It applies to the profile `adr.log@1`, whose rules are in `standard/codex/ADR-RULES.md`. A decision log lists decisions as records, in the order written,
with their status, context, alternatives, rationale and consequences, **as the author wrote them**, and shows which newer record supersedes which older one. The picture never decides, never edits
a historical record and never says that a decision is good. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: cards grow, nothing is cut.

## 1. The input

In a view of `adr.log@1`:

- The view options `adr_log` (text, trimmed) and `adr_note` (text, trimmed): section 5.
- An element with the role `object` is a **record**, in the order written. Its title is the short title of the decision. `x_adr.number` and `x_adr.date` (text, trimmed, or a number: its digits), `status`, `context`, `decision`, `rationale`, `consequences` (text, trimmed) and `alternatives` (section 3).
- A connect with the relation role `sysml.trace` from the **newer** record to the **older** record it replaces is a **link** (section 3). Other connects are not drawn.
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text.

## 3. Alternatives, names, links and the caption

- The **alternatives** text is split at **every** semicolon (also inside brackets), each item trimmed; **empty items are dropped**.
- The **name** of a record is its number when one is written, otherwise its title. There is **no automatic number**.
- A **link** is processed in the order written and is **kept** when both ends are records, they differ, the same pair was not kept before, and it does **not close a cycle** (the end of the link does not already lead, by kept links, to its start). Kept links are numbered from 1 in the order written; a link that is not kept is not drawn and not counted. The newer record may stand above or below the older one.
- The **caption** is `n records` (`1 record`) followed by `: ` and the counts of the statuses that occur, in the order `accepted`, `proposed`, `rejected`, `deprecated`, `superseded`, as `count word` separated by `, `. A record with another or no status is counted in n only; with no known status there is no colon.

## 4. The cards and the flow column

All cards have the **same width**, `cardW`: at least 520, and at least `need + 24` for every record, where `need` is the largest of `chipW + 10 + widest(number, 13)` (the chip part only when a status is written), `widest(title, 14)`, `widest(date, 12)`,
`widest` of the context, decision, rationale and consequences (12), `14 + widest(item, 12)` for every alternative, and 90. The **chip width** is `ceil(estimate(status, 11)) + 26` (0 with no status).
The text width of a card is `textW = cardW - 24`. With `k` kept links there is a **flow column** of width `flowW = 16 + 22 x (k - 1) + 9 + 12` (0 when there are no links); the cards start at `cardX = left + flowW`.

## 5. The band

The band is drawn when `adr_log` or `adr_note` is written. Its width is `bandW = max(flowW + cardW, 360, widest(log, 16) + 24, widest(note, 13) + 24)`. The log name is wrapped at `bandW - 24` (16, bold 700, 20 per line), then the note (13, wrapped at `bandW - 24`, 17 per line, **as written**, with no prefix).
Its height is `8 + 20 x logLines + 4 (when both are written) + 17 x noteLines + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top); the first log baseline is 8 + 16 below its top, the first note baseline is 13 below the end of the log lines and the 4.
The first card starts 16 under the band (at `top` when there is no band).

## 6. A card

A card is a rounded rectangle (radius 8, fill `#ffffff`, outline `#cbd5e1` 1.5 wide) at `(cardX, y)` of width `cardW`. Inside it the content starts at `cy = y + 12` and is 12 from the left of the card (`x0`). Every line is drawn, nothing is invented; a field that is not written takes no room.

1. **The head.** A **chip** (when a status is written): a rounded rectangle (radius 10, fill `#ffffff`, outline 1.5 wide) `chipW` by 20 at `(x0, cy)`, with a dot (circle 8 across, at `(x0 + 6, cy + 6)`) and the status word (11, bold 700) at `x0 + 18`, baseline `cy + 14`. The chip colour (outline and dot) is fixed by the word: `proposed #d97706`, `accepted #16a34a`, `rejected #dc2626`, `deprecated #94a3b8`, `superseded #8b5cf6`; any other word has `#94a3b8`. The **number** (13, bold 700) is wrapped at `textW - (chipW + 10)` (at `textW` with no chip), starts `chipW + 10` right of `x0`, first baseline `cy + 15`, 17 per line. The head is `max(20 when a chip, 17 x numberLines)` high.
2. **The title** (14, bold 600, wrapped at `textW`, 18 per line), 6 below the head when there is a head; first baseline 14 below its top.
3. **The date** (12, wrapped at `textW`, 15 per line, as written), 2 below the title or head when there is one.
4. **The sections** in the order Context, Decision, Alternatives, Rationale, Consequences, each **only when written** (alternatives: at least one item). A section starts 8 below what is above it (nothing when it is first). Its name (11, bold 700) has its baseline 11 below its top and takes 14; the text follows (12, wrapped at `textW`, 15 per line, first baseline 12 below its top). For **Alternatives** each item is wrapped at `textW - 14`, starts at `x0 + 14`, has a **bullet** (a filled circle 5 across, `#94a3b8`, at `(x0 + 1.5, top + 3.5)` where `top` is the top of the item's first line) and takes 15 per line.
5. The **height** of the card is `max(cy + 12 - y, 40)`; the next card starts 16 below.

## 7. The links

For the link `n` from the newer record A to the older record B: the lane is `x = left + 16 + 22 x (n - 1)`. `ya` is the middle of the card of A and `yz` the middle of the card of B, each moved by `(i - (m - 1) / 2) x 8`
where the link is the i-th (from 0, in the order written) of the `m` kept links that start at A (for `ya`) or end at B (for `yz`). The arrow is the path `M cardX,ya H lane V yz H cardX - 10` (no fill, outline `#64748b` 1.5 wide; it runs up or down) with a filled
triangle (`#64748b`) with its tip at `(cardX, yz)` and its base corners at `(cardX - 10, yz - 4)` and `(cardX - 10, yz + 4)`. The **badge** is a circle of radius 9 (fill `#ffffff`, outline `#1e293b` 1.5 wide) centred on the lane at the middle of `ya` and `yz`, holding `n` (11, bold 600, centred, baseline 4 below the centre).
Lanes are 22 apart, so two badges never touch. Lines may cross other lines or a badge (the badges are drawn last); the numbered list says what each link joins.

## 8. The caption, the list and the notes

- **The caption** is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `whole(caption, 13) + 16` wide, 24 under the last card (under the band, or at `top + 24`, with no record), at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **The list**, 20 under the caption, has one entry for each kept link: `n.` (13, bold 600) at `left`, then `A supersedes B` where A and B are the names of the two records, wrapped at `listW - 28` where `listW = max(flowW + cardW, 28 + widest(A, 13), 28 + widest(B, 13))` (13, 17 per line) starting 28 from `left`, baseline 13 below the entry's top. An entry is `17 x lines` high and 6 separates entries.
- **Notes** stand `24` to the right of the widest of band and cards, from `y = 64`, 220 wide, 20 apart.

## 9. A worked example: the full log (`adr-full`)

The log `Payments platform decisions` with the note `A changed decision is a new record; the old one stays as written.`, six records (ADR-001 to ADR-006) and two links (ADR-003 supersedes ADR-001, ADR-004 supersedes ADR-003). Every word fits in 520, so `cardW = 520`; two links give `flowW = 16 + 22 + 9 + 12 = 59` and `cardX = 91`. The band is `max(579, 360, ...) = 579` wide and `8 + 20 + 4 + 17 + 8 = 57` high; the first card starts at `64 + 57 + 16 = 137`.

Card ADR-001 (`superseded`, chip `ceil(79.5) + 26 = 106` wide): the head is 20, the title 18 (6 below the head), the date 15 (2 below), then Context, Decision, Rationale and Consequences of one line each (`8 + 14 + 15 = 37`) and Alternatives of two items (`8 + 14 + 30 = 52`): `12 + 20 + 6 + 18 + 2 + 15 + 37 + 37 + 52 + 37 + 37 + 12 = 285`. ADR-002 has a two-line Decision and three alternatives: 315. The cards stand at 137, 438, 769, 1070, 1260 and 1472 and are 285, 315, 285, 174, 196 and 196 high; the last ends at 1668.

Link 1 runs from the middle of ADR-003 (`769 + 142.5 = 911.5`) up to the middle of ADR-001 (`137 + 142.5 = 279.5`) in the lane `x = 48`: `M91,911.5H48V279.5H81`, its badge centred at (48, 595.5). Link 2 runs from the middle of ADR-004 (`1070 + 87 = 1157`) to the middle of ADR-003 in the lane `x = 70`: `M91,1157H70V911.5H81`, badge at (70, 1034.25). The caption `6 records: 2 accepted, 1 proposed, 1 rejected, 1 deprecated, 1 superseded` is at (32, 1692), `588.85` wide. The list begins at `1692 + 28 + 20 = 1740` with `1. ADR-003 supersedes ADR-001`. `rendering-adr.test.mjs` recomputes the cards, chips, bullets, links, badges, caption and list of this and of every other case from the chapter and compares them with the committed scenes.

## 10. The night theme

White and pale fills become the surface colour of the theme and every text takes the theme's ink, so the chip is a white chip with a coloured outline and dot: the word keeps its contrast and the status colour stays visible. The outlines, the arrows, the bullets and the badge outlines are kept. `adr-dark` is `adr-full` under the night theme and has the same geometry.
