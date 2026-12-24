# Rendering: the hand-drawn look

**Status: look chapter, written for the owner's review.** It is checked against the reference code (`handdrawn.ts` in the
presentation package) and the conformance cases whose names begin `hand-` (each beside its twin `handplain-`, drawn from the same
content without the look). The test `project/tests/ddn/verification/rendering-handdrawn.test.mjs` is written from this chapter only:
it takes the scene of each `handplain-` case, applies the rules below, and the result must be the scene of the `hand-` case.

The look changes **how shapes are drawn and nothing else**. Every position, size, text, route and port is the same as in the plain
drawing; only the outlines are redrawn, a little crooked and twice.

## 1. When it applies

The look is on for a drawn item when its `style.look` is `handdrawn`. The value is found the way every style value is found: what the
element (or its appearance) authors wins; otherwise the value of the view; otherwise the standard value `classic`, which is plain.
The same chain gives two more numbers:

- `style.seed` (a whole number, default **42**): which wobble is drawn. A different seed gives a different, equally repeatable wobble.
- `style.roughness` (default **1**, kept between 0 and 3): how large the wobble is. 0 draws the plain drawing.

The look is applied **once**, to the finished scene of a view, after the colours of a high-contrast or dark theme have been chosen. A
view that a panel or another view embeds is drawn by its own look, not by the look of the page that holds it. Every connector and
element of a view is redrawn the same way, whatever the diagram type; no diagram type needs its own rule.

## 2. What is redrawn and what stays

A **primitive** is one drawn piece of an item: a rectangle, an ellipse or a path. Redrawn: every primitive that has a fill or a stroke
(a fill other than `none`, or a stroke other than `none` with a stroke width other than 0).

Left exactly as it is:

- text, and images;
- everything on the layer `views` (the paper of the view, its title, its banner and its footer line);
- a primitive with the paint key `ddn-decoration` (paper, shadows, attachments);
- a primitive with neither fill nor stroke, and every primitive when the roughness is 0;
- a path that holds a command this chapter does not list (section 5): it stays as drawn.

Arrowheads and other markers are ordinary small filled paths. They are redrawn by the same rules; because the size of the wobble
follows the size of the shape (section 6), a marker 10 wide moves by a fraction of a pixel and keeps its form.

## 3. The random numbers

The generator is **mulberry32**, on 32-bit whole numbers only. From a seed `s` (a whole number from 0 to 2^32 - 1) it keeps one
number `a`, and each call does:

```text
a = (a + 0x6D2B79F5) mod 2^32
t = imul(a xor (a >> 15), a or 1)               imul: the low 32 bits of the product
t = (t + imul(t xor (t >> 7), t or 61)) mod 2^32 xor t
r = (t xor (t >> 14))                           an unsigned 32-bit number
```

(`>>` is a shift right with zeros; every step is kept to 32 bits.) The **unit number** of a call is `(r >> 21) / 1024 - 1`: the 11 top
bits of `r`, which is a number from 0 to 2047, divided by 1024 (exact in binary) minus 1, so from -1 up to just under 1.

Test vector: seed 42 gives `r` = 2581720956, 1925393290, 3661312704, 2876485805, and the unit numbers 0.2021484375, -0.103515625,
0.7041015625, 0.3388671875.

## 4. The seed of one primitive

Items of a view are counted in the order of the scene, from 0 (the item of the view itself, which is never redrawn, is item 0).
A view drawn inside a panel of the drawing (a chart in a dashboard panel, for example) takes the look, seed and roughness of the drawing when it sets none of its own, and its items are counted on, in scene order, with the items of the drawing.
Primitives of an item are counted from 0 in the order of the item, **including** those that stay. For item `i` (of its view) and
primitive `j`, with the view's seed `S`:

```text
seed(i, j) = (S + imul(i + 1, 0x9E3779B1) + imul(j + 1, 0x85EBCA6B)) mod 2^32
```

