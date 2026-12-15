# Rendering: PDCA cycles

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`pdcaCycle` in `graph-profiles.ts`, with the placing in `profiles/src/pdca.ts`) and the conformance cases whose names begin
`pdca-` (cases 707 to 722). It applies to the profile `pdca.cycle@1`, whose rules are in `standard/codex/PDCA-RULES.md`. A PDCA cycle
is four boxes in a loop; there is no search, and every size is a fixed number or the label estimate of `rendering-labels.md`,
section 2.

## 1. The input

In a view of `pdca.cycle@1`:

- An element with the role `container` and `x_pdca.stage` set to `plan`, `do`, `check` or `act` is **that stage**. The four stages are
  always drawn in the loop of section 3 whatever order the containers are written in. A stage that no container names is drawn as an
  empty stage. If two containers name the same stage, the first one in the source is the stage (it keeps the box and the hit target) and
  the entries of both are drawn in the one stage, the first container's entries first.
- An element with the role `object` that is a member of a stage (written indented under it) is an **entry** in that stage. The entries
  of a stage are in the order of its `members` list. An entry that is a member of two stages belongs to the first of them. An entry may
  set `x_pdca.note` (text); in a Check stage `x_pdca.measure` (text), `x_pdca.target` and `x_pdca.observed` (numbers) and
  `x_pdca.direction` (`higher`, the default, or `lower`); in an Act stage `x_pdca.decision` (text). A field in any other stage is not read.
- An element with the role `object` that is in no stage (written at the top level, or under a container that cannot be a stage) is an
  **unplaced entry** (section 6).
- The view option `variant` is `pdca` (the default) or `pdsa`: it chooses the **title** of the third stage, `Check` or `Study`. A value
  that is not `pdsa` draws `Check`.
- An element with the role `note` is a **note** (section 6).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The view's title band keeps
the content at least 64 below the top of the view, so the picture starts at `frame.y + 64`. Every other number below is added to that
start. The stage titles, the words `met`, `not met`, `Target`, `observed`, `(lower is better)`, `None written` and `next cycle` are fixed
English words; a container's own title is not drawn.

## 2. Counting text

