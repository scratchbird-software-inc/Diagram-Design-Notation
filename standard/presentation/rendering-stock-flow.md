# Rendering: stock-and-flow diagrams

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`stockFlow` in `graph-profiles.ts`, with the model, the simulation and the checks in `profiles/src/stockflow.ts` and the expressions in `profiles/src/expression.ts`) and the conformance cases whose
names begin `stock-` (referred to by their names; the numbers are those of the set). It applies to the profile `stock.flow@1`, whose rules are in `standard/codex/STOCK-FLOW-RULES.md`. A stock-and-flow diagram
shows **stocks** (boxes), **clouds** (outside sources and sinks), **flows** (pipes with a valve), **auxiliaries** and **constants** (circles), and the numbers a **fixed-step RK4 simulation** of the rates the author wrote gives:
a result table and one small line plot for each stock. The picture states what was written and what the integrator computed and **nothing else**: it is no forecast, and the caption says so in the words of the method.
Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `stock.flow@1`:

- The view options `step`, `horizon` (numbers above zero) and `report_every` (a whole number of at least 1, optional); see the rules for what is required.
- An element with the role `object` is read by its `x_stock.kind`: `stock`, `cloud`, `auxiliary` or `constant`. Its **title** is the name drawn (a stock, an auxiliary or a constant with no title is drawn `(no name)`; a cloud with no title draws no
  name). `x_stock.initial` (stock), `x_stock.value` (constant), `x_stock.formula` (auxiliary), `x_stock.symbol`, `x_stock.unit` and `x_stock.note` are described in the rules. An element with no kind, with an unknown kind or with
  the kind `flow`, and an element written inside another element, are **not drawn as elements**: each is written under the picture (section 10), with the fields written on it.
- A connector with the relation role `assoc` between a stock or a cloud and a different stock or cloud (not two clouds) is a **flow**, from the element it takes from to the element it gives to. Its `x_stock.rate`, `x_stock.name`, `x_stock.unit`
  and `x_stock.note` are described in the rules. Any other connector is not drawn and is written under the picture.
- An element with the role `note` is a **note of the drawing** (section 11).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. A number written "rounded" is rounded to two decimals (a half up) at the place named.
**A number drawn from the model** (an initial value, a constant, a result, a limit of a plot) is written with **6 significant digits** (the module `expression.ts`, `formatNumber`: trailing zeros dropped, no exponent from 1e-6 up to 1e15, a plain minus sign, never `-0`).
A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words is one empty line.
`widest(text, s)` is the estimate of the widest word, rounded up. `whole(text, s)` is the estimate of the whole text, rounded up.

## 3. The simulation, as drawn

The model, the equations, the steps, the right-hand side f and one RK4 step are in the rules (`STOCK-FLOW-RULES.md`, "The derived values"); the picture only draws their results.

- The **caption** is `simulated, RK4, step s, horizon h, n steps` (`1 step`), with s and h to 6 significant digits, when the simulation ran; otherwise `not simulated`.
- The simulation runs **only when nothing is missing or wrong**: every error and every missing value of the checks (including the options and an expression that could not be computed) stops it, and the section **Not simulated** (section 10) lists the reasons.
  Then no table and no plot is drawn; the boxes, pipes and circles are.
- The **rows of the result table** are the steps 0, r, 2r... and the last step n, where r is `report_every` (or `max(1, ceil(n / 10))` when it is not written); the last step is written once.
- The **points of a plot** are the steps 0, k, 2k... and the last step n, where k is the **smallest** whole number for which at most 200 points are drawn. A point is (k x step, value of the stock at that step).

## 4. A stock and a cloud

A **stock** is a rounded box (radius 4, fill white, stroke `#64748b`, 1.5 wide). Its text, centred on the box, is, from the top: the **title** (bold 13, line 17), the **value line** `initial V U` (12, line 15; V the initial value to 6 significant digits, U the unit if written;
nothing when the initial value is missing), and the **symbol line** `symbol X` (11, line 14, drawn at 75 percent opacity) when the symbol is written or taken from the title and is **not** equal to the title. Its width is the larger of **140** and the widest word of any of the lines plus 16 (16 = 2 x 8);
the lines are wrapped at the width less 16. Its height is the larger of **56** and 16 plus the lines.

