# Rendering: causal-loop diagrams

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`causalLoop` in `graph-profiles.ts`, with the loop search, the order and the caption in `profiles/src/causal.ts`) and the conformance cases whose
names begin `causal-` (cases 1972 to 1998). It applies to the profile `causal.loop@1`, whose rules are in `standard/codex/CAUSAL-LOOP-RULES.md`. A causal-loop
diagram is a set of variables as boxes on a circle, a curved arrow for each causal link the author declared, with its sign and, where written, its delay, and
the reinforcing and balancing loops those links form. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. The circle is the one of
`rendering-interrelationship.md` with a larger smallest radius.

## 1. The input

In a view of `causal.loop@1`:

- An element with the role `object` is a **variable**. Its title is its name (a variable with no title is drawn with the words `(no name)`). It may set `x_causal.note` (text).
- A connector with the relation role `assoc` between two variables is a **causal link**, written from the cause to the effect. It may set `x_causal.polarity`
  (`positive`, `negative`, `+` or `-`, compared ignoring capital letters and extra spaces), `x_causal.delay` (text) and `x_causal.note` (text). A link from a variable to itself is
  allowed. A link to something that is not a variable is not drawn, and a link repeated between the same two variables in the same direction is not drawn (the first one
  written is kept); both are written under the picture (section 10).
- An element with the role `note` is a **note** (section 11).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. A number written
"rounded" is rounded to two decimals (a half up) at the place named.

## 2. Counting text

As in `rendering-interrelationship.md`, section 2: a string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`,
0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the
limit; a word is never split; a text with no words is one empty line, which draws nothing.

## 3. The loops (the only derived values)

The links that are drawn and have a polarity are the **readable links**; their sign is +1 (positive, `+`) or -1 (negative, `-`). Number the variables 0, 1, 2... in the order written.

1. The search covers the variables 0 to 39 only (the first 40). Another variable is drawn and is in no loop.
2. A **loop** is a closed path of readable links that visits no variable twice (a link from a variable to itself is a loop of one link). It is written as the numbers of its variables,
   starting at its **lowest** number, for example 2, 5, 3 (2 to 5, 5 to 3, 3 to 2). A loop is found once, never in another starting point.
3. The loops are **ordered**: by the first number; then by the numbers that follow, compared one by one from the left; a sequence that is the beginning of a longer one comes first.
   (So the loop of one link of variable 2 comes before the longer loops that start at 2, and 2, 3 comes before 2, 3, 4.)
4. A loop with an **even** number of negative links (0 included) is `reinforcing`; with an **odd** number it is `balancing`. In the order of rule 3 the reinforcing loops are named R1, R2... and the
   balancing loops B1, B2..., each counted separately.
5. At most **64** loops are listed. The search stops as soon as a 65th loop exists; the list is then the first 64 and `more` is true.

The search itself: for each start s in order, a depth-first walk over the variables above s that follows, from the last variable of the path, its links in increasing order of the variable they
lead to, and steps to a variable only when it is not on the path and the start can still be reached from it without touching the path. Every step therefore leads to at least one loop,
so the work is bounded by the number of loops listed times 40 steps; the walk keeps its own stack and uses no recursion. A reader may use any method that yields the same list (the verification test
uses an enumeration of every ordering of every set of variables).

The **caption** is `v variables, l links, n loops (r reinforcing, b balancing)`: v the variables, l the links drawn (a link with no readable polarity is drawn, so it counts), n the loops listed
(`1 variable`, `1 link`, `1 loop`; when `more` is true the word is `loops listed`). r and b are the numbers of reinforcing and balancing loops listed.

## 4. A variable

A variable is a rounded box (radius 8, fill white, stroke `#64748b`, 1.5 wide). Its width is **140**, or, when its widest word is wider than 124, that word's estimate plus 16 (rounded up). Its title (bold, 13, `#1e293b`,
centred) is wrapped at the width less 16, 17 per line. Its height is the larger of **40** and 16 plus 17 times the number of lines.
The text lines are centred on the centre of the box: the first baseline is the centre's y less 17 x lines / 2 plus 13, less 1, and each later line 17 lower.

## 5. The circle

With n variables, the widest box maxW and the tallest maxH, the radius is R = 0 for n = 1, otherwise the larger of **220** and `ceil((hypot(maxW, maxH) + 40) / (2 sin(pi / n)))`.
The margin M is **80**, or **150** when any variable has a link to itself. The circle's centre is (frame.x + M + R + maxW / 2, frame.y + M + R + maxH / 2). Variable i (counting from 0) has its centre at the angle
-90 degrees + 360 degrees x i / n on the circle (the first at the top, the others clockwise on the screen), each coordinate rounded. The box is centred on it.

## 6. A link between two different variables

Let A and Z be the centres of the two boxes, d their distance, u the unit vector from A to Z and r = (-u.y, u.x) (the right of the way the link goes, on the screen).

- The **control point** is q = the middle of A and Z plus 0.2 x d x r, rounded.
- The curve starts at **p0**, where the line from the centre of A to q leaves the box of A, and ends at **p1**, where the line from the centre of Z to q enters the box of Z (the point of the box edge on that line: the centre plus the direction
  times the smaller of half the width over |dx| and half the height over |dy|, rounded).
