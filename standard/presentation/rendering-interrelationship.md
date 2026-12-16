# Rendering: interrelationship diagrams

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`irelDiagram` in `graph-profiles.ts`, with the counts and the circle formulas in `profiles/src/irel.ts`) and the conformance cases
whose names begin `irel-` (cases 807 to 820). It applies to the profile `irel.diagram@1`, whose rules are in
`standard/codex/IREL-RULES.md`. An interrelationship diagram is a set of issues as boxes on a circle, with an arrow for each influence the
author declared. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `irel.diagram@1`:

- An element with the role `object` is an **issue**. It may set `x_irel.note` (text).
- A connector with the relation role `sysml.trace` between two issues is an **influence**. It is written from the issue that influences to the issue
  that is influenced; its optional title is its **label**, and it may set `x_irel.note` (read into the arrow's description, not drawn). An influence from
  an issue to itself, an influence to something that is not an issue, and an influence repeated between the same two issues in the same direction
  (the first one written is kept) are not drawn and not counted.
- An element with the role `note` is a **note** (section 9).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are
relative to it. After the drawing, the view moves the whole picture right by a transform on each item when something would lie left of its
margin of 20 (the amount seen in the cases is 20 minus the smallest x); the rule belongs to the view and is not repeated here (open point 2).
The primitives are not moved.

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most
characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping
breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text
with no words is one empty line, which draws nothing.

## 3. The size of a box

Every box is **168** wide. The padding is **10**. The limit for text is `168 − 2 × 10 = 148`. The title is wrapped at size 13 (line height 17) into `t`
lines; a note is wrapped at size 11 (line height 14) into `k` lines. The height is
`max(64, 10 + 17 × t + (4 + 14 × k when there is a note) + 8 + 18 + 10)`: the 18 is the height of the badges (section 5).

## 4. The circle

With `n` issues, `maxH` the largest box height and `d = sqrt(168² + maxH²) + 40` (the diagonal of the largest box and a gap of 40):

- **Radius** `R = 0` when `n < 2`, otherwise `R = max(120, ceil(d / (2 × sin(π / n))))`. This is the radius at which two neighbouring boxes
  are a diagonal plus 40 apart; the larger boxes and the more issues, the bigger the circle.
- The **centre of the circle** is `(frame.x + R + 84, frame.y + R + maxH / 2)`.
- Issue `i` (from 0, in the order written) has its box centre at angle `a = −π / 2 + 2π × i / n`: `(cx + R cos a, cy + R sin a)`, each coordinate rounded to
  two decimals. With y growing downwards on the screen, the first issue is at the top and the others follow **clockwise**. The box is centred on that
  point: its top left is the centre minus `(84, height / 2)`, rounded to two decimals.

## 5. A box

The box is a rounded rectangle, corner radius 8, filled `#ffffff`, outlined `#64748b`, 1.5 wide. Every box is drawn alike: **nothing is coloured,
ranked or marked** as a cause, a driver, an effect or an outcome. The text is drawn from the top down, the cursor `c` starting at `y + 10`: title line
`j` at `(x + 10, c + 13 + 17 × j)`, size 13; then `c = c + 17 × t`; the note, line `j`, at `(x + 10, c + 4 + 11 + 14 × j)`, size 11, opacity 0.7.

The two **badges** are rounded rectangles 52 wide and 18 high, corner radius 9, filled `#f1f5f9`, outlined `#64748b`, 1 wide, at `by = y + height − 10 − 18`:
**out** at `(x + 10, by)` and **in** at `(x + 168 − 10 − 52, by)`. Their texts are `out n` and `in m` at the badge's centre x and `by + 13`, size 11, weight 600,
centred. `n` is the number of different influences leaving the issue and `m` the number arriving; a repeated influence counts once, a self influence not at all.
The badges are the same for every issue, whatever the numbers.

## 6. The arrows

Each influence is drawn once, in the order written, **behind** the boxes. Let `A` be the influencing box and `Z` the influenced box, with centres `ca` and `cz`.
An **edge point** of a box toward a point `t` is where the line from the box's centre to `t` leaves the box: with `(dx, dy) = t − centre`,
`s = min((84) / |dx|, (height / 2) / |dy|)` (an infinite term when the denominator is 0) and the point is `centre + s × (dx, dy)`, rounded to two decimals.

- **Straight** (the common case): from the edge point of `A` toward `cz` to the edge point of `Z` toward `ca`: `M p0 L p1`, 1.5 wide, `#64748b`, no fill.
  The unit direction is `u = (p1 − p0) / |p1 − p0|`.
- **Arc** (`Z` also influences `A`): the control point is `q = middle of ca and cz + 64 × (−uy, ux)`, where `u` is the unit vector from `ca` to `cz` and the offset
  is to the **right of the way the arrow goes** on the screen. The two opposite influences therefore bulge to opposite sides. The endpoints are the edge point of `A`
  toward `q` and the edge point of `Z` toward `q`: `M p0 Q q p1`. The unit direction is `u = (p1 − q) / |p1 − q|`.
- The **arrowhead** is at the influenced end only: a filled triangle (fill and outline `#64748b`, 1 wide) with the tip at `p1`, `b = p1 − 10 u` and the two corners
  `b ± 4 × (−uy, ux)`, in the order tip, `(bx − 4 uy, by + 4 ux)`, `(bx + 4 uy, by − 4 ux)`, each rounded to two decimals.
- A **label** is drawn at `mid`: the middle of `p0` and `p1` for a straight arrow, `p0/4 + q/2 + p1/4` (the middle of the curve) for an arc, rounded to two decimals. It is a
  rounded rectangle `(mid.x − (w + 10) / 2, mid.y − 9, w + 10, 18)`, corner radius 4, filled `#ffffff`, outlined `#cbd5e1`, 1 wide, where `w` is the estimate of the label at size 11, with the text at `(mid.x, mid.y + 4)`, size
  11, centred. Labels are not moved to avoid each other.

The arrows are not routed: an arrow may pass behind a box that lies between its ends and may cross other arrows.

## 7. The caption

The caption is a rounded rectangle `(left, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, where `left` is the smallest box x,
`bottom` the largest `y + height`, and `estimate` that of the text at size 13. The text is `n issues, m influences` (`1 issue`, `1 influence` when the number is 1) at
`(left + 8, bottom + 24 + 19)`, size 13, weight 600. `n` counts the issues and `m` the different influences drawn.

## 8. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change.

## 9. Notes

A note stands at `x = right + 24`, `y = top`, 220 wide and as high as the note (its own height), where `right` is the largest `x + 168` and `top` the smallest `y` of a box; the
next note is 20 below.

## 10. What the drawing does not say

The drawing shows what the author wrote. It does not call any issue a cause, a driver, an effect or an outcome, does not rank the issues and does not treat the counts as
evidence. The warnings of the rules file are diagnostics; the picture is the same with or without them. An issue with no influence is drawn with `out 0` and `in 0`; one issue is
drawn alone in the middle (`R = 0`).

## 11. Worked examples, recomputed by a test

All come from the conformance cases `irel-*`, tested by `rendering-interrelationship.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **Two issues** (`irel-two`): `Staff turnover` and `Rushed packing`, one influence from the first to the second. Both titles are one line, so every box is `168 × 64`,
   `maxH = 64`, `d = sqrt(168² + 64²) + 40 ≈ 219.8`, and `n = 2` gives `R = max(120, ceil(219.8 / 2)) = 120`. The centre of the circle is `(0 + 120 + 84, 0 + 120 + 32) = (204, 152)`.
   The first issue is at angle −90° (centre `(204, 32)`, box at `(120, 0)`), the second at +90° (centre `(204, 272)`, box at `(120, 240)`). The first title is at `(130, 23)`
   (`0 + 10 + 13`); the badges are at `by = 0 + 64 − 10 − 18 = 36`: `out 1` pill at `(130, 36)`, text at `(156, 49)`; `in 0` pill at `(226, 36)`, text at `(252, 49)`.
   The arrow runs from the edge point `(204, 64)` to `(204, 240)`; `u = (0, 1)`, so the head is `M204,240 L200,230 L208,230 Z`. The caption box is at `(120, 328, 178.7, 28)` (`bottom = 304`) with its text at `(128, 347)`
   and the words `2 issues, 1 influence`.
2. **Five issues** (`irel-five`): the box for `Customer complaints` wraps to two lines, `10 + 34 + 8 + 18 + 10 = 80`, the others are 64, so `maxH = 80`,
   `d = sqrt(168² + 80²) + 40 ≈ 226.1` and `R = ceil(226.1 / (2 sin 36°)) = ceil(192.3) = 193`. The centre of the circle is `(277, 233)`. The first issue is at `(277, 40)`, box
   `(193, 8)`; the second is at angle −18°: centre `(460.55, 173.36)`, box `(376.55, 141.36)`. The badges say, in order written, `out 1 / in 2`, `out 3 / in 0`, `out 1 / in 2`, `out 2 / in 1`, `out 0 / in 2`,
   and the caption `5 issues, 7 influences`.
3. **Twelve issues** (`irel-twelve`): `R = ceil(219.8 / (2 sin 15°)) = 425`; thirteen (`irel-thirteen`) is drawn the same way with a warning.
4. **Two opposite influences** (`irel-opposite`): `Staff turnover` (box centre `(211, 32)`) and `Rushed packing` (centre `(321, 222.5)`) influence each other. For the arrow from the first to the second
   `u ≈ (0.4999, 0.866)`, the middle of the centres is `(265.99, 127.25)` and `q = (210.57, 159.25)`: the path is `M210.89,64 Q210.57,159.25 265.13,190.5` with its head at `(265.13, 190.5)`. The arrow back, with
   the label `stress`, bulges the other way, `M321.1,190.5 Q321.42,95.25 266.86,64`. The label `slower work` is at `mid = p0/4 + q/2 + p1/4 = (224.29, 143.25)`: a pill `(178.71, 134.25, 91.15, 18)` with its text at `(224.29, 147.25)`.
5. **A label** (`irel-label`): the label sits at the middle of its straight arrow.
6. **Long text** (`irel-long-titles`): every text wraps at 148, the tall box makes `maxH` larger, so the radius is larger.
7. **The warnings** (`irel-orphan`, `irel-self`, `irel-duplicate`, `irel-thirteen`, `irel-one`): drawn as written; the self influence is not drawn, the repeated one is drawn once, the loose
   issue shows `out 0` and `in 0`, one issue stands alone with `R = 0` and the caption `1 issue, 0 influences`.
8. **A note on an issue** (`irel-issue-note`), **a note** (`irel-note`) and **the night theme** (`irel-dark`): the note under the title, the note at `x = right + 24`, and the same places.

## Open points for the owner

1. **Words in other languages.** `out`, `in`, `issue(s)` and `influence(s)` are fixed English words in the drawing. A reader's language is not yet applied to them; DDN has no general way
   to translate words drawn inside a picture (the same open point as for the SIPOC headings, the PDCA stage titles, the DMAIC phase names, the Eight Disciplines panel names, the Five whys
   words, the A3 section names and the force-field words).
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **No routing.** Straight arrows may pass behind a box or cross each other, and labels may overlap; other layouts and routing may come later.
4. **Not in this version:** classifying issues from the counts, weights or strengths on influences, ranking, causal inference, several diagrams on one page.