A **cloud** is the outline of a cloud (a fixed path of 55 by 45, scaled from the 24 by 24 outline of a cloud by 2.5; fill `#f1f5f9`, stroke `#64748b`, dashed 5 3, 1.5 wide) with its title, when written, **under** it (11, line 14, centred, wrapped at the width less 8). Its width is the larger of **56** and the widest word of the title (11) plus 8;
its height is **45** plus, when there is a title, 4 plus 14 per line. The cloud itself is 56 by 45 wide, centred on the width; that rectangle is its **shape** (where pipes meet it).

## 5. The layers and the columns

Take the stocks and the clouds in the order written; take the flows in the order written. A flow whose two ends are not both among them (section 1) is not part of the picture.

1. **Walk** the stocks and clouds in the order written, depth first: from a node follow its flows in the order written. A flow that leads to a node that is still being walked (on the path of the walk) **closes a cycle** and is set aside for the layers.
2. **Layer.** Take the nodes in the reverse of the order in which their walks finished. A node with no flow into it (not set aside) is in layer 0; any other node is in the layer after the **latest** layer of the nodes its flows come from (the longest path).
3. **A column** is a layer; there are `columns` of them. The nodes of a column stand one under the other **in the order written**, 28 apart, the tops at the same y (section 6); each node is centred in the column, whose width is the widest of its nodes.
4. A flow is **direct** when its end lies in the layer after its start's; otherwise (it skips a column, goes back, or stays in the column) it **goes round** (section 7).

## 6. Where everything stands

- The **caption strip** is at x = 32, y = 32, 28 high and `whole(caption, 13) + 16` wide: a rounded box (radius 6, fill `#f8fafc`, stroke `#94a3b8`, 1 wide) with the caption (bold 13) at x + 8, y + 19.
- The diagram starts at **y = 32 + 28 + 24 = 84**.
- **Gaps.** There are `columns + 1` gaps: gap 0 before the first column, gap k (0 < k < columns) between column k - 1 and column k, gap `columns` after the last. A gap is **24** wide at either end and **64** wide between columns, plus **18** for each pipe that uses the gap (section 7).
- The first gap starts at x = 32; each column starts where the gap before it ends, and the next gap where the column ends. A node is centred in its column.
- The tops of the nodes of a column: the first at y = 84, and each next one at the bottom of the one before it plus 28. `colBottom` is the lowest bottom of all columns.
- **Lanes**: the first lane is at `y = colBottom + 24` and each next one is 28 lower.
- Under all that: the circles (section 8), the table of flows (section 9), the results and the plots (section 9), the lists (section 10); each block is introduced by a **heading** (bold 14, text 18 high) 24 below what is above it, with 8 between the heading and its block.

## 7. A pipe

A pipe is the route of one flow: a line of two widths (10 wide, stroke `#94a3b8`, and over it 6 wide, stroke `#e0f2fe`, rounded to two decimals), an **arrowhead** at its end (a triangle, tip at the end, 10 long, 10 wide, fill and stroke `#64748b`), a **valve** and a **tag**.

- **Ports.** On the right side of the **shape** of a node, the flows that leave it, in the order written, are spread evenly: the j-th of m (counting from 1) at `y = shape.y + shape.height x j / (m + 1)`, at x = right edge of the shape. On the left side the flows that enter it likewise.
- A **direct** pipe is the straight line from the port of its start to the port of its end.
- A pipe that **goes round** leaves its start by its right port, goes right to a **channel** in the gap after its start's column, goes down to its **lane**, goes along the lane to a channel in the gap before its end's column, goes up to the height of its end's port and right into it. The channels of a gap are 18 apart, the first 18 from the left edge of the gap, in the order the pipes are written (a pipe that goes round uses one channel in each of its two gaps).
  Lanes are given in the order the pipes are written.
- The route is drawn to 9 before the end (the arrowhead covers the last 10). The **valve** is two triangles that meet at the middle of the pipe (the middle of the line of a direct pipe, the middle of the lane of a pipe that goes round): the points are the middle, and the middle plus 8 along the pipe and plus or minus 6 across it, and the same minus 8 along it; fill and stroke `#1e293b`.
- The **tag** is a circle of radius 11 (fill white, stroke `#64748b`, 1.2 wide) with the text `F1`, `F2`... (the number of the flow in the order written; bold 11, centred, baseline 4 below the centre), 20 from the valve on the side of the pipe that points up.

## 8. The auxiliaries and the constants

