# Rendering: force-field diagrams

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`forceField` in `graph-profiles.ts`, with the placing in `profiles/src/force.ts`) and the conformance cases whose names begin
`force-` (cases 789 to 806). It applies to the profile `force.field@1`, whose rules are in `standard/codex/FORCE-RULES.md`. A force
field is a centre box naming one change, a panel of driving forces at its left and a panel of restraining forces at its right, with one
horizontal arrow from each force into the centre box; there is no search, and every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2. Nothing is added up: the drawing counts forces and never combines scores.

## 1. The input

In a view of `force.field@1`:

- An element with the role `container` and `x_force.side` set to `driving` or `restraining` is **that side**. The driving side is always
  the **left** panel and the restraining side the **right** panel, whatever order the containers are written in. A side that no container
  names is drawn as an empty side. If two containers name the same side, the first one in the source is the side (it keeps the shape
  and the hit target) and the forces of both are drawn on the one side, the first container's forces first.
- An element with the role `object` that is a member of a side (written indented under it) is a **force** on that side, in the order of
  its `members` list. A force that is a member of two containers belongs to the first of them. A force may set `x_force.note` (text),
  `x_force.evidence` (text) and `x_force.score`. A score is **valid** when it is a number that is a whole number from 1 to 5; any other
  value (6, 0, 2.5, a text) is not valid and the force is drawn as if it had no score.
- The view options `projection.options.change` (the change being considered) and `projection.options.goal` (optional) are text, drawn
  as written (trimmed).
- An element with the role `object` that is on no side is an **unplaced force** (section 9). An element with the role `note` is a
  **note** (section 9).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The view's title band keeps
the content at least 64 below the top of the view, so the picture starts at `top = frame.y + 64` and `left = frame.x + 20`. The view's own
title is drawn by that band. The side headings, `Change being considered`, `Goal:`, `Evidence:`, `None written` and the counts are fixed
English words; a container's own title is not drawn.

## 2. Counting text

