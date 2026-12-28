# Rendering: procurement flow

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`procurementFlow` in `procurement-flow.ts`, with the lists, the scores and the checks in `profiles/src/procurement.ts`) and the conformance cases whose names
begin `procurement-`. It applies to the profile `procurement.flow@1`, whose rules are in `standard/codex/PROCUREMENT-FLOW-RULES.md`. A procurement flow shows a buying flow from left to right in five
columns: the **needs**, the **sourcing plan** for each, the **alternatives** that were considered with an **evaluation matrix** (alternatives as columns, criteria as rows with weights, the authored scores and a weighted score for each alternative),
the **supplier handoffs** and the **status of the orders** that came back, each with the date it is as of. The picture records what was written and works out **only the weighted scores** (and the total of the weights and the caption).
It never names a winner, never ranks or highlights an alternative, places no order and never compares a date with today. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a text that has no place in a column is written under it.

## 1. The input

In a view of `procurement.flow@1` (no view option):

- An element with the role `object` and `x_procurement.kind` `need`, `plan`, `alternative` or `criterion` and written outside every handoff is a **need**, a **plan**, an **alternative** or a **criterion**. They are taken in the order written.
  A plan has `x_procurement.need` (the title of the need it is for). A criterion has `x_procurement.weight` and `x_procurement.scores` (text `Alternative=number, Alternative=number`).
- An element with the role `container` is a **handoff** (its `x_procurement.kind`, when written, is `handoff`); its title is the supplier or handoff name, `x_procurement.alternative` the title of the alternative it follows.
  An element with the role `object` and kind `order` written **inside** a handoff is an **order** of that handoff (the first handoff that lists it holds it): its title, `x_procurement.status` and `x_procurement.as_of`.
- Every element may have an `x_procurement.note`.
- An object with no kind, an object with another kind, an order outside every handoff, a need, plan, alternative or criterion inside a handoff and an object listed by an object are **not read**; each is written under the picture (section 9).
- An element with the role `note` is a **note of the drawing** (section 10).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.
Titles, and the references to them (`need`, `alternative`, the names in `scores`), are compared ignoring capital letters and the amount of white space; the first element with that title is meant.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text.

## 3. The numbers, the scores and the caption

- **A number** (a weight or a score) is written as a number or as text and **reads** when it is up to four digits, optionally a point and one or two digits, and at most 1000. It is held as whole **hundredths** (`3.5` is 350). It is drawn with the trailing zeros left off (`3`, `3.5`, `0.25`).
  A number that does not read (negative, three decimals, over 1000, not a number) is an error, is drawn as `not read` and is written under the picture.
- **The weighted score of an alternative.** With `W` the weight and `S` the score of the alternative on a criterion, both in hundredths: `N = sum(W x S)` over the criteria, `D = sum(W)`. The weighted score in hundredths is `floor((2 N + D) / (2 D))`:
  the sum of weight x score divided by the sum of the weights, **rounded to the nearest hundredth, a half rounded up, by whole-number arithmetic**. It is drawn with two decimals (`3.90`).
  It is **n/a** (drawn `n/a`) when a criterion has no weight or a weight that does not read, when the alternative has no score or a score that does not read on any criterion, when there is no criterion, or when `D` is 0. A value that is missing or does not read is never taken as 0 and never left out of the sum.
- **The total of the weights** is `D`, drawn with the trailing zeros left off, when every criterion has a weight that reads; otherwise `n/a`.
- **A score cell that was not written is blank, never zero.**
- **The caption** is `n needs, a alternatives, c criteria, o orders` (`1 need`, `1 alternative`, `1 criterion`, `1 order`): the numbers of needs, alternatives and criteria, and the orders drawn in a handoff.
- **An order chip** reads its title and, on a second line, `status, as of date` (for example `shipped, as of 2026-12-10`). A status that is missing reads `status not written`, one that is not one of the seven words reads `status not read: <as written>`; a date that is missing reads `date not written`, one that is not a real calendar date reads `date not read: <as written>`.
  The calendar is exact (months of 28 to 31 days, leap years by the rule of four, hundred and four hundred). **A date is never compared with today.**