Text is never measured with the font. A string at size s is `estimate = (sum of a factor per character) × s + 8`, the label
estimate of `rendering-labels.md`, section 2 (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for
`M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). **Wrapping** breaks a text into lines at white space: words are
added to the line while the estimate of the line, with a single space before each added word, is no more than the limit; a word that
would make it longer starts a new line. A word is never split, so a word wider than the limit stands alone on its line and is wider
than the limit. A text with no words is one empty line, which draws nothing.

A **number** is written as the shortest decimal that reads back as the same number (`8`, `6.5`, `140`), with no sign unless it is
negative, no thousands separator and no unit.

## 3. The stage boxes

The constants are: box width **W = 320**, horizontal gap **80**, vertical gap **70**, padding **12**, heading height **44**, gap between
entries **8**, minimum height of a row **120**, minimum height of an entry **36**.

- The picture has two **rows**. With `h1` the height of the first row and `h2` that of the second (below), the boxes are at
  `Plan (20, 64)`, `Do (420, 64)`, `Check (420, 64 + h1 + 70)` and `Act (20, 64 + h1 + 70)`: left column `x = frame.x + 20`, right
  column `x = frame.x + 20 + 320 + 80`, first row `y = frame.y + 64`, second row `y = frame.y + 64 + h1 + 70`. The two boxes of a row are
  **equally high**: the height of the row.
- The **natural height** of a stage is `44 + (the entries' heights, summed, plus 8 between them; 36 when there are none) + 12`.
  The height of a row is the greatest of 120 and the natural heights of its two stages: `h1` from Plan and Do, `h2` from Check and Act.
- A stage box is a rounded rectangle `(x, y, 320, row height)` with corner radius 8, 1.5 wide, filled with the stage's pale colour
  and outlined in its strong colour:

| Stage | Number | Fill | Outline |
|---|---|---|---|
| plan | 1 | `#eff6ff` | `#3b82f6` |
| do | 2 | `#fffbeb` | `#d97706` |
| check | 3 | `#f5f3ff` | `#7c3aed` |
| act | 4 | `#f0fdfa` | `#0d9488` |

- The **number badge** is the ellipse `(x + 12, y + 10, 24, 24)` filled `#ffffff`, outlined in the strong colour, 1.5 wide, with the number
  centred at `(x + 24, y + 27)`, size 13, weight 700. The **title** (`Plan`, `Do`, `Check` or `Study`, `Act`) is at `(x + 46, y + 28)`,
  size 16, weight 600.
- A stage with **no entries** shows a dashed box `(x + 12, y + 44, 296, 36)`, no fill, outline `#94a3b8`, 1 wide, dash `4 3`, corner
  radius 4, holding the text `None written` centred at `(x + 160, y + 44 + 23)`, size 12, opacity 0.7. A stage with no container is
  drawn the same way.

## 4. The entries

An entry is a box `(x + 12, y, 296, height)` filled `#ffffff`, outlined `#94a3b8`, 1 wide, inside its stage. The first entry is at
`y = (stage y) + 44`; the next starts at `y + height + 8`. The limit for text inside an entry is `296 − 2 × 10 = 276`, and the left edge
of its text is `x0 = x + 12 + 10`. The entry is drawn from the top down, the **cursor** `c` starting at `entry y + 10`:

1. **Title**, wrapped at size 13 to 276, `t` lines: line k is at `(x0, c + 13 + 17 × k)`. Then `c = c + 17 × t`.
2. **Note** (when there is one), wrapped at size 11 to 276, `n` lines: line k is at `(x0, c + 4 + 11 + 14 × k)`, size 11, opacity 0.7.
   Then `c = c + 4 + 14 × n`.
3. **Measure** (Check stage, when there is one), wrapped at size 11 to 276, `m` lines: line k is at `(x0, c + 4 + 11 + 14 × k)`, size 11,
   weight 600, opacity 0.85. Then `c = c + 4 + 14 × m`.
4. **Figures** (Check stage, when there is a number). The text is `Target t` when only the target is a number, `Observed o` when only the
   observed value is, and `Target t, observed o` when both are (numbers by section 2), followed by ` (lower is better)` when the
   direction is `lower`. A value that is not a number is not drawn. The row starts at `fy = c + 6`.
   - When both numbers are present there is a **mark** before the text: the word `met` or `not met` (below) in a rounded rectangle
     `(x0, fy, cw, 18)` with corner radius 9, 1 wide, with the word centred at `(x0 + cw / 2, fy + 13)`, size 11, weight 700. Its width
     is `cw = estimate(word, 11) + 12`. `met` is filled `#dcfce7`, outlined `#15803d`; `not met` is filled `#fef2f2`, outlined `#b91c1c`.
   - The text is wrapped at size 11 to `276` (no mark) or `276 − cw − 8` (with the mark), `f` lines: line k is at
     `(x0 + (mark ? cw + 8 : 0), fy + 13 + 14 × k)`, size 11, opacity 0.85.
   - The row is `max(18, 14 × f + 4)` high; then `c = fy + that`.
5. **Decision** (Act stage, when the entry has one). The row starts at `fy = c + 6`: a rounded rectangle `(x0, fy, cw, 18)`, corner radius 9,
   1 wide, filled `#f1f5f9`, with the word as written centred at `(x0 + cw / 2, fy + 13)`, size 11, weight 700, `cw = estimate(word, 11) + 12`.
   For `adopt`, `adapt` and `abandon` the outline is `#475569`; for any other word it is `#b45309` and dashed `4 3`. Then `c = fy + 18`.

The **height** of the entry is `max(36, c + 10 − entry y)`.

**The mark.** An entry in the Check stage with both numbers, `target` and `observed`, is marked **met** when `observed ≥ target` and the
direction is `higher` (or not written), or when `observed ≤ target` and the direction is `lower`; otherwise it is marked **not met**.
Equal is met in both directions. With one number, or none, there is no mark. Nothing else is derived: no percentage, no difference.

## 5. The arrows

There are four, clockwise. The stroke is `#64748b`, 2 wide. Each is a line **to the base of the head**, and a **head**: a filled triangle
10 long and 10 wide, filled and stroked `#64748b`, 1 wide, whose tip is on the edge of the next box. With the tip `z`, the direction
`(dx, dy)` of the arrow (one of them is 0, the other 1 or −1), the base is `z − 10 × (dx, dy)` and the triangle is the closed path
through `z` and the two points 5 to either side of the base, across the direction.

With `xL = frame.x + 20 = 20`, `xR = 420`, `top = frame.y + 64`, `yB = top + h1 + 70`:

| Arrow | From | Tip | Line |
|---|---|---|---|
| Plan to Do | `(xL + 320, top + h1 / 2)` | `(xR, top + h1 / 2)` | solid |
| Do to Check | `(xR + 160, top + h1)` | `(xR + 160, yB)` | solid |
| Check to Act | `(xR, yB + h2 / 2)` | `(xL + 320, yB + h2 / 2)` | solid |
| Act to Plan | `(xL + 160, yB)` | `(xL + 160, top + h1)` | dashed `6 4` |

The last arrow closes the loop. Its caption **next cycle** is the text at `(xL + 160 + 10, top + h1 + 35 + 4)`, size 12, opacity 0.8, to
the right of the line and halfway down the gap. The caption's words are fixed. The arrow does not start a second cycle.

## 6. Unplaced entries and notes

An entry in no stage is listed under the picture. With `bottom = yB + h2` (the bottom of the second row), the k-th such entry (from 0, in
the order written) is at `y = bottom + 28 + 22 × k`: a small square `(x0, y − 10, 10, 10)` with no fill and outline `#94a3b8`, 1.2 wide, and
the title followed by a space and `(no stage)` at `(x0 + 16, y)`, size 13, with `x0 = frame.x + 20`. A container that is not a stage (it
names none, an unknown one, or a second container for a stage) is listed after them in the same way, with a red square (`#dc2626`) and the
title followed by a space and the text `(no stage set)`, `(not a PDCA stage)` or `(a second <stage> stage)`.

A note stands at `x = frame.x + 20 + 2 × 320 + 80 + 24 = frame.x + 764`, `y = top`, 220 wide and as high as the note (its own height, 80 when
it has none), the next note 20 below.

The **colours** are the pale fills of the profile; a night or high-contrast theme maps a pale fill to its dark equivalent, and text takes the
view's text colour, so the shapes carry the meaning and the words carry the rest.

## 7. Worked examples, recomputed by a test

All come from the conformance cases `pdca-*`, tested by `rendering-pdca.test.mjs`, which recomputes every number below from this chapter,
not from the code.

1. **A complete loop** (`pdca-full`: two plan entries, two do entries, two check entries, one act entry).
   - Plan entry 1, `Can a second check-in desk cut the morning wait?` (estimate at size 13 for `Can a second check-in desk cut the` is `272.55`, within
     276; adding `morning` gives `333.65`, over) wraps into two lines; its note `Today the wait is about 12 minutes` (`226.35`) is one line.
     Height `10 + 17 × 2 + (4 + 14) + 10 = 72`. It is at (32, 108, 296, 72): title at (42, 131) and (42, 148), note at (42, 108 + 10 + 34 + 4 + 11) = (42, 167).
     Plan entry 2 is at y = 108 + 72 + 8 = 188 and is 54 high (two title lines: `10 + 34 + 10`).
   - The natural height of Plan is `44 + 72 + 8 + 54 + 12 = 190`; that of Do is `44 + 72 + 8 + 37 + 12 = 173`. So `h1 = 190` and both boxes are 190 high.
   - Check entry 1, `Average wait in the morning`, has the measure `Minutes from arrival to being seen` (`229.10`, one line), the target 8, the observed value 6.5
     and the direction `lower`: 6.5 ≤ 8, so it is **met**. The mark is 41.45 wide (`estimate('met', 11) = 29.45`, plus 12). The figures text `Target 8, observed 6.5 (lower is better)`
     (`266.50`) must fit in `276 − 41.45 − 8 = 226.55`: `Target 8, observed 6.5 (lower is` is `212.05` and `better)` starts a second line. With
     the cursor at 378 (368 + 10): title at y = 391; measure at y = 378 + 17 + 4 + 11 = 410; the row starts at fy = 395 + 18 + 6 = 419; the mark is the rounded rectangle (442, 419, 41.45, 18),
     its word at (462.725, 432); the figures at (491.45, 432) and (491.45, 446). The row is `max(18, 14 × 2 + 4) = 32` high, so the height is `378 + 17 + 18 + 6 + 32 + 10 − 368 = 93`.
   - Check entry 2 has the target 90 and the observed value 84 and no direction: 84 < 90, so it is **not met**. Its mark is 67.30 wide. Height 79. The natural height of Check
     is `44 + 93 + 8 + 79 + 12 = 236` and that of Act is `44 + 96 + 12 = 152`, so `h2 = 236`; the second row starts at y = 64 + 190 + 70 = 324.
   - The act entry has a note and the decision `adapt` (the pill is 55.75 wide): height 96.
   - The arrows: Plan to Do from (340, 159) to the tip (420, 159): the line `M340,159L410,159` and the head `M420,159L410,154L410,164Z`. Do to Check at x = 580 from y = 254 to
     the tip at y = 324. Check to Act at y = 324 + 118 = 442 from x = 420 to the tip at x = 340: `M420,442L350,442`. Act to Plan, dashed, at x = 180 from y = 324 to the tip
     at y = 254, with `next cycle` at (190, 254 + 35 + 4) = (190, 293).
2. **PDSA** (`pdca-pdsa`): the same places; the third title is `Study`.
3. **Met and not met** (`pdca-met`, `pdca-not-met`, `pdca-lower`). Target 80, observed 92: met. Target 80, observed 64: not met. Target 20, observed 20 with `lower`:
   met, because equal is met. Target 2, observed 3 with `lower`: not met.
4. **One number, or one that is not a number** (`pdca-target-only`, `pdca-error-number`): `Target 8 (lower is better)` and `Observed 140` are drawn with no mark, and no mark width is taken from the row.
   An observed value `about half` is the error `DDN-PDCA-NUMBER`; only `Target 8 (lower is better)` is drawn.
5. **An empty stage** (`pdca-empty-stage`): the Do box has the dashed `None written` box `(432, 108, 296, 36)` with the text at (580, 131); its natural height is `44 + 36 + 12 = 92`,
   under the 120 minimum, so the row is as high as Plan.
6. **A container with no stage** (`pdca-no-stage`): Do is drawn empty, as in 5, and the container is listed under the picture with `(no stage set)`.
7. **Two containers for one stage** (`pdca-duplicate-stage`): the entry of the second Plan container is stacked under the entries of the first.
8. **Decisions** (`pdca-decisions`, `pdca-decision-unknown`): `adopt`, `adapt` and `abandon` have a solid outline; `maybe` has the dashed amber one.
9. **Long titles** (`pdca-long-titles`): every text wraps at 276 and the rows grow with the tallest stage of each row.
10. **An unplaced entry** (`pdca-unplaced`): the bottom of the second row is 324 + 236 = 560, so `Loose entry (no stage)` is listed with its baseline at y = 560 + 28 = 588.
11. **A note** (`pdca-note`): at x = 20 + 640 + 80 + 24 = 764, y = 64, 220 wide.
12. **The night theme** (`pdca-dark`): the same places as the light picture; only colours follow the theme.

## Open points for the owner

1. **Words in other languages.** The stage titles, `met`, `not met`, `Target`, `observed`, `(lower is better)`, `None written` and `next cycle` are fixed English words in the
   drawing. A reader's language is not yet applied to them. DDN has no general way to translate words drawn inside a picture (only the gantt chart's month names follow a `language`
   option, from a table of the standard); this is the same open point as for the SIPOC headings.
2. **The return arrow.** The fourth arrow is both the clockwise arrow from Act to Plan and the return to the next turn. Say if the return should be a separate, fifth arrow.
3. **Step order of entries.** The written order is the order of entries; there is no separate number to set.
4. **Direction.** Only `higher` and `lower` exist. A target that is a range (between two numbers) is not in this version.
5. **Not in this version:** several cycles on one page, statistical significance, run and control charts, automatic adopt, adapt or abandon advice, DMAIC and 8D.
