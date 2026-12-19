# Rendering: strategy maps

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`smapMap` in `graph-profiles.ts`, with the counts and the checks in `profiles/src/smap.ts`) and the conformance cases whose names begin
`smap-` (cases 953 to 970). It applies to the profile `smap.map@1`, whose rules are in `standard/codex/SMAP-RULES.md`. A strategy map is a set of
objectives placed in named perspectives (horizontal bands), with an arrow for each hypothesis the author wrote ("we believe achieving A helps achieve B").
Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `smap.map@1`:

- An element with the role `container` is a **perspective**. It sets `x_smap.kind` to `perspective`. Its members (the elements written indented under it) are the
  objectives it holds, in the order written.
- An element with the role `object` is an **objective**. It sets `x_smap.kind` to `objective`, and may set `x_smap.owner` and `x_smap.note` (text). An objective that
  no perspective holds is **loose** (section 4).
- A connector with the relation role `sysml.trace` between two objectives is a **hypothesis**. It is written from the objective believed to help to the objective
  it helps. It may set `x_smap.hypothesis` (the belief in words) and `x_smap.strength` (the author's own word, as written). A hypothesis from an objective to
  itself, a hypothesis to something that is not an objective, and a hypothesis repeated between the same two objectives in the same direction (the first one written is kept) are not drawn
  and not counted.
- An element with the role `note` is a **note** (section 10).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at
`x = 32`, which is more than the margin of 20 the view keeps, so the view never has to move it (open point 2). The primitives are not moved.

## 2. Counting text

As in `rendering-interrelationship.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a space, `i`,
`l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a word is added to the line
while the estimate of the line is no more than the limit; a word is never split; a text with no words is one empty line, which draws nothing.

## 3. The size of a box

Every objective box is **184** wide. The padding is **10**, so the limit for text is `184 − 2 × 10 = 164`. The title is wrapped at size 13 (line height 17) into `t` lines. The details
are `Owner: ` and the owner (when there is one) and the note (when there is one); each is wrapped at size 11 (line height 14), together `k` lines. The height is
`max(56, 10 + 17 × t + (4 + 14 × k when k > 0) + 10)`. Boxes in one row of a band all take the height of the tallest of them (section 4).

## 4. The bands

The first band's top is `firstTop = 100`: the note under the title is at `y = 64` and is 20 high (section 8), and there are 16 below it. The bands are stacked top to bottom in the order
written, **40** apart (`BAND_GAP`). A band is always `bandW` wide, the same for every band, where `cols = min(4, the largest number of objectives held by one band)` (at least 1) and
`bandW = 148 + 16 + cols × 184 + (cols − 1) × 48 + 16`. The band starts at `x = 32`.

- The **label column** is the left 148 of the band. A thin rule 1 wide, `#cbd5e1`, is drawn from the band's top to its bottom at `x = 32 + 148`. The perspective's title is wrapped at size 14
  (line height 18) with the limit `148 − 24 = 124` into `u` lines, drawn at `(32 + 12, top + 24 + 18 × j)` for line `j`, size 14, weight 600.
- The **objectives** are in rows of at most **4** (`PER_ROW`): the first four in the first row, the fifth to the eighth in the second, and so on. Objective `c` of a row (from 0) has its box at
  `x = 32 + 148 + 16 + c × (184 + 48) = 196 + 232 c`. The first row's top is `top + 16`; each next row's top is the one before plus its height plus **48** (`GAP_Y`).
- The **height** of a band is `max(72, 24 + 18 × u, 16 + the sum of the row heights + 48 × (rows − 1) + 16)`. A perspective with no objectives is therefore 72 high (or higher when its label needs it).
- An objective listed by no perspective is **loose**. The loose objectives, in the order written, stand in one more band after the last perspective, drawn the same way but with the title
  `No perspective` and a dashed outline (`6 4`); it is not a perspective and is not counted as one. When there are no loose objectives there is no such band.

Band `i` is a rounded rectangle `(32, top, bandW, height)`, corner radius 6, filled `#f1f5f9` (the loose band `#ffffff`), outlined `#94a3b8`, 1 wide.

## 5. An objective box

The box is a rounded rectangle, corner radius 8, filled `#ffffff`, outlined `#64748b`, 1.5 wide. Every box is drawn alike: **nothing is coloured, ranked or marked** as a cause, a driver,
an effect or an outcome. The text is drawn from the top down, the cursor `c` starting at `y + 10`: title line `j` at `(x + 10, c + 13 + 17 × j)`, size 13, weight 600; then
`c = c + 17 × t`; the details, line `j`, at `(x + 10, c + 4 + 11 + 14 × j)`, size 11, opacity 0.7.

## 6. The arrows

Each hypothesis is drawn once, in the order written, **behind** the boxes. Let `A` be the box of the objective believed to help and `Z` the box of the objective it helps, with centres `ca` and `cz`.
An **edge point** of a box toward a point `t` is where the line from the box's centre to `t` leaves the box: with `(dx, dy) = t − centre`, `s = min((92) / |dx|, (height / 2) / |dy|)` (an infinite term
when the denominator is 0) and the point is `centre + s × (dx, dy)`, rounded to two decimals.