**Worked numbers** (case `procurement-worked`): weights 5, 3 and 2 for the criteria Fit of the price, Delivery time and Service cover. Hartley Machines scores 4, 3 and 5, Brennan Catering 3, 4 and 4, Dunmore used sale 5, 2 and 1 (in hundredths 500, 300, 200 against 400, 300, 500 and so on).
Hartley Machines: N = 500 x 400 + 300 x 300 + 200 x 500 = 390000, D = 1000, `floor(781000 / 2000) = 390`: **3.90**. Brennan Catering: 500 x 300 + 300 x 400 + 200 x 400 = 350000: **3.50**. Dunmore used sale: 500 x 500 + 300 x 200 + 200 x 100 = 330000: **3.30**. The total of the weights is 10.
The three columns are drawn the same way, in the order written; the picture says nothing about which is higher.
A half (case `procurement-rounding`): weights 1 and 1, scores 3.01 and 3.02: N = 100 x 301 + 100 x 302 = 60300, D = 200, `floor(120800 / 400) = 302`: **3.02**; scores 4 and 0.25: N = 42500, `floor(85200 / 400) = 213`: **2.13**.
Case `procurement-rounding-two`: weights 1 and 2, scores 4 and 3.5: N = 100 x 400 + 200 x 350 = 110000, D = 300, `floor(220300 / 600) = 367`: **3.67**.

## 4. The sizes

Five columns, left to right, `x` of the first at 32, a gap of `36` between neighbours.

- `w1 = max(150, 12 + widest(each need title, 13))`.
- `w2 = max(150, 12 + max(widest(each plan title, 13), widest(each plan line, 11)))`, the plan line being `For need: <need>`, or `need not written`.
- `w3 = max(240, matrixW)` when a matrix is drawn (section 7), else 240.
- `w4 = max(150, 12 + max(widest(each handoff title, 13), widest(each handoff line, 11)))`, the handoff line being `Follows: <alternative>`, or `alternative not written`.
- `w5 = max(190, 12 + max(widest(each handoff title, 11), widest(each order title, 12), widest(each order line, 11)))`.
- `colX(k+1) = colX(k) + w(k) + 36`. The picture is `wide = colX(5) + w5 - 32` wide (the notes lists use it).

## 5. The caption and the headings

- The **caption** stands on top: a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6) at `x = 32`, `y = 64`, `28` high and `whole(caption, 13) + 16` wide, the text at 13 bold, 8 from the left, baseline 19 down. The headings start at `y0 = 64 + 28 + 16 = 108`.
- The **headings** are `Need`, `Sourcing plan`, `Alternatives and evaluation`, `Supplier handoff` and `Order status`, each a box as wide as its column (fill `#f1f5f9`, outline `#cbd5e1`, radius 4), the text wrapped at `w - 12` at size 13 bold, 6 from the left, baseline `6 + 13` below the top and 17 between lines.
  All five are `headH = 12 + 17 x (the most lines of any heading)` high.
- **An arrow** stands in each gap between two headings: from `x = right edge + 8` to `x = right edge + 36 - 8 - 5` at the middle of the headings (`y0 + headH / 2`), line `#475569`, 1.5 wide, with a filled triangle head (points `(bx - 6, my - 4)`, `(bx, my)`, `(bx - 6, my + 4)` where `bx` is the right end, `my` the middle).
  The arrows only show the order of the columns; no arrow joins single cards.
- The body starts at `bodyTop = y0 + headH + 12`.

## 6. The cards

A **card** (a need, a plan or a handoff) is a rounded box (fill `#ffffff`, outline `#94a3b8`, radius 4, 1 wide) as wide as its column, `max(32, 12 + 17 x (lines of the title at w - 12, size 13) + 14 x (lines of the second text at w - 12, size 11))` high. A title that is missing reads `(no title)`.
The title is 13 bold, 6 from the left, baseline `6 + 13` below the top, 17 between lines; the second text is 11, baseline `6 + 17 x (title lines) + 11` below the top, 14 between lines. Cards of a column follow each other from `bodyTop`, **8** apart, in the order written.

## 7. The matrix

It is drawn when at least one criterion or one alternative is written. It starts at `x = colX(2)`, `y = bodyTop`.

- `critW = max(110, 12 + max(widest('Criterion', 12), widest('Weighted score', 12), widest(each criterion title, 12)))`.
- `weightW = max(60, 12 + max(widest('Weight', 12), whole(each weight text, 12), whole(the total of the weights or n/a, 12)))`.
- `altW = max(76, 12 + max(widest(each alternative title, 12), whole(each score text, 12), whole(each weighted score, 12)))`: **one width for every alternative column**.
- `matrixW = critW + weightW + altW x (number of alternatives)`. The alternative `i` starts at `x = colX(2) + critW + weightW + i x altW`, in the order written.
- **The heading row** is `max(28, 12 + 15 x (the most lines of an alternative title at altW - 12, size 12))` high (one line at least): the cells **Criterion** (`critW` wide), **Weight** (`weightW`) and one for each alternative, all with the fill `#f1f5f9` and the outline `#cbd5e1`, radius 4.
  The words Criterion are 12 bold, 6 from the left, baseline `6 + 12`; Weight and the alternative titles are 12 bold, centred, the titles starting at baseline `6 + 12` with 15 between lines.
