# Rendering: Wardley map

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`wardleyMap` in `wardley-map.ts`, with the numbers, the heights and the checks in `profiles/src/wardley.ts`) and the conformance cases whose names
begin `wardley-`. It applies to the profile `wardley.map@1`, whose rules are in `standard/codex/WARDLEY-MAP-RULES.md`. A Wardley map shows **user needs** in a strip at the top and **components** as circles, each placed **where the author put it**:
across at the **evolution** number the author wrote (0 to 1), up and down at the **visibility** number the author wrote or, when none is written, at a **height worked out from the depth of the dependencies**.
**Dependencies** are lines, a **movement** is a dashed arrow to the evolution the author wrote, and four bands at quarters carry the words Genesis, Custom, Product and Commodity.
The picture records what was written and works out **only the heights that were not written** (and the caption). It never recommends anything, never works out a stage from a position and never says that a position proves maturity.
Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the plot is written under it.

## 1. The input

In a view of `wardley.map@1` (no view option):

- An element with the role `object` and `x_wardley.kind` `need` is a **need**; with `x_wardley.kind` `component` it is a **component**. They are taken in the order written, **at most 12 needs and at most 60 components**: the others are not read and are written under the picture.
  Both have `x_wardley.evolution`; a component may have `x_wardley.visibility`.
- A connector with the relation role `assoc` and `x_wardley.kind` `dependency` is a **dependency** from the thing that needs to the thing needed (from a need or a component to a component). With `x_wardley.kind` `movement`, from a component **to the same component**, and `x_wardley.target`, it is a **movement**.
- Every element and every connector may have an `x_wardley.note`.
- An object with no kind or another kind, a connector with no kind or another kind, a dependency whose end is not a need or a component, that ends at a need or that joins a component to itself, a repeated dependency, a movement that is not from a component to itself or whose target does not read, and a second movement of one component are **not drawn**; each is written under the picture (section 11).
- An element with the role `note` is a **note of the drawing** (section 12).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; an empty text is one empty line. `whole(text, s)` is the estimate of the whole text, rounded up.

## 3. The numbers and the caption

- **A number** (an evolution, a visibility or a target) **reads** when it is the digit 0 or 1, optionally a point and one to three digits, and **not more than 1** (a number or a text). It is held as whole **thousandths** (`0.25` is 250, `1` is 1000). It is drawn with the trailing zeros left off (`0`, `0.5`, `0.25`, `1`).
  A number that does not read (negative, above 1, four decimals, an exponent, a word) is an error and is drawn in the table as `not read: <as written>`. An evolution that is not written is drawn `not written`.
- A need or component whose evolution is missing or does not read **has no place on the map**: it is not drawn in the plot, it stands in the table and it is written under the picture, and so is every dependency and movement that ends at it.
- **The caption** is `n needs, c components, d dependencies, m movements` (`1 need`, `1 component`, `1 dependency`, `1 movement`): the needs and components read, the dependencies and movements read (a dependency or movement is counted when it is **read**: a kind that is read, ends that are valid, a target that reads and not a repeat; it is counted even when an end has no place on the map and so it is not drawn, and a movement with a target equal to the evolution is counted too).

## 4. The levels and the heights

- **A need is level 0.** A component is **one level under the deepest thing that needs it**: its level is the length of the **longest chain of dependencies** from a need, and **1** when nothing needs it. `L` is the deepest level of the components (0 when there is none).
- **A dependency that closes a loop.** The dependencies are taken **in the order written**; one whose end already needs its start through the dependencies taken before it is an error, is drawn **dashed** (`4 3`) and is **not used** for the levels. Because of this, the levels always exist.
- **The height of a component** is its written visibility, in thousandths, when it has one that reads; otherwise **`1 - k / (L + 1)`** for level `k`, rounded to a thousandth with **a half rounded up**, by whole numbers: `floor((2000 x (L + 1 - k) + (L + 1)) / (2 x (L + 1)))`.
  A visibility that does not read is an error and the height is worked out. A need always stands at the top: a visibility written on a need is a warning and is not used.