Under the diagram (heading **Auxiliaries and constants**), in the order written, left to right, from x = 32, 24 apart, in rows: a new row starts when an item would reach past the width of the diagram (at least 520); the rows are 16 apart.
An **auxiliary** is a circle (fill `#f1f5f9`, stroke `#64748b`, 1.5 wide) and a **constant** a circle with a dashed outline (4 3, fill white). The title (bold 13, line 17, centred) is wrapped at 120; the diameter is the larger of **72**, the widest line plus 28 and 17 x lines plus 28.
Under the circle (4 below it, 11, line 14, centred, 85 percent opacity) stand: for an auxiliary `= formula`, then its unit; for a constant `= value unit` (the value to 6 significant digits); then `symbol X` when the symbol is not the title. The item is as wide as the circle or its widest line.

## 9. Tables and plots

- **The flows** (heading **Flows**): a table with the columns Flow, From, To, Rate and Unit, at least 140, 130, 130, 220 and 100 wide, each also at least as wide as its widest word plus 12. The header row is 24 high (cells: rounded box radius 4, fill `#f1f5f9`, stroke `#cbd5e1`; bold 11); a row is the larger of 24 and 12 plus 15 per line (12, wrapped at the column less 12;
  the first column bold). A row is `F1 name`, the title of the start (a cloud with no title is `cloud`), the title of the end, the rate as written and the unit as written.
- **The results** (heading **Results**): the columns `step` and `time` (left aligned) and one for each stock (right aligned, the heading is the title and `(unit)`), 24 high rows; a column is as wide as its widest text plus 12 (at least 48, 64 and 88). A stock column's heading wraps at its width less 12 (11, bold).
  The numbers are 12. The header is as high as 12 plus 14 per line, at least 24.
- **The plots**, 16 below the table, three in a row, 16 apart. A plot panel is a rounded box (radius 4, fill white, stroke `#cbd5e1`) at least 280 wide (wider when its widest title word or its range lines need it) with, from the top, 8 of padding: the **title** (the title of the stock and `(unit)`; bold 12, line 15), the **range line**
  `value min to max` (11, 4 below the title), the **plot area** (a rectangle 248 by 100, fill `#f8fafc`, stroke `#cbd5e1`, centred in the panel, 6 below the range line) and, 6 below it, the line `time 0 to H` (11); 8 of padding below. The **line** (stroke the first colour of the palette, 1.5 wide, no fill) goes through the points mapped to the area:
  `x = area.x + t / H x 248` and `y = area.y + 100 - (v - min) / (max - min) x 100` (half height when min equals max), rounded.

## 10. The lists under the picture

Three lists, each with a bold 14 heading, in this order and only when it has lines: **Not simulated** (the reasons: each check that is an error or a missing value, in the order found; or `No stock is written`), **Notes** (the `x_stock.note` of each element and flow, `Name: text`) and **Not drawn** (each thing that has no place in the picture, with the fields written on it).
Lines are 11 on 14, wrapped at the width of the picture less 16 (the width of the picture is the widest thing drawn so far, at least 520).

## 11. Notes of the drawing

Elements with the role `note` stand to the right of everything drawn, 24 from the widest right edge, from y = 32 down, 220 wide, 20 apart.

## 12. The worked case

Case `stock-worked` (the gallery example: Rabbits, a cloud on each side, step 0.5, horizon 10, a row every 5 steps). All numbers are before the viewer's own translation of 0 across and 32 down, which each item of a scene carries in its `transform`.

- Caption `simulated, RK4, step 0.5, horizon 10, 20 steps`: `whole = 328` for 13 bold text plus 16 is 364 wide; the strip is at (32, 32), 364 by 28; its text at (40, 51).
- Three layers, so three columns and four gaps of 24, 64, 64 and 24. The clouds are 56 by 45, the stock 140 by 63 (title 17, `initial 100` 15 and `rabbits` 15, plus 16: the text `initial 100 rabbits` is wider than the 124 left inside the box, so the unit goes on a second line).
  The columns start at x = 56, 176 and 380; the nodes start at y = 84.
- Ports: F1 leaves the left cloud at (112, 106.5) and enters the stock at (176, 115.5); F2 leaves the stock at (316, 115.5) and enters the right cloud at (380, 106.5). The valves are at (144, 111) and (348, 111); the tags are 20 above them, at (146.79, 91.19) and (345.21, 91.19).
- The table has the rows for steps 0, 5, 10, 15 and 20: 100, 163.114, 232.398, 290.732 and 329.84 (the first step by hand is in the rules: 111.376857). The plot has 21 points over the 248 by 100 area, the range line is `value 100 to 329.84` and the time line `time 0 to 10`.

The verification test `rendering-stock-flow.test.mjs` recomputes these numbers from this chapter and the rules, with a layout model and an RK4 of its own, and finds them in the committed scene.