- **A criterion row** is `max(28, 12 + 15 x (lines of the title at critW - 12, size 12))` high. The first cell has the fill `#f1f5f9` and the title (12, weight 600, 6 from the left, baseline `6 + 12`, 15 between lines); the weight cell and the score cells have the fill `#ffffff`, their text (12) centred, baseline `row height / 2 + 4` below the top of the row.
  A weight that was not written and a score that was not written are blank cells. One that does not read says `not read`.
- **The weighted row** (when there is a criterion) is `32` high: every cell has the fill `#f1f5f9` (the same as the heading cells, so that a dark theme repairs it with them) and the outline `#94a3b8` 1.5 wide, heavier than the other cells; the words Weighted score are 12 bold at 6 from the left, the total of the weights and the weighted scores are 12 bold centred, baseline `16 + 4`.
  **Every alternative has the same fill and the same type**: the row never marks a highest or a lowest.
- **The formula line** under the matrix, 6 below it: `Weighted score: the sum of weight x score divided by the sum of the weights, to two decimals; n/a when a weight or a score is missing or not read. No alternative is ranked or chosen.`, wrapped at `w3 - 12`, size 11, 14 between lines, the first baseline `6 + 11 + 2` below the end of the matrix.

## 8. The orders

In the column Order status, from `bodyTop`, for each handoff in the order written: a **group heading**, the handoff title wrapped at `w5 - 12` at size 11 bold (6 from the left, baseline `11` below the top, 14 between lines), `14 x lines + 4` high; then a **chip** for each order of the handoff in the order written, `6` apart.
A chip is `max(36, 12 + 15 x (lines of the title at w5 - 12, size 12) + 14 x (lines of the order line at w5 - 12, size 11))` high and `w5` wide, radius 8, outline `#94a3b8` 1 wide. The title is 12 bold (baseline `6 + 12`, 15 between lines); the order line is 11 (baseline `6 + 15 x (title lines) + 11`, 14 between lines).
The fill is one ramp by stage: `planned` 0 percent, `requested` 20, `ordered` 40, `shipped` 60, `received` 80, `closed` 100, each channel a straight line from the 0 colour to the 100 colour, rounded: light theme `(200, 224, 242)` to `(102, 163, 210)`, dark theme `(10, 36, 60)` to `(42, 110, 163)`.
`cancelled` has the fill white and a dashed outline (`4 3`). In the night theme the theme pass, not this chapter, turns a white fill into `#394b63` and repairs the text colour; the shaded fills of the ramp are replaced by the dark ramp given here. A chip whose status is missing or does not read is white. The status word is always written, so the shade is never the only carrier; it is a stage, not a judgement. After the last chip of a handoff another `6`.

## 9. The lists under the picture

`ly = (the lowest bottom of the five columns) + 16`, the bottoms being the end of the last card plus 8, the end of the last chip plus 6 plus 6, the end of the formula, and `bodyTop` for a column with nothing. Two lists, each only when it has lines, in this order:

- **Notes**: a line `Kind title: note` for each note, in the order needs, plans, alternatives, criteria, then for each handoff its note and the notes of its orders (kinds written `Need`, `Plan`, `Alternative`, `Criterion`, `Handoff`, `Order`).
- **Not drawn**: a line for each thing written and not drawn: an element not read (`title: no kind written, so it is not read`, `kind supplier is not read`, an order outside every handoff and so on), a weight, a score part or a score that does not read, an alternative scored twice. A handoff written with another kind reads `title: kind group is not read`; a score part names the whole part as written (`Nobody=3`), and a second score for an alternative reads `title: the second score Name=5 is not read (written twice)`.

A list is a heading (15 bold at `x = 32`, baseline 15 down) and its lines at `x = 32 + 12`, 11, each wrapped at `wide - 24`, 14 between lines and 2 between entries; it is `15 + 6 + (sum of 14 x lines + 2)` high and `16` follow it.

## 10. Notes of the drawing

An element with the role `note` stands to the right of the picture at `x = 32 + wide + 24`, one under another from `y = 64`, `220` wide, 20 apart, with its own drawing (or a yellow box when it has none).