**Worked numbers** (case `wardley-worked`): one need at 0.5; Cup (0.8) and Tea (0.2) are needed by the need, Kettle (0.9) by Tea. Cup and Tea are level 1, Kettle level 2, `L = 2`. The height of level 1 is `floor((2000 x 2 + 3) / 6) = 667`, of level 2 `floor((2000 x 1 + 3) / 6) = 333`.
Six levels (case `wardley-depth-rounding`, `L = 6`, `1 - k / 7`): 857, 714, 571, 429, 286 and 143 (for `k = 1`: `floor((2000 x 6 + 7) / 14) = 857`). Four levels (case `wardley-depth`): `1 - k / 5` is 800, 600, 400 and 200.
A component that two chains reach stands under the deeper one (case `wardley-longest`: Shared is needed by the need directly and by Deeper at level 2, so it is level 3 and not level 1).

## 5. The places

- **Across.** `x = plotX + floor((t x 840 + 500) / 1000)` for an evolution of `t` thousandths: the plot is 840 wide and starts at `plotX = 32 + 72 = 104`. Cup of the worked example (800) stands at `104 + floor((800 x 840 + 500) / 1000) = 104 + 672 = 776`.
- **Up and down.** `y = compTop + floor(((1000 - h) x 440 + 500) / 1000)` for a height of `h` thousandths: the component area is **440 high** and starts at `compTop` (section 6). Height 1 is the top of the area and 0 its bottom.
- A need stands in the strip (section 6) at `cx = x` of its evolution, moved inward until its box touches the plot where it would pass the edge: `cx` is at least `plotX + 64` and at most `plotX + 840 - 64`.
- Nothing is worked out from a position: **the bands are drawn at quarters and are not read from it**, and the table has no column for a stage.

## 6. The caption, the bands and the plot

- The **caption** stands on top: a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6) at `x = 32`, `y = 64`, `28` high and `whole(caption, 13) + 16` wide, the text at 13 bold (weight 600), 8 from the left, baseline 19 down.
- `bandTop = 64 + 28 + 16 = 108`, `plotTop = bandTop + 24 = 132`.
- The four **band headings** are boxes `210` wide and `24` high at `x = plotX + 210 k` (fill `#f1f5f9`, outline `#cbd5e1`, radius 4) with the words `Genesis`, `Custom`, `Product` and `Commodity`, 12 bold, centred, baseline `bandTop + 16`.
- **The strip of needs** is `needBand = 20 + max(28, the height of the tallest need box)` high. A need box is `128` wide and `max(28, 12 + 15 x lines)` high, the title wrapped at `116` at size 12; **`compTop = plotTop + needBand`**, `plotBottom = compTop + 440 + 24`.
- **The plot** is one item `840` wide and `plotBottom - plotTop` high at `(plotX, plotTop)` holding **four bands**, rectangles `210` wide side by side (fills `#f8fafc`, `#f1f5f9`, `#f8fafc`, `#f1f5f9`, outline `#cbd5e1`, 1 wide). In the night theme the theme pass repairs the fills.
- The words on the left, in the gutter: `Height` (11 bold) at `x = 32`, baseline `bandTop + 16`; the ticks `1`, `0.5` and `0` (11, right-aligned at `plotX - 8`) at baselines `compTop + 4`, `compTop + 224` and `compTop + 444`.
- Under the plot, the ticks `0`, `0.25`, `0.5`, `0.75` and `1` (11, centred at `plotX + 210 k`, baseline `plotBottom + 16`) and the words **`Evolution (the author's number from 0 to 1)`** (11, centred at `plotX + 420`, baseline `plotBottom + 32`).

## 7. The needs and the components

- A **need** is a rounded box (radius 8, outline `#475569` 1.5 wide) with the fill `#c8e0f2` (a deep blue `#0a243c` under a dark theme), `128` wide and as high as its text, at `x = cx - 64`, `y = plotTop + 10`. The title is 12, weight 600, centred at `cx`, baseline `y + 6 + 12`, 15 between lines.
  Needs are drawn **at the written evolution, one over another when two have the same**.
- A **component** is a circle of radius **6** (diameter 12; fill `#ffffff`, outline `#1e293b` 1.5 wide, `#e2e8f0` under a dark theme) centred on its place `(cx, cy)`, with its title wrapped at **130** at size 12 beside it. `width` is the widest line by `whole`; the label stands **on the right** (text-anchor start at `cx + 10`) unless `cx + 10 + width` passes the right edge of the plot (`plotX + 840`), when it stands **on the left** (text-anchor end at `cx - 10`).
  The label stands **above the level of the circle**: the first line starts at `top0 = cy - 6 - 15 x lines` (so the last baseline is `cy - 11`), its baseline is `top0 + 12 - 2` and 15 follows between lines; the dashed line of a movement runs along `cy` and never touches the label. Labels are not moved to avoid one another or a line: **positions are the author's**.