The seed never depends on text, names or identifiers, so renaming an element changes nothing. Adding an element changes the
numbers of the items after it. For `S = 42`: `seed(0,0)` = 606291014, `seed(1,0)` = 3260726775, `seed(2,3)` = 4065695465.

The **second pass** (section 9) of the same primitive uses the seed `seed(i, j) xor 0xA5A5A5A5`.

## 5. The shape as subpaths

Every primitive is first written as a list of **subpaths**. A subpath is a start point, a list of segments (a **line** to a point, a
**cubic** with two control points and an end point, or an **arc**), and whether it is closed. The constant is `K = 0.5522847498`.

- **Rectangle** `(x, y, w, h)`: start `(x, y)`; lines to `(x+w, y)`, `(x+w, y+h)`, `(x, y+h)` and back to `(x, y)`; closed. When the
  paint has `rx` and `ry` (one of them alone stands for both; each is at most half the width or the height; both above 0), the
  corners are rounded with `rx` and `ry`: start `(x+rx, y)`; line to `(x+w-rx, y)`; cubic with controls `(x+w-rx+K·rx, y)`,
  `(x+w, y+ry-K·ry)` to `(x+w, y+ry)`; line to `(x+w, y+h-ry)`; cubic with controls `(x+w, y+h-ry+K·ry)`, `(x+w-rx+K·rx, y+h)` to
  `(x+w-rx, y+h)`; line to `(x+rx, y+h)`; cubic with controls `(x+rx-K·rx, y+h)`, `(x, y+h-ry+K·ry)` to `(x, y+h-ry)`; line to
  `(x, y+ry)`; cubic with controls `(x, y+ry-K·ry)`, `(x+rx-K·rx, y)` to `(x+rx, y)`; closed. The paint keys `rx` and `ry` are dropped.
- **Ellipse** with centre `(cx, cy)` and radii `rx`, `ry`: start `(cx+rx, cy)`; four cubics with controls
  `(cx+rx, cy+K·ry)`, `(cx+K·rx, cy+ry)` to `(cx, cy+ry)`; `(cx-K·rx, cy+ry)`, `(cx-rx, cy+K·ry)` to `(cx-rx, cy)`;
  `(cx-rx, cy-K·ry)`, `(cx-K·rx, cy-ry)` to `(cx, cy-ry)`; `(cx+K·rx, cy-ry)`, `(cx+rx, cy-K·ry)` to `(cx+rx, cy)`; closed.
- **Path text** is read command by command and written in absolute coordinates. `M` starts a subpath (the points that follow it are
  lines). `L`, `H` and `V` are lines. `C` is a cubic. `S` is a cubic whose first control is the mirror of the last control of the
  previous cubic about the current point (the current point when the previous command was no cubic). `Q` is raised to a cubic: the
  controls are `P + 2/3 (Q - P)` and `E + 2/3 (Q - E)` for the start `P`, the quadratic control `Q` and the end `E`. `A` is an arc, kept
  as written (radii, rotation and the two flags), with its end point. A letter in lower case is the same command with every point
  relative to the current point (for `h` and `v` only the one number). `Z` ends the subpath: when the current point is not the start
  point, a line back to the start is added; the subpath is closed. A number after the last `Z` without a new `M` starts a new subpath
  at the start point. Any other command (`T`, for example) means the primitive stays as it is.

## 6. The size of the wobble

The **extent** `L` of a primitive is the greater of the width and the height of the box around all points of all subpaths (the start
points, the control points and the end points). With the roughness `R` (kept between 0 and 3):

```text
A = R × min(2.5, L / 50)
```

A box 150 wide is wobbled by `A = 2.5` at the most; a line 30 long by 0.6; an arrowhead 10 wide by 0.2. The numbers that follow
are the **vertex amplitude** `0.6·A`, the **line bow** `0.8·A` and the **control amplitude** `0.6·A`, each held down by the length
of the segments (section 7).

## 7. The drawing pass

A pass takes the subpaths, a seed and `A`, and writes new path text. It starts the generator with the seed. The numbers are drawn in
this fixed order, subpath by subpath:

1. the **start vertex**: two unit numbers `(ux, uy)`;
2. for each segment in order: the **end vertex** (two unit numbers) unless the segment ends exactly on the start point of its subpath
   (then it ends on the start vertex and draws no vertex numbers); then the numbers of the segment itself: a line draws two
   (`b1`, `b2`), a cubic four (`u1x`, `u1y`, `u2x`, `u2y`), an arc none.

A **vertex** is the start point or the end point of a segment. Its **offset** is `(ux, uy) × a`, with the amplitude
`a = min(0.6·A, m / 4)`, where `m` is the shortest chord (the straight distance between the two end points of a segment, found with
a square root; chords of length 0 are left out) among the segments that meet at the vertex; with no such chord `a = 0.6·A`. The
moved vertex is `P' = P + offset`.

Each segment, from the vertex `P'` to the vertex `Q'` (the moved points), is written as follows. `P` and `Q` are the points before the
move and `c = |Q - P|`.

- **Line**: a cubic. With `bow = min(0.8·A, c / 5)` and the unit normal `n = (-(Qy - Py), Qx - Px) / c`, the controls are
  `P' + (Q' - P') / 3 + n·b1·bow` and `P' + 2 (Q' - P') / 3 + n·b2·bow`, and the end `Q'`. A line of length 0 stays a line to `Q'`.
- **Cubic**: the controls move with their end vertex and by their own numbers: `c1 + offset(P) + (u1x, u1y)·a_c` and
  `c2 + offset(Q) + (u2x, u2y)·a_c`, with `a_c = min(0.6·A, c / 4)` (0 when `c` is 0), and the end `Q'`.
- **Arc**: the same arc (radii, rotation, flags) to `Q'`. Only the end point moves.

The path text is `M` and the moved start, then the segments (`C x1,y1 x2,y2 x,y`, or `A rx,ry rot large,sweep x,y`), then `Z` for a
closed subpath.

## 8. Lines overshoot

A primitive that is **one straight line** (a path of one subpath, not closed, with one line segment of length above 0, and not on the
layer `relations`) is drawn a little too long at both ends, as a hand draws a ruled line. Before anything else the pass draws two
unit numbers `w0`, `w1`, and moves the start back and the end forward along the line by `(w0 + 1) / 2 · A` and `(w1 + 1) / 2 · A`.
A connector (layer `relations`) is never lengthened, so it still starts and ends on its ports.

## 9. The output

- Every coordinate is **rounded to two decimals, halves upward**: `floor(v × 100 + 0.5) / 100`, written with no trailing zeros and
  with no sign on zero (`-0` is written `0`). Nothing else is rounded during the pass.
- The first path is the primitive redrawn, with its own paint, except that `stroke-linejoin` is `round`, and `stroke-linecap` is
  `round` unless the paint has a dash pattern.
- When the primitive has a stroke, a **second path** follows it at once, drawn in a second pass (the seed of section 4 xor
  `0xA5A5A5A5`, and the overshoot numbers drawn afresh) with the same paint and the fill `none`. A shape with a fill and a stroke is
  therefore two paths; a fill without a stroke is one; a line is two.
- Fills keep their colours; the fill follows the redrawn outline of the first path.
- Nothing else of the item changes: the bounds, the transform, the clip, the hit areas and the order of the primitives (the one
  primitive is replaced by its one or two paths, at its place).

## 10. Worked examples

Each is drawn with `S = 42`, `R = 1`, as primitive 0 of item 1 of its view, so the seed is `seed(1,0)` = 3260726775. The first unit
numbers of this seed are -0.6396484375, 0.19140625, -0.04296875, 0.6416015625, -0.8779296875, 0.451171875, 0.373046875,
0.0224609375.