- The path is `M p0 Q q p1`: stroke `#64748b`, 1.5 wide, no fill. Its middle point is m = p0 / 4 + q / 2 + p1 / 4, rounded.
- The **arrowhead** points along e = the unit vector from q to p1; its base is b = p1 - 10 e; it is the triangle p1, b + 4 n, b - 4 n with n = (-e.y, e.x) (rounded), filled and stroked `#64748b`.

Two links between the same two variables in opposite directions have their control points on opposite sides of the line (each to the right of its own way), so they are two separate arcs.

## 7. A link from a variable to itself

Let c be the centre and u the direction from the circle's centre to c (for n = 1, straight up: (0, -1)). Let r0 and r1 be u turned by -0.5 and +0.5 radians. The link leaves the box at p0 (the box edge on the line from c along r0) and returns
at p1 (along r1). The path is the cubic `M p0 C c0 c1 p1` with c0 = p0 + 64 r0 and c1 = p1 + 64 r1 (rounded). The arrowhead points along the unit vector from c1 to p1. The middle of the curve is m = (p0 + 3 c0 + 3 c1 + p1) / 8
(rounded); the "side" used in section 9 is u.

## 8. The sign

On every drawn link, a sign is drawn as bold text of size 20, `#1e293b`, centred: **+** for positive, **-** for negative, **?** when the polarity is missing or wrong. Let e be the direction of the arrowhead
and n = (-e.y, e.x), turned round when it points to the same side as p0 - p1. The sign's centre is p1 - 26 e + 13 n (rounded); its baseline is 6 below its centre.

## 9. A delay

A link with a delay has two short parallel bars across its middle m: with t the unit vector from p0 to p1 (for a loop of one link: from c0 to c1) and v = (-t.y, t.x), the bars are the segments from m + g t - 6 v to m + g t + 6 v for g = -3 and g = +3
(rounded), stroke `#1e293b`, 2 wide. When the delay is any text other than the word `delay`, the text is also drawn, size 11, `#1e293b`, wrapped at 110, 14 per line. The text stands on the **left** of the way a link between two variables goes
(away from its bulge; for a loop of one link, outside it): with s the side vector (the left, (u.y, -u.x), or u for a loop of one link), the text's x is m.x + 14 s.x, anchored in the middle when |s.x| is below 0.35,
at its start when s.x is positive and at its end otherwise; the block is above m when s.y is below -0.35 (its bottom 12 above m.y), below m when s.y is above 0.35 (its top 12 below m.y) and centred on m.y otherwise.

## 10. The marks of the loops

The first **12** loops (in the order of section 3) each have a marker: a white circle of radius 14 with the loop's name (bold, 11, centred, baseline 4 below the centre) inside and, around it, an arc of radius 20 that covers
280 degrees, starting at -50 degrees, with a small arrowhead (7 long, 3.5 half-width) at its end. The colour is `#337DB7` for a reinforcing and `#AC6538` for a balancing loop, stroke 1.5. The arc runs **with the clock** when twice the
area of the polygon of the loop's variable centres (the sum of x_i y_(i+1) - x_(i+1) y_i, going round the loop in its order, on the screen) is zero or above, and **against it** when it is below zero.

Where the marker stands: for a loop of one link, 124 beyond the box edge, in the direction u. For the other loops the **centre of the loop** = the mean of the centres of its variables, moved towards the centre of the circle in steps of 10 (at most 30 steps)
until a circle of radius 23 about it touches no variable box and no marker already placed (the first step that is clear; 30 steps when none is). A loop beyond the 12th has no marker and appears only in the table.

## 11. The table, the lines under it, the caption and the notes

Under everything drawn above (the boxes, the curves and the markers), 40 below the lowest of them, at the left edge **left = frame.x + 32**:

- the heading **Loops** (bold, 14), then, 26 lower, either the words `no loops` (13, opacity 0.75) when there is no loop, or the table: a head row 28 high (size 11 bold) and one row for each loop. The table width is the larger of 520 and (the right edge of the drawing less left); the columns are
  **Loop** 64, **Path** (the rest), **Kind** 112 and **Negative links** 116 (right-aligned). A row shows the name (bold), the path (the variable names in the order of the loop, joined by ` to `, ending with the first again; wrapped at the column width less 12, size 13, 17 per line)
  and the kind word, and the number of negative links. A row is 28 high or, if more, 17 per line + 13. Cells have fill white (the head `#f1f5f9`) and stroke `#cbd5e1`, radius 4.
- when `more` is true, 4 below the table, the line `more loops exist than are listed (limit 64)` (bold, 13), 28 high.
- 16 below, the **lines** (size 11, 14 apart, wrapped at the table width, opacity 0.85), in this order: for each variable that has a note `Name: note`; for each link: a note as `A to B: note`, and when it has no readable polarity
  `Link not in any loop, polarity x is not positive, negative, + or -: A to B` (or `no polarity written`); then each link not drawn (`Link written twice, not drawn: A to B, polarity p, delay d: note`, `Link not drawn, an end is not a variable...`);
  then, when there are more than 40 variables, `Not searched for loops (limit 40 variables): the names`.