Text is never measured with the font. A string at size s is `estimate = (sum of a factor per character) × s + 8`, the label estimate of
`rendering-labels.md`, section 2 (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`,
`%`, and 1.0 for a character outside Latin). **Wrapping** breaks a text into lines at white space: words are added to the line while the
estimate of the line, with a single space before each added word, is no more than the limit; a word that would make it longer starts a
new line. A word is never split, so a word wider than the limit stands alone on its line and is wider than the limit. A text with no
words is one empty line, which draws nothing.

## 3. The constants

Panel width **PW = 280**, gap between a panel and the centre box **GAP = 80**, centre box width **CW = 200**, padding in a panel and in
the centre box **PAD = 10**, panel header **HEAD = 54**, force box width **FW = PW − 2 × PAD = 260**, gap between forces **FGAP = 12**,
minimum height of a force box (and of the `None written` box) **44**, padding inside a force box **10**, minimum height of the picture **120**.

The **picture width** is `2 × PW + 2 × GAP + CW = 920`. The driving panel starts at `left`, the centre box at `cx = left + 280 + 80 = left + 360`,
the restraining panel at `cx + 200 + 80 = left + 640`.

## 4. The weight table

A valid score picks the line weight of its arrow from a fixed table. The weight is **not** proportional to anything; it is a table of five
values.

| Score | Weight w | Head length `6 + 2w` | Head half-height `3 + w` |
|---|---|---|---|
| 1 | 1.5 | 9 | 4.5 |
| 2 | 2.5 | 11 | 5.5 |
| 3 | 4 | 14 | 7 |
| 4 | 5.5 | 17 | 8.5 |
| 5 | 7 | 20 | 10 |

A force with **no valid score** uses the row of score 1 and has no badge.

## 5. The force boxes

A force is a box filled `#ffffff`, outlined `#94a3b8`, 1 wide, `260` wide, inside its panel at `x = panel x + 10`. The first force of a
panel is at `y = top + 54`; the next starts at `y + height + 12`. The limit for text inside a force is `260 − 2 × 10 = 240`, and the left
edge of its text is `x0 = box x + 10`. The force is drawn from the top down, the **cursor** `c` starting at `box y + 10`:

1. **Badge** (a force with a valid score). A rounded rectangle `(x0, c, bw, 16)`, corner radius 8, 1 wide, filled with the pale colour
   and outlined in the strong colour of its side (section 6), with the text `n/5` centred at `(x0 + bw / 2, c + 12)`, size 10,
   weight 700. Its width is `bw = estimate('n/5', 10) + 10 = 37.5`. Then `c = c + 16 + 4`. A force with no valid score has no badge and no space.
2. **Title**, wrapped at size 13 to 240, `t` lines: line k is at `(x0, c + 13 + 17 × k)`. Then `c = c + 17 × t`.
3. **Note** (when there is one), wrapped at size 11 to 240, `n` lines: line k is at `(x0, c + 4 + 11 + 14 × k)`, size 11, opacity 0.7.
   Then `c = c + 4 + 14 × n`.
4. **Evidence** (when there is one). The text is `Evidence: ` followed by the evidence as written, wrapped at size 11 to 240, `e`
   lines: line k is at `(x0, c + 4 + 11 + 14 × k)`, size 11, weight 600, opacity 0.85. Then `c = c + 4 + 14 × e`.

The **height** of the force box is `max(44, c + 10 − box y)`.

## 6. The panels

A panel is a rounded rectangle `(px, top, 280, H)` (H is worked out in section 8), corner radius 8, 1.5 wide. It is also the hit target
of its side's container.

| Side | Place | Fill | Outline | Arrow colour |
|---|---|---|---|---|
| driving | left, `px = left` | `#f0fdf4` | `#16a34a` | `#15803d` |
| restraining | right, `px = left + 640` | `#fef2f2` | `#dc2626` | `#b91c1c` |

- The **heading** is at `(px + 10, top + 27)`, size 15, weight 600: `Driving forces` or `Restraining forces`.
- The **count** is at `(px + 10, top + 44)`, size 12, opacity 0.8: `k forces`, `1 force` for one, `0 forces` for none. It is the **only value the
  drawing works out**. There is no total, no average, no balance and no verdict; the scores are ordinal and are never added.
- A side with **no forces** shows a dashed box `(px + 10, top + 54, 260, 44)`, no fill, outline `#94a3b8`, 1 wide, dash `4 3`, corner radius 4,
  holding `None written` centred at `(px + 140, top + 81)`, size 12, opacity 0.7. A side no container names is drawn the same way.

## 7. The centre box

The centre box is a rounded rectangle `(cx, top, 200, H)`, corner radius 10, 2.5 wide, filled `#ffffff`, outlined `#64748b`. Its text is a block of
height `contentH = 20 + 20 × t + (8 + 15 × g when there is a goal)`, centred as a block in the box: `y0 = top + (H − contentH) / 2`. All lines are
centred (anchor middle) at `x = cx + 100`:

- the caption `Change being considered` at `y0 + 11`, size 11, opacity 0.7;
- the **change**, wrapped at size 15 to `200 − 2 × 10 = 180`, `t` lines: line k at `y0 + 35 + 20 × k`, size 15, weight 700. When there is no `change` option the text
  is `No change written` (opacity 0.6) instead, and the check `DDN-FORCE-CHANGE` is raised;
- the **goal** (when there is one): `Goal: ` followed by the goal as written, wrapped at size 12 to 180, `g` lines: with `gy = y0 + 20 + 20 × t + 8`, line k
  at `gy + 12 + 15 × k`, size 12, weight 600, opacity 0.85.

## 8. The height of the picture and the arrows

A panel **needs** `54 + (the force heights, summed, plus 12 between them; 44 when there are none) + 10`. The centre box needs `contentH + 2 × 10`.
The **height** of all three columns is `H = max(panel need of driving, panel need of restraining, centre need, 120)`: the columns are always equally high, so the picture is as
high as its tallest stack. The bottom of the picture is `top + H`.

Each force has one **arrow**, drawn after every box so it lies over the panel padding. It is horizontal, at the **middle of its force box**,
`y = box y + height / 2`, and leaves the **inner side** of the box into the centre box:

- a driving force: from `sx = box x + 260` to the left edge of the centre box `ex = cx`; the arrow points right (`dir = 1`);
- a restraining force: from `sx = box x` to the right edge of the centre box `ex = cx + 200`; the arrow points left (`dir = −1`).

With `w`, `hl` and `hh` from the weight table (section 4): the **shaft** is the line `M sx,y L ex − dir × hl,y`, stroked in the arrow colour of the
side with width `w`; the **head** is the filled triangle `M ex,y L ex − dir × hl,y − hh L ex − dir × hl,y + hh Z`, in the arrow colour, 1 wide. The arrow's
bounds are `(min(sx, ex), y − hh, |ex − sx|, 2 × hh)`.

## 9. Unplaced forces and notes

A force on no side is listed under the picture. The k-th such force (from 0, in the order written) is at `y = bottom + 28 + 22 × k`: a small square
`(left, y − 10, 10, 10)` with no fill and outline `#94a3b8`, 1.2 wide, and the title followed by a space and `(no side)` at `(left + 16, y)`, size 13.
A container that is not a side (it names no side, an unknown one, or a second container for a side) is listed after them in the same way, with a red square
(`#dc2626`) and the title followed by a space and the text `(no side set)`, `(not a side)` or `(a second <side>)`.

A note stands at `x = left + 920 + 24 = frame.x + 964`, `y = top`, 220 wide and as high as the note (its own height, 80 when it has none), the next note 20 below.

## 10. Colours and themes

The **colours** are the pale fills of the profile; a night or high-contrast theme maps a pale fill to its dark equivalent, and text takes the view's text
colour, so the shapes carry the meaning and the words carry the rest.

## 11. Worked examples, recomputed by a test

All come from the conformance cases `force-*`, tested by `rendering-force-field.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **A balanced picture** (`force-full`, change `Open the shop on Sundays`, goal `Raise monthly sales by one tenth`; three driving and two restraining forces).
   - `Many shoppers come to town on` is `240.05` wide at size 13, just over the limit of 240, so the title wraps after `town` (`Many shoppers come to town` is `217.95`). The
     first driving force is `10 + (16 + 4) + 17 × 2 + (4 + 14) + (4 + 14 × 2) + 10 = 124` high (`Evidence: Footfall count, last six` is `220.85`, with ` Sundays` `275.30`), at
     (30, 118, 260, 124). Its badge `4/5` is `27.5 + 10 = 37.5` wide, centred at x = 40 + 18.75 = 58.75. The next forces are 92 and 106 high at y = 254 and 358.
   - The driving panel needs `54 + 124 + 12 + 92 + 12 + 106 + 10 = 410`. The restraining forces are 89 and 107 high (y = 118 and 219), so that panel needs `54 + 89 + 12 + 107 + 10 = 272`.
     The centre text block is `20 + 20 × 2 + (8 + 15 × 2) = 98` high, so the centre box needs 118. `H = max(410, 272, 118, 120) = 410`: all three columns are 410 high, from y = 64 to y = 474.
   - The centre box is at (380, 64, 200, 410). `y0 = 64 + (410 − 98) / 2 = 220`: the caption is at (480, 231), the change lines `Open the shop on` and `Sundays` at y = 255 and 275
     (`Open the shop on Sundays` is `227.00`, over 180), the goal lines at y = 300 and 315.
   - The first driving force has score 4 (weight 5.5, head 17 long, half-height 8.5): its arrow is at `y = 118 + 124 / 2 = 180`, the shaft `M290,180L363,180`, the head `M380,180L363,171.5L363,188.5Z`. The
     third (score 5, weight 7, head 20, half-height 10) is at y = 411: `M290,411L360,411` and `M380,411L360,401L360,421Z`. The second restraining force (score 2, weight 2.5, head 11, half-height 5.5) is at y = 272.5: the
     shaft `M670,272.5L591,272.5` and the head `M580,272.5L591,267L591,278Z`, pointing left.
   - The counts read `3 forces` and `2 forces`. Nothing else is worked out: the scores 4, 3, 5 and 4, 2 are not added.
2. **The five line weights** (`force-weights`): scores 1 to 5 on the driving side are drawn with weights 1.5, 2.5, 4, 5.5 and 7; the restraining force with no score uses 1.5 and has no badge.
3. **Forces with no scores** (`force-unscored`): every arrow is 1.5 wide and no force has a badge. **Mixed** (`force-mixed`): one unscored force among scored ones is drawn thin with no badge; the picture is the same
   with or without the warning.
4. **An uneven count** (`force-uneven`): three driving forces and one restraining force. All three columns take the height of the driving stack; the counts read `3 forces` and `1 force`.
5. **The warnings and errors** (`force-no-evidence`, `force-score-six`, `force-score-decimal`, `force-no-change`, `force-empty`): drawn as written. A score of 6 or of 2.5 is not valid, so the force has no badge and the thin weight.
   With no change the centre box reads `No change written`. An empty side shows the dashed `None written` box and `0 forces`.
6. **Sides that cannot be placed** (`force-no-side`, `force-duplicate-side`, `force-unknown-side`, `force-unplaced`): a container with no side leaves its side empty; it and the forces it holds are listed under the picture, the first
   baseline at y = bottom + 28. Two containers for one side are drawn together. An unknown side and a force on no side are listed in the same way.
7. **The goal** (`force-goal`): the goal wraps at 180 and the centre block grows. **Long text** (`force-long-titles`): every text wraps at 240 (180 in the centre box) and each force box grows; the picture takes the height of the taller side.
8. **A note** (`force-note`): at x = 20 + 920 + 24 = 964, y = 64, 220 wide.
9. **The night theme** (`force-dark`): the same places as the light picture; only colours follow the theme.

## Open points for the owner

1. **Words in other languages.** The side headings, `Change being considered`, `Goal:`, `Evidence:`, `None written`, `No change written` and the counts are fixed English words in the drawing. A reader's
   language is not yet applied to them. DDN has no general way to translate words drawn inside a picture (only the gantt chart's month names follow a `language` option, from a table of the standard); this is the same
   open point as for the earlier process types (SIPOC, PDCA, DMAIC, eight disciplines, five whys and A3). No new mechanism was built.
2. **Scores are ordinal.** The badge and the line weight show the author's own rating. The drawing never adds, averages or compares scores, and a side with heavier arrows is not said to win.
3. **Evidence.** Evidence is text the author writes; the drawing does not check it, only that it is present (`DDN-FORCE-EVIDENCE`).
4. **Arrows over the panel edge.** An arrow starts at the inside edge of a force box and so crosses the panel's 10-unit padding; this is deliberate so that the arrow starts at the box.
5. **Not in this version:** totals or net scores, weighting, probability or adoption forecasts, several changes on one page, voting, ranking.