- The item of a component is the union of the circle and its label.

## 8. The dependencies and the movements

- A **dependency** is a line (`#475569`, 1.5 wide; a loop-closing dependency is dashed `4 3`) from the thing that needs to the thing needed, drawn **under** the needs and the circles. From a **need** it starts at the middle of the bottom edge of the box, `(cx, y + height)`. From a **component** and to a component it starts or ends at the edge of the circle: with `u` the unit vector from the start centre to the end centre, the start is `centre + 6 u` and the end is `centre - 6 u` (rounded to two decimals).
  A dependency whose end has no place on the map is not drawn.
- A **movement** is a dashed line (`4 3`, `#475569`, 1.5) along the height of the component from `cx + 6 d` to `tx - 2 d`, with `tx = x of the target`, `d = +1` when the target is to the right and `-1` when it is to the left (nothing is judged by the direction), and a filled **arrowhead** with the points `(tx, cy)`, `(tx - 8 d, cy - 4)`, `(tx - 8 d, cy + 4)`. When `|tx - cx|` is at most 6 only the arrowhead is drawn. A movement whose target equals the evolution is counted and listed in the table but **draws no arrow** (a warning).

## 9. The two rule lines

At `y = plotBottom + 32 + 16`, at `x = 32`, size 11 (14 between lines, first baseline `y + 11`), wrapped at `912`: the sentence **`Bands are drawn at quarters; the position is the author's.`** and then **`Height is the visibility the author wrote. Without one it is worked out from the dependencies: needs are at the top, and a component at level k of L levels (its longest chain of dependencies from a need) is at height 1 - k / (L + 1).`**
The item is `912` wide and `14 x lines` high; `16` follow it.

## 10. The table of the elements

A heading `Elements` (15 bold at `x = 32`, baseline 14 down in an item 18 high) and `26` below its top the table. With no need and no component the words `no needs or components` stand instead (13, 24 high).
The columns are `Element`, `Kind`, `Evolution`, `Height` and `Moves to`, `336`, `96`, `100`, `220` and `160` wide (912 in all) from `x = 32`. The header row is `28` high (cells with the fill `#f1f5f9`, outline `#cbd5e1`, radius 4; the words 11 bold, 6 from the left, baseline `28 / 2 + 11 / 3` down).
A row for each need, then each component, in the order written, is `max(28, 12 + 15 x (the most lines of its cells, wrapped at the column width - 12 at size 12))` high; the cells have the fill `#ffffff`, the text is 12 (the title 600), 6 from the left, baseline `6 + 12 + 15 x line - 1` from the top of the row.
The cells: the title (`(no title)` when missing); `Need` or `Component`; the evolution as drawn in section 3; the height (`top` for a need, `0.85 (written)` for a written visibility, `0.75 (level 1 of 3)` for a worked-out height); and `to 0.6` for a component with a movement, empty otherwise. `16` follow the table.

## 11. The lists under the picture

Three lists, each only when it has lines, in this order. A list is a heading (15 bold at `x = 32`, baseline 15 down) and its lines at `x = 44`, size 11, each wrapped at `912 - 24`, 14 between lines and 2 between entries; it is `15 + 6 + (sum of 14 x lines + 2)` high and `16` follow it.

- **Dependencies**: a line `A needs B` for each dependency read, in the order written, with ` (closes a loop: not used for the heights)` added for one that closes a loop.
- **Notes**: a line `Need title: note` for each need with a note, then `Component title: note` for each component, then, in the order written, `Dependency A to B: note` and `Movement of A: note`.
- **Not drawn**: a line for each thing written and not drawn, for example `title: no kind written, so it is not read`, `title: kind service is not read`, `title: no evolution written, so it has no place on the map`, `title: evolution 1.5 is not read, so it has no place on the map`, `title: visibility high is not read, so its height comes from the dependencies`,
  `title: over the limit of 12 needs, so it is not read`, `Dependency A to B: it ends at a need, so it is not drawn`, `Dependency A to B: written twice, the first is drawn`, `Dependency A to B: an end has no place on the map, so it is not drawn`, `Movement of A: no target written, so it is not drawn`, `Movement of A: target soon is not read, so it is not drawn`, `Movement of A to 0.9: written twice, the first is drawn`.

## 12. Notes of the drawing

An element with the role `note` stands to the right of the picture at `x = 32 + 912 + 24`, one under another from `y = 64`, `220` wide, 20 apart, with its own drawing (or a yellow box when it has none).