- 24 below, the caption (section 3) in a strip: width = the caption's estimate at 13 + 16, height 28, rounded 6, fill `#f8fafc`, stroke `#94a3b8`; the text is bold 13, 8 from the left and 19 below the top.

**Notes** (role `note`) stand to the right: at x = (the larger of the drawing's right edge and left + the table width) + 24, from y = frame.y + M down, each 220 wide with its own height (80 when it has none), 20 apart. A note's own drawing is moved by the difference between the place it was drawn at and its new place (text, rectangles and ellipses).

## 12. Colours and dark themes

The fills and strokes above are the day colours. Under the night theme the view repairs the text of each item against its own fill, as in the other chapters; the geometry does not change.

## 13. Worked example

The case `causal-reinforcing`: Customers, Word of mouth and New customers, with the links Customers to Word of mouth, Word of mouth to New customers and New customers to Customers, all positive.

The loops (section 3): the variables are 0 Customers, 1 Word of mouth, 2 New customers; the readable links are 0 to 1, 1 to 2 and 2 to 0, all +1. The only loop starting at 0 is 0, 1, 2; it has 0 negative links (even), so it is
reinforcing and is named R1. No other loop exists (a loop starting at 1 or 2 would repeat the same variables). The caption is `3 variables, 3 links, 1 loop (1 reinforcing, 0 balancing)`.

The boxes (sections 4 and 5): every title fits on one line, so every box is 140 by 40. With n = 3, hypot(140, 40) = 145.6, (145.6 + 40) / (2 sin 60 degrees) = 107.2, which rounds up to 108; the larger of 220 and 108 is R = 220. No variable links to itself, so M = 80. The centre of
the circle is (0 + 80 + 220 + 70, 0 + 80 + 220 + 20) = (370, 320). The centres are Customers (370, 100) (at -90 degrees), Word of mouth (370 + 220 cos 30, 320 + 220 sin 30) = (560.53, 430) and New customers (179.47, 430). The boxes are 140 by 40 around them:
Customers from (300, 80) to (440, 120), Word of mouth from (490.53, 410) to (630.53, 450), New customers from (109.47, 410) to (249.47, 450).

The links (section 6):

| Link | d | control point q | p0 | p1 | sign centre (section 8) |
|---|---|---|---|---|---|
| Customers to Word of mouth | 381.05 | (399.27, 303.11) | (372.88, 120) | (535.11, 410) | (506.64, 404.14) |
| Word of mouth to New customers | 381.06 | (370, 353.79) | (510.53, 410) | (229.47, 410) | (248.78, 388.27) |
| New customers to Customers | 381.05 | (340.74, 303.11) | (204.89, 410) | (367.12, 120) | (376.28, 147.59) |

For the first link: u = (0.5, 0.866), the right-hand vector r = (-0.866, 0.5), the middle of the two centres is (465.27, 265), q = (465.27 - 0.2 x 381.05 x 0.866, 265 + 0.2 x 381.05 x 0.5) = (399.27, 303.11); the line from (370, 100) to q leaves the box of Customers on its bottom edge (y = 120) at x = 372.88, and the line from the centre of Word of mouth to q enters its box on the top edge (y = 410)
at x = 535.11. The path is `M372.88,120Q399.27,303.11 535.11,410`; its arrowhead is `M535.11,410L524.78,406.96L529.72,400.67Z`. The three signs are `+`, bold, size 20.

The marker (section 10): the centre of the loop is the mean of the three centres, (370, 320); it is clear of every box, so it does not move. The polygon (370, 100), (560.53, 430), (179.47, 430) has twice its area (the sum of x_i y_(i+1) - x_(i+1) y_i) of 103,047 + 163,855.8 - 141,153 = 125,749.8, above zero (it runs with the clock), so the arc runs with the clock: it starts at
(370 + 20 cos(-50 degrees), 320 + 20 sin(-50 degrees)) = (382.86, 304.68) and ends after 280 degrees at (357.14, 304.68): `M382.86,304.68A20,20 0 1 1 357.14,304.68`.

The table (section 11): the lowest thing drawn is the bottom of the two lower boxes, y = 450, so the heading Loops stands 40 below it, at y = 490 (its baseline at 504); the table's head row starts at y = 516 (28 high) and its one row at 544. The table is the larger of 520 and (630.53 - 32) = 598.53 wide; the Path column is
598.53 - 64 - 112 - 116 = 306.53 wide. The row reads `R1`, `Customers to Word of mouth to New customers to Customers` (wrapped in two lines at the column width less 12), `reinforcing`, `0`. The caption strip is 24 below the table.

The verification test `project/tests/ddn/verification/rendering-causal-loop.test.mjs` recomputes these numbers from this chapter and looks for them in the committed scene.

## 14. Not drawn

There is no simulation, no strength of a link and no stock or flow. No loop is called good, bad, dominant or stable, and a diagram that has no loop is drawn with the words `no loops` and has no diagnostic.
Conformance cases 1972 to 1998 exercise every rule above; their titles say which.