- The arrow runs from the edge point of `A` toward `cz` to the edge point of `Z` toward `ca`: `M p0 L p1`, 1.5 wide, `#64748b`, no fill. The unit direction is `d = (p1 − p0) / |p1 − p0|`.
- When `Z` also has a hypothesis to `A` (one each way), both arrows are moved **6 to the right of the way they go**: `u` is the unit vector from `ca` to `cz` and both `p0` and `p1` are moved by `6 × (−uy, ux)`
  (the point is rounded again to two decimals). The two arrows run side by side, 12 apart.
- The **arrowhead** is at the helped end only: a filled triangle (fill and outline `#64748b`, 1 wide) with the tip at `p1`, `b = p1 − 10 d` and the two corners `b ± 4 × (−dy, dx)`, in the order tip,
  `(bx − 4 dy, by + 4 dx)`, `(bx + 4 dy, by − 4 dx)`, each rounded to two decimals.

The arrows are not routed: an arrow may pass behind a box that lies between its ends and may cross other arrows. A hypothesis may run up, down or sideways; the drawing treats all alike.

## 7. The badges

Each arrow has a **badge** that carries its number, the same badge as `rendering-double-diamond.md`, section 8. The arrows are numbered from 1 in the order written (a hypothesis repeated in the same direction takes no number,
and a hypothesis from an objective to itself is neither drawn nor numbered). The badges are drawn after the boxes (so no box hides one). A badge is a circle of radius **9** (an ellipse, bounds `(cx − 9, cy − 9, 18, 18)`), filled `#ffffff`,
outlined `#1e293b`, 1.5 wide, with the number centred in it: the text at `(cx, cy + 4)`, size 11, weight 600, `text-anchor` middle. The centre is on the arrow, at the distance `d0 = min(24, length / 2)` from `p0`
(`length = |p1 − p0|`), rounded to two decimals; when the arrow has an arrow the other way, the centre is moved a further **6** to the right of the way it goes (the same vector `6 × (−uy, ux)` as the arrow, so the two badges of a pair stand 24 apart, as in the Double Diamond); the shift is applied to every candidate below.

