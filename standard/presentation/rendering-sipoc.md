# Rendering: SIPOC tables

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`sipoc` in `graph-profiles.ts`, with the placing in `profiles/src/sipoc.ts`) and the conformance cases whose names begin
`sipoc-` (cases 693 to 706). It applies to the profile `sipoc.table@1`, whose rules are in `standard/codex/SIPOC-RULES.md`. A SIPOC
table is five columns side by side; there is no search, and every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2.

## 1. The input

In a view of `sipoc.table@1`:

- An element with the role `container` and `x_sipoc.column` set to `supplier`, `input`, `process`, `output` or `customer` is
  **that column**. The five columns are always drawn left to right in the order Suppliers, Inputs, Process, Outputs, Customers,
  whatever order the containers are written in. A column that no container names is drawn as an empty column. If two containers
  name the same column, the first one in the source is the column (it keeps the heading and the hit target) and the entries of both
  are drawn in the one column, the first container's entries first.
- An element with the role `object` that is a member of a column (written indented under it) is an **entry** in that column.
  The entries of a column are in the order of its `members` list. An entry that is a member of two columns belongs to the first of them.
  An entry may set `x_sipoc.note` (text).
- An element with the role `object` that is in no column (written at the top level, or under a container that cannot be a column)
  is an **unplaced entry** (section 7).
- An element with the role `assoc` between two entries is a **link** (section 6).
- The view options `starts_when` and `ends_when` (text, optional) are the two **captions** (section 5).
- An element with the role `note` is a **note** (section 7).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The view's title band
keeps the content at least 64 below the top of the view, so the table starts at `frame.y + 64`. Every other number below is added to
that start. The headings and the lines under them are fixed English words; a container's own title is not drawn.

## 2. Counting text