**A rectangle 150 by 70 at (0, 0)**, paint `fill #ffffff`, `stroke #475569`, `stroke-width 1.2`. `L = 150`, `A = 2.5`, the vertex
amplitude is `min(1.5, 70 / 4) = 1.5`, the bow `min(2, 30) = 2`. The start vertex draws (-0.6396, 0.1914), so the start is
`(-0.96, 0.29)`. The first segment ends at (150, 0): its end vertex draws (-0.0430, 0.6416), so `Q'` = (149.94, 0.96); the line draws
`b1` = -0.8779, `b2` = 0.4512; the normal is (0, 1); the first control is
`(-0.96 + 150.90 / 3, 0.29 + 0.67 / 3 - 0.8779 × 2)` = (49.34, -1.24), and so on. The first path is

```text
M-0.96,0.29C49.34,-1.24 99.64,1.64 149.94,0.96C148.56,23.99 151.52,47.01 150.56,70.03C100.17,69.33 49.77,69.73 -0.62,70.18C-0.41,46.88 0.96,23.58 -0.96,0.29Z
```

and the second path (fill `none`)

```text
M-0.67,0.17C49.88,-1.3 100.44,-1.25 150.99,0.98C150.41,24.26 152.11,47.54 150.95,70.81C100.83,71.93 50.7,72.42 0.57,71.04C0.51,47.42 1.02,23.79 -0.67,0.17Z
```

**A line `M0,0H100`**, paint `fill none`, `stroke #475569`, `stroke-width 1.5`, on the layer `content`. `L = 100`, `A = 2`. The two
overshoot numbers are -0.6396 and 0.1914: the start moves back by `(−0.6396 + 1) / 2 × 2 = 0.36` and the end forward by 1.19, so the
line is from (-0.36, 0) to (101.19, 0) before the wobble. The start vertex then draws (-0.0430, 0.6416) with the amplitude
`min(1.2, 25) = 1.2`, which gives (-0.41, 0.77). The two paths are

```text
M-0.41,0.77C33.1,1.29 66.62,0.65 100.14,0.54
M0.24,0.79C33.51,1.15 66.79,0.34 100.07,-1.18
```

**An ellipse 120 by 60 at (0, 0)**, the same paint as the rectangle. `L = 120`, `A = 2.4`. The start is (120, 30), and each cubic
draws its own end vertex and four numbers. The two paths are

```text
M119.08,30.28C117.81,47.49 93.61,60.96 59.94,60.92C26.21,61.1 1.68,46.02 1.14,29.16C1.59,12.28 26,2.25 60.23,1.3C91.99,2.19 120.46,13.61 119.08,30.28Z
M119.36,30.16C118.1,45.31 95,61.73 60.95,60.95C28.36,61.95 -0.34,44.7 0.41,29.17C-0.09,11.47 26.18,0.54 60.25,0.92C92.31,1.86 120.29,12.96 119.36,30.16Z
```

## 11. The layout is the same

A `hand-` case and its `handplain-` twin have the same items in the same order, the same bounds, transforms and clips for every
item, the same text runs at the same places, and the same widths in `widths.json`. Only the paths of the redrawn primitives differ
(and, for each stroked one, the extra second path). The routes of the connectors are those of the plain drawing, found from the
plain shapes: an ellipse is still an ellipse when the connector is placed, and is redrawn afterwards.

The scenes of the conformance set write numbers with three decimals, so the plain scene that a check starts from is rounded a little
more than the scene the code starts from. A program that checks itself against the cases should treat two path numbers that differ by
0.011 or less as equal, and everything else (the letters of the path, the number of paths, the paint) as exact.

## 12. Limits

- The text is not distorted and not moved: a hand-drawn diagram uses the same font and the same places. A stroke can come nearer to
  text than in the plain drawing (at roughness 1, by at most 3.7 in the cases of the set, 3.25 at roughness 2 in the small table);
  in none of the `hand-` cases does a stroke reach a text box that the plain drawing's strokes do not already reach.
- There is no hatching of fills in this version.
- The picture is not made larger for the wobble: a stroke at the very edge of the picture can be cut by up to 2.5 at 100%.
- A path with a command that is not listed in section 5 is drawn plain (none of the profiles of this version has one).