A badge is **clear** when its centre is at least `2 × 9 + 2 = 20` from the centre of every earlier badge, at least `9 + 2 = 11` from every objective box (the distance from the centre to the box's rectangle) and at least 11 from every
perspective title (each title line is a rectangle `(44, top + 10 + 18 j, estimate at size 14, 18)`). The candidate distances along the arrow are, in this order, `d0`, `length − d0`, `d0 + 20`, `length − d0 − 20`, `d0 + 40`, `length − d0 − 40`,
`d0 + 60`, `length − d0 − 60` (a distance not between 0 and `length` is left out). The first clear candidate is taken; if none is clear, the badge stays at `d0`. The badges are placed in the order of the arrows.
**No text is ever drawn on an arrow**; the text of every hypothesis is in the numbered list (section 8).

## 8. The note under the title, the caption and the numbered list

The **note** is the fixed text `Arrows show the author's hypotheses, not proven causes`, drawn at `(32, 64 + 15)`, size 13, in italics, and cannot be changed or turned off. It says what the whole picture is.

The **caption** is a rounded rectangle `(32, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, where `bottom` is the bottom of the last band and `estimate` that of the text at size 13.
The text is `p perspectives, o objectives, h hypotheses` (`1 perspective`, `1 objective`, `1 hypothesis` when the number is 1) at `(32 + 8, bottom + 24 + 19)`, size 13, weight 600. `p` counts the
perspectives (not the loose band), `o` the objectives, and `h` the different hypotheses drawn. Nothing else is worked out: no count of causes or effects, no score, no critical path, no arithmetic on strengths.

The **numbered list** starts at `y = bottom + 24 + 28 + 20` (under the caption). There is one entry for each drawn arrow, **including an arrow with no hypothesis text**, in the order written. The text of an entry is
`from to to: hypothesis (strength)`, where `from` and `to` are the titles of the two objectives, `hypothesis` is `x_smap.hypothesis` (trimmed) or, when there is none, the words `(no hypothesis written)`, and ` (strength)` is added only when a
strength is written (so a strength with no hypothesis reads `a to b: (no hypothesis written) (weak)`). An entry has the number and a full stop, `n.`, at `(32, y + 13)`, size 13, weight 600; and the text wrapped at size 13 with the limit
`bandW − 28`, line `j` at `(32 + 28, y + 13 + 17 j)`, size 13. The entry is `17 × (lines)` high and the next one starts **6** below it. The list has no height limit: it makes the drawing as tall as it needs, and every text is drawn in full.

## 9. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change. The drawing uses no colour to say anything about a
hypothesis: a strong, a weak and an unwritten strength are drawn alike.

## 10. Notes

A note stands at `x = 32 + bandW + 24`, `y = 100`, 220 wide and as high as the note (its own height); the next note is 20 below.

## 11. What the drawing does not say

The drawing shows what the author believes. It does not call any objective a cause, a driver, an effect or an outcome, does not follow a path through the arrows, and does not treat an arrow as evidence. The warnings and
errors of the rules file are diagnostics; the picture is the same with or without them. An objective with no hypothesis is drawn like any other. An objective in no perspective is an error, and is drawn in the loose band so that
its arrows can still be seen.

## 12. Worked examples, recomputed by a test

All come from the conformance cases `smap-*`, tested by `rendering-strategy-map.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **Four perspectives** (`smap-full`): the objective boxes need `Grow shop revenue` (one title line, `Owner: Maria`) `10 + 17 + 4 + 14 + 10 = 55`, so `56` (the least), `Keep waste low` 56, `More repeat customers`
   (two title lines, and the note `Measured by the loyalty card` wraps to two lines with no owner) `10 + 34 + 4 + 28 + 10 = 86`, `Be known in the street` (two lines) 56, `Bake to order` 56, `Serve in under two minutes` 56 and
   `Train every baker on the new oven` (two lines and an owner) `10 + 34 + 4 + 14 + 10 = 72`. The widest band holds two objectives, so `cols = 2` and `bandW = 148 + 16 + 368 + 48 + 16 = 596`. The bands are
   `Money` at `(32, 100)`, height `16 + 56 + 16 = 88`; `Customers` at `(32, 228)` (`100 + 88 + 40`), height `16 + 86 + 16 = 118`; `Daily work` at `(32, 386)`, height 88; `Team` at `(32, 514)`,
   height `max(72, 16 + 72 + 16) = 104`. In the first band the boxes are at `(196, 116)` and `(428, 116)`. The arrow `More repeat customers` to `Grow shop revenue` runs from the edge point `(288, 244)` to `(288, 172)`; `d = (0, −1)`,
   so the head is `M288,172 L292,182 L284,182 Z`. Its badge `1` (centre `(288, 220)`, 24 from the start of the 72-long arrow, which is the middle of it) is the circle `(279, 211, 18, 18)` with the text at `(288, 224)`; arrow 2, from `Be known in the street` to `More repeat customers`, is horizontal and 48 long, so `d0 = 24` and its badge is
centred at `(404, 287)`. No text is on any arrow: the seven hypotheses are in the numbered list. The caption box is at `(32, 642, 349.65, 28)` (`bottom = 618`) with the text `4 perspectives, 7 objectives, 7 hypotheses` at `(40, 661)`. The list starts at `y = 642 + 28 + 20 = 690`: entry 1, `More repeat customers to Grow shop revenue: Regulars spend more (strong)`, wraps to two lines (the limit is `596 − 28 = 568`) and is 34 high, so entry 2 starts at `690 + 34 + 6 = 730`; entry 4 is one line (17 high); the last entry (7) ends at `y = 947`, and the drawing is 1009 high.
2. **The smallest map** (`smap-small`): one perspective with one objective; no arrow, no warning; the caption `1 perspective, 1 objective, 0 hypotheses`.
3. **Six objectives** (`smap-wrap`): the fifth and sixth wrap to a second row, 48 below the first row's boxes, at the same x as the first and second; the band is `148 + 16 + 4 × 184 + 3 × 48 + 16 = 1060` wide and so is the second band.
4. **Up, down and sideways** (`smap-directions`): all three arrows are drawn alike; none is a warning.
5. **Texts** (`smap-text`): a belief with its strength, a strength alone, a very long text and a text between two close boxes: all four are in the list in full (the long one on two lines).
6. **Side by side** (`smap-opposite`): the two arrows are 12 apart (`x = 294` and `x = 282`), each moved 6 to the right of the way it goes; their badges are centred at `(300, 220)` and `(276, 196)`, 24 apart, because each badge is moved a further 6 the same way.
7. **Loose** (`smap-outside`): the objective that no perspective holds stands in the dashed band `No perspective`, and its arrow is drawn.
8. **The warnings and errors** (`smap-no-hypothesis`, `smap-self`, `smap-duplicate`, `smap-empty`, `smap-orphan`, `smap-unknown-kind`, `smap-wrong-kind`, `smap-no-kind`): drawn as written; the self hypothesis is not drawn, the repeated one is drawn once, an empty band is 72 high. A hypothesis with no text (`smap-no-hypothesis`) has its badge `1` and the list line `1. Bake to order to Grow shop revenue: (no hypothesis written)`, which wraps to two lines.
9. **Long text** (`smap-long-titles`), **a note** (`smap-note`) and **the night theme** (`smap-dark`): every text wraps, a row takes the height of its tallest box, the note stands at `x = 32 + bandW + 24`, and the night theme draws the same places.

## Open points for the owner

1. **Words in other languages.** The note under the title, `perspective(s)`, `objective(s)` and `hypothesis(es)` in the caption, `No perspective` and `Owner:` are fixed English words in the drawing. A reader's language is not
   yet applied to them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier types).
2. **The picture is moved right when something lies left of the margin.** The picture starts at `x = 32`, so nothing is moved, but the rule for the amount belongs to the view and is not written here.
3. **No routing.** Straight arrows may pass behind a box or cross each other. The texts are therefore always in the numbered list, never on the arrows; a reader follows a badge to its line in the list. A badge in a very crowded map may still touch another badge or a box when every candidate place was taken (section 7).
4. **Not in this version:** testing or measuring a hypothesis, weights, automatic perspective names, critical paths, rollups, time, several maps on one page.