Text is never measured with the font. A string at size s is `estimate = (sum of a factor per character) × s + 8`, the label
estimate of `rendering-labels.md`, section 2 (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for
`M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). **Wrapping** breaks a text into lines at white space: words are
added to the line while the estimate of the line, with a single space before each added word, is no more than the limit; a word that
would make it longer starts a new line. A word is never split, so a word wider than the limit stands alone on its line and is wider
than the limit. A text with no words is one empty line, which draws nothing.

## 3. The columns and their headings

The constants are: column width **W = 180**, gap between columns **44**, padding **10**, heading height **54**, gap between boxes
**10**, line height of a title **17**, line height of a note **14**, minimum height of a box **36**.

- Column i (0 for Suppliers to 4 for Customers) has `x = frame.x + 20 + i × (180 + 44)`: 20, 244, 468, 692 and 916 in the cases.
- Its **heading** is the rectangle `(x, top, 180, 54)` with `top = frame.y + 64`, filled `#f1f5f9`, outlined `#cbd5e1`, 1 wide. It holds
  two lines of text, both anchored at their middle at `x + 90`: the word at `y = top + 22`, size 14, weight 600; and the plain line under
  it at `y = top + 40`, size 11, opacity 0.7.

| Column | Word | Line under the word |
|---|---|---|
| supplier | Suppliers | Who gives us what we need |
| input | Inputs | What we need to start |
| process | Process | The main steps, in order |
| output | Outputs | What the process produces |
| customer | Customers | Who receives the outputs |

- The **content start** of every column is `y0 = top + 54 + 10 + startsH`, where `startsH` is the height of the starts caption (section 5;
  0 when there is none). It is the same in all five columns, so the first boxes line up.

## 4. The entries

**A plain entry** (Suppliers, Inputs, Outputs, Customers). Its title is wrapped at size 13 to the limit `180 − 2 × 10 = 160`; its note, when
it has one, is wrapped at size 11 to the same limit. With `t` title lines and `n` note lines (0 for none):

- the **text height** is `17 × t + (n > 0 ? 4 + 14 × n : 0)`, and the **height of the box** is the greater of 36 and `10 + text + 10`;
- the box is `(x, y, 180, height)` filled `#ffffff`, outlined `#94a3b8`, 1 wide;
- title line k is at `(x + 10, y + 23 + 17 × k)`, size 13; note line k is at `(x + 10, y + 10 + 17 × t + 4 + 11 + 14 × k)`, size 11, opacity 0.7;
- the next box in the column starts at `y + height + 10`.

The first box of a column is at `y = y0`.

**A step** (the Process column). A step is a **down-pointing chevron**, numbered from 1 in the order written. Its title is wrapped at
size 13 to the limit `180 − 24 − 10 − 10 = 136`, its note at size 11 to the same limit. With `t`, `n` and the text height as above, with
the notch depth **12**:

- the height is `h = 2 × 12 + 10 + text = 34 + text`; 51 for a one-line title and no note;
- the outline is the closed path through the six points `(x, y)`, `(x + 90, y + 12)`, `(x + 180, y)`, `(x + 180, y + h − 12)`,
  `(x + 90, y + h)`, `(x, y + h − 12)`: a top edge with a notch in the middle and a pointed bottom. It is filled `#eff6ff`, stroked `#3b82f6`, 1.2 wide;
- the **number** is a circle of the ellipse `(x + 10, cy − 9, 18, 18)` with `cy = y + 12 + 15`, filled `#ffffff`, stroked `#3b82f6`, 1.2 wide, with
  the number centred at `(x + 19, cy + 4)`, size 11, weight 700, anchored at its middle;
- title line k is at `(x + 34, y + 12 + 19 + 17 × k)`, size 13; note line k is at `(x + 34, y + 12 + 6 + 17 × t + 4 + 11 + 14 × k)`, size 11, opacity 0.7;
- the next step starts at `y + h − 12 + 4`: the point of one step sits in the notch of the next, with 4 between the outlines at the sides.

**An empty column** is a dashed box `(x, y0, 180, 36)`, no fill, stroke `#94a3b8`, 1 wide, dash `4 3`, corner radius 4, holding the text
`None written` centred at `(x + 90, y0 + 23)`, size 12, opacity 0.7. A column with no container is drawn the same way.

## 5. The captions

When the option `starts_when` has text, the **starts caption** is the words `Starts when:`, a space and the text, wrapped at size 11 to the limit
**180**; the lines are centred at `x + 90` of the Process column, line k at `y = top + 54 + 10 + 11 + 14 × k`, size 11, opacity 0.8.
Its height is `startsH = 14 × lines + 6`, and the content start of every column moves down by it (section 3).

When `ends_when` has text, the **ends caption** is the words `Ends when:`, a space and the text, wrapped the same way; it stands under the last step. If
`bottom` is the bottom of the last step (`y + h` of the last chevron; `y0 + 36` when the column is empty), the lines are at `y = bottom + 6 + 11 + 14 × k`
and the caption's box is `(x, bottom + 6, 180, 14 × lines)`. A caption with no text, or only white space, is not drawn.

## 6. Links

A link is an `assoc` element whose two ends are entries. Its two entries must be in **adjacent columns** (column numbers that differ by
exactly 1). A link between entries of other columns, or with an end that is in no column, **is not drawn** (and is the warning
`DDN-SIPOC-LINK`). The order of its ends does not matter: the line leaves the left entry on its right side and enters the right entry on its left side.

- The **anchor** on a plain box is the middle of its side: `(x, y + height / 2)` on the left, `(x + 180, y + height / 2)` on the right. The
  anchor on a step is on the straight part of its side: `(x, y + (h − 12) / 2)` or `(x + 180, y + (h − 12) / 2)`.
- The line is the straight segment from the left entry's right anchor to the right entry's left anchor, stroke `#64748b`, 1 wide, no fill.
  A dot, the ellipse `(ax − 2.5, ay − 2.5, 5, 5)` filled and stroked `#64748b`, 1 wide, is drawn at each end.

The line stays inside the 44 between the two columns, which is why a link across more than one column is not drawn: it would cross a column.

## 7. Unplaced entries and notes

An entry in no column is listed under the table. With `bottom` the lowest bottom of the five columns (the last box, or the ends caption), the
k-th such entry (from 0, in the order written) is at `y = bottom + 28 + 22 × k`: a small square `(x0, y − 10, 10, 10)` with no fill and stroke `#94a3b8`, 1.2 wide, and
the title followed by a space and `(no column)` at `(x0 + 16, y)`, size 13, with `x0 = frame.x + 20`. A container that is not a column (it names none, an unknown one, or a second
container for a column) is listed after them in the same way, with a red square (`#dc2626`) and the title followed by a space and the text `(no column set)`, `(not a SIPOC column)` or `(a second <column> column)`.

A note stands at `x = frame.x + 20 + 5 × 180 + 4 × 44 + 24 = frame.x + 1120`, `y = top`, 220 wide and as high as the note (its own height, 80 when it has none), the next note 20 below.

The **colours** are the pale fills of the profile; a night or high-contrast theme maps a pale fill to its dark equivalent, and text takes the view's text colour, so the shapes carry the
meaning and the words carry the rest.

## 8. Worked examples, recomputed by a test

All come from the conformance cases `sipoc-*`, tested by `rendering-sipoc.test.mjs`, which recomputes every number below from this
chapter, not from the code.

1. **A full table with both captions** (`sipoc-captions`: two suppliers, two inputs, four steps, one output, one customer; `starts_when`
   `A customer places an order on the website`, `ends_when` `The customer has the parcel in their hands`).
   - The starts caption `Starts when: A customer places an order on the website` wraps at 180 into `Starts when: A customer` (estimate
     `161.45`; adding `places` gives `206`, over 180), `places an order on the` and `website`: three lines, so `startsH = 14 × 3 + 6 = 48` and
     `y0 = 64 + 54 + 10 + 48 = 176` in every column. The lines are at x = 558 (468 + 90), y = 128 + 11 + 14 × k = 139, 153, 167.
   - The first supplier, `Warehouse team` (estimate `126.3`, one line) with the note `Stock and packing materials` (estimate `184.55`, over 160, so it breaks into
     `Stock and packing` and `materials`): text `17 + 4 + 28 = 49`, height `10 + 49 + 10 = 69`. It is at (20, 176, 180, 69). Its title is at (30, 199), its note at
     (30, 176 + 10 + 17 + 4 + 11 + 14 × k) = (30, 218) and (30, 232). The next supplier is at y = 176 + 69 + 10 = 255 and is 37 high (one line, no note: `10 + 17 + 10`).
   - The steps are chevrons of height 51, 51, 51 and 68 (`Hand over to the courier` estimates `194.55` at size 13, over 136, so it wraps into two lines: text 34, `h = 34 + 34`),
     at y = 176, 219 (176 + 51 − 12 + 4), 262 and 305. The first outline is `M468,176L558,188L648,176L648,215L558,227L468,215Z`. The number circle of step 1 is the ellipse
     (478, 194, 18, 18) with its `1` at (487, 207); the title `Check the order` is at (502, 207).
   - The bottom of the last step is 305 + 68 = 373, so the ends caption (`Ends when: The customer has the parcel in their hands`, three lines) is the box (468, 379, 180, 42), its lines at y = 390, 404 and 418.
2. **A full table without captions** (`sipoc-full`): `startsH = 0`, so `y0 = 64 + 54 + 10 = 128` and every first box is at y = 128.
3. **A process of two or of nine steps** (`sipoc-steps-two`, `sipoc-steps-nine`): drawn exactly as written, step after step, 43 apart for one-line steps (`51 − 12 + 4`). The warning is in the check, not in the picture.
4. **An empty column** (`sipoc-empty-column`, `sipoc-no-container`): Inputs is the heading and, under it, the dashed box (244, 128, 180, 36) with `None written` at (334, 151).
5. **Long titles** (`sipoc-long-titles`): the title `The regional distribution warehouse and its night shift team` wraps at 160 into four lines (`The regional`, `distribution`, `warehouse and its`, `night shift team`), and its note into three, so the box is `10 + (17 × 4 + 4 + 14 × 3) + 10 = 134` high.
6. **Links** (`sipoc-links`): the link from `Warehouse team` (x = 20, y = 128, height 69, so its anchor is (200, 162.5)) to `Items in stock` (x = 244, y = 128 + 37 + 10 = 175, 37 high, anchor (244, 193.5)) is the path
   `M200,162.5L244,193.5` with a dot at each end. The link from the input `Customer order` (anchor (424, 146.5)) to the first step ends on the step's left side at `(468, 128 + (51 − 12) / 2) = (468, 147.5)`: the path `M424,146.5L468,147.5`.
   `sipoc-link-far` has a link from a supplier to a step: it is not drawn.
7. **Two containers for one column** (`sipoc-duplicate-column`): the entry of the second Suppliers container is stacked under the entries of the first, in the same column.
8. **An unplaced entry** (`sipoc-no-column`): the last step ends at 257 + 68 = 325, so `Loose entry (no column)` is listed with its baseline at y = 325 + 28 = 353 and its box at (20, 339).
9. **A note** (`sipoc-note`): at x = 20 + 5 × 180 + 4 × 44 + 24 = 1120, y = 64, 220 wide.
10. **The night theme** (`sipoc-dark`): the same places as the light picture; only colours follow the theme.

## Open points for the owner

1. **Headings in other languages.** The five headings and their lines are fixed English words in the drawing. A reader's language is not yet applied to them.
2. **Links.** Version 1 draws a link only between adjacent columns. Say if a link across one column should be drawn as a route around it.
3. **Step order.** The written order is the step order; there is no separate number to set.
4. **Not in this version:** swim lanes or detailed flow (use a flow or BPMN diagram), measures or targets, customer requirements, several processes on one page.
